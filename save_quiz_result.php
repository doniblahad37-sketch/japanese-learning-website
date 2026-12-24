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
    sendResponse(false, "POST request required.");
}

if (!isset($_SESSION["user_id"])) {
    http_response_code(401);
    sendResponse(false, "You must be logged in.");
}

$data = json_decode(file_get_contents("php://input"), true);

if (!is_array($data)) {
    sendResponse(false, "Invalid request data.");
}

$score = $data["score"] ?? null;
$total = $data["total"] ?? null;
$percent = $data["percent"] ?? null;
$quizType = trim($data["quiz_type"] ?? "");
$level = trim($data["level"] ?? "");

if (!is_numeric($score) || !is_numeric($total) || !is_numeric($percent)) {
    sendResponse(false, "Score data is invalid.");
}

$score = (int) $score;
$total = (int) $total;
$percent = (int) $percent;

if ($total <= 0) {
    sendResponse(false, "Quiz total must be greater than zero.");
}

if ($score < 0 || $score > $total) {
    sendResponse(false, "Quiz score is invalid.");
}

if ($percent < 0 || $percent > 100) {
    sendResponse(false, "Quiz percentage is invalid.");
}

if (!in_array($quizType, ["meaning", "reading"], true)) {
    sendResponse(false, "Quiz type is invalid.");
}

if ($level === "") {
    sendResponse(false, "Quiz level is required.");
}

$userId = (int) $_SESSION["user_id"];

$sql = "
    INSERT INTO user_quiz_results
    (user_id, score, total, percent, quiz_type, level)
    VALUES (?, ?, ?, ?, ?, ?)
";

$stmt = mysqli_prepare($conn, $sql);

if (!$stmt) {
    http_response_code(500);
    sendResponse(false, "Database error.");
}

mysqli_stmt_bind_param(
    $stmt,
    "iiiiss",
    $userId,
    $score,
    $total,
    $percent,
    $quizType,
    $level
);

if (!mysqli_stmt_execute($stmt)) {
    mysqli_stmt_close($stmt);

    http_response_code(500);
    sendResponse(false, "Could not save quiz result.");
}

$resultId = mysqli_insert_id($conn);

mysqli_stmt_close($stmt);

sendResponse(
    true,
    "Quiz result saved.",
    [
        "result_id" => $resultId
    ]
);
