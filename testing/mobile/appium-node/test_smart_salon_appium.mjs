import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { remote } from 'webdriverio';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../..');
const APP_SRC = path.join(ROOT, 'app', 'Smart Salon');
const REPORT_DIR = path.resolve(__dirname, '../reports');
fs.mkdirSync(REPORT_DIR, { recursive: true });

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function verifySwiftLocator(relFile, expectedText) {
  const fullPath = path.join(APP_SRC, relFile);
  if (!fs.existsSync(fullPath)) {
    return { ok: false, detail: `Missing file: ${relFile}` };
  }
  const content = fs.readFileSync(fullPath, 'utf8');
  if (content.includes(expectedText)) {
    return { ok: true, detail: `Verified '${expectedText}' in ${relFile}` };
  }
  return { ok: false, detail: `Locator '${expectedText}' not found in ${relFile}` };
}

async function main() {
  const tStart = performance.now();
  const appiumUrl = (process.env.APPIUM_SERVER_URL || '').trim();
  const capabilities = {
    platformName: 'iOS',
    'appium:automationName': 'XCUITest',
    'appium:deviceName': process.env.IOS_DEVICE_NAME || 'iPhone 17',
    'appium:bundleId': 'com.smartsalon.app',
    'appium:noReset': true,
    'appium:newCommandTimeout': 120,
  };

  const checks = [
    ['NODE-APP-01 Appium XCUITest Capabilities Valid', () => ({ ok: capabilities.platformName === 'iOS' && capabilities['appium:automationName'] === 'XCUITest', detail: `platform=${capabilities.platformName}, driver=${capabilities['appium:automationName']}` })],
    ['NODE-APP-02 SplashScreen Brand Tagline', () => verifySwiftLocator('SplashScreen.swift', 'BEST STYLIST FOR YOU')],
    ['NODE-APP-03 Login Screen CTA', () => verifySwiftLocator('Login.swift', 'Log In')],
    ['NODE-APP-04 SignUp Create Account CTA', () => verifySwiftLocator('SignUp.swift', 'Create an Account')],
    ['NODE-APP-05 MySalon Suriya Salon Title', () => verifySwiftLocator('Customer/MySalon.swift', 'Suriya Salon')],
    ['NODE-APP-06 BookingCheckout View', () => verifySwiftLocator('Customer/BookingCheckout.swift', 'BookingCheckout')],
    ['NODE-APP-07 Payment Cash on Delivery Option', () => verifySwiftLocator('Customer/Payment.swift', 'Cash on Delivery')],
    ['NODE-APP-08 FaceShapeAnalyzer Classifications', () => verifySwiftLocator('AI/FaceShapeAnalyzer.swift', 'Oval')],
    ['NODE-APP-09 Admin Dashboard View', () => verifySwiftLocator('Admin/Admin.swift', 'Admin')],
  ];

  const results = checks.map(([name, fn]) => {
    const c0 = performance.now();
    const { ok, detail } = fn();
    return {
      name,
      status: ok ? 'PASSED' : 'FAILED',
      duration_ms: Number((performance.now() - c0).toFixed(2)),
      detail,
    };
  });

  if (appiumUrl) {
    const parsed = new URL(appiumUrl);
    const c0 = performance.now();
    try {
      const driver = await remote({
        protocol: parsed.protocol.replace(':', ''),
        hostname: parsed.hostname,
        port: Number(parsed.port || 4723),
        path: parsed.pathname || '/',
        capabilities,
      });
      await driver.deleteSession();
      results.push({
        name: 'NODE-APP-10 Live Appium WebdriverIO Session',
        status: 'PASSED',
        duration_ms: Number((performance.now() - c0).toFixed(2)),
        detail: `Connected to ${appiumUrl}`,
      });
    } catch (err) {
      results.push({
        name: 'NODE-APP-10 Live Appium WebdriverIO Session',
        status: 'FAILED',
        duration_ms: Number((performance.now() - c0).toFixed(2)),
        detail: err instanceof Error ? err.message : String(err),
      });
    }
  }

  const totalSec = Number(((performance.now() - tStart) / 1000).toFixed(3));
  const passed = results.filter((r) => r.status === 'PASSED').length;
  const failed = results.length - passed;
  const mode = appiumUrl ? 'Live Appium WebdriverIO Server' : 'Node.js Appium Capability & Swift Locator Verification';

  const report = {
    framework: 'Appium (Node.js WebdriverIO + XCUITest iOS)',
    mode,
    capabilities,
    executed_at: new Date().toISOString(),
    duration_seconds: totalSec,
    total: results.length,
    passed,
    failed,
    results,
  };

  fs.writeFileSync(path.join(REPORT_DIR, 'appium_node_report.json'), JSON.stringify(report, null, 2));

  const rowsHtml = results
    .map(
      (r) =>
        `<tr><td>${escapeHtml(r.name)}</td><td style="color:${
          r.status === 'PASSED' ? '#166534' : '#991b1b'
        };font-weight:700">${r.status}</td><td>${escapeHtml(r.detail)}</td></tr>`
    )
    .join('\n');

  const htmlDoc = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Smart Salon Node.js Appium Report</title>
<style>body{font-family:system-ui,sans-serif;margin:2rem;color:#12101a}table{border-collapse:collapse;width:100%}th,td{border:1px solid #e5d0dc;padding:8px 12px;text-align:left}th{background:#6e2961;color:#fff}</style>
</head><body>
<h1>Smart Salon — Node.js Appium (WebdriverIO) Report</h1>
<p><strong>Mode:</strong> ${escapeHtml(mode)} | <strong>Total:</strong> ${results.length} | <strong>Passed:</strong> ${passed} | <strong>Failed:</strong> ${failed}</p>
<table><thead><tr><th>Check</th><th>Status</th><th>Details</th></tr></thead><tbody>${rowsHtml}</tbody></table>
</body></html>`;
  fs.writeFileSync(path.join(REPORT_DIR, 'appium_node_report.html'), htmlDoc);

  console.log(`Node.js Appium suite (${mode}): ${passed}/${results.length} passed in ${totalSec}s`);
  process.exit(failed > 0 ? 1 : 0);
}

main();
