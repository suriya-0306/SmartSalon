# Smart Salon — Web Application (`web-app`)

A responsive React + Vite + TypeScript web application migrated from the existing **Smart Salon** iOS (SwiftUI) app, connected to the **existing PHP API** and **shared MySQL database (`smartsalon_db`)**. Built following the 12-stage roadmap in `Android_to_Web_Step_by_Step_Prompts.pdf`.

> **Existing projects untouched:** The iOS app (`../Smart Salon/`), both PHP API directories (`../smartsalon_api/` and `/Applications/XAMPP/xamppfiles/htdocs/smartsalon_api/`), and the MySQL schema/data (`../smartsalon_db/smartsalon_db-2.sql`) were **not** modified. No SQL dumps, real user records, SMTP passwords, or payment keys are included in `web-app/`.

## Tech Stack

- **Framework:** React 19, Vite 6, TypeScript 5.8 (strict mode)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) with custom Smart Salon brand tokens
- **Routing:** React Router DOM v7 (lazy-loaded routes with code splitting)
- **Networking:** Axios (single centralized client + Vite dev proxy)
- **Icons:** Lucide React
- **AI / Computer Vision:** `@mediapipe/tasks-vision` running the existing iOS `face_landmarker.task` model locally in the browser (no SLM or RAG invented)

## Folder Structure

```text
web-app/
├── docs/
│   ├── IMPLEMENTATION_PLAN.md      # Stage 01 analysis & 12-stage roadmap
│   └── API_MATRIX.md               # Verified endpoint & feature parity matrix
├── public/assets/
│   ├── hero/                       # 11 hairstyle inspiration slides (ActorHair1–11)
│   ├── hairstyles/                 # 47 hairstyle images across 5 face shapes
│   ├── models/face_landmarker.task # Exact MediaPipe model from the iOS app (3.6 MB)
│   └── salon/                      # 3 Suriya Salon photos (image 1–3)
├── src/
│   ├── components/ui/              # BrandMark, Button, Card, ConfirmDialog, NoticeBanner, Skeleton, StatusBadge, ToastContainer
│   ├── data/                       # salonData.ts, hairstyleCatalog.ts, hairstyles-manifest.json
│   ├── hooks/                      # useDebouncedValue.ts
│   ├── layouts/                    # AuthLayout.tsx, CustomerLayout.tsx, AdminLayout.tsx
│   ├── pages/
│   │   ├── auth/                   # LoginPage.tsx, SignUpPage.tsx, ResetPasswordPage.tsx
│   │   ├── customer/               # HomePage, MySalonPage, BookingWizardPage, BookingsPage, TryOnPage, ProfilePage, DeleteAccountPage
│   │   └── admin/                  # AdminDashboardPage, AdminAppointmentDetailPage, AdminProfilePage
│   ├── routes/                     # AppRoutes.tsx, ProtectedRoute.tsx
│   ├── services/                   # apiClient.ts, authService.ts, profileService.ts, appointmentService.ts, faceShapeService.ts
│   ├── store/                      # AuthContext.tsx, ToastContext.tsx
│   ├── types/                      # index.ts
│   ├── utils/                      # validation.ts, formatting.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env.example
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Local Setup & Run Instructions

### Prerequisites
- Node.js & npm (installed via Homebrew: Node `26.15.1`)
- Running XAMPP Apache + MySQL with `smartsalon_db` and `/Applications/XAMPP/xamppfiles/htdocs/smartsalon_api/`

### Steps
```bash
cd web-app
cp .env.example .env   # Already pre-created for local dev
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

### Available Scripts
- `npm run dev` — Start Vite dev server with `/api` proxy to XAMPP
- `npm run typecheck` — Run `tsc --noEmit`
- `npm run build` — Type-check and build production bundle to `dist/`
- `npm run preview` — Preview production build locally

## Environment Variables & Backend URL

Configured in `.env` (see `.env.example`):

| Variable | Local Default | Production Example | Purpose |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | `/api` | `https://api.yourdomain.com/smartsalon_api` | Base URL for the single Axios client |
| `VITE_DEV_PROXY_TARGET` | `http://localhost/smartsalon_api` | *(unused in prod)* | Target for Vite's local dev proxy (avoids CORS changes to PHP) |
| `VITE_MEDIA_BASE_URL` | `/api` | `https://api.yourdomain.com/smartsalon_api` | Base URL for uploaded profile/hairstyle images |

