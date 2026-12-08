#!/usr/bin/env python3
"""Twelve small ICMP packets per round; never performs a throughput test."""
import concurrent.futures
import ipaddress
import json
import logging
import os
from pathlib import Path
import re
import subprocess
import time

from agent import atomic_json

STATE = Path(os.environ.get('STATE_DIRECTORY', '/var/lib/kjxv-monitor'))
TARGETS = {
    'ct': {'host': '202.96.209.133', 'city': '上海', 'name': '电信公共测试点'},
    'cu': {'host': '202.106.50.1', 'city': '北京', 'name': '联通公共测试点'},
    'cm': {'host': '211.136.112.200', 'city': '上海', 'name': '移动公共测试点'},
    'bd': {'host': '1.1.1.1', 'city': 'Anycast 就近节点', 'name': 'Cloudflare'},
}


def parse_ping(output, returncode):
    counts = re.search(r'(\d+) packets transmitted,\s*(\d+) (?:packets )?received', output)
    timing = re.search(r'(?:rtt|round-trip)[^=]*=\s*([\d.]+)/([\d.]+)/([\d.]+)/([\d.]+)', output)
    if not counts:
        return {'status': 'error', 'rtt_ms': None, 'loss_percent': None, 'sent': 0, 'received': 0}
    sent, received = map(int, counts.groups())
    if returncode not in (0, 1) or not 1 <= sent <= 3 or received > sent or (received and not timing):
        return {'status': 'error', 'rtt_ms': None, 'loss_percent': None, 'sent': sent, 'received': received}
    return {'status': 'ok' if received else 'timeout',
            'rtt_ms': float(timing.group(2)) if received else None,
            'loss_percent': round(100 * (sent - received) / sent, 2),
            'sent': sent, 'received': received}


def probe(item):
    key, target = item
    # Fixed IPv4 literals only; never execute a hostname/config as shell input.
    if not ipaddress.ip_address(target['host']).is_global:
        raise ValueError('target_not_public')
    try:
        process = subprocess.run(
            # Do not combine -c with -w: some iputils versions keep sending
            # until three replies arrive when a deadline is supplied.
            # subprocess timeout bounds execution while -c bounds packet count.
            ['/usr/bin/ping', '-n', '-4', '-c', '3', '-i', '0.2', '-W', '2', '-s', '56', target['host']],
            capture_output=True, text=True, timeout=6,
            env={**os.environ, 'LC_ALL': 'C'}, check=False,
        )
        result = parse_ping(process.stdout, process.returncode)
    except (OSError, subprocess.TimeoutExpired):
        result = parse_ping('', 2)
    return key, {**target, **result, 'method': 'icmp_ipv4', 'measured_at': int(time.time())}


def main():
    logging.basicConfig(level=logging.INFO, format='%(asctime)s %(message)s')
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        readings = dict(pool.map(probe, TARGETS.items()))
    STATE.mkdir(parents=True, exist_ok=True)
    atomic_json(STATE / 'probes.json', readings)
    logging.info('probe_round_finished statuses=%s', ','.join(key + ':' + value['status'] for key, value in readings.items()))


if __name__ == '__main__':
    main()
