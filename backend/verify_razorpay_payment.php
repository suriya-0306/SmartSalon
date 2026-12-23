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
        "message" => "Online payment verification is not configured on the server."
    ]);
    exit;
}

$rawBody = file_get_contents("php://input");
$input = json_decode($rawBody ?: "", true);
if (!is_array($input)) {
    $input = [];
}

$orderId   = trim((string) ($input["razorpay_order_id"] ?? ""));
$paymentId = trim((string) ($input["razorpay_payment_id"] ?? ""));
$signature = trim((string) ($input["razorpay_signature"] ?? ""));
$userEmail = strtolower(trim((string) ($input["user_email"] ?? "")));

if ($orderId === "" || $paymentId === "" || $signature === "" || $userEmail === "") {
    http_response_code(400);
    echo json_encode([
        "status" => false,
        "message" => "Missing payment verification fields."
    ]);
    exit;
}

$conn->begin_transaction();

try {
    $lookup = $conn->prepare("
        SELECT id, razorpay_order_id, razorpay_payment_id, user_email, service,
               appointment_date, appointment_time, hairstyle_image, address,
               payment_option, payment_status, appointment_id
        FROM payment_orders
        WHERE razorpay_order_id = ?
        LIMIT 1
        FOR UPDATE
    ");
    if (!$lookup) {
        throw new RuntimeException("Order lookup prepare failed.");
    }
    $lookup->bind_param("s", $orderId);
    $lookup->execute();
    $order = $lookup->get_result()->fetch_assoc();
    $lookup->close();

    if (!$order) {
        $conn->rollback();
        http_response_code(404);
        echo json_encode([
            "status" => false,
            "message" => "Payment order not found on the server."
        ]);
        exit;
    }

    if (strtolower((string) $order["user_email"]) !== $userEmail) {
        $conn->rollback();
        http_response_code(403);
        echo json_encode([
            "status" => false,
            "message" => "This payment order does not belong to the signed-in account."
        ]);
        exit;
    }

    // Prevent duplicate verification / duplicate appointment creation.
    if ((string) $order["payment_status"] === "paid") {
        $conn->commit();
        echo json_encode([
            "status" => true,
            "already_verified" => true,
            "message" => "Payment was already verified.",
            "appointment_id" => (int) ($order["appointment_id"] ?? 0),
            "payment_id" => (string) ($order["razorpay_payment_id"] ?? $paymentId),
        ]);
        exit;
    }

    // Verify signature using the STORED order_id and server-side Key Secret.
    $keySecret = smartsalon_razorpay_key_secret();
    $expectedSignature = hash_hmac(
        "sha256",
        ((string) $order["razorpay_order_id"]) . "|" . $paymentId,
        $keySecret
    );

    if (!hash_equals($expectedSignature, $signature)) {
        $fail = $conn->prepare("
            UPDATE payment_orders
            SET payment_status = 'failed', failure_reason = 'Invalid signature'
            WHERE razorpay_order_id = ? AND payment_status <> 'paid'
        ");
        if ($fail) {
            $fail->bind_param("s", $orderId);
            $fail->execute();
            $fail->close();
        }
        $conn->commit();

        http_response_code(400);
        echo json_encode([
            "status" => false,
            "message" => "Payment signature verification failed. Booking was not confirmed."
        ]);
        exit;
    }

    // Insert appointment using ONLY stored, server-validated order data.
    $insert = $conn->prepare("
        INSERT INTO appointments (
            user_email,
            service,
            appointment_date,
            appointment_time,
            hairstyle_image,
            address,
            payment_option,
            status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Upcoming')
    ");
    if (!$insert) {
        throw new RuntimeException("Appointment insert prepare failed.");
    }

    $storedEmail   = (string) $order["user_email"];
    $storedService = (string) $order["service"];
    $storedDate    = (string) $order["appointment_date"];
    $storedTime    = (string) $order["appointment_time"];
    $storedImage   = (string) ($order["hairstyle_image"] ?? "");
    $storedAddress = (string) $order["address"];
    $storedOption  = (string) $order["payment_option"];

    $insert->bind_param(
        "sssssss",
        $storedEmail,
        $storedService,
        $storedDate,
        $storedTime,
        $storedImage,
        $storedAddress,
        $storedOption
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
    if (!$markPaid) {
        throw new RuntimeException("Order status update prepare failed.");
    }
    $markPaid->bind_param("sis", $paymentId, $appointmentId, $orderId);
    $markPaid->execute();
    $markPaid->close();

    $conn->commit();

    echo json_encode([
        "status" => true,
        "already_verified" => false,
        "message" => "Payment verified and appointment booked successfully.",
        "appointment_id" => $appointmentId,
        "payment_id" => $paymentId,
    ]);
} catch (Throwable $error) {
    $conn->rollback();
    error_log("Razorpay verify error: " . $error->getMessage());
    http_response_code(500);
    echo json_encode([
        "status" => false,
        "message" => "Could not complete payment verification. Check the PHP error log."
    ]);
}

$conn->close();
