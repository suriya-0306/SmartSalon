<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/config.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "status" => false,
        "message" => "POST method required"
    ]);
    exit;
}

$email = strtolower(trim($_POST["email"] ?? ""));
$otp = trim($_POST["otp"] ?? "");
$newPassword = $_POST["new_password"] ?? "";

if (!filter_var($email, FILTER_VALIDATE_EMAIL) ||
    !preg_match('/^[0-9]{6}$/', $otp) ||
    $newPassword === "") {
    http_response_code(400);
    echo json_encode([
        "status" => false,
        "message" => "Email, six-digit OTP, and new password are required"
    ]);
    exit;
}

// Match the password rules used in the iOS signup screen.
if (strlen($newPassword) < 8 ||
    !preg_match('/[A-Z]/', $newPassword) ||
    !preg_match('/[0-9]/', $newPassword) ||
    !preg_match('/[^a-zA-Z0-9]/', $newPassword) ||
    preg_match('/\s/', $newPassword)) {
    http_response_code(400);
    echo json_encode([
        "status" => false,
        "message" => "Password must be 8+ characters with an uppercase letter, a number, and a special character, with no spaces"
    ]);
    exit;
}

$transactionStarted = false;

try {
    $conn->begin_transaction();
    $transactionStarted = true;

    $check = $conn->prepare(
        "SELECT otp_hash, expires_at, attempts
         FROM password_reset_otps
         WHERE email = ?
         FOR UPDATE"
    );
    $check->bind_param("s", $email);
    $check->execute();

    $result = $check->get_result();
    $otpRecord = $result->fetch_assoc();
    $check->close();

    if (!$otpRecord ||
        (int)$otpRecord["attempts"] >= 5 ||
        strtotime($otpRecord["expires_at"]) <= time()) {
        $conn->rollback();
        $transactionStarted = false;

        echo json_encode([
            "status" => false,
            "message" => "OTP is invalid or expired. Request a new one."
        ]);
        exit;
    }

    if (!password_verify($otp, $otpRecord["otp_hash"])) {
        $attempt = $conn->prepare(
            "UPDATE password_reset_otps
             SET attempts = attempts + 1
             WHERE email = ?"
        );
        $attempt->bind_param("s", $email);
        $attempt->execute();
        $attempt->close();

        $conn->commit();
        $transactionStarted = false;

        echo json_encode([
            "status" => false,
            "message" => "Incorrect OTP"
        ]);
        exit;
    }

    $passwordHash = password_hash($newPassword, PASSWORD_DEFAULT);

    $update = $conn->prepare(
        "UPDATE users
         SET password = ?
         WHERE LOWER(email) = ?"
    );
    $update->bind_param("ss", $passwordHash, $email);
    $update->execute();

    if ($update->affected_rows !== 1) {
        $update->close();
        throw new RuntimeException("Could not update the user password");
    }
    $update->close();

    // Make the OTP unusable after a successful reset.
    $delete = $conn->prepare(
        "DELETE FROM password_reset_otps WHERE email = ?"
    );
    $delete->bind_param("s", $email);
    $delete->execute();
    $delete->close();

    $conn->commit();
    $transactionStarted = false;

    echo json_encode([
        "status" => true,
        "message" => "Password updated successfully"
    ]);
} catch (Throwable $error) {
    if ($transactionStarted) {
        $conn->rollback();
    }

    error_log("Password reset error: " . $error->getMessage());

    http_response_code(500);
    echo json_encode([
        "status" => false,
        "message" => "Password could not be updated"
    ]);
}

$conn->close();
?>