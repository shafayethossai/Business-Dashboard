<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['ok' => false, 'error' => 'পদ্ধতি সমর্থিত নয়।'], 405);
}

require_xhr(); // must send X-Requested-With: XMLHttpRequest

$body = json_decode(file_get_contents('php://input'), true);
if (!is_array($body)) {
    json_response(['ok' => false, 'error' => 'অবৈধ অনুরোধ।'], 400);
}

$ip = get_client_ip();

// Rate limit: max 5 failed attempts per IP per 15 minutes
$stmt = $pdo->prepare(
    "SELECT COUNT(*) FROM login_attempts
     WHERE ip = ? AND attempted_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)"
);
$stmt->execute([$ip]);
if ((int)$stmt->fetchColumn() >= 5) {
    json_response(['ok' => false, 'error' => 'অনেক বেশি চেষ্টা। ১৫ মিনিট পরে আবার চেষ্টা করুন।'], 429);
}

$username = trim($body['username'] ?? '');
$password = $body['password'] ?? '';

$stmt = $pdo->prepare('SELECT id, username, password_hash FROM admins WHERE username = ?');
$stmt->execute([$username]);
$admin = $stmt->fetch();

if (!$admin || !password_verify($password, $admin['password_hash'])) {
    // Record the failed attempt
    $pdo->prepare('INSERT INTO login_attempts (ip) VALUES (?)')->execute([$ip]);
    json_response(['ok' => false, 'error' => 'ইউজারনেম বা পাসওয়ার্ড সঠিক নয়।'], 401);
}

// Successful login — start session and rotate session ID to prevent fixation
session_start_safe();
session_regenerate_id(true);
$_SESSION['admin_id']   = $admin['id'];
$_SESSION['admin_name'] = $admin['username'];

json_response(['ok' => true, 'username' => $admin['username']]);
