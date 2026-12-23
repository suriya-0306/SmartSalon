<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/config.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["status" => false, "message" => "Only POST method allowed"]);
    exit;
}

$rawBody = file_get_contents("php://input");
$input = json_decode($rawBody ?: "", true);
if (!is_array($input)) {
    $input = [];
}

$orderId   = trim((string) ($input["razorpay_order_id"] ?? ""));
$userEmail = strtolower(trim((string) ($input["user_email"] ?? "")));
$status    = strtolower(trim((string) ($input["status"] ?? "failed")));
$reason    = substr(trim((string) ($input["reason"] ?? "")), 0, 250);

if ($orderId === "" || $userEmail === "") {
    http_response_code(400);
    echo json_encode(["status" => false, "message" => "Order ID and email are required."]);
    exit;
}

$allowedStatus = $status === "cancelled" ? "cancelled" : "failed";

$stmt = $conn->prepare("
    UPDATE payment_orders
    SET payment_status = ?, failure_reason = ?
    WHERE razorpay_order_id = ?
      AND LOWER(user_email) = ?
      AND payment_status = 'created'
");
if ($stmt) {
    $stmt->bind_param("ssss", $allowedStatus, $reason, $orderId, $userEmail);
    $stmt->execute();
    $stmt->close();
}

$conn->close();
echo json_encode(["status" => true]);
