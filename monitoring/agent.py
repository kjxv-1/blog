#!/usr/bin/env python3
"""Read-only Linux metrics collector. No remote command or inbound listener."""
import argparse
import datetime as dt
import json
import logging
import os
import platform
from pathlib import Path
import shutil
import time
import urllib.error
import urllib.request

STATE = Path(os.environ.get('STATE_DIRECTORY', '/var/lib/kjxv-monitor'))
CONFIG = Path('/etc/kjxv-monitor/config.json')


def atomic_json(path, data):
    temporary = path.with_suffix('.tmp')
    with temporary.open('w', encoding='utf-8') as file:
        json.dump(data, file, ensure_ascii=False)
        file.flush()
        os.fsync(file.fileno())
    os.chmod(temporary, 0o600)
    temporary.replace(path)


def network_bytes():
    rx = tx = 0
    for line in Path('/proc/net/dev').read_text().splitlines()[2:]:
        name, values = line.split(':', 1)
        name = name.strip()
        # Count real uplinks, not loopback/tunnel/container copies of the same data.
        if name.startswith(('lo', 'docker', 'veth', 'br-', 'virbr', 'tun', 'tap', 'wg', 'tailscale', 'sit', 'ip6', 'vti')):
            continue
        fields = values.split()
        rx += int(fields[0])
        tx += int(fields[8])
    return rx, tx


def cpu_times():
    fields = [int(value) for value in Path('/proc/stat').read_text().splitlines()[0].split()[1:9]]
    return sum(fields), fields[3] + fields[4]


def traffic_counters(rx, tx):
    month = dt.datetime.now(dt.timezone(dt.timedelta(hours=8))).strftime('%Y-%m')
    path = STATE / 'traffic.json'
    try:
        data = json.loads(path.read_text())
    except (FileNotFoundError, ValueError):
        data = {'month': month, 'rx': 0, 'tx': 0, 'last_rx': rx, 'last_tx': tx, 'since': int(time.time())}
    if data['month'] != month:
        data.update(month=month, rx=0, tx=0, since=int(time.time()))
    data['rx'] += rx - data['last_rx'] if rx >= data['last_rx'] else rx
    data['tx'] += tx - data['last_tx'] if tx >= data['last_tx'] else tx
    data.update(last_rx=rx, last_tx=tx)
    atomic_json(path, data)
    return data


def connection_count(protocol):
    count = 0
    for suffix in ('', '6'):
        try:
            count += max(0, len(Path('/proc/net/' + protocol + suffix).read_text().splitlines()) - 1)
        except FileNotFoundError:
            pass
    return count


def operating_system():
    values = dict(line.split('=', 1) for line in Path('/etc/os-release').read_text().splitlines() if '=' in line)
    return values.get('PRETTY_NAME', 'Linux').strip('"')


def read_budget(config):
    month = dt.datetime.now(dt.timezone(dt.timedelta(hours=8))).strftime('%Y-%m')
    try:
        budget = json.loads((STATE / 'budget.json').read_text())
    except (FileNotFoundError, ValueError):
        budget = {'month': month, 'used_bytes': 0}
    if budget.get('month') != month:
        budget = {'month': month, 'used_bytes': 0}
    budget['speed_enabled'] = bool(config.get('speed_enabled', False))
    budget['status'] = budget.get('status') or config.get('speed_status', 'awaiting_public_test_targets')
    if budget['status'] == 'budget_exhausted' or budget.get('used_bytes', 0) >= config['monthly_budget_bytes'] * .9:
        budget['speed_enabled'] = False
        budget['status'] = 'budget_exhausted'
    return budget


