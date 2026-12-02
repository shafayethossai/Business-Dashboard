<?php

// Send a JSON response and exit
function json_response(array $data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

// Start a session with secure cookie settings
function session_start_safe(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        $is_https = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
        session_set_cookie_params([
            'httponly' => true,
            'samesite' => 'Lax',
            'secure'   => $is_https,
        ]);
        session_start();
    }
}

// Block unauthenticated access to admin endpoints
function require_admin(): void
{
    session_start_safe();
    if (empty($_SESSION['admin_id'])) {
        json_response(['ok' => false, 'error' => 'অনুমতি নেই।'], 401);
    }
}

// Simple CSRF guard: admin POSTs must send this header
function require_xhr(): void
{
    if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'XMLHttpRequest') {
        json_response(['ok' => false, 'error' => 'অবৈধ অনুরোধ।'], 403);
    }
}

// Return the real client IP (works behind proxies)
function get_client_ip(): string
{
    foreach (['HTTP_CF_CONNECTING_IP', 'HTTP_X_FORWARDED_FOR', 'REMOTE_ADDR'] as $key) {
        if (!empty($_SERVER[$key])) {
            return trim(explode(',', $_SERVER[$key])[0]);
        }
    }
    return '0.0.0.0';
}
