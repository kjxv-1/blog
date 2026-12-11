import json
import io
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import benchmark


class BudgetTests(unittest.TestCase):
    def test_reservation_survives_restart_and_never_exceeds_stop_threshold(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'budget.json'
            self.assertTrue(benchmark.reserve(path, 1000, 400, '2026-12'))
            self.assertTrue(benchmark.reserve(path, 1000, 400, '2026-12'))
            self.assertFalse(benchmark.reserve(path, 1000, 101, '2026-12'))
            self.assertEqual(json.loads(path.read_text())['used_bytes'], 800)

    def test_month_rollover_uses_new_budget(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'budget.json'
            benchmark.reserve(path, 1000, 800, '2026-12')
            self.assertTrue(benchmark.reserve(path, 1000, 400, '2027-01'))
            self.assertEqual(json.loads(path.read_text()), {'month': '2027-01', 'used_bytes': 400})

    def test_corrupt_ledger_fails_closed_instead_of_resetting_budget(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'budget.json'
            path.write_text('broken')
            with self.assertRaises(ValueError):
                benchmark.reserve(path, 1000, 400, '2026-12')

    def test_disabled_targets_never_start_network_tests(self):
        with patch.object(benchmark, 'measure') as measure:
            benchmark.run({'speed_enabled': False}, 'day')
            measure.assert_not_called()

    def test_target_requires_permission_and_https(self):
        target = {'operator': 'ct', 'download_url': 'https://example.com/data', 'upload_url': 'https://example.com/upload'}
        with self.assertRaises(ValueError):
            benchmark.approved_targets({'speed_enabled': True, 'targets': [target]})
        target.update(automation_allowed=True, permission_source='operator approval')
        self.assertEqual(len(benchmark.approved_targets({'speed_enabled': True, 'targets': [target]})), 1)
        target['upload_url'] = 'http://example.com/upload'
        with self.assertRaises(ValueError):
            benchmark.approved_targets({'speed_enabled': True, 'targets': [target]})


class SummaryTests(unittest.TestCase):
    @staticmethod
    def samples(rx, tx, short=False):
        return [dict(rx=dict(mbps=r, short=short), tx=dict(mbps=t, short=short)) for r, t in zip(rx, tx)]

    def test_three_samples_use_the_median_instead_of_an_outlier_or_average(self):
        result = benchmark.summarize_samples(self.samples([10, 900, 12], [50, 52, 1]))
        self.assertEqual(result['vps_rx_mbps'], 12)
        self.assertEqual(result['vps_tx_mbps'], 50)
        self.assertEqual(result['status'], 'ok')

    def test_missing_one_direction_sample_does_not_publish_a_two_sample_median(self):
        result = benchmark.summarize_samples(self.samples([10, None, 12], [50, 52, 49]))
        self.assertEqual((result['rx_samples'], result['tx_samples']), (2, 3))
        self.assertEqual(result['status'], 'failed')
        self.assertIsNone(result['vps_rx_mbps'])
        self.assertIsNone(result['vps_tx_mbps'])

    def test_three_short_measurements_are_labeled_and_budget_stop_has_no_partial_speed(self):
        samples = self.samples([10, 11, 12], [50, 51, 52], short=True)
        self.assertEqual(benchmark.summarize_samples(samples)['status'], 'short_sample')
        result = benchmark.summarize_samples(samples, exhausted=True)
        self.assertEqual(result['status'], 'budget_exhausted')
        self.assertIsNone(result['vps_rx_mbps'])
        self.assertIsNone(result['vps_tx_mbps'])


class MeasurementTests(unittest.TestCase):
    class Socket:
        def settimeout(self, timeout):
            pass

    class Connection:
        status = 200

        def __init__(self, *args, **kwargs):
            self.sock = MeasurementTests.Socket()
            self.sent = []
            self.body = io.BytesIO(b'x' * 5000)

        def connect(self):
            pass

        def close(self):
            pass

        def request(self, *args, **kwargs):
            pass

        def putrequest(self, *args, **kwargs):
            pass

        def putheader(self, *args, **kwargs):
            pass

        def endheaders(self):
            pass

        def getresponse(self):
            return self

        def getheader(self, *args):
            return 'identity'

        def read1(self, size):
            return self.body.read(size)

        def send(self, value):
            self.sent.append(value)

    def test_download_stops_at_byte_cap_even_if_server_ignores_range(self):
        with patch.object(benchmark, 'IPv4HTTPSConnection', self.Connection):
            result = benchmark.measure('https://approved.example/file', 'rx', payload_cap=1000)
        self.assertEqual(result['payload_bytes'], 1000)
        self.assertGreater(result['mbps'], 0)
        self.assertEqual(result['reason'], 'byte_cap')
        self.assertTrue(result['short'])

    def test_unacknowledged_upload_is_not_reported_as_success(self):
        connection = self.Connection()
        connection.status = 503
        with patch.object(benchmark, 'IPv4HTTPSConnection', return_value=connection):
            result = benchmark.measure('https://approved.example/upload', 'tx', payload_cap=1000)
        self.assertEqual(result['payload_bytes'], 1000)
        self.assertIsNone(result['mbps'])
        self.assertEqual(connection.sent[-1], b'0\r\n\r\n')

    def test_redirect_does_not_silently_switch_measurement_target(self):
        connection = self.Connection()
        connection.status = 302
        with patch.object(benchmark, 'IPv4HTTPSConnection', return_value=connection):
            result = benchmark.measure('https://approved.example/file', 'rx', payload_cap=1000)
        self.assertEqual(result['payload_bytes'], 0)
        self.assertIsNone(result['mbps'])


if __name__ == '__main__':
    unittest.main()
