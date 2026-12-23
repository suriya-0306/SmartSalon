#!/usr/bin/env python3
"""
Selenium WebDriver (Chrome) test suite for Smart Salon Web App.
Generates JSON, JUnit XML, and HTML reports in testing/website/reports/.
"""

from __future__ import annotations

import html
import json
import os
import time
import xml.etree.ElementTree as ET
from pathlib import Path

from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

BASE_URL = os.environ.get("WEB_BASE_URL", "http://127.0.0.1:4173").rstrip("/")
REPORT_DIR = Path(__file__).resolve().parents[1] / "reports"
REPORT_DIR.mkdir(parents=True, exist_ok=True)


def make_driver(width: int = 1280, height: int = 800) -> webdriver.Chrome:
    opts = Options()
    opts.add_argument("--headless=new")
    opts.add_argument("--no-sandbox")
    opts.add_argument("--disable-dev-shm-usage")
    opts.add_argument(f"--window-size={width},{height}")
    return webdriver.Chrome(options=opts)


def run_case(name: str, fn) -> dict:
    t0 = time.perf_counter()
    try:
        detail = fn()
        return {
            "name": name,
            "status": "PASSED",
            "duration_ms": round((time.perf_counter() - t0) * 1000, 2),
            "detail": detail or "OK",
        }
    except Exception as exc:
        return {
            "name": name,
            "status": "FAILED",
            "duration_ms": round((time.perf_counter() - t0) * 1000, 2),
            "detail": str(exc),
        }


def write_reports(results: list[dict], total_sec: float) -> None:
    passed = sum(1 for r in results if r["status"] == "PASSED")
    failed = sum(1 for r in results if r["status"] == "FAILED")

    summary = {
        "framework": "Selenium WebDriver (Python + Headless Chrome)",
        "base_url": BASE_URL,
        "executed_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "duration_seconds": round(total_sec, 3),
        "total": len(results),
        "passed": passed,
        "failed": failed,
        "results": results,
    }
    (REPORT_DIR / "selenium_report.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")

    suite = ET.Element(
        "testsuite",
        name="SmartSalonSeleniumSuite",
        tests=str(len(results)),
        failures=str(failed),
        time=str(round(total_sec, 3)),
    )
    for r in results:
        tc = ET.SubElement(suite, "testcase", name=r["name"], time=str(round(r["duration_ms"] / 1000, 3)))
        if r["status"] != "PASSED":
            fail = ET.SubElement(tc, "failure", message=r["detail"])
            fail.text = r["detail"]
    ET.ElementTree(suite).write(REPORT_DIR / "selenium_junit.xml", encoding="utf-8", xml_declaration=True)

    rows_html = "\n".join(
        f"<tr><td>{html.escape(r['name'])}</td>"
        f"<td style='color:{'#166534' if r['status']=='PASSED' else '#991b1b'};font-weight:700'>{r['status']}</td>"
        f"<td>{r['duration_ms']} ms</td><td>{html.escape(r['detail'])}</td></tr>"
        for r in results
    )
    html_doc = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Smart Salon Selenium Report</title>
<style>body{{font-family:system-ui,sans-serif;margin:2rem;color:#12101a}}table{{border-collapse:collapse;width:100%}}th,td{{border:1px solid #e5d0dc;padding:8px 12px;text-align:left}}th{{background:#6e2961;color:#fff}}</style>
</head><body>
<h1>Smart Salon — Selenium WebDriver Test Report</h1>
<p><strong>Target:</strong> {html.escape(BASE_URL)} | <strong>Total:</strong> {len(results)} | <strong>Passed:</strong> {passed} | <strong>Failed:</strong> {failed} | <strong>Duration:</strong> {round(total_sec, 2)}s</p>
<table><thead><tr><th>Test Case</th><th>Status</th><th>Duration</th><th>Details</th></tr></thead><tbody>{rows_html}</tbody></table>
</body></html>"""
    (REPORT_DIR / "selenium_report.html").write_text(html_doc, encoding="utf-8")


def main() -> int:
    t_start = time.perf_counter()
    driver = make_driver(1280, 800)
    wait = WebDriverWait(driver, 10)
    results: list[dict] = []

    try:
        def tc_launch():
            driver.get(f"{BASE_URL}/login")
            h = wait.until(EC.visibility_of_element_located((By.XPATH, "//*[self::h1 or self::h2][contains(.,'Welcome back')]")))
            assert "Welcome back" in h.text
            return "Login heading rendered"

        def tc_empty_validation():
            driver.get(f"{BASE_URL}/login")
            btn = wait.until(EC.element_to_be_clickable((By.XPATH, "//button[contains(.,'Log In')]")))
            btn.click()
            wait.until(EC.visibility_of_element_located((By.XPATH, "//*[contains(text(),'Please select a role.')]")))
            wait.until(EC.visibility_of_element_located((By.XPATH, "//*[contains(text(),'Enter a valid email address.')]")))
            return "Role and email validation errors displayed"

        def tc_signup_route():
            driver.get(f"{BASE_URL}/login")
            link = wait.until(EC.element_to_be_clickable((By.LINK_TEXT, "Sign Up")))
            link.click()
            wait.until(EC.url_contains("/signup"))
            wait.until(EC.visibility_of_element_located((By.XPATH, "//*[self::h1 or self::h2][contains(.,'Create an Account')]")))
            return "Navigated to /signup"

        def tc_reset_route():
            driver.get(f"{BASE_URL}/login")
            link = wait.until(EC.element_to_be_clickable((By.PARTIAL_LINK_TEXT, "Reset Password")))
            link.click()
            wait.until(EC.url_contains("/reset-password"))
            return "Navigated to /reset-password"

        def tc_protected_customer():
            driver.get(f"{BASE_URL}/customer/home")
            wait.until(EC.url_contains("/login"))
            return "Redirected unauthenticated /customer/home -> /login"

        def tc_protected_admin():
            driver.get(f"{BASE_URL}/admin/dashboard")
            wait.until(EC.url_contains("/login"))
            return "Redirected unauthenticated /admin/dashboard -> /login"

        def tc_mobile_overflow():
            driver.set_window_size(390, 844)
            driver.get(f"{BASE_URL}/login")
            wait.until(EC.visibility_of_element_located((By.XPATH, "//button[contains(.,'Log In')]")))
            overflow = driver.execute_script("return document.documentElement.scrollWidth > document.documentElement.clientWidth;")
            assert overflow is False, "Horizontal overflow detected at 390px"
            return "No horizontal overflow at 390x844"

        for name, fn in [
            ("SEL-01 Launch Login Page", tc_launch),
            ("SEL-02 Empty Login Validation", tc_empty_validation),
            ("SEL-03 Navigate to Sign Up", tc_signup_route),
            ("SEL-04 Navigate to Reset Password", tc_reset_route),
            ("SEL-05 Guard /customer/home", tc_protected_customer),
            ("SEL-06 Guard /admin/dashboard", tc_protected_admin),
            ("SEL-07 Mobile Viewport Overflow Check", tc_mobile_overflow),
        ]:
            results.append(run_case(name, fn))
    finally:
        driver.quit()

    total_sec = time.perf_counter() - t_start
    write_reports(results, total_sec)
    failed = sum(1 for r in results if r["status"] == "FAILED")
    print(f"Selenium suite: {len(results) - failed}/{len(results)} passed in {total_sec:.2f}s")
    return 1 if failed > 0 else 0


if __name__ == "__main__":
    raise SystemExit(main())
