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
    ], JSON_UNESCAPED_UNICODE);
    exit();
}

if (!isset($_SESSION["user_id"])) {
    http_response_code(401);
    sendResponse(false, [], "You must be logged in.");
}

$userId = (int) $_SESSION["user_id"];

$sql = "
    SELECT
        r.id,
        r.score,
        r.total,
        r.percent,
        r.quiz_type,
        DATE_FORMAT(r.created_at, '%Y-%m-%dT%H:%i:%s') AS result_date,
        c.category_key,
        c.japanese_name,
        c.english_name
    FROM user_reallife_results r
    INNER JOIN reallife_categories c
        ON r.category_id = c.id
    WHERE r.user_id = ?
    ORDER BY r.created_at DESC, r.id DESC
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
    sendResponse(false, [], "Could not load Real Life history.");
}

$result = mysqli_stmt_get_result($stmt);
$history = [];

while ($row = mysqli_fetch_assoc($result)) {
    $history[] = [
        "id" => (int) $row["id"],
        "categoryKey" => $row["category_key"],
        "category" => $row["english_name"],
        "japaneseName" => $row["japanese_name"],
        "score" => (int) $row["score"],
        "total" => (int) $row["total"],
        "percent" => (int) $row["percent"],
        "type" => $row["quiz_type"],
        "date" => $row["result_date"]
    ];
}

mysqli_stmt_close($stmt);

sendResponse(
    true,
    $history,
    "Real Life history loaded."
);
?>