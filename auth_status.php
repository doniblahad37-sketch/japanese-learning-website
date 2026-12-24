<?php
session_start();

header("Content-Type: application/json; charset=UTF-8");

if (isset($_SESSION["user_id"])) {
    echo json_encode([
        "logged_in" => true,
        "user_id" => (int) $_SESSION["user_id"],
        "username" => $_SESSION["username"] ?? "",
        "email" => $_SESSION["email"] ?? ""
    ]);

    exit();
}

echo json_encode([
    "logged_in" => false
]);
