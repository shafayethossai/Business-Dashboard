<?php
require_once __DIR__ . '/db.php';

$db_ok = false;
try {
    $pdo->query('SELECT 1');
    $db_ok = true;
} catch (Exception $e) {
    $db_ok = false;
}

header('Content-Type: application/json; charset=utf-8');
echo json_encode(['ok' => true, 'db' => $db_ok], JSON_UNESCAPED_UNICODE);
