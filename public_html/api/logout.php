<?php
require_once __DIR__ . '/helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['ok' => false, 'error' => 'পদ্ধতি সমর্থিত নয়।'], 405);
}

require_xhr();

session_start_safe();

// Clear session data
$_SESSION = [];

// Expire the session cookie in the browser so it is deleted immediately
if (ini_get('session.use_cookies')) {
    $p = session_get_cookie_params();
    setcookie(session_name(), '', time() - 86400,
        $p['path'], $p['domain'], $p['secure'], $p['httponly']
    );
}

session_destroy();

json_response(['ok' => true]);