> No `localhost` URL is hardcoded in browser runtime code. `vite.config.ts` proxies `/api/*` → `VITE_DEV_PROXY_TARGET` during local development because the live PHP endpoints in `htdocs/smartsalon_api/` do not emit CORS headers.

## Screens & Role Workflows

### Public (Auth)
- **`/login`** — Role selector (`Customer` / `Admin`), email, password, show/hide password, validation, link to Reset Password & Sign Up. Calls `POST login.php`.
- **`/signup`** — Role selector, username, email, phone, password with live iOS password rules (`8+` chars, uppercase, number, special character, no spaces). Calls `POST signup.php`.
- **`/reset-password`** — Two-step OTP flow: send 6-digit OTP (`POST resetpassword.php`) and verify OTP + set new password (`POST newpassword.php`).

### Customer Portal (Desktop Sidebar + Mobile Bottom Tabs)
- **`/customer/home`** — Greeting banner, 11-slide hairstyle inspiration carousel (auto-play, pause on hover, arrows/dots), and 4 quick-action gradient cards.
- **`/customer/salon`** — Suriya Salon card (`No:209, Chennai–Bangalore Highway, Thandalam`, rating `4.8`, `Open Now`), photo carousel, 12 services with exact prices (`₹100`–`₹5,000`) & category filters. Explicitly labeled as local catalog data from `MySalon.swift`.
- **`/customer/book`** — 4-step wizard: Service & Date → Time Slot (9 standard iOS slots; no live slot conflict API) → Review (with `min(30, max(0, amount))` discount) → Payment (`Cash on Delivery (Pay at Salon)` submits to `post_appointments.php`; `UPI` and `Debit / Credit Card` are clearly marked **Unavailable on Web**). Confirmation screen renders only after the API returns `status: true`.
- **`/customer/bookings`** — `Upcoming`, `Completed`, and `Cancelled` tabs populated from `GET customer_appointment.php`, plus Cancel confirmation modal (`POST cancel_appointment.php`).
- **`/customer/try-on`** — On-device MediaPipe Face Landmarker using the bundled `/assets/models/face_landmarker.task` via webcam (`getUserMedia`) or photo upload, exact iOS landmark ratio math, all 5 face-shape hairstyle galleries (`Diamond`, `Heart`, `Oval`, `Round`, `Square`), preview modal, and direct `Book Salon` link.
- **`/customer/profile`** — Loads real profile (`GET getprofile.php`), uploads profile photo (`POST updateprofile.php`, JPG/PNG/WEBP ≤ 5 MB), displays read-only username/phone notice, links to Reset Password, Delete Account, and Log Out.
- **`/customer/delete-account`** — Requires typing the signed-in email and confirming in a modal dialog before calling `POST deleteaccount.php`.

### Admin Portal
- **`/admin/dashboard`** — Displays live counts computed strictly from `GET get_appointments.php` (Total, Upcoming, Completed, Cancelled), debounced search, status filters, responsive table (desktop) / cards (mobile), and backend authorization gap banner.
- **`/admin/appointments/:id`** — Full booking details, estimated price from local catalog, optional hairstyle image, and `Mark as Completed` action (`POST update_appointment_status.php`) with confirmation dialog.
- **`/admin/profile`** — Loads/updates the signed-in admin's profile photo using `getprofile.php` and `updateprofile.php` (no hardcoded admin email; missing iOS endpoints `get_admin_profile.php` and `update_admin_profile_image.php` are documented).

## Database Overview (`smartsalon_db`)

| Table | Key Columns |
| --- | --- |
| `users` | `id`, `role`, `username`, `email`, `phone`, `password` (bcrypt), `profile_image` |
| `appointments` | `id`, `user_email`, `service`, `appointment_date`, `appointment_time`, `hairstyle_image`, `address`, `payment_option`, `status` |
| `password_reset_otps` | `email` (PK), `otp_hash`, `expires_at`, `attempts` |

Note: `appointments` has no `created_at`, `price`, or payment verification columns.

## API Mapping Summary

