<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/config.php";
require_once __DIR__ . "/razorpay_config.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "status" => false,
        "message" => "Only POST method allowed"
    ]);
    exit;
}

if (!smartsalon_razorpay_configured()) {
    http_response_code(503);
    echo json_encode([
        "status" => false,
        "code" => "GATEWAY_NOT_CONFIGURED",
        "message" => "Online payment gateway is not configured on the server yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server environment variables or razorpay_config.local.php."
    ]);
    exit;
}

$rawBody = file_get_contents("php://input");
$input = json_decode($rawBody ?: "", true);
if (!is_array($input)) {
    $input = [];
}

$userEmail       = strtolower(trim((string) ($input["user_email"] ?? "")));
$service         = trim((string) ($input["service"] ?? ""));
$appointmentDate = trim((string) ($input["appointment_date"] ?? ""));
$appointmentTime = trim((string) ($input["appointment_time"] ?? ""));
$hairstyleImage  = (string) ($input["hairstyle_image"] ?? "");
$address         = trim((string) ($input["address"] ?? ""));
$paymentOption   = trim((string) ($input["payment_option"] ?? ""));

if (
    $userEmail === "" ||
    $service === "" ||
    $appointmentDate === "" ||
    $appointmentTime === "" ||
    $address === "" ||
    $paymentOption === ""
) {
    http_response_code(400);
    echo json_encode([
        "status" => false,
        "message" => "All booking fields are required to create a payment order."
    ]);
    exit;
}

if (!filter_var($userEmail, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode([
        "status" => false,
        "message" => "Invalid email address."
    ]);
    exit;
}

if ($paymentOption !== "UPI" && $paymentOption !== "Debit / Credit Card") {
    http_response_code(400);
    echo json_encode([
        "status" => false,
        "message" => "Invalid online payment option."
    ]);
    exit;
}

if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $appointmentDate) || !preg_match('/^\d{2}:\d{2}(:\d{2})?$/', $appointmentTime)) {
    http_response_code(400);
    echo json_encode([
        "status" => false,
        "message" => "Invalid appointment date or time format."
    ]);
    exit;
}

$priceInr = smartsalon_service_price_inr($service);
if ($priceInr === null) {
    http_response_code(400);
    echo json_encode([
        "status" => false,
        "message" => "Please select a valid salon service."
    ]);
    exit;
}

// Verify account exists in `users`.
// NOTE: The legacy PHP backend does not yet issue server-side sessions/JWTs.
$userCheck = $conn->prepare("SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1");
if (!$userCheck) {
    http_response_code(500);
    echo json_encode(["status" => false, "message" => "Database error."]);
    exit;
}
$userCheck->bind_param("s", $userEmail);
$userCheck->execute();
$userCheck->store_result();
$userExists = $userCheck->num_rows > 0;
$userCheck->close();

if (!$userExists) {
    http_response_code(404);
    echo json_encode([
        "status" => false,
        "message" => "Account not found. Please sign in again."
    ]);
    exit;
}

$amountPaise = smartsalon_checkout_amount_paise($priceInr);
if ($amountPaise < 100) {
    http_response_code(400);
    echo json_encode([
        "status" => false,
        "message" => "Calculated order amount must be at least ₹1.00."
    ]);
    exit;
}

$keyId = smartsalon_razorpay_key_id();
$keySecret = smartsalon_razorpay_key_secret();

$payload = json_encode([
    "amount" => $amountPaise,
    "currency" => "INR",
    "receipt" => "ss_" . time() . "_" . random_int(1000, 9999),
    "notes" => [
        "service" => $service,
        "user_email" => $userEmail,
    ],
]);

$ch = curl_init("https://api.razorpay.com/v1/orders");
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => $payload,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_USERPWD => $keyId . ":" . $keySecret,
    CURLOPT_HTTPHEADER => ["Content-Type: application/json"],
    CURLOPT_TIMEOUT => 20,
]);

$responseBody = curl_exec($ch);
$curlError = curl_error($ch);
$httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($responseBody === false || $curlError !== "") {
    error_log("Razorpay order cURL error: " . $curlError);
    http_response_code(502);
    echo json_encode([
        "status" => false,
        "message" => "Could not reach Razorpay to create the payment order."
    ]);
    exit;
}

$order = json_decode($responseBody, true);
if ($httpCode < 200 || $httpCode >= 300 || !is_array($order) || empty($order["id"])) {
    $gatewayMsg = is_array($order) && isset($order["error"]["description"])
        ? (string) $order["error"]["description"]
        : "Razorpay rejected order creation.";
    http_response_code(502);
    echo json_encode([
        "status" => false,
        "message" => $gatewayMsg
    ]);
    exit;
}

$orderId = (string) $order["id"];
$currency = (string) ($order["currency"] ?? "INR");
$orderAmount = (int) $order["amount"];

$insert = $conn->prepare("
    INSERT INTO payment_orders (
        razorpay_order_id,
        user_email,
        service,
        appointment_date,
        appointment_time,
        hairstyle_image,
        address,
        payment_option,
        amount_paise,
        currency,
        payment_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'created')
");

if (!$insert) {
    error_log("payment_orders insert prepare failed: " . $conn->error);
    http_response_code(500);
    echo json_encode([
        "status" => false,
        "message" => "Could not persist payment order. Ensure migration 001_create_payment_orders.sql has been applied."
    ]);
    exit;
}

$insert->bind_param(
    "ssssssssis",
    $orderId,
    $userEmail,
    $service,
    $appointmentDate,
    $appointmentTime,
    $hairstyleImage,
    $address,
    $paymentOption,
    $orderAmount,
    $currency
);

if (!$insert->execute()) {
    error_log("payment_orders insert failed: " . $insert->error);
    $insert->close();
    http_response_code(500);
    echo json_encode([
        "status" => false,
        "message" => "Could not store the payment order on the server."
    ]);
    exit;
}

$insert->close();
$conn->close();

// Return ONLY Key ID and order details (never Key Secret).
echo json_encode([
    "status" => true,
    "order_id" => $orderId,
    "amount" => $orderAmount,
    "currency" => $currency,
    "key_id" => $keyId,
    "service" => $service,
]);
