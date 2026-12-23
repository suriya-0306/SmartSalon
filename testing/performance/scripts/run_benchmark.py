#!/usr/bin/env python3
"""
Controlled concurrent HTTP benchmark for Smart Salon local/staging endpoints.
Uses gradual concurrency (default 5 workers, 25 requests) and read-only endpoints.
Generates JSON and CSV reports in testing/performance/reports/.
"""

from __future__ import annotations

import csv
import json
import os
import statistics
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

API_BASE_URL = os.environ.get("API_BASE_URL", "http://localhost/smartsalon_api").rstrip("/")
WEB_BASE_URL = os.environ.get("WEB_BASE_URL", "http://127.0.0.1:5173").rstrip("/")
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


def main() -> None:
    targets = [
        ("PHP API: get_appointments.php", f"{API_BASE_URL}/get_appointments.php"),
        ("PHP API: test_db.php", f"{API_BASE_URL}/test_db.php"),
    ]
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

    for r in results:
        print(f"{r['target']}: avg={r['avg_ms']}ms p95={r['p95_ms']}ms rps={r['throughput_rps']} err={r['error_rate_pct']}%")


if __name__ == "__main__":
    main()
