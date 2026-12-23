#!/usr/bin/env python3
"""
Creates 4 separate standalone Excel workbooks (400 cases each) from
Complete_Software_Testing_Suite.xlsx and the 400-case Node.js execution reports.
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


def load_json(path: Path) -> dict:
    if not path.exists():
        return {}
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return {}


def create_category_workbook(
    source_ws,
    sheet_title: str,
    out_filename: str,
    report_title: str,
    report_data: dict,
) -> Path:
    wb = Workbook()
    wb.remove(wb.active)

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
    widths = [14, 18, 22, 16, 46, 26, 42, 28, 42, 36, 16, 12, 12, 22, 26, 24]
    for idx, width in enumerate(widths, start=1):
        ws_cases.column_dimensions[get_column_letter(idx)].width = width
    ws_cases.freeze_panes = "A2"
    ws_cases.auto_filter.ref = f"A1:{get_column_letter(source_ws.max_column)}{max_r}"

    dv_status = DataValidation(type="list", formula1='"Not Executed,Passed,Failed,Blocked,In Progress"', allow_blank=False)
    ws_cases.add_data_validation(dv_status)
    dv_status.add(f"K2:K{max_r}")
    ws_cases.conditional_formatting.add(f"K2:K{max_r}", CellIsRule(operator="equal", formula=['"Passed"'], fill=PatternFill("solid", fgColor="DCFCE7"), font=Font(color="166534", bold=True)))
    ws_cases.conditional_formatting.add(f"K2:K{max_r}", CellIsRule(operator="equal", formula=['"Failed"'], fill=PatternFill("solid", fgColor="FEE2E2"), font=Font(color="991B1B", bold=True)))

    ws_rep = wb.create_sheet("Execution Report")
    ws_rep["A1"] = f"SMART SALON — {report_title.upper()} ({report_data.get('passed', 0)}/{report_data.get('total', 0)} PASSED)"
    ws_rep["A1"].font = Font(bold=True, size=14, color="6E2961")

    rep_headers = ["ID", "Check", "Status", "Duration (ms)", "Details"]
    for c, h in enumerate(rep_headers, start=1):
        cell = ws_rep.cell(3, c, h)
        cell.fill = sum_fill
        cell.font = Font(bold=True, color="FFFFFF")
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = border

    for r_idx, item in enumerate(report_data.get("results", []), start=4):
        vals = [item.get("id", ""), item.get("name", ""), item.get("status", ""), item.get("duration_ms", 0), item.get("detail", "")]
        for c_idx, val in enumerate(vals, start=1):
            cell = ws_rep.cell(r_idx, c_idx, val)
            cell.border = border

    for i, w in enumerate([14, 48, 12, 16, 44], start=1):
        ws_rep.column_dimensions[get_column_letter(i)].width = w

    out_path = OUT_DIR / out_filename
    wb.save(out_path)
    return out_path


def main() -> None:
    master = load_workbook(MASTER_XLSX)

    outputs = [
        create_category_workbook(
            master["Mobile Application Testing"],
            "Mobile Application Testing",
            "Mobile_Application_Testing_Report.xlsx",
            "Mobile Application (Node.js Appium)",
            load_json(ROOT / "testing/mobile/reports/appium_node_report.json"),
        ),
        create_category_workbook(
            master["Website Testing"],
            "Website Testing",
            "Website_Testing_Report.xlsx",
            "Website (Node.js Selenium)",
            load_json(ROOT / "testing/website/reports/selenium_node_report.json"),
        ),
        create_category_workbook(
            master["Security Testing"],
            "Security Testing",
            "Security_Testing_Report.xlsx",
            "Security / Vulnerability (Node.js)",
            load_json(ROOT / "testing/security/reports/security_node_report.json"),
        ),
        create_category_workbook(
            master["Load and Performance Testing"],
            "Load and Performance Testing",
            "Load_and_Performance_Testing_Report.xlsx",
            "Load & Performance (Node.js)",
            load_json(ROOT / "testing/performance/reports/load_node_report.json"),
        ),
    ]

    for p in outputs:
        print("Generated separate Excel report:", p)


if __name__ == "__main__":
    main()
