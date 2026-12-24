<?php
session_start();
require_once "connect.php";

header("Content-Type: application/json; charset=UTF-8");
mysqli_set_charset($conn, "utf8mb4");

function sendResponse($success, $message, $extra = []) {
    echo json_encode(array_merge([
        "success" => $success,
        "message" => $message
    ], $extra), JSON_UNESCAPED_UNICODE);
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

$categoryKey = trim($data["category_key"] ?? "");
$quizType = trim($data["quiz_type"] ?? "");
$score = $data["score"] ?? null;
$total = $data["total"] ?? null;

if ($categoryKey === "") {
    sendResponse(false, "Category is required.");
}

if (!in_array($quizType, ["english", "hiragana"], true)) {
    sendResponse(false, "Invalid quiz type.");
}

if (!is_numeric($score) || !is_numeric($total)) {
    sendResponse(false, "Invalid score data.");
}

$score = (int) $score;
$total = (int) $total;

if ($total <= 0 || $score < 0 || $score > $total) {
    sendResponse(false, "Invalid quiz result.");
}

$categorySql = "
    SELECT
        c.id,
        COUNT(i.id) AS item_count
    FROM reallife_categories c
    LEFT JOIN reallife_items i
        ON i.category_id = c.id
    WHERE c.category_key = ?
    GROUP BY c.id
    LIMIT 1
";

$categoryStmt = mysqli_prepare($conn, $categorySql);

if (!$categoryStmt) {
    http_response_code(500);
    sendResponse(false, "Database error.");
}

mysqli_stmt_bind_param(
    $categoryStmt,
    "s",
    $categoryKey
);

if (!mysqli_stmt_execute($categoryStmt)) {
    mysqli_stmt_close($categoryStmt);
    http_response_code(500);
    sendResponse(false, "Could not check category.");
}

$categoryResult = mysqli_stmt_get_result($categoryStmt);
$category = mysqli_fetch_assoc($categoryResult);

mysqli_stmt_close($categoryStmt);

if (!$category) {
    sendResponse(false, "Category was not found.");
}

$itemCount = (int) $category["item_count"];

if ($total > $itemCount) {
    sendResponse(false, "Quiz total is invalid.");
}

$userId = (int) $_SESSION["user_id"];
$categoryId = (int) $category["id"];
$percent = (int) round(($score / $total) * 100);

$sql = "
    INSERT INTO user_reallife_results
    (user_id, category_id, score, total, percent, quiz_type)
    VALUES (?, ?, ?, ?, ?, ?)
";

$stmt = mysqli_prepare($conn, $sql);

if (!$stmt) {
    http_response_code(500);
    sendResponse(false, "Database error.");
}

mysqli_stmt_bind_param(
    $stmt,
    "iiiiis",
    $userId,
    $categoryId,
    $score,
    $total,
    $percent,
    $quizType
);

if (!mysqli_stmt_execute($stmt)) {
    mysqli_stmt_close($stmt);
    http_response_code(500);
    sendResponse(false, "Could not save Real Life result.");
}

$resultId = mysqli_insert_id($conn);

mysqli_stmt_close($stmt);

sendResponse(
    true,
    "Real Life result saved.",
    [
        "result_id" => $resultId,
        "percent" => $percent
    ]
);
?>