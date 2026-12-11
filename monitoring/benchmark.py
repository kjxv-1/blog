#!/usr/bin/env python3
"""Bounded HTTPS reference tests against explicitly approved measurement targets.

Uses one connection per direction. No proxy credentials, discovery, fallback
servers, or third-party speedtest client. All times are Beijing time.
"""
import argparse
import contextlib
import datetime as dt
import http.client
import ipaddress
import json
import logging
import os
from pathlib import Path
import socket
import ssl
import statistics
import time
import urllib.parse
import uuid

from agent import atomic_json

STATE = Path(os.environ.get('STATE_DIRECTORY', '/var/lib/kjxv-monitor'))
CONFIG = Path('/etc/kjxv-monitor/config.json')
SHANGHAI = dt.timezone(dt.timedelta(hours=8))
PAYLOAD_CAP = 100_000_000  # Per direction, per sample; hard application limit.
TIME_CAP = 12.0
RESERVATION = 125_000_000  # 25% provision for protocol overhead/retransmissions.
MIN_DURATION = 3.0


def current_month():
    return dt.datetime.now(SHANGHAI).strftime('%Y-%m')


def reserve(path, limit, amount=RESERVATION, month=None):
    """Call under the process lock. Reserve BEFORE networking; never refund.

    Crashes cannot erase already allocated traffic. The 90% stop threshold
    leaves additional room for accounting differences at the provider.
    """
    month = month or current_month()
    try:
        budget = json.loads(path.read_text())
    except FileNotFoundError:
        budget = {'month': month, 'used_bytes': 0}
    if budget['month'] != month:
        budget = {'month': month, 'used_bytes': 0}
    if budget['used_bytes'] + amount > int(limit * .9):
        budget['status'] = 'budget_exhausted'
        atomic_json(path, budget)
        return False
    budget['used_bytes'] += amount
    atomic_json(path, budget)
    return True


