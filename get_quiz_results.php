<?php
session_start();
require_once "connect.php";

header("Content-Type: application/json; charset=UTF-8");
mysqli_set_charset($conn, "utf8mb4");

function sendResponse($success, $data = [], $message = "")
{
    echo json_encode([
        "success" => $success,
        "data" => $data,
        "message" => $message
    ]);
    exit();
}

if (!isset($_SESSION["user_id"])) {
    http_response_code(401);
    sendResponse(false, [], "You must be logged in.");
}

$userId = (int) $_SESSION["user_id"];

$sql = "
    SELECT id, score, total, percent, quiz_type, level, created_at
    FROM user_quiz_results
    WHERE user_id = ?
    ORDER BY created_at DESC, id DESC
    LIMIT 30
";

$stmt = mysqli_prepare($conn, $sql);

if (!$stmt) {
    http_response_code(500);
    sendResponse(false, [], "Database error.");
}

mysqli_stmt_bind_param($stmt, "i", $userId);

if (!mysqli_stmt_execute($stmt)) {
    mysqli_stmt_close($stmt);
    http_response_code(500);
    sendResponse(false, [], "Could not load quiz results.");
}

$result = mysqli_stmt_get_result($stmt);
$quizHistory = [];

while ($row = mysqli_fetch_assoc($result)) {
    $quizHistory[] = [
        "id" => (int) $row["id"],
        "score" => (int) $row["score"],
        "total" => (int) $row["total"],
        "percent" => (int) $row["percent"],
        "type" => $row["quiz_type"],
        "level" => $row["level"],
        "date" => $row["created_at"]
    ];
}

mysqli_stmt_close($stmt);

sendResponse(true, $quizHistory, "Quiz history loaded.");
