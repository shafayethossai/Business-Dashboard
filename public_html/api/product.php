<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    json_response(['ok' => false, 'error' => 'পদ্ধতি সমর্থিত নয়।'], 405);
}

$slug = trim($_GET['slug'] ?? '');
if ($slug === '') {
    json_response(['ok' => false, 'error' => 'slug প্রয়োজন।'], 400);
}

$stmt = $pdo->prepare('SELECT * FROM products WHERE slug = ? AND is_active = 1');
$stmt->execute([$slug]);
$product = $stmt->fetch();

if (!$product) {
    json_response(['ok' => false, 'error' => 'পণ্যটি পাওয়া যায়নি।'], 404);
}

// Decode JSON columns before sending
$product['sizes']      = json_decode($product['sizes'],      true);
$product['image_urls'] = json_decode($product['image_urls'], true);

json_response(['ok' => true, 'product' => $product]);
