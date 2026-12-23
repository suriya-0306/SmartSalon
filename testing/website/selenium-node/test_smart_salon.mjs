import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Builder, By, until } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE_URL = (process.env.WEB_BASE_URL || 'http://127.0.0.1:4173').replace(/\/+$/, '');
const REPORT_DIR = path.resolve(__dirname, '../reports');
fs.mkdirSync(REPORT_DIR, { recursive: true });

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

async function runCase(name, fn) {
  const t0 = performance.now();
  try {
    const detail = await fn();
    return {
      name,
      status: 'PASSED',
      duration_ms: Number((performance.now() - t0).toFixed(2)),
      detail: detail || 'OK',
    };
  } catch (err) {
    return {
      name,
      status: 'FAILED',
      duration_ms: Number((performance.now() - t0).toFixed(2)),
      detail: err instanceof Error ? err.message : String(err),
    };
  }
}

async function main() {
  const options = new chrome.Options();
  options.addArguments('--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1280,800');

  const driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();
  const tStart = performance.now();
  const results = [];

  try {
    results.push(
      await runCase('NODE-SEL-01 Launch Login Page', async () => {
        await driver.get(`${BASE_URL}/login`);
        const h = await driver.wait(until.elementLocated(By.xpath("//*[self::h1 or self::h2][contains(.,'Welcome back')]")), 10000);
        await driver.wait(until.elementIsVisible(h), 10000);
        return 'Login heading rendered';
      })
    );

    results.push(
      await runCase('NODE-SEL-02 Empty Login Validation', async () => {
        await driver.get(`${BASE_URL}/login`);
        const btn = await driver.wait(until.elementLocated(By.xpath("//button[contains(.,'Log In')]")), 10000);
        await btn.click();
        await driver.wait(until.elementLocated(By.xpath("//*[contains(text(),'Please select a role.')]")), 10000);
        await driver.wait(until.elementLocated(By.xpath("//*[contains(text(),'Enter a valid email address.')]")), 10000);
        return 'Role and email validation errors displayed';
      })
    );

    results.push(
      await runCase('NODE-SEL-03 Navigate to Sign Up', async () => {
        await driver.get(`${BASE_URL}/login`);
        const link = await driver.wait(until.elementLocated(By.linkText('Sign Up')), 10000);
        await link.click();
        await driver.wait(until.urlContains('/signup'), 10000);
        await driver.wait(until.elementLocated(By.xpath("//*[self::h1 or self::h2][contains(.,'Create an Account')]")), 10000);
        return 'Navigated to /signup';
      })
    );

    results.push(
      await runCase('NODE-SEL-04 Navigate to Reset Password', async () => {
        await driver.get(`${BASE_URL}/login`);
        const link = await driver.wait(until.elementLocated(By.partialLinkText('Reset Password')), 10000);
        await link.click();
        await driver.wait(until.urlContains('/reset-password'), 10000);
        return 'Navigated to /reset-password';
      })
    );

    results.push(
      await runCase('NODE-SEL-05 Guard /customer/home', async () => {
        await driver.get(`${BASE_URL}/customer/home`);
        await driver.wait(until.urlContains('/login'), 10000);
        return 'Redirected unauthenticated /customer/home -> /login';
      })
    );

    results.push(
      await runCase('NODE-SEL-06 Guard /admin/dashboard', async () => {
        await driver.get(`${BASE_URL}/admin/dashboard`);
        await driver.wait(until.urlContains('/login'), 10000);
        return 'Redirected unauthenticated /admin/dashboard -> /login';
      })
    );

    results.push(
      await runCase('NODE-SEL-07 Mobile Viewport Overflow Check', async () => {
        await driver.manage().window().setRect({ width: 390, height: 844 });
        await driver.get(`${BASE_URL}/login`);
        await driver.wait(until.elementLocated(By.xpath("//button[contains(.,'Log In')]")), 10000);
        const overflow = await driver.executeScript(
          'return document.documentElement.scrollWidth > document.documentElement.clientWidth;'
        );
        if (overflow) throw new Error('Horizontal overflow detected at 390px');
        return 'No horizontal overflow at 390x844';
      })
    );
  } finally {
    await driver.quit();
  }

  const totalSec = Number(((performance.now() - tStart) / 1000).toFixed(3));
  const passed = results.filter((r) => r.status === 'PASSED').length;
  const failed = results.length - passed;

  const summary = {
    framework: 'Selenium WebDriver (Node.js + Headless Chrome)',
    base_url: BASE_URL,
    executed_at: new Date().toISOString(),
    duration_seconds: totalSec,
    total: results.length,
    passed,
    failed,
    results,
  };

  fs.writeFileSync(path.join(REPORT_DIR, 'selenium_node_report.json'), JSON.stringify(summary, null, 2));

  const rowsHtml = results
    .map(
      (r) =>
        `<tr><td>${escapeHtml(r.name)}</td><td style="color:${
          r.status === 'PASSED' ? '#166534' : '#991b1b'
        };font-weight:700">${r.status}</td><td>${r.duration_ms} ms</td><td>${escapeHtml(r.detail)}</td></tr>`
    )
    .join('\n');

  const htmlDoc = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Smart Salon Node.js Selenium Report</title>
<style>body{font-family:system-ui,sans-serif;margin:2rem;color:#12101a}table{border-collapse:collapse;width:100%}th,td{border:1px solid #e5d0dc;padding:8px 12px;text-align:left}th{background:#6e2961;color:#fff}</style>
</head><body>
<h1>Smart Salon — Node.js Selenium WebDriver Report</h1>
<p><strong>Target:</strong> ${escapeHtml(BASE_URL)} | <strong>Total:</strong> ${results.length} | <strong>Passed:</strong> ${passed} | <strong>Failed:</strong> ${failed} | <strong>Duration:</strong> ${totalSec}s</p>
<table><thead><tr><th>Test Case</th><th>Status</th><th>Duration</th><th>Details</th></tr></thead><tbody>${rowsHtml}</tbody></table>
</body></html>`;
  fs.writeFileSync(path.join(REPORT_DIR, 'selenium_node_report.html'), htmlDoc);

  console.log(`Node.js Selenium suite: ${passed}/${results.length} passed in ${totalSec}s`);
  process.exit(failed > 0 ? 1 : 0);
}

main();
