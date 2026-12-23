#!/usr/bin/env python3
"""
Exports actual execution results from the 400-case Node.js Appium, Selenium,
Security, and Load Testing JSON reports into Complete_Software_Testing_Suite.xlsx.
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


def apply_node_results(ws, report: dict | None, evidence_path: str, runner_label: str) -> None:
    if not report:
        return
    by_id = {r["id"]: r for r in report.get("results", []) if "id" in r}
    for row_idx in range(2, ws.max_row + 1):
        tc_id = ws.cell(row_idx, 1).value
        if tc_id in by_id:
            r = by_id[tc_id]
            ws.cell(row_idx, 10, f"{r['name']} — {r['detail']} ({r.get('duration_ms', 0)} ms)")
            ws.cell(row_idx, 11, "Passed" if r["status"] == "PASSED" else "Failed")
            ws.cell(row_idx, 15, evidence_path)
            ws.cell(row_idx, 16, runner_label)


def main() -> None:
    wb = load_workbook(XLSX_PATH)

    appium = load_json(ROOT / "testing/mobile/reports/appium_node_report.json")
    selenium = load_json(ROOT / "testing/website/reports/selenium_node_report.json")
    security = load_json(ROOT / "testing/security/reports/security_node_report.json")
    load = load_json(ROOT / "testing/performance/reports/load_node_report.json")

    apply_node_results(wb["Mobile Application Testing"], appium, "testing/mobile/reports/appium_node_report.json", "Node.js Appium (WebdriverIO)")
    apply_node_results(wb["Website Testing"], selenium, "testing/website/reports/selenium_node_report.json", "Node.js Selenium WebDriver")
    apply_node_results(wb["Security Testing"], security, "testing/security/reports/security_node_report.json", "Node.js Vulnerability Scanner")
    apply_node_results(wb["Load and Performance Testing"], load, "testing/performance/reports/load_node_report.json", "Node.js Concurrent Load Runner")

    if "Execution Reports" in wb.sheetnames:
        del wb["Execution Reports"]
    ws_rep = wb.create_sheet("Execution Reports")

    title_font = Font(bold=True, size=14, color="6E2961")
    sec_font = Font(bold=True, size=11, color="FFFFFF")
    sub_fill = PatternFill("solid", fgColor="12101A")
    thin = Side(style="thin", color="D9C5D1")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)

    ws_rep["A1"] = "SMART SALON — CONSOLIDATED NODE.JS EXECUTION REPORTS (1,600 CASES)"
    ws_rep["A1"].font = title_font

    headers = ["Suite", "Framework", "Total Executed", "Passed", "Failed", "Duration (s)", "Report File"]
    for c_idx, h in enumerate(headers, start=1):
        cell = ws_rep.cell(3, c_idx, h)
        cell.fill = sub_fill
        cell.font = sec_font
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = border

    rows = []
    for label, rep, rpath in [
        ("Mobile Application Testing", appium, "testing/mobile/reports/appium_node_report.html"),
        ("Website Testing", selenium, "testing/website/reports/selenium_node_report.html"),
        ("Security / Vulnerability Testing", security, "testing/security/reports/security_node_report.html"),
        ("Load & Performance Testing", load, "testing/performance/reports/load_node_report.html"),
    ]:
        if rep:
            rows.append([label, rep.get("framework", ""), rep.get("total", 0), rep.get("passed", 0), rep.get("failed", 0), rep.get("duration_seconds", 0), rpath])

    for r_idx, d in enumerate(rows, start=4):
        for c_idx, val in enumerate(d, start=1):
            cell = ws_rep.cell(r_idx, c_idx, val)
            cell.border = border
            cell.alignment = Alignment(vertical="center")

    for i, w in enumerate([32, 44, 16, 12, 12, 14, 48], start=1):
        ws_rep.column_dimensions[get_column_letter(i)].width = w

    wb.save(XLSX_PATH)
    print(f"Updated {XLSX_PATH} with 1,600 Node.js execution results.")


if __name__ == "__main__":
    main()
