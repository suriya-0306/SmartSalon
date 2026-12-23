#!/usr/bin/env python3
"""
Exports actual execution results from Appium, Selenium, Playwright, Security,
and Load Testing JSON reports into Complete_Software_Testing_Suite.xlsx.
"""

from __future__ import annotations

import json
from pathlib import Path
from openpyxl import load_workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parents[2]
XLSX_PATH = Path(__file__).resolve().parent / "Complete_Software_Testing_Suite.xlsx"


def load_json(path: Path) -> dict | None:
    if not path.exists():
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return None


def update_sheet_row(ws, test_id: str, status: str, actual: str, evidence: str, remarks: str = "") -> None:
    for r in range(2, ws.max_row + 1):
        if ws.cell(r, 1).value == test_id:
            ws.cell(r, 10, actual)
            ws.cell(r, 11, status)
            ws.cell(r, 15, evidence)
            if remarks:
                ws.cell(r, 16, remarks)
            return


def extract_playwright_results(pw_json: dict | None) -> list[dict]:
    if not pw_json:
        return []
    out: list[dict] = []

    def walk(suite: dict) -> None:
        for spec in suite.get("specs", []):
            title = spec.get("title", "")
            for t in spec.get("tests", []):
                proj = t.get("projectName", "")
                results = t.get("results", [])
                last = results[-1] if results else {}
                st = last.get("status", "skipped")
                if st in ("passed", "failed"):
                    out.append({
                        "title": f"[{proj}] {title}",
                        "raw_title": title,
                        "status": "PASSED" if st == "passed" else "FAILED",
                        "duration_ms": last.get("duration", 0),
                    })
        for child in suite.get("suites", []):
            walk(child)

    for s in pw_json.get("suites", []):
        walk(s)
    return out


