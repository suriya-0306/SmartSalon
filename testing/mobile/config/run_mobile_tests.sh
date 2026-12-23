#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
APP_DIR="${ROOT_DIR}/app"
REPORT_DIR="${ROOT_DIR}/testing/mobile/reports"
mkdir -p "${REPORT_DIR}"

if ! command -v xcodebuild >/dev/null 2>&1; then
  echo "ERROR: xcodebuild is required (macOS + Xcode)." >&2
  exit 1
fi

if [ ! -d "${APP_DIR}/Pods" ]; then
  echo "SKIP: app/Pods not installed. Run 'cd app && pod install' before running workspace build/tests."
  exit 0
fi

xcodebuild -workspace "${APP_DIR}/Smart Salon.xcworkspace" \
  -scheme "Smart Salon" \
  -destination "platform=iOS Simulator,name=iPhone 16" \
  -resultBundlePath "${REPORT_DIR}/SmartSalon.xcresult" \
  build-for-testing
