<?php
require_once __DIR__ . '/helpers.php';

// Never cache auth-check responses
header('Cache-Control: no-store, no-cache, must-revalidate');
header('Pragma: no-cache');

session_start_safe();

if (empty($_SESSION['admin_id'])) {
    json_response(['ok' => false, 'error' => 'লগইন করুন।'], 401);
}

json_response(['ok' => true, 'username' => $_SESSION['admin_name']]);
