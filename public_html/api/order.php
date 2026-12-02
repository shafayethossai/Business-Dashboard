<?php
require_once __DIR__ . '/db.php';      // gives $pdo and $config
require_once __DIR__ . '/helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['ok' => false, 'error' => 'পদ্ধতি সমর্থিত নয়।'], 405);
}

$body = json_decode(file_get_contents('php://input'), true);
if (!is_array($body)) {
    json_response(['ok' => false, 'error' => 'অবৈধ অনুরোধ।'], 400);
}

// --- Honeypot: bots fill the hidden "website" field ---
if (!empty($body['website'])) {
    // Return a fake success so the bot thinks it worked
    json_response(['ok' => true, 'order_number' => 'ORD-' . rand(1001, 9999), 'total_amount' => 0]);
}

// --- Validate product ---
$product_id = (int)($body['product_id'] ?? 0);
if ($product_id <= 0) {
    json_response(['ok' => false, 'error' => 'পণ্য নির্বাচন করুন।'], 422);
}

$stmt = $pdo->prepare('SELECT * FROM products WHERE id = ? AND is_active = 1');
$stmt->execute([$product_id]);
$product = $stmt->fetch();
if (!$product) {
    json_response(['ok' => false, 'error' => 'পণ্যটি পাওয়া যায়নি।'], 404);
}

$sizes = json_decode($product['sizes'], true);

// --- Validate size_quantities: {"M":1,"L":2} ---
$size_quantities = $body['size_quantities'] ?? null;
if (!is_array($size_quantities) || empty($size_quantities)) {
    json_response(['ok' => false, 'error' => 'কমপক্ষে একটি সাইজ বেছে নিন।'], 422);
}

$quantity      = 0;
$size_parts    = [];
foreach ($size_quantities as $sz => $qty) {
    $qty = (int)$qty;
    if ($qty <= 0) continue;                              // skip sizes with 0 qty
    if (!in_array($sz, $sizes, true)) {
        json_response(['ok' => false, 'error' => 'সঠিক সাইজ নির্বাচন করুন।'], 422);
    }
    $quantity   += $qty;
    $size_parts[] = "{$sz}×{$qty}";
}

if ($quantity === 0) {
    json_response(['ok' => false, 'error' => 'কমপক্ষে একটি সাইজ বেছে নিন।'], 422);
}
if ($quantity > 10) {
    json_response(['ok' => false, 'error' => 'সর্বোচ্চ ১০টি অর্ডার করা যাবে।'], 422);
}

// Store as human-readable string e.g. "M×1, L×2"
$selected_size = implode(', ', $size_parts);

// --- Validate name ---
$customer_name = trim($body['customer_name'] ?? '');
if (mb_strlen($customer_name) < 2 || mb_strlen($customer_name) > 100) {
    json_response(['ok' => false, 'error' => 'নাম ২ থেকে ১০০ অক্ষরের মধ্যে হতে হবে।'], 422);
}

// --- Normalize & validate phone ---
$phone = trim($body['phone'] ?? '');
$phone = preg_replace('/[\s\-]/', '', $phone);
if (str_starts_with($phone, '+880')) {
    $phone = '0' . substr($phone, 4);
} elseif (str_starts_with($phone, '880') && strlen($phone) === 13) {
    $phone = '0' . substr($phone, 3);
}
if (!preg_match('/^01[3-9]\d{8}$/', $phone)) {
    json_response(['ok' => false, 'error' => 'সঠিক মোবাইল নম্বর দিন (যেমন: 01XXXXXXXXX)।'], 422);
}

// --- Validate address ---
$address = trim($body['address'] ?? '');
if (mb_strlen($address) < 10 || mb_strlen($address) > 500) {
    json_response(['ok' => false, 'error' => 'সম্পূর্ণ ঠিকানা লিখুন (১০–৫০০ অক্ষর)।'], 422);
}

// --- Validate delivery area ---
$delivery_area = $body['delivery_area'] ?? '';
if (!in_array($delivery_area, ['inside_dhaka', 'outside_dhaka'], true)) {
    json_response(['ok' => false, 'error' => 'ডেলিভারি এলাকা নির্বাচন করুন।'], 422);
}