@contextlib.contextmanager
def exclusive_run():
    import fcntl  # Linux only; pure budget functions are also tested on Windows.
    STATE.mkdir(parents=True, exist_ok=True)
    with (STATE / 'benchmark.lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        yield


class IPv4HTTPSConnection(http.client.HTTPSConnection):
    def connect(self):
        # Pin the measurement to IPv4 to match the advertised IPv4 product.
        candidates = socket.getaddrinfo(self.host, self.port, socket.AF_INET, socket.SOCK_STREAM)
        address = candidates[0][4]
        if not ipaddress.ip_address(address[0]).is_global:
            raise ValueError('target_not_public')
        sock = socket.create_connection(address, self.timeout)
        try:
            self.sock = self._context.wrap_socket(sock, server_hostname=self.host)
        except Exception:
            sock.close()
            raise


def target_url(value):
    url = urllib.parse.urlsplit(value)
    if url.scheme != 'https' or not url.hostname or url.username or url.password or url.fragment:
        raise ValueError('invalid_https_target')
    return url


def measure(value, direction, payload_cap=PAYLOAD_CAP, time_cap=TIME_CAP):
    url = target_url(value)
    connection = IPv4HTTPSConnection(url.hostname, url.port or 443, timeout=5, context=ssl.create_default_context())
    path = urllib.parse.urlunsplit(('', '', url.path or '/', url.query, ''))
    headers = {'User-Agent': 'kjxv-reference-monitor/1.0', 'Accept-Encoding': 'identity', 'Cache-Control': 'no-cache', 'Connection': 'close'}
    transferred = 0
    began = time.monotonic()
    deadline = began + time_cap
    success = False
    reason = 'failed'
    try:
        connection.connect()
        # Retain the socket reference: http.client may detach it for Connection: close.
        sock = connection.sock

        def set_timeout():
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                raise TimeoutError('sample_deadline')
            sock.settimeout(min(remaining, 3.0))

        set_timeout()
        if direction == 'rx':
            headers['Range'] = f'bytes=0-{payload_cap - 1}'
            connection.request('GET', path, headers=headers)
            set_timeout()
            response = connection.getresponse()
            if response.status not in (200, 206) or response.getheader('Content-Encoding', 'identity') not in ('identity', ''):
                raise ValueError('invalid_download_response')
            while transferred < payload_cap and time.monotonic() < deadline:
                set_timeout()
                chunk = response.read1(min(65536, payload_cap - transferred))
                if not chunk:
                    reason = 'target_file_ended'
                    break
                transferred += len(chunk)
            success = transferred > 0
        elif direction == 'tx':
            # The approved receiver must support chunked POST and acknowledge
            # the consumed body. This lets slow links finish a smaller test.
            headers.update({'Content-Type': 'application/octet-stream', 'Transfer-Encoding': 'chunked'})
            connection.putrequest('POST', path, skip_accept_encoding=True)
            for key, value in headers.items():
                connection.putheader(key, value)
            set_timeout()
            connection.endheaders()
            while transferred < payload_cap and time.monotonic() < deadline - 2:
                set_timeout()
                chunk = os.urandom(min(65536, payload_cap - transferred))
                connection.send(f'{len(chunk):x}\r\n'.encode() + chunk + b'\r\n')
                transferred += len(chunk)
            set_timeout()
            connection.send(b'0\r\n\r\n')
            set_timeout()
            response = connection.getresponse()
            # An upload counts only if the receiving endpoint acknowledges it.
            success = transferred > 0 and 200 <= response.status < 300
            if not success:
                reason = 'upload_not_acknowledged'
        else:
            raise ValueError('invalid_direction')
        if success and transferred == payload_cap:
            reason = 'byte_cap'
        elif success and reason == 'failed':
            reason = 'time_cap'
    except (TimeoutError, socket.timeout):
        # Received bytes are real, but a timed-out unacknowledged upload isn't.
        success = direction == 'rx' and transferred > 0
        reason = 'time_cap' if success else 'timeout_before_ack'
    except (OSError, ValueError, http.client.HTTPException):
        reason = 'target_error'
    finally:
        connection.close()
    elapsed = max(.001, time.monotonic() - began)
    return {'mbps': round(transferred * 8 / elapsed / 1e6, 2) if success else None,
            'seconds': round(elapsed, 3), 'payload_bytes': transferred,
            'short': success and elapsed < MIN_DURATION, 'reason': reason}


def approved_targets(config):
    targets = config.get('targets', [])
    if not config.get('speed_enabled'):
        return []
    seen = set()
    for target in targets:
        if target['operator'] not in ('ct', 'cu', 'cm') or target['operator'] in seen:
            raise ValueError('one_target_per_operator_required')
        seen.add(target['operator'])
        if target.get('automation_allowed') is not True or not target.get('permission_source'):
            raise ValueError('measurement_permission_required')
        target_url(target['download_url'])
        target_url(target['upload_url'])
    return targets


def summarize_samples(samples, exhausted=False):
    """Publish a median only after three valid samples in each direction."""
    rx = [s['rx']['mbps'] for s in samples if s.get('rx', {}).get('mbps') is not None]
    tx = [s['tx']['mbps'] for s in samples if s.get('tx', {}).get('mbps') is not None]
    complete = len(rx) >= 3 and len(tx) >= 3
    short = any(v['short'] for s in samples for v in s.values())
    status = 'budget_exhausted' if exhausted else 'failed' if not complete else 'short_sample' if short else 'ok'
    return dict(status=status, rx_samples=len(rx), tx_samples=len(tx),
                vps_rx_mbps=statistics.median(rx) if complete and not exhausted else None,
                vps_tx_mbps=statistics.median(tx) if complete and not exhausted else None)


def run(config, period):
    targets = approved_targets(config)
    if not targets:
        logging.info('speed_skipped awaiting_public_test_targets')
        return
    # Claim each scheduled slot first. A crash won't restart the slot repeatedly.
    day = dt.datetime.now(SHANGHAI).strftime('%Y-%m-%d')
    slot = STATE / f'last-{period}.json'
    if period != 'manual' and slot.exists() and json.loads(slot.read_text()).get('day') == day:
        logging.info('speed_skipped already_ran')
        return
    atomic_json(slot, {'day': day})
    outbox = STATE / 'outbox'
    outbox.mkdir(mode=0o700, exist_ok=True)
    for target in targets:
        samples = []
        allocated = 0
        exhausted = False
        for _ in range(3):
            sample = {}
            for direction, key in [('rx', 'download_url'), ('tx', 'upload_url')]:
                if not reserve(STATE / 'budget.json', config['monthly_budget_bytes']):
                    exhausted = True
                    break
                allocated += RESERVATION
                sample[direction] = measure(target[key], direction)
                time.sleep(1)
            if sample:
                samples.append(sample)
            if exhausted:
                break
            time.sleep(3)
        summary = summarize_samples(samples, exhausted)
        result = dict(id=uuid.uuid4().hex, operator=target['operator'], city=target['city'], target=target['name'],
                      period=period, measured_at=int(time.time()), **summary,
                      duration_seconds=round(sum(v['seconds'] for s in samples for v in s.values()), 3),
                      wire_bytes=allocated, samples=samples,
                      method='single_connection_https_median3',
                      note='IPv4 直连、单连接 HTTPS；每方向最多 100 MB / 12 秒，含连接耗时。每方向须有三次有效样本才显示中位数；不足三次记为未完成。数据仅供参考。')
        atomic_json(outbox / (result['id'] + '.json'), result)
        logging.info('speed_finished operator=%s status=%s rx_samples=%s tx_samples=%s',
                     target['operator'], summary['status'], summary['rx_samples'], summary['tx_samples'])
        if exhausted:
            break


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--period', choices=('day', 'peak', 'manual'), required=True)
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s')
    config = json.loads(CONFIG.read_text())
    try:
        with exclusive_run():
            run(config, args.period)
    except BlockingIOError:
        logging.info('speed_skipped another_run_active')


if __name__ == '__main__':
    main()
