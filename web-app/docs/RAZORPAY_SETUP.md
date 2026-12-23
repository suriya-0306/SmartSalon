# Razorpay Standard Checkout Integration

This document describes the server-side Razorpay Standard Checkout flow added alongside the existing Smart Salon PHP API (`smartsalon_api`). No existing iOS app files, existing PHP API contracts, or existing database tables (`users`, `appointments`, `password_reset_otps`) were modified.

## 1. Environment Variables (Server-Side Only)

Set these in your Apache/PHP environment OR in an untracked local file `/Applications/XAMPP/xamppfiles/htdocs/smartsalon_api/razorpay_config.local.php` (copied from `razorpay_config.example.php`):

| Variable | Purpose | Exposed to Browser? |
| --- | --- | --- |
| `RAZORPAY_KEY_ID` | Razorpay API Key ID (`rzp_test_...` for Test Mode, `rzp_live_...` for Live Mode) | Returned only in `create_razorpay_order.php` response |
| `RAZORPAY_KEY_SECRET` | Razorpay API Key Secret for order creation and HMAC-SHA256 verification | **Never** |
| `RAZORPAY_WEBHOOK_SECRET` | Secret for verifying `X-Razorpay-Signature` on `razorpay_webhook.php` | **Never** |

## 2. Database Migration (Additive)

File: `/Applications/XAMPP/xamppfiles/htdocs/smartsalon_api/migrations/001_create_payment_orders.sql`

Creates a single new table `payment_orders` without modifying any existing table:
- `razorpay_order_id` (`UNIQUE`)
- `razorpay_payment_id` (`UNIQUE`, nullable until paid)
- `user_email`, `service`, `appointment_date`, `appointment_time`, `hairstyle_image`, `address`, `payment_option`
- `amount_paise`, `currency` (`INR`)
- `payment_status` (`created` | `paid` | `failed` | `cancelled`)
- `appointment_id` (linked after successful verification)
- `failure_reason`, `created_at`, `verified_at`

Apply via:
```bash
/Applications/XAMPP/xamppfiles/bin/mysql -u root smartsalon_db < /Applications/XAMPP/xamppfiles/htdocs/smartsalon_api/migrations/001_create_payment_orders.sql
```

Status: **Applied locally on `smartsalon_db`**.

## 3. New PHP Endpoints

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `create_razorpay_order.php` | `POST` (JSON) | Validates booking fields, verifies the user exists, calculates authoritative price server-side (`min(30, max(0, price))` discount), creates a Razorpay order, stores it in `payment_orders` (`created`), and returns only `key_id`, `order_id`, `amount`, `currency`, `service`. |
| `verify_razorpay_payment.php` | `POST` (JSON) | Locks the stored `payment_orders` row (`FOR UPDATE`), checks `user_email` matches, prevents duplicate verification (`already_verified: true`), verifies HMAC-SHA256 signature against the **stored** `razorpay_order_id` and server-side `RAZORPAY_KEY_SECRET`, then inserts the appointment from stored order fields and marks the order `paid`. |
| `record_razorpay_failure.php` | `POST` (JSON) | Records `cancelled` or `failed` status on `created` orders only (never overwrites `paid`). |
| `razorpay_webhook.php` | `POST` (JSON) | Verifies `X-Razorpay-Signature` with `RAZORPAY_WEBHOOK_SECRET`, handles `payment.captured` (deduplicated inside a DB transaction) and `payment.failed`. |

## 4. Security Limitation to Note

The legacy Smart Salon PHP backend (`login.php`) does not issue server-side PHP sessions (`$_SESSION`) or JWTs. Both `create_razorpay_order.php` and `verify_razorpay_payment.php` verify that the order belongs to the submitted `user_email` and that the user exists in `users`, and **never** trust client-supplied prices or payment callbacks. Full server-side identity enforcement across the whole API requires a separate session/JWT upgrade.

## 5. Local Test Mode Steps

1. Log in to https://dashboard.razorpay.com/ and switch to **Test Mode**.
2. Go to **Account & Settings → API Keys → Generate Test Key**.
3. Copy `razorpay_config.example.php` to `razorpay_config.local.php` and fill in your Test Mode `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` (plus `RAZORPAY_WEBHOOK_SECRET` if testing webhooks via a tunnel like ngrok).
4. Open `http://127.0.0.1:5173/login`, sign in as a customer, book a service, choose **UPI** or **Debit / Credit Card**, and complete checkout with Razorpay test cards/UPI.
5. Verify the row in `payment_orders` transitions to `payment_status = 'paid'` and a single row is inserted into `appointments`.

## 6. Live Mode Deployment Steps

1. Replace `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` with Live Mode keys via **server environment variables** (never inside React or committed files).
2. Enable HTTPS on both the web app and PHP API domains.
3. Configure a Razorpay Webhook pointing to `https://<your-api-domain>/razorpay_webhook.php` for `payment.captured` and `payment.failed`, and set `RAZORPAY_WEBHOOK_SECRET`.
4. Ensure `razorpay_config.local.php` is excluded from Git and inaccessible over HTTP.

## 7. Verification Status

- PHP syntax (`php -l`) on all 6 files: **Passed**
- MySQL migration (`001_create_payment_orders.sql`): **Applied & verified** (`DESCRIBE payment_orders`)
- Web app typecheck & production build: **Passed**
- **End-to-end Test Mode payment flow**: **Not yet verified** — waiting for a valid Razorpay Test Mode `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `razorpay_config.local.php`.
