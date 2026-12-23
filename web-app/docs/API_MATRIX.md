# Smart Salon — Feature & API Matrix

Verified directly from the iOS Swift source, `/Applications/XAMPP/xamppfiles/htdocs/smartsalon_api/` (live XAMPP server), `../smartsalon_api/` (workspace copy), and `../smartsalon_db/smartsalon_db-2.sql`.

## 1. PHP API Endpoint Inventory

| Endpoint | Method | Content-Type / Input | Exact Field Names | Response Shape | Live vs Repo Copy Diff | Auth / Role Check | CORS Header |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `test_db.php` | GET | none | none | Plain text: `Database connection successful` | Identical | None | None |
| `login.php` | POST | `application/x-www-form-urlencoded` | `email`, `password`, `role` (`customer` \| `admin`) | `{ status: boolean, message: string, user_id?: number, username?: string, role?: string }` | Identical | Verifies password (`password_verify` + upgrades legacy plaintext) & role match; **issues no session/JWT** | None |
| `signup.php` | POST | `application/x-www-form-urlencoded` | `role`, `username`, `email`, `phone`, `password` | `{ status: boolean, message: string, user_id?: number }` | Identical | None; hashes password; accepts client-supplied `role` | None |
| `resetpassword.php` | POST | `application/x-www-form-urlencoded` | `email` | `{ status: boolean, message: string }` | **Differs:** live copy has SMTP configured; repo copy has placeholder strings (never copy SMTP secrets to web) | Generates 6-digit OTP hash in `password_reset_otps`, expires in 10 min | None |
| `newpassword.php` | POST | `application/x-www-form-urlencoded` | `email`, `otp`, `new_password` | `{ status: boolean, message: string }` | Identical | Verifies OTP hash, expiry, `< 5` attempts, and password rules (`8+`, uppercase, digit, special, no spaces) | None |
| `getprofile.php` | GET | Query string | `email` | `{ status: boolean, data?: { username, email, phone, profile_image }, message?: string }` | **Differs:** live uses `LOWER(email)`, `COALESCE(phone,'')`, HTTP 400/404/500, **no CORS** | **NONE** — trusts `email` query param | Live: **None** (repo: `*`) |
| `updateprofile.php` | POST | `multipart/form-data` | `email`, `profile_image` (file) | `{ status: boolean, message?: string, image_url?: string }` | **Differs:** live validates MIME via `finfo` (`image/jpeg`, `image/png`, `image/webp`), max 5 MB, random hex filename, **no CORS** | **NONE** — trusts `email` field; only updates `profile_image` | Live: **None** (repo: `*`) |
| `get_appointments.php` | GET | none | none | `{ status: boolean, appointments?: Array<{ id, user_email, customer_name, service, appointment_date, appointment_time, hairstyle_image, address, status, payment_option }>, message?: string }` | **Differs:** live uses `LEFT JOIN`, no `created_at`, orders by date/time/id DESC, **no CORS** | **NONE** — returns all customer records | Live: **None** (repo: `*`) |
| `post_appointments.php` | POST | JSON or form data | `user_email`, `service`, `appointment_date`, `appointment_time`, `hairstyle_image` (optional), `address`, `payment_option` (optional) | `{ status: boolean, message: string, appointment_id?: number }` | Identical | **NONE** — forces `status='Upcoming'`; **no payment verification** | `*` (POST) |
| `customer_appointment.php` | GET | Query string | `email` | `{ status: boolean, appointments?: Array<{ service, appointment_date, appointment_time, status }>, message?: string }` | Identical | **NONE** — trusts `email` query param; omits `id`, `address`, `payment_option`, `hairstyle_image` | None |
| `cancel_appointment.php` | POST | `application/x-www-form-urlencoded` | `email`, `service`, `appointment_date`, `appointment_time` | `{ status: boolean, message: string }` | Identical | **NONE** — matches 4 fields instead of `id` | None |
| `update_appointment_status.php` | POST | `application/x-www-form-urlencoded` | `id`, `status` | `{ status: boolean, message: string }` | Identical | **NONE** — blocks only when current status is `'Completed'`; accepts arbitrary status string | None |
| `deleteaccount.php` | POST | `application/x-www-form-urlencoded` | `email` | `{ status: boolean, message: string }` | Identical | **NONE** — deletes appointments, OTPs, and user row in a transaction | None |
| `get_admin_profile.php` | — | Referenced in `Admin.swift:716` | — | **DOES NOT EXIST** | Missing in both copies | N/A | N/A |
| `update_admin_profile_image.php` | — | Referenced in `Admin.swift:765` | — | **DOES NOT EXIST** | Missing in both copies | N/A | N/A |

