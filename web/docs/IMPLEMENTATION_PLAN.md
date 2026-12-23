# Smart Salon Web App — Implementation Plan (12-Stage Migration)

This document captures **Stage 01 (Analyse the existing workspace)** from `Android_to_Web_Step_by_Step_Prompts.pdf`, adapted faithfully to the actual Smart Salon **iOS** (SwiftUI) application, PHP backend, and MySQL database.

## 1. Source Verification Summary

| Component | Path | Status / Notes |
| --- | --- | --- |
| iOS App (primary) | `../Smart Salon/Smart Salon/` | SwiftUI app (`Smart Salon 2/Smart Salon` is byte-for-byte identical) |
| PHP API (repo copy) | `../smartsalon_api/` | 13 PHP files + PHPMailer via Composer |
| PHP API (live XAMPP) | `/Applications/XAMPP/xamppfiles/htdocs/smartsalon_api/` | **Live server** responding at `http://localhost/smartsalon_api/`. Differs slightly on `get_appointments.php`, `getprofile.php`, `updateprofile.php`, and `resetpassword.php` (verified from source; see `API_MATRIX.md`). |
| MySQL Schema | `../smartsalon_db/smartsalon_db-2.sql` | Database `smartsalon_db` with 3 tables: `users`, `appointments`, `password_reset_otps` |
| Migration Guide | `Android_to_Web_Step_by_Step_Prompts.pdf` | 12-step roadmap (no SLM/RAG exists in this project) |

> **Protection guarantee:** The iOS app, PHP API files (both copies), and MySQL schema/data are untouched. No SQL dump, real user records, SMTP credentials, or payment keys are copied into `web-app/`.

## 2. Database Schema Overview (`smartsalon_db`)

Only table structures and columns used by the workflows are documented (no real user records):

- **`users`**: `id` (int PK AI), `role` (varchar(50)), `username` (varchar(100)), `email` (varchar(255)), `phone` (varchar(30) nullable), `password` (varchar(255), bcrypt via `password_hash`; `login.php` upgrades legacy plaintext matches), `profile_image` (varchar(255) nullable, relative path like `uploads/profile_images/<hash>.<ext>`).
- **`appointments`**: `id` (int PK AI), `user_email` (varchar(255)), `service` (varchar(255)), `appointment_date` (date), `appointment_time` (time), `hairstyle_image` (varchar(500) nullable), `address` (text nullable), `payment_option` (varchar(100) nullable), `status` (varchar(50), default `'Upcoming'`).
- **`password_reset_otps`**: `email` (varchar(255) PK), `otp_hash` (varchar(255)), `expires_at` (datetime), `attempts` (tinyint unsigned, default `0`).

Note: `appointments` has **no** `created_at` column, **no** `price` column, **no** payment order/signature columns, and **no** foreign keys.

## 3. Roles & Navigation Map

| Role | iOS Entry | Web Routes | Notes |
| --- | --- | --- | --- |
| Public | `SplashScreen` → `LoginPage`, `SignUpPage`, `ResetPasswordView` | `/`, `/login`, `/signup`, `/reset-password` | Role choices: `Customer`, `Admin` |
| Customer | `Tabbar` (`HomeView`, `MySalonView`, `ProfilePage`) + pushed booking/AI screens | `/customer/home`, `/customer/salon`, `/customer/book`, `/customer/bookings`, `/customer/try-on`, `/customer/profile`, `/customer/delete-account` | Responsive desktop sidebar + mobile bottom tab bar |
| Admin | `AdminMainView` (`AdminDashboardView`, `AdminBookingDetailsView`, `AdminProfileView`) | `/admin/dashboard`, `/admin/appointments/:id`, `/admin/profile` | Protected in UI by verified `login.php` role; backend lacks server-side RBAC (see Section 5) |

## 4. Brand & Design System (from SwiftUI source)

- **Brand name:** `SMART SALON` / tagline: `Best Stylist For You` / logo mark: navy circle (`#121733`) with gold gradient italic serif `S` (`#FFE685` → `#F2AD2E`), scissors & sparkle accents.
- **Pink gradient palette:**
  - Top/light pink: `#FFC2E0` (`rgb(1.0, 0.76, 0.88)`)
  - Mid pink: `#FA99C7` (`rgb(0.98, 0.60, 0.78)`)
  - Bottom/rose pink: `#F26BA6` (`rgb(0.95, 0.42, 0.65)`)
- **Accent colors:** Plum `#6E2961` (`rgb(0.43, 0.16, 0.38)`), Berry `#AD3375` (`rgb(0.68, 0.20, 0.46)`), Navy `#121733`, Gold `#F2AD2E` / `#FFE685`.
- **Surfaces & Controls:** Rounded white cards (`rgba(255,255,255,0.92)`–`0.95`), rounded white pill inputs, black/dark primary CTA buttons (`#0D0D12`), green completed/success accents, amber upcoming accents, red destructive/cancelled accents.
- **Responsive adaptation:** Desktop uses a structured shell (left sidebar navigation + crisp main content grid, max-width containers, multi-column cards and data tables). Tablet adapts to 2-column grids. Mobile provides a clean bottom navigation bar matching the iOS tabs without stretching phone UI onto desktop.

## 5. Security, Payment & Feature Gaps (Honest Boundaries)

