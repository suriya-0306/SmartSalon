-- Additive migration for Razorpay Standard Checkout.
-- Does NOT alter existing `users`, `appointments`, or `password_reset_otps` tables.

CREATE TABLE IF NOT EXISTS `payment_orders` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `razorpay_order_id` varchar(100) NOT NULL,
  `razorpay_payment_id` varchar(100) DEFAULT NULL,
  `user_email` varchar(255) NOT NULL,
  `service` varchar(255) NOT NULL,
  `appointment_date` date NOT NULL,
  `appointment_time` time NOT NULL,
  `hairstyle_image` varchar(500) DEFAULT NULL,
  `address` text NOT NULL,
  `payment_option` varchar(100) NOT NULL,
  `amount_paise` int(11) NOT NULL,
  `currency` varchar(10) NOT NULL DEFAULT 'INR',
  `payment_status` varchar(20) NOT NULL DEFAULT 'created',
  `appointment_id` int(11) DEFAULT NULL,
  `failure_reason` varchar(255) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `verified_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_razorpay_order_id` (`razorpay_order_id`),
  UNIQUE KEY `uniq_razorpay_payment_id` (`razorpay_payment_id`),
  KEY `idx_payment_orders_user_email` (`user_email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
