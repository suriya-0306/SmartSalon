# Smart Salon — Discovered Defects & Architecture Limitations

This register documents real defects and security gaps observed during inspection and testing, without modifying application business logic.

| ID | Area | Severity | Evidence | Description |
| --- | --- | --- | --- | --- |
| DEF-001 | Backend (`backend/*.php`) | High | `get_appointments.php`, `update_appointment_status.php`, `getprofile.php`, `updateprofile.php`, `customer_appointment.php`, `deleteaccount.php` | `login.php` does not issue a PHP session (`$_SESSION`) or JWT. Protected endpoints trust client-supplied `email` or `id` without server-side RBAC. |
| DEF-002 | Backend (`backend/signup.php`) | High | `signup.php` | Accepts `role=admin` from any unauthenticated caller. |
| DEF-003 | Backend (`backend/cancel_appointment.php`) | Medium | `cancel_appointment.php` | Matches `(user_email, service, appointment_date, appointment_time)` instead of `appointments.id`; duplicate bookings at the same slot cancel together. |
| DEF-004 | Backend (`backend/updateprofile.php`) | Medium | `updateprofile.php` | Missing file extension/MIME allowlist validation on `profile_image` upload. |
| DEF-005 | iOS App (`app/Smart Salon/Customer/Payment.swift`) | Medium | `Payment.swift` | Uses a client-side Razorpay test key without server-side order creation or signature verification (unlike the web flow in `backend/create_razorpay_order.php` + `verify_razorpay_payment.php`). |
| DEF-006 | Backend (`backend/resetpassword.php`) | Low | `resetpassword.php` | Repo copy contains placeholder SMTP credentials; requires real server-side SMTP configuration for OTP delivery. |
