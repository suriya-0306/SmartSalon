<?php

use PHPMailer\PHPMailer\PHPMailer;

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/config.php";
require_once __DIR__ . "/vendor/autoload.php";

function respond(int $statusCode, array $data): void
{
    http_response_code($statusCode);
    echo json_encode($data);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    respond(405, [
        "status" => false,
        "message" => "POST method required"
    ]);
}

$email = strtolower(trim($_POST["email"] ?? ""));

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(400, [
        "status" => false,
        "message" => "Enter a valid email address"
    ]);
}

if (!isset($conn) || $conn->connect_error) {
    error_log("OTP request: database connection is unavailable.");
    respond(500, [
        "status" => false,
        "message" => "Database connection failed"
    ]);
}

// Check that this email belongs to an account.
$check = $conn->prepare(
    "SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1"
);

if (!$check) {
    error_log("OTP lookup prepare failed: " . $conn->error);
    respond(500, [
        "status" => false,
        "message" => "Could not process the request"
    ]);
}

$check->bind_param("s", $email);

if (!$check->execute()) {
    error_log("OTP lookup failed: " . $check->error);
    $check->close();

    respond(500, [
        "status" => false,
        "message" => "Could not process the request"
    ]);
}

$check->store_result();
$accountExists = $check->num_rows > 0;
$check->close();

if (!$accountExists) {
    // Do not reveal whether an email has an account.
    $conn->close();

    respond(200, [
        "status" => true,
        "message" => "If that email is registered, an OTP has been sent."
    ]);
}

// Create a six-digit OTP, store its password hash, and expire it in 10 minutes.
$otp = (string) random_int(100000, 999999);
$otpHash = password_hash($otp, PASSWORD_DEFAULT);
$expiresAt = date("Y-m-d H:i:s", time() + 600);

$save = $conn->prepare(
    "INSERT INTO password_reset_otps (email, otp_hash, expires_at, attempts)
     VALUES (?, ?, ?, 0)
     ON DUPLICATE KEY UPDATE
        otp_hash = ?,
        expires_at = ?,
        attempts = 0"
);

if (!$save) {
    error_log("OTP save prepare failed: " . $conn->error);
    respond(500, [
        "status" => false,
        "message" => "Could not create the reset code"
    ]);
}

$save->bind_param(
    "sssss",
    $email,
    $otpHash,
    $expiresAt,
    $otpHash,
    $expiresAt
);

if (!$save->execute()) {
    error_log("OTP save failed: " . $save->error);
    $save->close();

    respond(500, [
        "status" => false,
        "message" => "Could not create the reset code"
    ]);
}

$save->close();

try {
    $mail = new PHPMailer(true);
    $mail->isSMTP();

    // Gmail SMTP settings
    $mail->Host = "smtp.gmail.com";
    $mail->SMTPAuth = true;

    // Replace these with your sender Gmail address and Google App Password.
    $mail->Username = "YOUR_FULL_GMAIL_ADDRESS@gmail.com";
    $mail->Password = "YOUR_16_DIGIT_GOOGLE_APP_PASSWORD";

    $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
    $mail->Port = 587;
    $mail->Timeout = 20;

    $mail->setFrom($mail->Username, "Smart Salon");
    $mail->addAddress($email);
    $mail->Subject = "Smart Salon password reset code";
    $mail->Body =
        "Your Smart Salon password reset code is: {$otp}\n\n" .
        "It expires in 10 minutes. If you did not request this code, ignore this email.";

    $mail->send();

    $conn->close();

    respond(200, [
        "status" => true,
        "message" => "If that email is registered, an OTP has been sent."
    ]);
} catch (Throwable $error) {
    error_log("OTP email sending failed: " . $error->getMessage());

    // Remove the saved OTP if sending the email failed.
    $delete = $conn->prepare(
        "DELETE FROM password_reset_otps WHERE email = ?"
    );

    if ($delete) {
        $delete->bind_param("s", $email);
        $delete->execute();
        $delete->close();
    }

    $conn->close();

    respond(500, [
        "status" => false,
        "message" => "Could not send the OTP. Check the SMTP settings and server error log."
    ]);
}
?>