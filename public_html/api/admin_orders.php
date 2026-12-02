<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

require_admin();

$date   = $_GET['date']   ?? date('Y-m-d');
$source = $_GET['source'] ?? '';
$status = $_GET['status'] ?? '';
$page   = max(1, (int)($_GET['page'] ?? 1));
$limit  = 20;
$offset = ($page - 1) * $limit;

if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
    $date = date('Y-m-d');
}

$valid_sources  = ['facebook', 'tiktok', 'direct'];
$valid_statuses = ['pending', 'confirmed', 'shipped', 'delivered', 'returned', 'cancelled'];

$where  = ['DATE(created_at) = ?'];
$params = [$date];

if (in_array($source, $valid_sources)) {
    $where[]  = 'source = ?';
    $params[] = $source;
}
if (in_array($status, $valid_statuses)) {
    $where[]  = 'status = ?';
    $params[] = $status;
}

$where_sql = implode(' AND ', $where);

$count_stmt = $pdo->prepare("SELECT COUNT(*) FROM orders WHERE $where_sql");
$count_stmt->execute($params);
$total = (int)$count_stmt->fetchColumn();

$stmt = $pdo->prepare(
    "SELECT * FROM orders WHERE $where_sql ORDER BY created_at DESC LIMIT $limit OFFSET $offset"
);
$stmt->execute($params);
$orders = $stmt->fetchAll();

json_response([
    'ok'     => true,
    'orders' => $orders,
    'total'  => $total,
    'page'   => $page,
    'pages'  => max(1, (int)ceil($total / $limit)),
]);