## 2. iOS → Web Feature Parity Matrix

| Feature / Screen | iOS Source | Backend API | Web Implementation | Status / Caveat |
| --- | --- | --- | --- | --- |
| Splash / Brand Welcome | `SplashScreen.swift` | None | Brand mark & gradient auth hero | Complete |
| Login (Role, Email, Password) | `Login.swift` | `POST login.php` | `/login` | Live API; no server token/session issued |
| Sign Up (Role, Username, Email, Phone, Password rules) | `SignUp.swift` | `POST signup.php` | `/signup` | Live API; preserves iOS password rules |
| Forgot / Reset Password (OTP) | `ResetPassword.swift` | `POST resetpassword.php`, `POST newpassword.php` | `/reset-password` | Live API; requires configured server SMTP |
| Customer Home + Hairstyle Carousel | `HomePage.swift` | None (local assets `ActorHair1`–`11`) | `/customer/home` | Complete with all 11 iOS slides |
| Suriya Salon Page & Local Services | `MySalon.swift` | None (local catalog & prices) | `/customer/salon` | Labeled as local catalog (not server-driven) |
| Booking Wizard (Date, Time, Review) | `SlotBooking.swift`, `TimeBooking.swift`, `BookingCheckout.swift` | None until submit | `/customer/book` | Standard 9 iOS slots; ₹30 discount capped at amount; no live slot conflict API |
| Payment — Cash on Delivery | `Payment.swift` | `POST post_appointments.php` | `/customer/book` (Payment step) | Supported; confirms only after `status: true` |
| Payment — UPI / Card (Razorpay) | `Payment.swift` | **Missing** (no order/signature verification) | Shown as **Unavailable on Web** | Blocked safely — iOS test key NOT used |
| Customer Bookings & Cancel | `BookingConfirmation.swift` | `GET customer_appointment.php`, `POST cancel_appointment.php` | `/customer/bookings` | Tabs: Upcoming / Completed / Cancelled; cancel matches 4 fields (backend limitation) |
| Customer Profile View & Photo Upload | `Profile.swift` | `GET getprofile.php`, `POST updateprofile.php` | `/customer/profile` | Name/phone read-only (no update endpoint) |
| Delete Account | `DeleteAccountPage.swift` | `POST deleteaccount.php` | `/customer/delete-account` | Explicit confirmation dialog + typed email check before calling API |
| Admin Dashboard & Appointment List | `Admin.swift` | `GET get_appointments.php` | `/admin/dashboard` | Live counts computed from API response; search/filter; **UI-gated only (no backend RBAC)** |
| Admin Appointment Details & Status Update | `Admin.swift` | `POST update_appointment_status.php` | `/admin/appointments/:id` | Supports Mark as Completed (also displays full details & image if present) |
| Admin Profile & Logout | `Admin.swift` | Uses `getprofile.php` / `updateprofile.php` (missing `get_admin_profile.php` / `update_admin_profile_image.php`) | `/admin/profile` | Uses logged-in admin email (no hardcoded email) |
| AI Face-Shape Analysis | `TryHairstyles.swift`, `FaceLandmarkManager.swift`, `FaceShapeAnalyzer.swift` | Local `face_landmarker.task` (no server AI) | `/customer/try-on` (`@mediapipe/tasks-vision`) | Camera + image upload; exact iOS landmark math; no SLM/RAG invented |
| Hairstyle Recommendations & Preview | `CheckStyles.swift`, `HairstyleTryOnView.swift` | Local assets (`Hairstyles/*`) | `/customer/try-on` | All 5 shape catalogs (`Diamond`, `Heart`, `Oval`, `Round`, `Square`) |
| Logout | `Profile.swift`, `Admin.swift` | Client-side only (no server logout endpoint) | Clears `sessionStorage` & redirects to `/login` | Complete |
