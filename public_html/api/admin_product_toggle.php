<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

require_admin();
require_xhr();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['ok' => false, 'error' => 'পদ্ধতি সমর্থিত নয়।'], 405);
}

$body = json_decode(file_get_contents('php://input'), true) ?? [];
$id   = (int)($body['id'] ?? 0);

if ($id <= 0) {
    json_response(['ok' => false, 'error' => 'পণ্য আইডি প্রয়োজন।'], 422);
}

$stmt = $pdo->prepare('UPDATE products SET is_active = NOT is_active, updated_at = NOW() WHERE id = ?');
$stmt->execute([$id]);

if ($stmt->rowCount() === 0) {
    json_response(['ok' => false, 'error' => 'পণ্য পাওয়া যায়নি।'], 404);
}

// Return new state
$row = $pdo->prepare('SELECT is_active FROM products WHERE id = ?');
$row->execute([$id]);
$is_active = (bool)$row->fetchColumn();

json_response(['ok' => true, 'is_active' => $is_active]);
