<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

require_admin();

$stmt = $pdo->query(
    "SELECT id, slug, title, regular_price, offer_price, is_active, image_urls, sizes, created_at
     FROM products ORDER BY created_at DESC"
);
$products = $stmt->fetchAll();

// Decode JSON fields
foreach ($products as &$p) {
    $p['image_urls'] = json_decode($p['image_urls'] ?? '[]', true) ?: [];
    $p['sizes']      = json_decode($p['sizes']      ?? '[]', true) ?: [];
    $p['is_active']  = (bool)$p['is_active'];
}

json_response(['ok' => true, 'products' => $products]);
