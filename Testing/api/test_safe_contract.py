"""Read-only negative contract checks for a dedicated Smart Salon staging API.

No test creates, updates, cancels, or deletes records. Set
SMARTSALON_API_BASE_URL to the API directory URL to enable the checks.
"""
import json
import os
import unittest
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin
from urllib.request import Request, urlopen


configured_base_url = os.environ.get("SMARTSALON_API_BASE_URL", "").strip().rstrip("/")
BASE_URL = configured_base_url + "/" if configured_base_url else ""


class SafeAPIContractTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if not BASE_URL:
            raise unittest.SkipTest("Set SMARTSALON_API_BASE_URL to an authorized staging API.")

    def get_json(self, endpoint):
        request = Request(urljoin(BASE_URL, endpoint), method="GET", headers={"Accept": "application/json"})
        try:
            with urlopen(request, timeout=10) as response:
                status = response.status
                body = response.read(1024 * 1024)
        except HTTPError as error:
            status = error.code
            body = error.read(1024 * 1024)
        except URLError as error:
            self.fail(f"Staging API could not be reached: {error.reason}")
        try:
            payload = json.loads(body.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as error:
            self.fail(f"{endpoint} did not return JSON: {error}")
        return status, payload

    def assert_rejected(self, endpoint):
        status, payload = self.get_json(endpoint)
        self.assertTrue(200 <= status < 300 or 400 <= status < 500,
                        f"Expected a success-with-error-payload or client rejection from {endpoint}, got {status}")
        self.assertIsInstance(payload, dict, f"Expected a JSON object from {endpoint}")
        self.assertIs(payload.get("status"), False, f"Missing-field or wrong-method request unexpectedly succeeded at {endpoint}")

    def test_customer_appointments_requires_email(self):
        self.assert_rejected("customer_appointment.php")

    def test_cancel_requires_appointment_fields(self):
        self.assert_rejected("cancel_appointment.php")

    def test_admin_status_update_requires_id_and_status(self):
        self.assert_rejected("update_appointment_status.php")

    def test_appointment_create_rejects_get_without_fields(self):
        self.assert_rejected("post_appointments.php")

    def test_password_reset_route_rejects_get(self):
        self.assert_rejected("resetpassword.php")

    def test_password_update_route_rejects_get(self):
        self.assert_rejected("newpassword.php")


if __name__ == "__main__":
    unittest.main(verbosity=2)