Full field-by-field mapping and diff notes between the workspace copy (`../smartsalon_api/`) and the live XAMPP server (`/Applications/XAMPP/xamppfiles/htdocs/smartsalon_api/`) are documented in [docs/API_MATRIX.md](docs/API_MATRIX.md).

## Feature Comparison vs iOS App

| Feature | iOS App | Web App |
| --- | --- | --- |
| Auth (Login / Signup / OTP Reset) | SwiftUI + `URLSession` | React + Axios against same PHP endpoints |
| Salon Catalog & Pricing | Hardcoded locally in `MySalon.swift` | Same local catalog, clearly labeled |
| Booking & Checkout | Razorpay test key client-side + COD | COD (`post_appointments.php`) + Razorpay Standard Checkout (`create_razorpay_order.php` → `verify_razorpay_payment.php`) for UPI & Card; see [docs/RAZORPAY_SETUP.md](docs/RAZORPAY_SETUP.md) |
| Bookings & Cancel | `customer_appointment.php` + `cancel_appointment.php` | Same APIs with confirmation modal |
| Profile Photo Upload | `updateprofile.php` | Same endpoint (`multipart/form-data`, ≤ 5 MB) |
| Admin Dashboard & Status | `get_appointments.php` + `update_appointment_status.php` | Same APIs + search/filter + UI role gate + auth gap warning |
| Admin Profile | References missing `get_admin_profile.php` / `update_admin_profile_image.php` | Uses existing `getprofile.php` / `updateprofile.php` with signed-in email |
| Face-Shape Try-On | Native MediaPipe `face_landmarker.task` | Browser `@mediapipe/tasks-vision` + exact same model & math |
| SLM / RAG | Not present in project | Not invented |

## Verification Performed & Actual Results

### 1. TypeScript & Production Build
- `npm run typecheck` (`tsc --noEmit`): **Passed (0 errors)**
- `npm run build` (`tsc -b && vite build`): **Passed** (35 lazy-split chunks, built cleanly after final modal-backdrop fix)

### 2. Synthetic API Integration Tests (via Vite `/api` proxy → live XAMPP PHP → MySQL)
Ran 21 automated checks using temporary synthetic accounts (`webtest_cust_<ts>@example.com`, `webtest_admin_<ts>@example.com`): **21/21 passed**:
- `signup.php` (customer & admin)
- `login.php` (valid customer, wrong role rejected, wrong password rejected, valid admin)
- `resetpassword.php` (generic safe response for nonexistent synthetic email — **no live email sent**)
- `getprofile.php` (customer & admin)
- `updateprofile.php` (multipart upload of 1×1 synthetic PNG — note: that single synthetic PNG file remains in `htdocs/smartsalon_api/uploads/profile_images/` since we did not modify the XAMPP folder)
- `post_appointments.php` (2 synthetic Cash on Delivery bookings)
- `customer_appointment.php` (lists both bookings)
- `get_appointments.php` (admin list sees both synthetic bookings)
- `update_appointment_status.php` (marks Completed; verifies already-Completed lock)
- `cancel_appointment.php` (cancels second synthetic booking)
- Confirmed `get_admin_profile.php` returns HTTP 404 (missing endpoint)
- `deleteaccount.php` (cleaned up both synthetic accounts & bookings)

### 3. Interactive Browser Verification (`http://localhost:5173`)
Verified using a temporary synthetic customer account (`ui_verify_20261222@example.com`), subsequently deleted through the UI:
- **Passed:** Desktop `/login` (1280×800), `/signup` live password rules + submission, customer login, `/customer/home` greeting & carousel image, `/customer/salon` gallery & service selection, `/customer/book` 4-step COD booking (confirmed ID `#18`, UPI/Card disabled), `/customer/bookings` cancel flow (moved from Upcoming to Cancelled), `/customer/try-on` all 5 hairstyle tabs & preview modal, `/customer/profile`, responsive mobile (`390×844`) & tablet (`768×1024`) checks (0 horizontal overflow, 0 console errors, 0 failed network requests, 0 broken images), and `/customer/delete-account` permanent deletion.
- **Visual defect caught & fixed:** Browser verification noticed modal backdrops (`ConfirmDialog` and preview modal) were clipped inside the animated content pane because of `animation-fill-mode: both` holding a `transform`. Fixed by portaling both modals to `document.body` and switching `.animate-fade-in` to `backwards`, then rebuilt cleanly.