def collect(previous, previous_network, previous_at):
    current = cpu_times()
    total = current[0] - previous[0]
    idle = current[1] - previous[1]
    cpu = max(0., min(100., 100. * (total - idle) / total)) if total > 0 else 0.
    memory = {}
    for line in Path('/proc/meminfo').read_text().splitlines():
        key, value = line.split(':', 1)
        memory[key] = int(value.strip().split()[0]) * 1024
    disk = shutil.disk_usage('/')
    network = network_bytes()
    traffic = traffic_counters(*network)
    now = time.monotonic()
    elapsed = max(.01, now - previous_at)
    info = Path('/proc/cpuinfo').read_text()
    model = next((line.split(':', 1)[1].strip() for line in info.splitlines() if line.startswith('model name')), 'CPU')
    return ({
        'cpu_percent': round(cpu, 2),
        'memory_total_bytes': memory['MemTotal'],
        'memory_used_bytes': memory['MemTotal'] - memory.get('MemAvailable', memory.get('MemFree', 0)),
        'disk_total_bytes': disk.total, 'disk_used_bytes': disk.used,
        'uptime_seconds': float(Path('/proc/uptime').read_text().split()[0]),
        'rx_bps': max(0, network[0] - previous_network[0]) / elapsed,
        'tx_bps': max(0, network[1] - previous_network[1]) / elapsed,
        'cpu_cores': os.cpu_count() or 1, 'cpu_model': model,
        'load1': os.getloadavg()[0], 'load5': os.getloadavg()[1], 'load15': os.getloadavg()[2],
        'swap_total_bytes': memory.get('SwapTotal', 0),
        'swap_used_bytes': memory.get('SwapTotal', 0) - memory.get('SwapFree', 0),
        'network_rx_total_bytes': network[0], 'network_tx_total_bytes': network[1],
        'month_rx_bytes': traffic['rx'], 'month_tx_bytes': traffic['tx'], 'traffic_since': traffic['since'],
        'tcp_connections': connection_count('tcp'), 'udp_connections': connection_count('udp'),
        'processes': len([path for path in Path('/proc').iterdir() if path.name.isdigit()]),
        'arch': platform.machine(), 'kernel': platform.release(),
        'os': operating_system(),
    }, current, network, now)


def report(config, payload):
    data = json.dumps(payload, ensure_ascii=False).encode()
    request = urllib.request.Request(
        config['api_url'].rstrip('/') + '/api/ingest/' + config['node_id'],
        data=data, method='POST',
        headers={'Authorization': 'Bearer ' + config['token'], 'Content-Type': 'application/json', 'User-Agent': 'kjxv-monitor/1.0'},
    )
    with urllib.request.urlopen(request, timeout=20) as response:
        result = json.load(response)
    if result.get('ok') is not True:
        raise RuntimeError('report_rejected')


def read_probes():
    try:
        result = json.loads((STATE / 'probes.json').read_text())
        return result if isinstance(result, dict) else {}
    except (FileNotFoundError, ValueError):
        return {}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--once', action='store_true')
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s')
    config = json.loads(CONFIG.read_text())
    STATE.mkdir(parents=True, exist_ok=True)
    previous = cpu_times()
    previous_network = network_bytes()
    previous_at = time.monotonic()
    time.sleep(2)
    while True:
        started = time.monotonic()
        metrics, previous, previous_network, previous_at = collect(previous, previous_network, previous_at)
        pending = sorted((STATE / 'outbox').glob('*.json')) if (STATE / 'outbox').exists() else []
        included = pending[:8]
        try:
            benchmarks = [json.loads(path.read_text()) for path in included]
            report(config, {'metrics': metrics, 'probes': read_probes(), 'budget': read_budget(config), 'benchmarks': benchmarks})
            for path in included:
                path.unlink(missing_ok=True)
            logging.info('report_ok node=%s', config['node_id'])
        except Exception as error:
            # Never log request headers, credentials, config, or an entire remote response.
            logging.warning('report_failed type=%s', type(error).__name__)
        if args.once:
            break
        time.sleep(max(1, 60 - (time.monotonic() - started)))


if __name__ == '__main__':
    main()
