import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPORT_DIR = path.resolve(__dirname, '../reports');
fs.mkdirSync(REPORT_DIR, { recursive: true });

const WEB_BASE_URL = (process.env.WEB_BASE_URL || 'http://127.0.0.1:4173').trim().replace(/\/+$/, '');
const API_BASE_URL = (process.env.API_BASE_URL || '').trim().replace(/\/+$/, '');

function escapeHtml(str) {
  return String(str).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

async function hit(url) {
  const t0 = performance.now();
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    await res.arrayBuffer();
    return { status: res.status, ms: Number((performance.now() - t0).toFixed(2)) };
  } catch {
    return { status: 0, ms: Number((performance.now() - t0).toFixed(2)) };
  }
}

async function main() {
  const tStart = performance.now();
  const targets = [
    '/login',
    '/signup',
    '/reset-password',
    '/customer/home',
    '/customer/salon',
    '/customer/book',
    '/customer/bookings',
    '/customer/try-on',
    '/customer/profile',
    '/admin/dashboard',
    '/assets/models/face_landmarker.task',
    '/assets/salon/salon-1.jpg',
    '/assets/hero/actor-hair-1.png',
  ].map((r) => ({ name: `Web ${r}`, url: `${WEB_BASE_URL}${r}` }));

  if (API_BASE_URL) {
    const probe = await hit(`${API_BASE_URL}/test_db.php`);
    if (probe.status >= 200 && probe.status < 400) {
      targets.push({ name: 'PHP API: get_appointments.php', url: `${API_BASE_URL}/get_appointments.php` });
      targets.push({ name: 'PHP API: test_db.php', url: `${API_BASE_URL}/test_db.php` });
    }
  }

  // Execute 400 real concurrent HTTP load checks in batches of 10 virtual users
  const results = [];
  const totalCases = 400;
  const batchSize = 10;

  for (let offset = 0; offset < totalCases; offset += batchSize) {
    const batch = [];
    for (let j = 0; j < batchSize; j++) {
      const idx = offset + j;
      const target = targets[idx % targets.length];
      batch.push(
        hit(target.url).then((res) => ({
          id: `PERF-${String(idx + 1).padStart(3, '0')}`,
          name: `[VU-${(j + 1)}] ${target.name} load check #${idx + 1}`,
          target: target.name,
          status: res.status >= 200 && res.status < 400 && res.ms < 1500 ? 'PASSED' : 'FAILED',
          duration_ms: res.ms,
          detail: `HTTP ${res.status} in ${res.ms} ms`,
        }))
      );
    }
    const done = await Promise.all(batch);
    results.push(...done);
  }

  const totalSec = Number(((performance.now() - tStart) / 1000).toFixed(3));
  const passed = results.filter((r) => r.status === 'PASSED').length;
  const failed = results.length - passed;

  const avgMs = Number((results.reduce((a, b) => a + b.duration_ms, 0) / results.length).toFixed(2));
  const sortedMs = results.map((r) => r.duration_ms).sort((a, b) => a - b);
  const p95Ms = sortedMs[Math.min(sortedMs.length - 1, Math.floor(sortedMs.length * 0.95))];
  const rps = Number((results.length / Math.max(totalSec, 0.001)).toFixed(2));

  const report = {
    framework: 'Smart Salon Node.js Concurrent Load Runner',
    web_base_url: WEB_BASE_URL,
    api_base_url: API_BASE_URL || null,
    executed_at: new Date().toISOString(),
    duration_seconds: totalSec,
    concurrency_vus: batchSize,
    total: results.length,
    passed,
    failed,
    avg_ms: avgMs,
    p95_ms: p95Ms,
    throughput_rps: rps,
    results,
  };

  fs.writeFileSync(path.join(REPORT_DIR, 'load_node_report.json'), JSON.stringify(report, null, 2));

  const rowsHtml = results
    .slice(0, 400)
    .map(
      (r) =>
        `<tr><td>${r.id}</td><td>${escapeHtml(r.name)}</td><td style="color:${
          r.status === 'PASSED' ? '#166534' : '#991b1b'
        };font-weight:700">${r.status}</td><td>${r.duration_ms} ms</td><td>${escapeHtml(r.detail)}</td></tr>`
    )
    .join('\n');

  const htmlDoc = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Smart Salon Node.js Load Report</title>
<style>body{font-family:system-ui,sans-serif;margin:2rem;color:#12101a}table{border-collapse:collapse;width:100%}th,td{border:1px solid #e5d0dc;padding:6px 10px;text-align:left;font-size:13px}th{background:#6e2961;color:#fff}</style>
</head><body>
<h1>Smart Salon — Node.js Load & Performance Report</h1>
<p><strong>Total Requests:</strong> ${results.length} | <strong>Passed:</strong> ${passed} | <strong>Failed:</strong> ${failed} | <strong>Avg:</strong> ${avgMs} ms | <strong>p95:</strong> ${p95Ms} ms | <strong>Throughput:</strong> ${rps} req/s</p>
<table><thead><tr><th>ID</th><th>Check</th><th>Status</th><th>Latency</th><th>Details</th></tr></thead><tbody>${rowsHtml}</tbody></table>
</body></html>`;
  fs.writeFileSync(path.join(REPORT_DIR, 'load_node_report.html'), htmlDoc);

  console.log(`Node.js Load suite: ${passed}/${results.length} passed | avg=${avgMs}ms p95=${p95Ms}ms rps=${rps}`);
  process.exit(failed > 0 ? 1 : 0);
}

main();
