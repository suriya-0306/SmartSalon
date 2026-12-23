#!/usr/bin/env python3
"""
Safe, non-destructive API security checks for local/staging Smart Salon PHP API.
Covers method enforcement, SQLi resistance, email/input validation, and signature rejection
across all 16 PHP endpoints. Never modifies production data or attacks external hosts.
"""

from __future__ import annotations

import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

API_BASE_URL = os.environ.get("API_BASE_URL", "http://localhost/smartsalon_api").rstrip("/")
REPORT_DIR = Path(__file__).resolve().parents[1] / "reports"
REPORT_DIR.mkdir(parents=True, exist_ok=True)


def request(method: str, path: str, body: bytes | None = None, content_type: str | None = None) -> tuple[int, str]:
    headers = {}
    if content_type:
        headers["Content-Type"] = content_type
    req = urllib.request.Request(f"{API_BASE_URL}/{path.lstrip('/')}", data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=8) as resp:
            return resp.status, resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as err:
        return err.code, err.read().decode("utf-8", errors="replace")


def parse_json(body: str) -> dict:
    try:
        val = json.loads(body)
        return val if isinstance(val, dict) else {}
    except Exception:
        return {}


def run_checks() -> dict:
    start = time.time()
    checks: list[dict] = []

    def rec(cid: str, name: str, passed: bool, status: int) -> None:
        checks.append({"id": cid, "name": name, "passed": passed, "http_status": status})

    # Method enforcement checks (GET on POST-only endpoints)
    post_only = [
        ("API-SEC-01", "login.php", (405,)),
        ("API-SEC-02", "signup.php", (405,)),
        ("API-SEC-03", "resetpassword.php", (405,)),
        ("API-SEC-04", "newpassword.php", (405,)),
        ("API-SEC-05", "post_appointments.php", (200, 405)),
        ("API-SEC-06", "deleteaccount.php", (405,)),
        ("API-SEC-07", "create_razorpay_order.php", (405,)),
        ("API-SEC-08", "verify_razorpay_payment.php", (405,)),
        ("API-SEC-09", "record_razorpay_failure.php", (405,)),
        ("API-SEC-10", "razorpay_webhook.php", (405,)),
    ]
    for cid, ep, ok_codes in post_only:
        st, body = request("GET", ep)
        parsed = parse_json(body)
        passed = st in ok_codes and (st == 405 or parsed.get("status") is False)
        rec(cid, f"{ep} rejects GET requests", passed, st)

    # POST on GET-only endpoint
    st, body = request("POST", "get_appointments.php", b"")
    rec("API-SEC-11", "get_appointments.php rejects POST requests", parse_json(body).get("status") is False, st)

    # SQLi resistance checks (safe read/validation paths)
    sqli = urllib.parse.urlencode({"email": "' OR '1'='1", "password": "x", "role": "customer"}).encode()
    st, body = request("POST", "login.php", sqli, "application/x-www-form-urlencoded")
    rec("API-SEC-12", "login.php prepared statement rejects SQLi payload", st in (200, 400) and parse_json(body).get("status") is False, st)

    st, body = request("GET", "getprofile.php?email=' OR '1'='1")
    rec("API-SEC-13", "getprofile.php rejects SQLi/invalid email", st in (200, 400) and parse_json(body).get("status") is False, st)

    st, body = request("GET", "getprofile.php?email=../../etc/passwd")
    rec("API-SEC-14", "getprofile.php rejects path traversal string", st in (200, 400) and parse_json(body).get("status") is False, st)

    st, body = request("GET", "customer_appointment.php?email=")
    rec("API-SEC-15", "customer_appointment.php rejects empty email", st in (200, 400) and parse_json(body).get("status") is False, st)

    # Empty / invalid input validation checks
    for cid, ep, payload in [
        ("API-SEC-16", "signup.php", b""),
        ("API-SEC-17", "resetpassword.php", b"email=not-an-email"),
        ("API-SEC-18", "newpassword.php", b"email=test@example.com&otp=123&new_password=weak"),
        ("API-SEC-19", "updateprofile.php", b"email=not-an-email"),
        ("API-SEC-20", "cancel_appointment.php", b"email="),
        ("API-SEC-21", "update_appointment_status.php", b"id=&status="),
        ("API-SEC-22", "deleteaccount.php", b"email=invalid"),
    ]:
        st, body = request("POST", ep, payload, "application/x-www-form-urlencoded")
        rec(cid, f"{ep} rejects invalid/empty input", st in (200, 400) and parse_json(body).get("status") is False, st)

    # Razorpay signature & webhook protection
    st, body = request("POST", "razorpay_webhook.php", b"{}", "application/json")
    rec("API-SEC-23", "razorpay_webhook.php rejects missing X-Razorpay-Signature", st in (400, 503), st)

    st, body = request("POST", "verify_razorpay_payment.php", b'{"razorpay_order_id":"order_fake","razorpay_payment_id":"pay_fake","razorpay_signature":"bad","user_email":"qa@example.com"}', "application/json")
    rec("API-SEC-24", "verify_razorpay_payment.php rejects unverified/forged payload", st in (400, 404, 503) and parse_json(body).get("status") is False, st)

    passed = sum(1 for c in checks if c["passed"])
    report = {
        "scanner": "api_security_checks",
        "target": API_BASE_URL,
        "executed_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "duration_seconds": round(time.time() - start, 3),
        "total": len(checks),
        "passed": passed,
        "failed": len(checks) - passed,
        "checks": checks,
    }
    (REPORT_DIR / "api_security_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    return report


if __name__ == "__main__":
    res = run_checks()
    print(f"API security checks: {res['passed']}/{res['total']} passed in {res['duration_seconds']}s")
