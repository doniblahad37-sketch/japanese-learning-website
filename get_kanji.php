<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

include 'connect.php';

$result = mysqli_query($conn, "SELECT * FROM kanji ORDER BY level ASC");

if (!$result) {
    die("Query failed: " . mysqli_error($conn));
}

$kanji = [];

while ($row = mysqli_fetch_assoc($result)) {
    $kanji[] = $row;
}

echo json_encode($kanji);
?>