<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

require_admin();
require_xhr();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['ok' => false, 'error' => 'পদ্ধতি সমর্থিত নয়।'], 405);
}

$body   = json_decode(file_get_contents('php://input'), true) ?? [];
$id     = (int)($body['id']     ?? 0);
$status = trim($body['status']  ?? '');
$notes  = isset($body['notes']) ? trim($body['notes']) : null;

$valid_statuses = ['pending', 'confirmed', 'shipped', 'delivered', 'returned', 'cancelled'];

if ($id <= 0) {
    json_response(['ok' => false, 'error' => 'অর্ডার আইডি প্রয়োজন।'], 422);
}
if (!in_array($status, $valid_statuses)) {
    json_response(['ok' => false, 'error' => 'স্ট্যাটাস সঠিক নয়।'], 422);
}

$sql    = 'UPDATE orders SET status = ?, updated_at = NOW()';
$params = [$status];

if ($notes !== null) {
    $sql     .= ', notes = ?';
    $params[] = $notes;
}

$sql      .= ' WHERE id = ?';
$params[]  = $id;

$stmt = $pdo->prepare($sql);
$stmt->execute($params);

if ($stmt->rowCount() === 0) {
    json_response(['ok' => false, 'error' => 'অর্ডার পাওয়া যায়নি।'], 404);
}

json_response(['ok' => true]);
