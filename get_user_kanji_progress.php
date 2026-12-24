<?php
session_start();

require_once "connect.php";

header("Content-Type: application/json; charset=UTF-8");

mysqli_set_charset($conn, "utf8mb4");

function sendResponse($success, $data = [], $message = "") {
    echo json_encode([
        "success" => $success,
        "data" => $data,
        "message" => $message
    ]);

    exit();
}

if (!isset($_SESSION["user_id"])) {
    http_response_code(401);

    sendResponse(
        false,
        [],
        "You must be logged in."
    );
}

$userId = (int) $_SESSION["user_id"];

$sql = "
    SELECT kanji, studied_at
    FROM user_kanji_progress
    WHERE user_id = ?
    ORDER BY studied_at ASC
";

$stmt = mysqli_prepare($conn, $sql);

if (!$stmt) {
    http_response_code(500);

    sendResponse(
        false,
        [],
        "Database error."
    );
}

mysqli_stmt_bind_param(
    $stmt,
    "i",
    $userId
);

if (!mysqli_stmt_execute($stmt)) {
    mysqli_stmt_close($stmt);

    http_response_code(500);

    sendResponse(
        false,
        [],
        "Could not load kanji progress."
    );
}

$result = mysqli_stmt_get_result($stmt);

$studiedKanji = [];

while ($row = mysqli_fetch_assoc($result)) {
    $studiedKanji[] = $row["kanji"];
}

mysqli_stmt_close($stmt);

sendResponse(
    true,
    $studiedKanji,
    "Kanji progress loaded."
);
?>