// --- Normalize source (unknown value → direct) ---
$source_input = $body['source'] ?? '';
$source = in_array($source_input, ['facebook', 'tiktok', 'direct'], true)
    ? $source_input
    : 'direct';

// --- Prices always come from DB, never from the request ---
$delivery_charge = $delivery_area === 'inside_dhaka'
    ? (int)$product['inside_dhaka_charge']
    : (int)$product['outside_dhaka_charge'];
$unit_price   = (int)$product['offer_price'];
$total_amount = $unit_price * $quantity + $delivery_charge;

// --- IP rate limit: max 5 orders per IP per hour ---
$ip = get_client_ip();
$stmt = $pdo->prepare(
    "SELECT COUNT(*) FROM orders
     WHERE ip = ? AND created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)"
);
$stmt->execute([$ip]);
if ((int)$stmt->fetchColumn() >= 5) {
    json_response(['ok' => false, 'error' => 'অনেক বেশি অনুরোধ। কিছুক্ষণ পরে আবার চেষ্টা করুন।'], 429);
}

// --- Duplicate guard: same phone + product within 10 minutes ---
$stmt = $pdo->prepare(
    "SELECT order_number FROM orders
     WHERE phone = ? AND product_id = ? AND created_at > DATE_SUB(NOW(), INTERVAL 10 MINUTE)
     ORDER BY created_at DESC LIMIT 1"
);
$stmt->execute([$phone, $product_id]);
$existing = $stmt->fetchColumn();
if ($existing) {
    // Return the original order number instead of creating a duplicate
    json_response(['ok' => true, 'order_number' => $existing, 'total_amount' => $total_amount]);
}

// --- Insert order and assign order_number in one transaction ---
$user_agent = substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 255);

$pdo->beginTransaction();
try {
    $stmt = $pdo->prepare(
        "INSERT INTO orders
           (product_id, product_title, unit_price, quantity, selected_size,
            delivery_area, delivery_charge, total_amount,
            customer_name, phone, address, source, ip, user_agent)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
    );
    $stmt->execute([
        $product_id,
        $product['title'],
        $unit_price,
        $quantity,
        $selected_size,
        $delivery_area,
        $delivery_charge,
        $total_amount,
        $customer_name,
        $phone,
        $address,
        $source,
        $ip,
        $user_agent,
    ]);

    $new_id       = (int)$pdo->lastInsertId();
    $order_number = 'ORD-' . (1000 + $new_id);

    $pdo->prepare("UPDATE orders SET order_number = ? WHERE id = ?")
        ->execute([$order_number, $new_id]);

    $pdo->commit();
} catch (Exception $e) {
    $pdo->rollBack();
    json_response(['ok' => false, 'error' => 'অর্ডার সংরক্ষণে সমস্যা হয়েছে। আবার চেষ্টা করুন।'], 500);
}

// --- Telegram notification (Phase 8 adds full detail; silently skip on failure) ---
try {
    if (!empty($config['telegram_bot_token']) && !empty($config['telegram_chat_id'])) {
        $area_label = $delivery_area === 'inside_dhaka' ? 'ঢাকার ভেতরে' : 'ঢাকার বাইরে';
        $text = "🛒 নতুন অর্ডার: {$order_number}\n"
              . "পণ্য: {$product['title']}\n"
              . "সাইজ: {$selected_size}, পরিমাণ: {$quantity}\n"
              . "নাম: {$customer_name}\n"
              . "ফোন: {$phone}\n"
              . "এলাকা: {$area_label}\n"
              . "মোট: ৳{$total_amount}\n"
              . "সোর্স: {$source}";

        $ctx = stream_context_create(['http' => [
            'method'  => 'POST',
            'header'  => "Content-Type: application/json\r\n",
            'content' => json_encode([
                'chat_id' => $config['telegram_chat_id'],
                'text'    => $text,
            ], JSON_UNESCAPED_UNICODE),
            'timeout' => 3,
            'ignore_errors' => true,
        ]]);
        @file_get_contents(
            "https://api.telegram.org/bot{$config['telegram_bot_token']}/sendMessage",
            false,
            $ctx
        );
    }
} catch (Exception $e) {
    // Telegram failure must never break the order response
}

json_response(['ok' => true, 'order_number' => $order_number, 'total_amount' => $total_amount], 201);
