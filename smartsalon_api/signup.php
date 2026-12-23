<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/config.php";

// config.php must create the MySQLi connection in $conn.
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

$role = trim($_POST["role"] ?? "");
$username = trim($_POST["username"] ?? "");
$email = trim($_POST["email"] ?? "");
$phone = trim($_POST["phone"] ?? "");
$password = $_POST["password"] ?? "";

if ($role === "" || $username === "" || $email === "" ||
    $phone === "" || $password === "") {
    http_response_code(400);
    echo json_encode([
        "status" => false,
        "message" => "All fields are required"
    ]);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode([
        "status" => false,
        "message" => "Enter a valid email address"
    ]);
    exit;
}

try {
    $check = $conn->prepare("SELECT id FROM users WHERE email = ?");
    $check->bind_param("s", $email);
    $check->execute();
    $check->store_result();

    if ($check->num_rows > 0) {
        $check->close();
        echo json_encode([
            "status" => false,
            "message" => "Email already registered"
        ]);
        exit;
    }
    $check->close();

    // Store a password hash, not the original password.
    $passwordHash = password_hash($password, PASSWORD_DEFAULT);

    $stmt = $conn->prepare(
        "INSERT INTO users (role, username, email, phone, password)
         VALUES (?, ?, ?, ?, ?)"
    );
    $stmt->bind_param(
        "sssss",
        $role,
        $username,
        $email,
        $phone,
        $passwordHash
    );
    $stmt->execute();

    echo json_encode([
        "status" => true,
        "message" => "Signup successful",
        "user_id" => $stmt->insert_id
    ]);

    $stmt->close();
} catch (Throwable $error) {
    http_response_code(500);
    error_log("Signup error: " . $error->getMessage());

    echo json_encode([
        "status" => false,
        "message" => "Signup failed. Check the PHP error log."
    ]);
}

$conn->close();
?>