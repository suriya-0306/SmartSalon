<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/config.php";

function respond(int $code, array $data): void
{
    http_response_code($code);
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

try {
    $conn->begin_transaction();

    // Confirm the account exists.
    $check = $conn->prepare(
        "SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1"
    );

    if (!$check) {
        throw new Exception("Could not prepare account lookup.");
    }

    $check->bind_param("s", $email);

    if (!$check->execute()) {
        throw new Exception("Could not check the account.");
    }

    $check->store_result();
    $accountExists = $check->num_rows > 0;
    $check->close();

    if (!$accountExists) {
        $conn->rollback();

        respond(404, [
            "status" => false,
            "message" => "Account not found"
        ]);
    }

    // Remove the user's appointments.
    $appointments = $conn->prepare(
        "DELETE FROM appointments WHERE LOWER(user_email) = ?"
    );

    if (!$appointments) {
        throw new Exception("Could not prepare appointment deletion.");
    }

    $appointments->bind_param("s", $email);

    if (!$appointments->execute()) {
        throw new Exception("Could not delete appointments.");
    }

    $appointments->close();

    // Remove the user's password reset codes.
    $otp = $conn->prepare(
        "DELETE FROM password_reset_otps WHERE LOWER(email) = ?"
    );

    if (!$otp) {
        throw new Exception("Could not prepare reset-code deletion.");
    }

    $otp->bind_param("s", $email);

    if (!$otp->execute()) {
        throw new Exception("Could not delete password reset codes.");
    }

    $otp->close();

    // Remove the user account.
    $user = $conn->prepare(
        "DELETE FROM users WHERE LOWER(email) = ?"
    );

    if (!$user) {
        throw new Exception("Could not prepare account deletion.");
    }

    $user->bind_param("s", $email);

    if (!$user->execute()) {
        throw new Exception("Could not delete the account.");
    }

    $user->close();

    $conn->commit();
    $conn->close();

    respond(200, [
        "status" => true,
        "message" => "Account and related bookings deleted successfully."
    ]);
} catch (Throwable $error) {
    if (isset($conn) && $conn instanceof mysqli) {
        $conn->rollback();
        $conn->close();
    }

    error_log("Account deletion failed: " . $error->getMessage());

    respond(500, [
        "status" => false,
        "message" => "Could not delete the account. Check the PHP error log."
    ]);
}