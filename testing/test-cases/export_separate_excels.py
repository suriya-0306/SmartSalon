#!/usr/bin/env python3
"""
Creates 4 separate standalone Excel report workbooks from Complete_Software_Testing_Suite.xlsx
and the latest JSON execution reports:
  1. Mobile_Application_Testing_Report.xlsx
  2. Website_Testing_Report.xlsx
  3. Security_Testing_Report.xlsx
  4. Load_and_Performance_Testing_Report.xlsx
"""

from __future__ import annotations

import json
from pathlib import Path
from openpyxl import Workbook, load_workbook
from openpyxl.formatting.rule import CellIsRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = Path(__file__).resolve().parents[2]
MASTER_XLSX = Path(__file__).resolve().parent / "Complete_Software_Testing_Suite.xlsx"
OUT_DIR = Path(__file__).resolve().parent / "reports"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def load_json(path: Path) -> dict | None:
    if not path.exists():
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return None


def create_category_workbook(
    source_ws,
    sheet_title: str,
    out_filename: str,
    report_title: str,
    report_headers: list[str],
    report_rows: list[list[object]],
) -> Path:
    wb = Workbook()
    wb.remove(wb.active)

    # 1. Summary sheet
    ws_sum = wb.create_sheet("Summary")
    ws_sum["A1"] = f"SMART SALON — {report_title.upper()} SUMMARY"
    ws_sum["A1"].font = Font(bold=True, size=14, color="6E2961")

    sum_headers = ["Category", "Total Cases", "Executed", "Passed", "Failed", "Blocked", "Not Executed", "Pass %", "Completion %"]
    sum_fill = PatternFill("solid", fgColor="12101A")
    for c, h in enumerate(sum_headers, start=1):
        cell = ws_sum.cell(3, c, h)
        cell.fill = sum_fill
        cell.font = Font(bold=True, color="FFFFFF")
        cell.alignment = Alignment(horizontal="center", vertical="center")

    s = f"'{sheet_title}'"
    max_r = source_ws.max_row
    ws_sum.cell(4, 1, sheet_title)
    ws_sum.cell(4, 2, f"=COUNTA({s}!A2:A{max_r})")
    ws_sum.cell(4, 3, f"=B4-G4")
    ws_sum.cell(4, 4, f'=COUNTIF({s}!K2:K{max_r},"Passed")')
    ws_sum.cell(4, 5, f'=COUNTIF({s}!K2:K{max_r},"Failed")')
    ws_sum.cell(4, 6, f'=COUNTIF({s}!K2:K{max_r},"Blocked")')
    ws_sum.cell(4, 7, f'=COUNTIF({s}!K2:K{max_r},"Not Executed")')
    ws_sum.cell(4, 8, "=IF(C4=0,0,D4/C4)").number_format = "0.0%"
    ws_sum.cell(4, 9, "=IF(B4=0,0,C4/B4)").number_format = "0.0%"

    for i, w in enumerate([30, 14, 12, 12, 12, 12, 14, 14, 15], start=1):
        ws_sum.column_dimensions[get_column_letter(i)].width = w

    # 2. Test Cases sheet (copied from master)
    ws_cases = wb.create_sheet(sheet_title)
    header_fill = PatternFill("solid", fgColor="6E2961")
    header_font = Font(bold=True, color="FFFFFF", size=11)
    thin = Side(style="thin", color="D9C5D1")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)

    for r in range(1, max_r + 1):
        for c in range(1, source_ws.max_column + 1):
            val = source_ws.cell(r, c).value
            dst = ws_cases.cell(r, c, val)
            dst.border = border
            if r == 1:
                dst.fill = header_fill
                dst.font = header_font
                dst.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)

    ws_cases.row_dimensions[1].height = 28
    widths = [14, 18, 22, 16, 46, 26, 42, 28, 42, 24, 16, 12, 12, 22, 26, 24]
    for idx, width in enumerate(widths, start=1):
        ws_cases.column_dimensions[get_column_letter(idx)].width = width
    ws_cases.freeze_panes = "A2"
    ws_cases.auto_filter.ref = f"A1:{get_column_letter(source_ws.max_column)}{max_r}"

    dv_status = DataValidation(type="list", formula1='"Not Executed,Passed,Failed,Blocked,In Progress"', allow_blank=False)
    ws_cases.add_data_validation(dv_status)
    dv_status.add(f"K2:K{max_r}")
    ws_cases.conditional_formatting.add(f"K2:K{max_r}", CellIsRule(operator="equal", formula=['"Passed"'], fill=PatternFill("solid", fgColor="DCFCE7"), font=Font(color="166534", bold=True)))
    ws_cases.conditional_formatting.add(f"K2:K{max_r}", CellIsRule(operator="equal", formula=['"Failed"'], fill=PatternFill("solid", fgColor="FEE2E2"), font=Font(color="991B1B", bold=True)))
    ws_cases.conditional_formatting.add(f"K2:K{max_r}", CellIsRule(operator="equal", formula=['"Not Executed"'], fill=PatternFill("solid", fgColor="F1F5F9"), font=Font(color="475569")))

    # 3. Execution Report sheet
    ws_rep = wb.create_sheet("Execution Report")
    ws_rep["A1"] = f"SMART SALON — {report_title.upper()}"
    ws_rep["A1"].font = Font(bold=True, size=14, color="6E2961")

    for c, h in enumerate(report_headers, start=1):
        cell = ws_rep.cell(3, c, h)
        cell.fill = sum_fill
        cell.font = Font(bold=True, color="FFFFFF")
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = border

    for r_idx, row_vals in enumerate(report_rows, start=4):
        for c_idx, val in enumerate(row_vals, start=1):
            cell = ws_rep.cell(r_idx, c_idx, val)
            cell.border = border
            cell.alignment = Alignment(vertical="center", wrap_text=True)

    for i in range(1, len(report_headers) + 1):
        ws_rep.column_dimensions[get_column_letter(i)].width = 28 if i != len(report_headers) else 52

    out_path = OUT_DIR / out_filename
    wb.save(out_path)
    return out_path


