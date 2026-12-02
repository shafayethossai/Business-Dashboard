<?php
// CLI-only tool. Run as:
//   php tools/create_admin.php <username> <password>

// Block any browser access
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('This script can only be run from the command line.');
}

if ($argc !== 3) {
    echo "Usage: php tools/create_admin.php <username> <password>\n";
    exit(1);
}

$username = trim($argv[1]);
$password = $argv[2];

if (strlen($username) < 3 || strlen($username) > 50) {
    echo "Error: Username must be 3–50 characters.\n";
    exit(1);
}

if (strlen($password) < 8) {
    echo "Error: Password must be at least 8 characters.\n";
    exit(1);
}

// db.php lives one level up in public_html/api/
require_once __DIR__ . '/../public_html/api/db.php';

$hash = password_hash($password, PASSWORD_BCRYPT);

try {
    $stmt = $pdo->prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)');
    $stmt->execute([$username, $hash]);
    echo "✓ Admin '$username' created successfully.\n";
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        echo "Error: Username '$username' already exists.\n";
    } else {
        echo "Error: " . $e->getMessage() . "\n";
    }
    exit(1);
}
