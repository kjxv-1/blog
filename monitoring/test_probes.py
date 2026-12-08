import unittest
from probes import parse_ping


class PingTests(unittest.TestCase):
    def test_partial_loss_keeps_real_average_and_loss(self):
        output = '3 packets transmitted, 2 received, 33.3333% packet loss\nrtt min/avg/max/mdev = 31.200/35.500/39.800/4.300 ms'
        result = parse_ping(output, 0)
        self.assertEqual(result['rtt_ms'], 35.5)
        self.assertEqual(result['loss_percent'], 33.33)
        self.assertEqual(result['status'], 'ok')

    def test_no_replies_is_timeout_not_zero_latency(self):
        result = parse_ping('3 packets transmitted, 0 received, 100% packet loss', 1)
        self.assertIsNone(result['rtt_ms'])
        self.assertEqual(result['loss_percent'], 100)
        self.assertEqual(result['status'], 'timeout')

    def test_permission_failure_is_not_network_packet_loss(self):
        result = parse_ping('', 2)
        self.assertEqual(result['status'], 'error')
        self.assertIsNone(result['loss_percent'])

    def test_extra_transmissions_are_rejected_instead_of_becoming_a_three_packet_sample(self):
        output = '5 packets transmitted, 3 received, 40% packet loss\nrtt min/avg/max/mdev = 176.489/176.771/177.150/0.278 ms'
        result = parse_ping(output, 0)
        self.assertEqual(result['status'], 'error')
        self.assertIsNone(result['rtt_ms'])
        self.assertIsNone(result['loss_percent'])


if __name__ == '__main__':
    unittest.main()
