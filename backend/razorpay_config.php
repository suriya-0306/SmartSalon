<?php

/**
 * Shared server-side Razorpay configuration and authoritative price catalog.
 *
 * Credentials are read ONLY from server environment variables or an optional
 * local untracked file `razorpay_config.local.php`. Never hardcode secrets here
 * and never send `RAZORPAY_KEY_SECRET` or `RAZORPAY_WEBHOOK_SECRET` to the browser.
 */

$localConfigPath = __DIR__ . '/razorpay_config.local.php';
$localConfig = is_file($localConfigPath) ? require $localConfigPath : [];
if (!is_array($localConfig)) {
    $localConfig = [];
}

function smartsalon_razorpay_env(string $key): string
{
    global $localConfig;
    $env = getenv($key);
    if (is_string($env) && trim($env) !== '') {
        return trim($env);
    }
    return trim((string) ($localConfig[$key] ?? ''));
}

function smartsalon_razorpay_key_id(): string
{
    return smartsalon_razorpay_env('RAZORPAY_KEY_ID');
}

function smartsalon_razorpay_key_secret(): string
{
    return smartsalon_razorpay_env('RAZORPAY_KEY_SECRET');
}

function smartsalon_razorpay_webhook_secret(): string
{
    return smartsalon_razorpay_env('RAZORPAY_WEBHOOK_SECRET');
}

function smartsalon_razorpay_configured(): bool
{
    return smartsalon_razorpay_key_id() !== '' && smartsalon_razorpay_key_secret() !== '';
}

/**
 * Authoritative service price catalog matching iOS MySalon.swift / Admin.swift.
 */
function smartsalon_service_price_inr(string $service): ?int
{
    $catalog = [
        'Haircut'       => 300,
        'Beard Trim'    => 150,
        'Shave'         => 100,
        'Hair Coloring' => 1200,
        'Coloring'      => 1200,
        'Hair Wash'     => 200,
        'Hair Spa'      => 800,
        'Head Massage'  => 400,
        'Facial'        => 600,
        'Manicure'      => 500,
        'Pedicure'      => 600,
        'Hair Styling'  => 350,
        'Bridal Makeup' => 5000,
    ];

    return array_key_exists($service, $catalog) ? $catalog[$service] : null;
}

/**
 * Matches BookingCheckout.swift discount rule: min(30, max(0, amount)).
 */
function smartsalon_checkout_amount_paise(int $servicePriceInr): int
{
    $discount = min(30, max(0, $servicePriceInr));
    $totalInr = max(0, $servicePriceInr - $discount);
    return $totalInr * 100;
}