1. **Missing server-side session / JWT / RBAC:**
   - `login.php` verifies credentials and returns `{ status, message, user_id, username, role }`, but does **not** create a PHP session cookie, JWT, or API token.
   - `get_appointments.php`, `update_appointment_status.php`, `getprofile.php`, `updateprofile.php`, `customer_appointment.php`, `post_appointments.php`, `cancel_appointment.php`, and `deleteaccount.php` do **not** verify caller identity or role on the server.
   - **Web mitigation:** The web app stores only the authenticated `login.php` result in `sessionStorage` (cleared on logout / tab close), never allows overriding the queried email with user input, enforces role-based route guards in React Router, and surfaces a clear warning banner on sensitive screens explaining that server-side authorization must be added to PHP before any public/production deployment.
2. **Missing secure online payment verification:**
   - `Payment.swift` opens Razorpay client-side with a hardcoded test key and calls `post_appointments.php` with only `payment_option` (no server order ID, no payment ID verification, no HMAC signature check).
   - **Web mitigation:** The Razorpay test key is **not** copied or used. Online options (`UPI`, `Debit / Credit Card`) are shown as **Unavailable on Web** with an explanation. Only `Cash on Delivery` (Pay at Salon) submits to `post_appointments.php`, and confirmation is shown only after the API returns `status: true`.
3. **Hardcoded local salon catalog & prices:**
   - Suriya Salon details (`No:209, Chennai–Bangalore Highway, Thandalam`, rating `4.8`, status `Open Now`), the 12 services, prices (`₹100`–`₹5,000`), flat `₹30` discount (`min(30, max(0, amount))`), and the 9 time slots (`09:00 AM`–`04:00 PM`, `06:00 PM`) are all defined locally in Swift — there is no backend API for services, prices, or live slot availability. Clearly labeled in the UI.
4. **Profile editing limitation:**
   - `updateprofile.php` only updates `profile_image` (JPG/PNG/WEBP ≤ 5 MB). Username and phone cannot be edited via any existing endpoint.
5. **Missing admin profile endpoints referenced by iOS:**
   - `Admin.swift` calls `get_admin_profile.php` and `update_admin_profile_image.php`, which **do not exist** in `smartsalon_api`. Web uses existing `getprofile.php` and `updateprofile.php` with the logged-in admin's email (never hardcoding an admin email).
6. **Cancellation key limitation:**
   - `customer_appointment.php` omits `id`, so `cancel_appointment.php` matches `(user_email, service, appointment_date, appointment_time)`. Duplicate bookings at the exact same slot would cancel together.
7. **Signup role acceptance:**
   - `signup.php` accepts `role` directly from the client (`customer` or `admin`) with no invite/approval gate. Preserved as the existing iOS screen's behavior and documented as a backend security risk.
8. **AI / SLM / RAG:**
   - No SLM or RAG pipeline exists anywhere in the project — **nothing invented**.
   - What **does** exist: local **MediaPipe Face Landmarker** (`face_landmarker.task`, 3.6 MB) + ratio-based `FaceShapeAnalyzer` (landmarks 234, 454, 152, 10) + 51 local hairstyle images grouped by `Diamond`, `Heart`, `Oval`, `Round`, `Square`.
   - **Web implementation:** Adapted using `@mediapipe/tasks-vision` running the exact `face_landmarker.task` model locally in the browser with webcam (`getUserMedia`) and photo-upload fallback, matching the exact iOS landmark ratio math, plus the hairstyle gallery and preview (`HairstyleTryOnView` is a clean preview/compare card with optional photo overlay). Note: `FaceShapeAnalyzer.swift` never returns `"Heart"` (ratio branches only return `Oval`, `Round`, `Square`, `Diamond`), though `FaceShapeStyles` includes a `Heart` group — we preserve the exact iOS detection formula and allow manual shape browsing (including Heart) so all 5 style groups are accessible.

## 6. Environment & Backend URL Setup

- iOS hardcoded URL: `http://localhost/smartsalon_api/`
- Web app uses **`VITE_API_BASE_URL`** via `.env` / `.env.example`:
  - **Local dev:** `/api` (proxied by Vite `server.proxy` to `VITE_DEV_PROXY_TARGET`, default `http://localhost/smartsalon_api`, avoiding CORS changes to PHP).
  - **Production:** Full HTTPS origin where the PHP API is deployed (e.g., `https://api.example.com/smartsalon_api`). No `localhost` hardcoded in source.

## 7. 12-Stage Execution Roadmap

1. Analyse workspace (complete)
2. Initialize React + Vite + TypeScript project in `../web-app/`
3. Design system tokens, reusable components, responsive Customer/Admin layouts
4. Centralized Axios API client, Vite proxy, modular API services
5. Authentication & role-based route protection (`login`, `signup`, OTP `resetpassword`/`newpassword`)
6. Customer Home & Admin Dashboard (live API data, zero invented stats)
7. Suriya Salon, Booking wizard, My Bookings (cancel), Profile (photo upload, reset password, delete account), Admin booking details & status update
8. Real MediaPipe Face-Shape Analyzer & Hairstyle Gallery/Preview (no invented SLM/RAG)
9. UI/UX refinement (focus rings, keyboard nav, loading skeletons, empty/error states, confirmations, toasts)
10. Cross-platform data verification against live `smartsalon_api` & MySQL using synthetic test accounts
11. Performance optimization (lazy routes, optimized assets, `npm run build` & `tsc`)
12. Final audit and comprehensive `web-app/README.md`
