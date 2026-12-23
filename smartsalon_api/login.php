<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/config.php";

if (!isset($conn) || !($conn instanceof mysqli)) {
    http_response_code(500);
    echo json_encode([
        "status" => false,
        "message" => "Database connection is not configured"
    ]);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "status" => false,
        "message" => "Invalid request method"
    ]);
    exit;
}

$email = trim($_POST["email"] ?? "");
$password = $_POST["password"] ?? "";
$role = strtolower(trim($_POST["role"] ?? ""));

if ($email === "" || $password === "" || $role === "") {
    http_response_code(400);
    echo json_encode([
        "status" => false,
        "message" => "All fields are required"
    ]);
    exit;
}

try {
    $stmt = $conn->prepare(
        "SELECT id, username, password, role
         FROM users
         WHERE email = ?
         LIMIT 1"
    );
    $stmt->bind_param("s", $email);
    $stmt->execute();

    $result = $stmt->get_result();
    $user = $result->fetch_assoc();
    $stmt->close();

    if (!$user || strtolower($user["role"]) !== $role) {
        echo json_encode([
            "status" => false,
            "message" => "Invalid email or role"
        ]);
        exit;
    }

    $storedPassword = (string) $user["password"];
    $passwordIsValid = password_verify($password, $storedPassword);

    // Support older accounts saved as plain text, then upgrade the password.
    if (!$passwordIsValid && hash_equals($storedPassword, $password)) {
        $passwordIsValid = true;
        $newHash = password_hash($password, PASSWORD_DEFAULT);

        $update = $conn->prepare(
            "UPDATE users SET password = ? WHERE id = ?"
        );
        $update->bind_param("si", $newHash, $user["id"]);
        $update->execute();
        $update->close();
    }

    if (!$passwordIsValid) {
        echo json_encode([
            "status" => false,
            "message" => "Incorrect password"
        ]);
        exit;
    }

    echo json_encode([
        "status" => true,
        "message" => "Login successful",
        "user_id" => (int) $user["id"],
        "username" => $user["username"],
        "role" => strtolower($user["role"])
    ]);
} catch (Throwable $error) {
    http_response_code(500);
    error_log("Login error: " . $error->getMessage());

    echo json_encode([
        "status" => false,
        "message" => "Login failed. Check the PHP error log."
    ]);
}

$conn->close();
?>