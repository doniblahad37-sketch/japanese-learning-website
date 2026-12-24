<?php
session_start();

require_once "connect.php";

header("Content-Type: application/json; charset=UTF-8");

mysqli_set_charset($conn, "utf8mb4");

function sendResponse($success, $message, $extra = [])
{
    echo json_encode(array_merge([
        "success" => $success,
        "message" => $message
    ], $extra));

    exit();
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);

    sendResponse(
        false,
        "POST request required."
    );
}

if (!isset($_SESSION["user_id"])) {
    http_response_code(401);

    sendResponse(
        false,
        "You must be logged in."
    );
}

$data = json_decode(file_get_contents("php://input"), true);

if (!is_array($data)) {
    sendResponse(
        false,
        "Invalid request data."
    );
}

$kanji = trim($data["kanji"] ?? "");
$studied = $data["studied"] ?? null;

if ($kanji === "") {
    sendResponse(
        false,
        "Kanji is required."
    );
}

if (!is_bool($studied)) {
    sendResponse(
        false,
        "Studied status is required."
    );
}

$userId = (int) $_SESSION["user_id"];

/* Make sure the kanji actually exists in the kanji table */

$checkSql = "
    SELECT kanji
    FROM kanji
    WHERE kanji = ?
    LIMIT 1
";

$checkStmt = mysqli_prepare($conn, $checkSql);

if (!$checkStmt) {
    http_response_code(500);

    sendResponse(
        false,
        "Database error."
    );
}

mysqli_stmt_bind_param(
    $checkStmt,
    "s",
    $kanji
);

mysqli_stmt_execute($checkStmt);

$checkResult = mysqli_stmt_get_result($checkStmt);
$kanjiExists = mysqli_fetch_assoc($checkResult);

mysqli_stmt_close($checkStmt);

if (!$kanjiExists) {
    sendResponse(
        false,
        "Kanji was not found."
    );
}

/* Save studied kanji */

if ($studied === true) {
    $insertSql = "
        INSERT IGNORE INTO user_kanji_progress
        (user_id, kanji)
        VALUES (?, ?)
    ";

    $insertStmt = mysqli_prepare($conn, $insertSql);

    if (!$insertStmt) {
        http_response_code(500);

        sendResponse(
            false,
            "Database error."
        );
    }

    mysqli_stmt_bind_param(
        $insertStmt,
        "is",
        $userId,
        $kanji
    );

    if (!mysqli_stmt_execute($insertStmt)) {
        mysqli_stmt_close($insertStmt);

        http_response_code(500);

        sendResponse(
            false,
            "Could not save kanji progress."
        );
    }

    mysqli_stmt_close($insertStmt);

    sendResponse(
        true,
        "Kanji marked as studied.",
        [
            "kanji" => $kanji,
            "studied" => true
        ]
    );
}

/* Remove studied kanji */

$deleteSql = "
    DELETE FROM user_kanji_progress
    WHERE user_id = ?
    AND kanji = ?
";

$deleteStmt = mysqli_prepare($conn, $deleteSql);

if (!$deleteStmt) {
    http_response_code(500);

    sendResponse(
        false,
        "Database error."
    );
}

mysqli_stmt_bind_param(
    $deleteStmt,
    "is",
    $userId,
    $kanji
);

if (!mysqli_stmt_execute($deleteStmt)) {
    mysqli_stmt_close($deleteStmt);

    http_response_code(500);

    sendResponse(
        false,
        "Could not update kanji progress."
    );
}

mysqli_stmt_close($deleteStmt);

sendResponse(
    true,
    "Kanji removed from studied.",
    [
        "kanji" => $kanji,
        "studied" => false
    ]
);
