# Smart Salon testing

## Project found

The repository contains SwiftUI source files, PHP JSON API endpoints, a MySQL-backed configuration, and Razorpay payment integration. It does not contain an Xcode project/workspace or a browser website. The website test cases therefore describe the actual PHP HTTP API. They do not claim that a website UI exists.

The current local Xcode UI test reported by the developer checks app launch. The GitHub repository does not contain that Xcode test target, so GitHub Actions cannot build or run it until the Xcode project and test target are added to this repository. No application source or database schema was changed for this framework.

## Test case workbook

`Testing/Complete_Software_Testing_Suite.xlsx` contains exactly 300 mobile, 300 API, 300 security, and 300 performance cases. The four case sheets and one summary dashboard are the only worksheets. Every execution status starts as `Not Executed`; record actual results and evidence after running each test.

The cases use only features and routes found in the repository. Security and performance cases are plans, not scan results. No performance SLO is documented, so those tests cannot be marked passed until the team sets limits. Account deletion appears in `backend/`, but its deployed route and matching app client are not verified.

The repository's `Admin.swift` also requests `get_admin_profile.php` and `update_admin_profile_image.php`, but neither file appears in the checked-in PHP API folders. Confirm the deployed route names before testing admin profile loading or photo uploads. This gap is documented here and has not been changed.

## Run available checks

From the repository root:

```sh
python3 -m unittest discover -s Testing/api -v
```

Without `SMARTSALON_API_BASE_URL`, the staging API checks are skipped. Set it to the API directory on an authorized, disposable staging deployment to run the six safe negative checks. These checks use GET requests with missing data and do not create, update, cancel, or delete records. Do not point them at production.

PHP syntax can be checked locally with:

```sh
find Frontend backend -type f -name '*.php' -print0 | xargs -0 -n 1 php -l
```

## Automation choices

- **Mobile:** native XCUITest is the right fit for the SwiftUI iOS app. One local launch test has been reported as passing. It is not present in this GitHub repository, and the repository has no `.xcodeproj` or `.xcworkspace`, so no mobile GitHub workflow is added.
- **Website/API:** Python standard-library HTTP checks cover safe negative API behavior. The workflow runs PHP syntax checks on pushes and pull requests; staging checks run only when manually dispatched with the `SMARTSALON_STAGING_API_BASE_URL` secret.
- **Security:** Semgrep performs static PHP analysis on pushes, pull requests, and manual runs. It does not attack a running service. Review findings before treating them as confirmed vulnerabilities.
- **Performance:** the k6 script sends read-only requests to `customer_appointment.php`, ramps from one to four virtual users, and is manually dispatched. It requires an authorized staging URL and synthetic test account. It does not create simulated registered users or modify appointments.

## GitHub Actions

- `Website API checks` runs PHP lint on pushes and pull requests, and can run staging-only negative API checks manually.
- `Security static analysis` runs Semgrep against the PHP API sources.
- `Staging performance check` runs the bounded read-only k6 scenario manually.

Reports from workflows are uploaded as artifacts. Heavy or active testing is not triggered by a push. Do not add production URLs or credentials to the repository. Store staging URLs and test credentials in GitHub Secrets.

## Not run here

No staging URL, synthetic test account, or staging database was available in this environment. Therefore API, security, and performance runs were not performed. The security sheet contains test plans, not findings. Performance metrics have not been collected. The local Xcode UI test was reported as passing by the developer, but it was not run by these GitHub workflows.