### Not Tested (Honest Scope)
- Real email OTP delivery (`resetpassword.php` / `newpassword.php` end-to-end) was **not** triggered against a real inbox to avoid modifying real accounts or sending external emails.
- Live webcam face-landmark inference with a real human face was **not** tested automatically in the headless browser (photo upload & gallery UI were verified; WASM runtime requires internet access to jsDelivr CDN when first invoked).
- Interactive browser walkthrough of `/admin/*` pages was **not** run via the browser subagent (the underlying `get_appointments.php` and `update_appointment_status.php` endpoints were verified in the 21-check API test, and all Admin components type-checked and built cleanly).
- Online payments (UPI / Card via Razorpay): PHP syntax (`php -l`), additive `payment_orders` migration (`001_create_payment_orders.sql`), frontend typecheck/build, and `HTTP 503 GATEWAY_NOT_CONFIGURED` guards were verified. **End-to-end Razorpay Test Mode checkout was not yet run** because `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` have not been added to `razorpay_config.local.php` / server env yet. See [docs/RAZORPAY_SETUP.md](docs/RAZORPAY_SETUP.md).

## Known Limitations & Security Blockers (Before Production)

1. **No Server-Side Sessions / JWT / RBAC (Critical):** `login.php` returns JSON user metadata without setting a session cookie or issuing a token. All other endpoints (`get_appointments.php`, `update_appointment_status.php`, `getprofile.php`, `updateprofile.php`, `customer_appointment.php`, `post_appointments.php`, `cancel_appointment.php`, `deleteaccount.php`) trust client-supplied parameters with no auth verification. React route guards only protect the UI — **do not deploy publicly until PHP enforces server-side auth & RBAC.**
2. **Self-Selected Admin Signup:** `signup.php` accepts `role=admin` from any caller.
3. **Online Payment Credentials & Auth:** Server-verified Razorpay Standard Checkout (`create_razorpay_order.php`, `verify_razorpay_payment.php`, `record_razorpay_failure.php`, `razorpay_webhook.php`, `payment_orders` table) is implemented and documented in [docs/RAZORPAY_SETUP.md](docs/RAZORPAY_SETUP.md), but requires `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in server env / `razorpay_config.local.php` before Test Mode or Live Mode payments can run. Note also that `user_email` ownership checks still rely on the legacy stateless backend until PHP sessions/JWT are added.
4. **No Live Catalog / Availability API:** Salon info, service prices, ₹30 discount, and the 9 time slots are static client constants matching the iOS app.
5. **No Profile Text Edit API:** `updateprofile.php` only accepts `profile_image`; username and phone are read-only.
6. **Cancellation Key Limitation:** `cancel_appointment.php` matches `(user_email, service, appointment_date, appointment_time)` rather than appointment `id`.
7. **Missing Admin Profile Endpoints:** `get_admin_profile.php` and `update_admin_profile_image.php` referenced in `Admin.swift` do not exist.
8. **CORS Headers:** Live PHP scripts do not send CORS headers. Production deployment must serve the web app from the same origin (reverse proxy `/api` → PHP) or add strict origin-allowlisted CORS headers on the server.
9. **MediaPipe WASM CDN:** `faceShapeService.ts` loads the WASM runtime from `cdn.jsdelivr.net` while loading `face_landmarker.task` locally from `/assets/models/face_landmarker.task`.

## Production Deployment Notes

1. Build the static bundle: `npm run build` (outputs to `web-app/dist/`).
2. Configure `VITE_API_BASE_URL` and `VITE_MEDIA_BASE_URL` to your HTTPS API origin (or `/api` behind a same-origin Nginx/Apache reverse proxy) **before** building.
3. Configure SPA history fallback so unknown paths serve `dist/index.html` (required for React Router routes like `/customer/home` or `/admin/dashboard`).
4. Serve over HTTPS (required for browser `getUserMedia` camera access in `/customer/try-on`).
5. **Before allowing real users:** Implement server-side PHP sessions/JWT + role checks, disable public `role=admin` signup, rotate any credentials previously committed to PHP source, and add server-side payment order/signature verification if online payments are required.