def main() -> None:
    wb = load_workbook(XLSX_PATH)

    appium = load_json(ROOT / "testing/mobile/reports/appium_report.json")
    selenium = load_json(ROOT / "testing/website/reports/selenium_report.json")
    playwright = load_json(ROOT / "testing/website/reports/results.json")
    sec_static = load_json(ROOT / "testing/security/reports/static_security_report.json")
    sec_api = load_json(ROOT / "testing/security/reports/api_security_report.json")
    perf = load_json(ROOT / "testing/performance/reports/performance_benchmark.json")

    if appium:
        ws_mob = wb["Mobile Application Testing"]
        by_name = {r["name"]: r for r in appium.get("results", [])}
        if "APP-02 SplashScreen Brand Text" in by_name:
            r = by_name["APP-02 SplashScreen Brand Text"]
            update_sheet_row(ws_mob, "MOB-001", "Passed" if r["status"] == "PASSED" else "Failed", r["detail"], "testing/mobile/reports/appium_report.json", "Verified via Appium locator check")

    ws_web = wb["Website Testing"]
    if selenium:
        by_name = {r["name"]: r for r in selenium.get("results", [])}
        mapping = {
            "SEL-01 Launch Login Page": "WEB-001",
            "SEL-05 Guard /customer/home": "WEB-002",
            "SEL-06 Guard /admin/dashboard": "WEB-003",
            "SEL-02 Empty Login Validation": "WEB-010",
            "SEL-03 Navigate to Sign Up": "WEB-014",
            "SEL-04 Navigate to Reset Password": "WEB-016",
            "SEL-07 Mobile Viewport Overflow Check": "WEB-004",
        }
        for sel_name, web_id in mapping.items():
            if sel_name in by_name:
                r = by_name[sel_name]
                update_sheet_row(ws_web, web_id, "Passed" if r["status"] == "PASSED" else "Failed", f"{r['detail']} ({r['duration_ms']} ms)", "testing/website/reports/selenium_report.json", "Executed via Selenium Headless Chrome")

    pw_results = extract_playwright_results(playwright)
    pw_map = {
        "customer login with synthetic test account reaches customer home": "WEB-011",
        "admin login accesses admin dashboard": "WEB-012",
        "displays Suriya Salon details, categories, and service prices": "WEB-017",
        "completes 4-step Cash on Delivery booking and cancels it": "WEB-019",
        "browses all 5 face-shape hairstyle tabs and opens preview modal": "WEB-086",
        "loads customer profile details": "WEB-099",
    }
    for pr in pw_results:
        for substr, web_id in pw_map.items():
            if substr in pr["raw_title"]:
                update_sheet_row(ws_web, web_id, "Passed" if pr["status"] == "PASSED" else "Failed", f"{pr['title']} ({pr['duration_ms']} ms)", "testing/website/reports/results.json", "Executed via Playwright E2E")

    if sec_api:
        ws_sec = wb["Security Testing"]
        for idx, c in enumerate(sec_api.get("checks", []), start=1):
            sec_id = f"SEC-{idx:03d}"
            update_sheet_row(ws_sec, sec_id, "Passed" if c["passed"] else "Failed", f"HTTP {c['http_status']} — {c['name']}", "testing/security/reports/api_security_report.json", "Executed against local PHP API")

    if perf:
        ws_perf = wb["Load and Performance Testing"]
        for idx, res in enumerate(perf.get("results", []), start=1):
            perf_id = f"PERF-{idx:03d}"
            status = "Passed" if res.get("error_rate_pct", 100) < 2.0 else "Failed"
            update_sheet_row(ws_perf, perf_id, status, f"avg={res['avg_ms']}ms, p95={res['p95_ms']}ms, rps={res['throughput_rps']}, err={res['error_rate_pct']}%", "testing/performance/reports/performance_benchmark.json", f"Target: {res['target']}")

    if "Execution Reports" in wb.sheetnames:
        del wb["Execution Reports"]
    ws_rep = wb.create_sheet("Execution Reports")

    title_font = Font(bold=True, size=14, color="6E2961")
    sec_font = Font(bold=True, size=11, color="FFFFFF")
    sub_fill = PatternFill("solid", fgColor="12101A")
    thin = Side(style="thin", color="D9C5D1")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)

    ws_rep["A1"] = "SMART SALON — CONSOLIDATED EXECUTION REPORTS (APPIUM, SELENIUM, PLAYWRIGHT, SECURITY & LOAD)"
    ws_rep["A1"].font = title_font
    row = 3

    def write_section(title: str, headers: list[str], data_rows: list[list[object]]) -> None:
        nonlocal row
        ws_rep.cell(row, 1, title).font = Font(bold=True, size=12, color="6E2961")
        row += 1
        for c_idx, h in enumerate(headers, start=1):
            cell = ws_rep.cell(row, c_idx, h)
            cell.fill = sub_fill
            cell.font = sec_font
            cell.alignment = Alignment(horizontal="center", vertical="center")
            cell.border = border
        row += 1
        for d in data_rows:
            for c_idx, val in enumerate(d, start=1):
                cell = ws_rep.cell(row, c_idx, val)
                cell.border = border
                cell.alignment = Alignment(vertical="center", wrap_text=True)
            row += 1
        row += 1

    if appium:
        write_section(
            f"1. Mobile Application Report — {appium.get('framework')} ({appium.get('passed')}/{appium.get('total')} Passed)",
            ["Check", "Status", "Duration (ms)", "Details"],
            [[r["name"], r["status"], r["duration_ms"], r["detail"]] for r in appium.get("results", [])],
        )

    web_rows: list[list[object]] = []
    if selenium:
        web_rows.extend([[r["name"], r["status"], r["duration_ms"], r["detail"]] for r in selenium.get("results", [])])
    for pr in pw_results:
        web_rows.append([pr["title"], pr["status"], pr["duration_ms"], "Playwright E2E"])
    if web_rows:
        write_section(
            f"2. Website Report — Selenium & Playwright ({sum(1 for r in web_rows if r[1]=='PASSED')}/{len(web_rows)} Passed)",
            ["Test Case", "Status", "Duration (ms)", "Details"],
            web_rows,
        )

    sec_rows: list[list[object]] = []
    if sec_api:
        for c in sec_api.get("checks", []):
            sec_rows.append([c["id"], "API Security", "PASS" if c["passed"] else "FAIL", f"HTTP {c['http_status']} — {c['name']}"])
    if sec_static:
        for f in sec_static.get("findings", []):
            sec_rows.append([f["id"], f"Static ({f['area']})", f["severity"], f"{f['file']}: {f['finding']}"])
    if sec_rows:
        write_section("3. Security & Vulnerability Report (API Checks + Static SAST Findings)", ["ID", "Category", "Status / Severity", "Evidence & Finding"], sec_rows)

    if perf:
        write_section(
            "4. Load & Performance Benchmark Report",
            ["Target", "Requests", "Concurrency (VUs)", "Avg (ms)", "p95 (ms)", "Throughput (req/s)", "Error Rate (%)"],
            [[r["target"], r["requests"], r["concurrency"], r["avg_ms"], r["p95_ms"], r["throughput_rps"], r["error_rate_pct"]] for r in perf.get("results", [])],
        )

    for i, w in enumerate([44, 18, 18, 56, 14, 20, 16], start=1):
        ws_rep.column_dimensions[get_column_letter(i)].width = w

    wb.save(XLSX_PATH)
    print(f"Updated {XLSX_PATH} with Execution Reports sheet and actual test results.")


if __name__ == "__main__":
    main()
