<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

require_admin();

$date = $_GET['date'] ?? date('Y-m-d');
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
    $date = date('Y-m-d');
}

$stmt = $pdo->prepare(
    "SELECT
        COUNT(*)                    AS total,
        SUM(source  = 'facebook')   AS facebook,
        SUM(source  = 'tiktok')     AS tiktok,
        SUM(source  = 'direct')     AS direct,
        SUM(status  = 'pending')    AS pending
     FROM orders
     WHERE DATE(created_at) = ?"
);
$stmt->execute([$date]);
$row = $stmt->fetch();

json_response(['ok' => true, 'date' => $date, 'stats' => [
    'total'    => (int)$row['total'],
    'facebook' => (int)$row['facebook'],
    'tiktok'   => (int)$row['tiktok'],
    'direct'   => (int)$row['direct'],
    'pending'  => (int)$row['pending'],
]]);
