#!/usr/bin/env python3
"""
Static Security Audit for Smart Salon (app/, web/, backend/).
Safely inspects source code for secrets, unsafe PHP settings, CORS wildcards,
and missing server-side auth guards without modifying any project files.
"""

from __future__ import annotations

import json
import os
import re
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
REPORT_DIR = Path(__file__).resolve().parents[1] / "reports"
REPORT_DIR.mkdir(parents=True, exist_ok=True)

SECRET_PATTERNS = [
    ("Razorpay Live Key", re.compile(r"rzp_live_[A-Za-z0-9]{8,}")),
    ("Razorpay Test Key in Web", re.compile(r"rzp_test_[A-Za-z0-9]{8,}")),
    ("Private Key Header", re.compile(r"-----BEGIN (?:RSA |EC )?PRIVATE KEY-----")),
]


def scan() -> dict:
    start = time.time()
    findings: list[dict] = []

    # 1. Scan web/src for any embedded secrets or Razorpay keys
    web_src = ROOT / "web" / "src"
    for path in web_src.rglob("*"):
        if not path.is_file():
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        for label, pattern in SECRET_PATTERNS:
            if pattern.search(text):
                findings.append({
                    "id": f"SEC-STATIC-{len(findings) + 1:03d}",
                    "severity": "HIGH",
                    "area": "web",
                    "file": str(path.relative_to(ROOT)),
                    "finding": f"{label} found in browser source",
                })

    # 2. Scan backend/*.php for display_errors, wildcard CORS, and stateless endpoints
    backend_dir = ROOT / "backend"
    for path in sorted(backend_dir.glob("*.php")):
        text = path.read_text(encoding="utf-8", errors="ignore")
        rel = str(path.relative_to(ROOT))

        if "ini_set('display_errors', 1)" in text:
            findings.append({
                "id": f"SEC-STATIC-{len(findings) + 1:03d}",
                "severity": "MEDIUM",
                "area": "backend",
                "file": rel,
                "finding": "display_errors enabled in PHP script (dev-only setting).",
            })

        if "Access-Control-Allow-Origin: *" in text:
            findings.append({
                "id": f"SEC-STATIC-{len(findings) + 1:03d}",
                "severity": "LOW",
                "area": "backend",
                "file": rel,
                "finding": "Wildcard CORS header (Access-Control-Allow-Origin: *) present.",
            })

        if path.name in {
            "get_appointments.php",
            "update_appointment_status.php",
            "getprofile.php",
            "updateprofile.php",
            "customer_appointment.php",
            "deleteaccount.php",
        } and "$_SESSION" not in text and "Authorization" not in text:
            findings.append({
                "id": f"SEC-STATIC-{len(findings) + 1:03d}",
                "severity": "HIGH",
                "area": "backend",
                "file": rel,
                "finding": "Endpoint does not verify a server-side session or bearer token.",
            })

    # 3. Check app/ for client-side Razorpay key usage
    payment_swift = ROOT / "app" / "Smart Salon" / "Customer" / "Payment.swift"
    if payment_swift.exists():
        text = payment_swift.read_text(encoding="utf-8", errors="ignore")
        if "rzp_test_" in text:
            findings.append({
                "id": f"SEC-STATIC-{len(findings) + 1:03d}",
                "severity": "MEDIUM",
                "area": "app",
                "file": str(payment_swift.relative_to(ROOT)),
                "finding": "iOS app embeds client-side Razorpay test key without server-side signature verification.",
            })

    duration = round(time.time() - start, 3)
    report = {
        "scanner": "static_security_audit",
        "executed_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "duration_seconds": duration,
        "total_findings": len(findings),
        "findings": findings,
    }

    (REPORT_DIR / "static_security_report.json").write_text(
        json.dumps(report, indent=2), encoding="utf-8"
    )
    return report


if __name__ == "__main__":
    result = scan()
    print(f"Static security audit complete: {result['total_findings']} findings in {result['duration_seconds']}s")
