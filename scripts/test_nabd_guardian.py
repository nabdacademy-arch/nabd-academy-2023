"""Offline regression tests: no network or production writes."""
import unittest
from http.client import IncompleteRead
from unittest.mock import patch
import urllib.error
import nabd_guardian as guardian


class GuardianTests(unittest.TestCase):
    @patch.object(guardian, "request_status", return_value=b"[]")
    def test_empty_public_courses_is_healthy(self, request):
        self.assertTrue(guardian.check("database", "https://example.invalid", {}, True))
        self.assertEqual(request.call_count, 1)

    @patch.object(guardian.time, "sleep")
    @patch.object(guardian, "request_status", return_value=b'{"error":"invalid"}')
    def test_wrong_json_shape_fails(self, request, sleep):
        self.assertFalse(guardian.check("database", "https://example.invalid", {}, True))
        self.assertEqual(request.call_count, 2)
        sleep.assert_called_once_with(2)

    @patch.object(guardian.time, "sleep")
    @patch.object(guardian, "request_status", side_effect=[TimeoutError(), b"[]"])
    def test_transient_failure_recovers(self, request, sleep):
        self.assertTrue(guardian.check("database", "https://example.invalid", {}, True))
        self.assertEqual(request.call_count, 2)

    @patch.object(guardian.time, "sleep")
    @patch.object(guardian.urllib.request, "urlopen")
    def test_interrupted_body_read_retries_once(self, urlopen, sleep):
        response = urlopen.return_value.__enter__.return_value
        response.status = 200
        for second_read, expected in [(b"[]", True), (IncompleteRead(b"["), False)]:
            with self.subTest(expected=expected):
                response.read.side_effect = [IncompleteRead(b"["), second_read]
                urlopen.reset_mock()
                sleep.reset_mock()
                self.assertEqual(guardian.check("database", "https://example.invalid", {}, True), expected)
                self.assertEqual(urlopen.call_count, 2)
                sleep.assert_called_once_with(2)

    @patch.object(guardian.time, "sleep")
    @patch.object(guardian, "request_status")
    def test_blank_site_response_is_retried(self, request, sleep):
        for second_body, healthy in [(b"<!doctype html>", True), (b"", False)]:
            with self.subTest(healthy=healthy):
                request.reset_mock()
                sleep.reset_mock()
                request.side_effect = [b" \r\n", second_body]
                self.assertEqual(guardian.check("site", "https://example.invalid", {}), healthy)
                self.assertEqual(request.call_count, 2)
                sleep.assert_called_once_with(2)

    @patch.object(guardian.time, "sleep")
    @patch.object(guardian, "request_status", side_effect=urllib.error.URLError("offline"))
    def test_persistent_failure_is_bounded(self, request, sleep):
        self.assertFalse(guardian.check("site", "https://example.invalid", {}))
        self.assertEqual(request.call_count, 2)


if __name__ == "__main__":
    unittest.main()
