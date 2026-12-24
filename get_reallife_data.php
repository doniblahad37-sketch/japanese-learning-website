<?php
require_once "connect.php";

header("Content-Type: application/json; charset=UTF-8");
mysqli_set_charset($conn, "utf8mb4");

$sql = "
    SELECT
        c.id AS category_id,
        c.category_key,
        c.japanese_name,
        c.english_name,
        c.icon,
        c.difficulty,
        c.scene_type,
        c.description,
        i.id AS item_id,
        i.japanese,
        i.reading,
        i.meaning,
        i.price,
        i.section_name
    FROM reallife_categories c
    LEFT JOIN reallife_items i
        ON c.id = i.category_id
    ORDER BY c.sort_order ASC, i.sort_order ASC, i.id ASC
";

$result = mysqli_query($conn, $sql);

if (!$result) {
    http_response_code(500);

    echo json_encode([
        "success" => false,
        "data" => [],
        "message" => "Could not load Real Life data."
    ], JSON_UNESCAPED_UNICODE);

    exit();
}

$categories = [];

while ($row = mysqli_fetch_assoc($result)) {
    $key = $row["category_key"];

    if (!isset($categories[$key])) {
        $categories[$key] = [
            "id" => (int) $row["category_id"],
            "name" => $row["japanese_name"],
            "nameEn" => $row["english_name"],
            "icon" => $row["icon"],
            "difficulty" => $row["difficulty"],
            "scene" => $row["scene_type"],
            "description" => $row["description"],
            "items" => []
        ];
    }

    if ($row["item_id"] !== null) {
        $categories[$key]["items"][] = [
            "id" => (int) $row["item_id"],
            "japanese" => $row["japanese"],
            "hiragana" => $row["reading"],
            "english" => $row["meaning"],
            "price" => $row["price"],
            "section" => $row["section_name"]
        ];
    }
}

echo json_encode([
    "success" => true,
    "data" => $categories
], JSON_UNESCAPED_UNICODE);
?>