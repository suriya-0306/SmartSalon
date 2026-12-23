<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/config.php";
require_once __DIR__ . "/razorpay_config.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["status" => false, "message" => "Only POST method allowed"]);
    exit;
}

$webhookSecret = smartsalon_razorpay_webhook_secret();
if ($webhookSecret === "") {
    http_response_code(503);
    echo json_encode(["status" => false, "message" => "Webhook secret is not configured."]);
    exit;
}

$rawBody = file_get_contents("php://input") ?: "";
$signature = trim((string) ($_SERVER["HTTP_X_RAZORPAY_SIGNATURE"] ?? ""));

if ($signature === "") {
    http_response_code(400);
    echo json_encode(["status" => false, "message" => "Missing webhook signature."]);
    exit;
}

$expected = hash_hmac("sha256", $rawBody, $webhookSecret);
if (!hash_equals($expected, $signature)) {
    http_response_code(400);
    echo json_encode(["status" => false, "message" => "Invalid webhook signature."]);
    exit;
}

$payload = json_decode($rawBody, true);
if (!is_array($payload)) {
    http_response_code(400);
    echo json_encode(["status" => false, "message" => "Invalid JSON payload."]);
    exit;
}

$event = (string) ($payload["event"] ?? "");
$paymentEntity = $payload["payload"]["payment"]["entity"] ?? null;
if (!is_array($paymentEntity)) {
    echo json_encode(["status" => true, "ignored" => true]);
    exit;
}

$orderId   = trim((string) ($paymentEntity["order_id"] ?? ""));
$paymentId = trim((string) ($paymentEntity["id"] ?? ""));

if ($orderId === "") {
    echo json_encode(["status" => true, "ignored" => true]);
    exit;
}

$conn->begin_transaction();

try {
    $lookup = $conn->prepare("
        SELECT id, user_email, service, appointment_date, appointment_time,
               hairstyle_image, address, payment_option, payment_status, appointment_id
        FROM payment_orders
        WHERE razorpay_order_id = ?
        LIMIT 1
        FOR UPDATE
    ");
    $lookup->bind_param("s", $orderId);
    $lookup->execute();
    $order = $lookup->get_result()->fetch_assoc();
    $lookup->close();

    if (!$order) {
        $conn->commit();
        echo json_encode(["status" => true, "ignored" => true]);
        exit;
    }

    if ($event === "payment.captured") {
        // Deduplicate: only create appointment if not already paid.
        if ((string) $order["payment_status"] !== "paid") {
            $insert = $conn->prepare("
                INSERT INTO appointments (
                    user_email, service, appointment_date, appointment_time,
                    hairstyle_image, address, payment_option, status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Upcoming')
            ");
            $insert->bind_param(
                "sssssss",
                $order["user_email"],
                $order["service"],
                $order["appointment_date"],
                $order["appointment_time"],
                $order["hairstyle_image"],
                $order["address"],
                $order["payment_option"]
            );
            $insert->execute();
            $appointmentId = (int) $insert->insert_id;
            $insert->close();

            $markPaid = $conn->prepare("
                UPDATE payment_orders
                SET payment_status = 'paid',
                    razorpay_payment_id = ?,
                    appointment_id = ?,
                    verified_at = NOW(),
                    failure_reason = NULL
                WHERE razorpay_order_id = ?
            ");
            $markPaid->bind_param("sis", $paymentId, $appointmentId, $orderId);
            $markPaid->execute();
            $markPaid->close();
        }
    } elseif ($event === "payment.failed") {
        if ((string) $order["payment_status"] !== "paid") {
            $reason = substr((string) ($paymentEntity["error_description"] ?? "Payment failed"), 0, 250);
            $fail = $conn->prepare("
                UPDATE payment_orders
                SET payment_status = 'failed', failure_reason = ?
                WHERE razorpay_order_id = ? AND payment_status <> 'paid'
            ");
            $fail->bind_param("ss", $reason, $orderId);
            $fail->execute();
            $fail->close();
        }
    }

    $conn->commit();
    echo json_encode(["status" => true]);
} catch (Throwable $error) {
    $conn->rollback();
    error_log("Razorpay webhook error: " . $error->getMessage());
    http_response_code(500);
    echo json_encode(["status" => false, "message" => "Webhook processing failed."]);
}

$conn->close();
