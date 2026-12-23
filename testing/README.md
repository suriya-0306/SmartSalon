# Smart Salon — Software Testing, Security & Performance Framework

This directory contains the isolated, executable QA automation, security, performance, and test-management framework for **Smart Salon** (`app/`, `web/`, `backend/`).

## Directory Structure

```text
testing/
├── mobile/          # XCUITest Swift Page Objects, UI tests, simulator runner
├── website/         # Playwright TypeScript Page Objects, E2E & responsive specs
├── security/        # Python SAST/secret audit, API security checks, Semgrep & ZAP configs
├── performance/     # k6 load/stress/spike scripts & Python concurrent HTTP benchmark
├── test-data/       # Synthetic account templates & booking fixtures
├── documentation/   # Defect register & architecture notes
├── test-cases/      # Complete_Software_Testing_Suite.xlsx (1,200 test cases) + generator
└── README.md
```

## 1. Prerequisites
- **Website Tests (Playwright):** Node.js 20+, `cd testing/website && npm install && npx playwright install chromium`
- **Mobile Tests (XCUITest):** macOS + Xcode 15+, CocoaPods (`cd app && pod install`)
- **Security & Performance Scripts:** Python 3.10+, optional `k6`, `semgrep`, `zaproxy`
- **Excel Generator:** Python `openpyxl` (`pip install openpyxl`)

## 2. Running Tests

### Website Automation (Playwright)
```bash
cd testing/website
npm install
npx playwright install chromium
WEB_BASE_URL=http://127.0.0.1:5173 npm run test:smoke
```
Reports are written to `testing/website/reports/` (`html/`, `results.json`, `junit.xml`).

### Mobile Automation (XCUITest)
```bash
bash testing/mobile/config/run_mobile_tests.sh
```

### Security Audit (Safe Local/Static)
```bash
python3 testing/security/scanners/static_security_audit.py
API_BASE_URL=http://localhost/smartsalon_api python3 testing/security/scanners/api_security_checks.py
```
Reports are written to `testing/security/reports/`.

### Performance Benchmark
```bash
API_BASE_URL=http://localhost/smartsalon_api PERF_CONCURRENCY=5 PERF_ITERATIONS=25 \
  python3 testing/performance/scripts/run_benchmark.py
```
Or with k6:
```bash
k6 run testing/performance/scripts/k6_smoke_and_load.js
```

## 3. Excel Test Case Management
`testing/test-cases/Complete_Software_Testing_Suite.xlsx` contains **1,200 unique test cases** (`MOB-001`–`MOB-300`, `WEB-001`–`WEB-300`, `SEC-001`–`SEC-300`, `PERF-001`–`PERF-300`) plus a formula-driven `Summary Dashboard`. All unexecuted cases start as `Not Executed`.

## 4. GitHub Actions Workflows
- `.github/workflows/mobile-tests.yml` — Swift syntax check + macOS Xcode build-for-testing
- `.github/workflows/website-tests.yml` — Web build + Playwright smoke suite
- `.github/workflows/security-tests.yml` — Static security audit + `npm audit`
- `.github/workflows/performance-tests.yml` — Manual `workflow_dispatch` controlled benchmark

## 5. Known Limitations
- Physical iOS camera (`TryHairstyles.swift`) and live Razorpay payment modals require hardware or Test Mode gateway keys.
- Performance and live API security checks in GitHub Actions require a reachable staging URL; local XAMPP (`localhost`) is only reachable from your local machine.
MD