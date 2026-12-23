#!/usr/bin/env python3
"""
Controlled concurrent HTTP benchmark for Smart Salon local/staging endpoints and web app.
Generates JSON, CSV, and HTML reports in testing/performance/reports/.
"""

from __future__ import annotations

import csv
import html
import json
import os
import statistics
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

API_BASE_URL = os.environ.get("API_BASE_URL", "").strip().rstrip("/")
WEB_BASE_URL = os.environ.get("WEB_BASE_URL", "http://127.0.0.1:4173").strip().rstrip("/")
CONCURRENCY = int(os.environ.get("PERF_CONCURRENCY", "5"))
ITERATIONS = int(os.environ.get("PERF_ITERATIONS", "25"))

REPORT_DIR = Path(__file__).resolve().parents[1] / "reports"
REPORT_DIR.mkdir(parents=True, exist_ok=True)


def hit(url: str) -> tuple[int, float, int]:
    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(url, timeout=10) as resp:
            body = resp.read()
            return resp.status, (time.perf_counter() - t0) * 1000.0, len(body)
    except urllib.error.HTTPError as err:
        return err.code, (time.perf_counter() - t0) * 1000.0, 0
    except Exception:
        return 0, (time.perf_counter() - t0) * 1000.0, 0


def is_reachable(url: str) -> bool:
    status, _, _ = hit(url)
    return 200 <= status < 500


def benchmark_target(name: str, url: str) -> dict:
    latencies: list[float] = []
    statuses: list[int] = []
    t_start = time.perf_counter()

    with ThreadPoolExecutor(max_workers=CONCURRENCY) as pool:
        futures = [pool.submit(hit, url) for _ in range(ITERATIONS)]
        for fut in as_completed(futures):
            status, ms, _ = fut.result()
            statuses.append(status)
            latencies.append(ms)

    total_sec = max(time.perf_counter() - t_start, 0.001)
    latencies.sort()
    ok_count = sum(1 for s in statuses if 200 <= s < 400)
    p95_idx = min(len(latencies) - 1, int(0.95 * len(latencies)))

    return {
        "target": name,
        "url": url,
        "concurrency": CONCURRENCY,
        "requests": ITERATIONS,
        "success_count": ok_count,
        "error_rate_pct": round(((ITERATIONS - ok_count) / ITERATIONS) * 100.0, 2),
        "throughput_rps": round(ITERATIONS / total_sec, 2),
        "min_ms": round(min(latencies), 2),
        "avg_ms": round(statistics.mean(latencies), 2),
        "p95_ms": round(latencies[p95_idx], 2),
        "max_ms": round(max(latencies), 2),
    }


def main() -> int:
    targets: list[tuple[str, str]] = []

    if WEB_BASE_URL and is_reachable(f"{WEB_BASE_URL}/login"):
        for route in [
            "/login",
            "/signup",
            "/reset-password",
            "/customer/home",
            "/customer/salon",
            "/customer/book",
            "/customer/bookings",
            "/customer/try-on",
            "/customer/profile",
            "/admin/dashboard",
            "/assets/models/face_landmarker.task",
        ]:
            targets.append((f"Web App: {route}", f"{WEB_BASE_URL}{route}"))

    if API_BASE_URL and is_reachable(f"{API_BASE_URL}/get_appointments.php"):
        targets.extend([
            ("PHP API: get_appointments.php", f"{API_BASE_URL}/get_appointments.php"),
            ("PHP API: test_db.php", f"{API_BASE_URL}/test_db.php"),
        ])

    if not targets:
        print("ERROR: Neither WEB_BASE_URL nor API_BASE_URL is reachable for benchmarking.")
        return 1

    results = [benchmark_target(name, url) for name, url in targets]

    summary = {
        "runner": "python_concurrent_benchmark",
        "executed_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "results": results,
    }
    (REPORT_DIR / "performance_benchmark.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")

    with (REPORT_DIR / "performance_benchmark.csv").open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(results[0].keys()))
        writer.writeheader()
        writer.writerows(results)

    rows_html = "\n".join(
        f"<tr><td>{html.escape(r['target'])}</td><td>{r['requests']}</td><td>{r['concurrency']}</td>"
        f"<td>{r['avg_ms']} ms</td><td>{r['p95_ms']} ms</td><td>{r['throughput_rps']} req/s</td><td>{r['error_rate_pct']}%</td></tr>"
        for r in results
    )
    html_doc = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Smart Salon Load Test Report</title>
<style>body{{font-family:system-ui,sans-serif;margin:2rem;color:#12101a}}table{{border-collapse:collapse;width:100%}}th,td{{border:1px solid #e5d0dc;padding:8px 12px;text-align:left}}th{{background:#6e2961;color:#fff}}</style>
</head><body>
<h1>Smart Salon — Load & Performance Report</h1>
<p><strong>Executed:</strong> {summary['executed_at']} | <strong>Concurrency:</strong> {CONCURRENCY} VUs | <strong>Requests/Target:</strong> {ITERATIONS}</p>
<table><thead><tr><th>Target</th><th>Requests</th><th>VUs</th><th>Avg</th><th>p95</th><th>Throughput</th><th>Error Rate</th></tr></thead><tbody>{rows_html}</tbody></table>
</body></html>"""
    (REPORT_DIR / "performance_report.html").write_text(html_doc, encoding="utf-8")

    for r in results:
        print(f"{r['target']}: avg={r['avg_ms']}ms p95={r['p95_ms']}ms rps={r['throughput_rps']} err={r['error_rate_pct']}%")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