def main() -> None:
    master = load_workbook(MASTER_XLSX)

    appium = load_json(ROOT / "testing/mobile/reports/appium_report.json") or {}
    selenium = load_json(ROOT / "testing/website/reports/selenium_report.json") or {}
    playwright = load_json(ROOT / "testing/website/reports/results.json") or {}
    sec_api = load_json(ROOT / "testing/security/reports/api_security_report.json") or {}
    sec_static = load_json(ROOT / "testing/security/reports/static_security_report.json") or {}
    perf = load_json(ROOT / "testing/performance/reports/performance_benchmark.json") or {}

    mob_rows = [[r["name"], r["status"], r["duration_ms"], r["detail"]] for r in appium.get("results", [])]
    web_rows = [[r["name"], r["status"], r["duration_ms"], r["detail"]] for r in selenium.get("results", [])]

    def walk_pw(suite: dict) -> None:
        for spec in suite.get("specs", []):
            title = spec.get("title", "")
            for t in spec.get("tests", []):
                proj = t.get("projectName", "")
                res = (t.get("results") or [{}])[-1]
                st = res.get("status", "skipped")
                if st in ("passed", "failed"):
                    web_rows.append([f"[{proj}] {title}", "PASSED" if st == "passed" else "FAILED", res.get("duration", 0), "Playwright E2E"])
        for child in suite.get("suites", []):
            walk_pw(child)

    for s in playwright.get("suites", []):
        walk_pw(s)

    sec_rows = [[c["id"], "API Security", "PASS" if c["passed"] else "FAIL", f"HTTP {c['http_status']} — {c['name']}"] for c in sec_api.get("checks", [])]
    sec_rows.extend([[f["id"], f"Static ({f['area']})", f["severity"], f"{f['file']}: {f['finding']}"] for f in sec_static.get("findings", [])])

    perf_rows = [
        [r["target"], r["requests"], r["concurrency"], r["avg_ms"], r["p95_ms"], r["throughput_rps"], r["error_rate_pct"]]
        for r in perf.get("results", [])
    ]

    outputs = [
        create_category_workbook(
            master["Mobile Application Testing"],
            "Mobile Application Testing",
            "Mobile_Application_Testing_Report.xlsx",
            "Mobile Application (Appium) Report",
            ["Check", "Status", "Duration (ms)", "Details"],
            mob_rows,
        ),
        create_category_workbook(
            master["Website Testing"],
            "Website Testing",
            "Website_Testing_Report.xlsx",
            "Website (Selenium) Report",
            ["Test Case", "Status", "Duration (ms)", "Details"],
            web_rows,
        ),
        create_category_workbook(
            master["Security Testing"],
            "Security Testing",
            "Security_Testing_Report.xlsx",
            "Security & Vulnerability Report",
            ["ID", "Category", "Status / Severity", "Evidence & Finding"],
            sec_rows,
        ),
        create_category_workbook(
            master["Load and Performance Testing"],
            "Load and Performance Testing",
            "Load_and_Performance_Testing_Report.xlsx",
            "Load & Performance Benchmark Report",
            ["Target", "Requests", "Concurrency (VUs)", "Avg (ms)", "p95 (ms)", "Throughput (req/s)", "Error Rate (%)"],
            perf_rows,
        ),
    ]

    for p in outputs:
        print("Generated separate Excel report:", p)


if __name__ == "__main__":
    main()
