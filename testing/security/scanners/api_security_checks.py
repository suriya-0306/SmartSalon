#!/usr/bin/env python3
"""
Safe, non-destructive API security checks for local/staging Smart Salon PHP API.
Only tests method enforcement, signature verification rejection, and safe input handling.
Never modifies production data or attacks external hosts.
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


def run_checks() -> dict:
    start = time.time()
    checks: list[dict] = []

    # 1. Method enforcement on login.php (GET should return 405)
    status, _ = request("GET", "login.php")
    checks.append({
        "id": "API-SEC-01",
        "name": "login.php rejects GET requests",
        "passed": status == 405,
        "http_status": status,
    })

    # 2. Method enforcement on create_razorpay_order.php (GET should return 405)
    status, _ = request("GET", "create_razorpay_order.php")
    checks.append({
        "id": "API-SEC-02",
        "name": "create_razorpay_order.php rejects GET requests",
        "passed": status == 405,
        "http_status": status,
    })

    # 3. Invalid signature rejected on razorpay_webhook.php (400 or 503 if unconfigured)
    status, _ = request("POST", "razorpay_webhook.php", b"{}", "application/json")
    checks.append({
        "id": "API-SEC-03",
        "name": "razorpay_webhook.php rejects missing signature",
        "passed": status in (400, 503),
        "http_status": status,
    })

    # 4. SQLi probe in login.php email does not return status=true or 500
    payload = urllib.parse.urlencode({
        "email": "' OR '1'='1",
        "password": "invalid",
        "role": "customer",
    }).encode()
    status, body = request("POST", "login.php", payload, "application/x-www-form-urlencoded")
    parsed = json.loads(body) if body.strip().startswith("{") else {}
    checks.append({
        "id": "API-SEC-04",
        "name": "login.php prepared statement rejects SQLi payload",
        "passed": status in (200, 400) and parsed.get("status") is False,
        "http_status": status,
    })

    # 5. Path traversal / invalid email rejected on getprofile.php
    status, body = request("GET", "getprofile.php?email=../../etc/passwd")
    parsed = json.loads(body) if body.strip().startswith("{") else {}
    checks.append({
        "id": "API-SEC-05",
        "name": "getprofile.php validates email format",
        "passed": status in (200, 400) and parsed.get("status") is False,
        "http_status": status,
    })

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
    (REPORT_DIR / "api_security_report.json").write_text(
        json.dumps(report, indent=2), encoding="utf-8"
    )
    return report


if __name__ == "__main__":
    res = run_checks()
    print(f"API security checks: {res['passed']}/{res['total']} passed in {res['duration_seconds']}s")
