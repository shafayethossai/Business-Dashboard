<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

require_admin();
require_xhr();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['ok' => false, 'error' => 'পদ্ধতি সমর্থিত নয়।'], 405);
}

// Multipart form data (not JSON) because we receive files
$id             = (int)($_POST['id']                   ?? 0);
$title          = trim($_POST['title']                 ?? '');
$slug           = trim($_POST['slug']                  ?? '');
$description    = trim($_POST['description']           ?? '');
$fabric         = trim($_POST['fabric']                ?? '');
$regular_price  = (int)($_POST['regular_price']        ?? 0);
$offer_price    = (int)($_POST['offer_price']          ?? 0);
$dhaka_in       = (int)($_POST['inside_dhaka_charge']  ?? 70);
$dhaka_out      = (int)($_POST['outside_dhaka_charge'] ?? 130);
$sizes_raw      = trim($_POST['sizes']                 ?? '');
$size_chart     = trim($_POST['size_chart']            ?? '') ?: null;

// --- Validate required fields ---
if (mb_strlen($title) < 2 || mb_strlen($title) > 200) {
    json_response(['ok' => false, 'error' => 'পণ্যের নাম ২–২০০ অক্ষরের হতে হবে।'], 422);
}
if ($regular_price <= 0 || $offer_price <= 0) {
    json_response(['ok' => false, 'error' => 'মূল্য সঠিক নয়।'], 422);
}

// Auto-generate slug from title if empty
if ($slug === '') {
    $slug = make_slug($title);
}
// Sanitise slug: lowercase, only a-z 0-9 hyphens
$slug = preg_replace('/[^a-z0-9]+/', '-', strtolower($slug));
$slug = trim($slug, '-');
if (strlen($slug) < 2) {
    json_response(['ok' => false, 'error' => 'স্লাগ সঠিক নয়।'], 422);
}

// Sizes: accept comma-separated string OR JSON array
$sizes = [];
if (str_starts_with($sizes_raw, '[')) {
    $sizes = json_decode($sizes_raw, true) ?: [];
} else {
    foreach (explode(',', $sizes_raw) as $s) {
        $s = trim($s);
        if ($s !== '') $sizes[] = $s;
    }
}
if (empty($sizes)) {
    json_response(['ok' => false, 'error' => 'অন্তত একটি সাইজ দিতে হবে।'], 422);
}

// --- Handle existing images (passed as JSON array of paths to keep) ---
$existing_images = [];
if (!empty($_POST['existing_images'])) {
    $existing_images = json_decode($_POST['existing_images'], true) ?: [];
}

// --- Upload new images ---
$new_images = [];
$upload_dir = __DIR__ . '/../uploads/';

if (!empty($_FILES['images']['name'][0])) {
    $allowed_mime = ['image/jpeg', 'image/png', 'image/webp'];
    $max_size     = 5 * 1024 * 1024; // 5 MB

    $total_images = count($existing_images) + count(array_filter($_FILES['images']['name']));
    if ($total_images > 5) {
        json_response(['ok' => false, 'error' => 'সর্বোচ্চ ৫টি ছবি আপলোড করা যাবে।'], 422);
    }

    foreach ($_FILES['images']['tmp_name'] as $i => $tmp) {
        if (empty($tmp) || $_FILES['images']['error'][$i] !== UPLOAD_ERR_OK) continue;

        if ($_FILES['images']['size'][$i] > $max_size) {
            json_response(['ok' => false, 'error' => 'প্রতিটি ছবি সর্বোচ্চ ৫ MB হতে পারবে।'], 422);
        }

        // Check real MIME type
        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mime  = $finfo->file($tmp);
        if (!in_array($mime, $allowed_mime)) {
            json_response(['ok' => false, 'error' => 'শুধুমাত্র JPEG, PNG বা WebP ছবি আপলোড করুন।'], 422);
        }

        // Load with GD
        $src = match($mime) {
            'image/jpeg' => imagecreatefromjpeg($tmp),
            'image/png'  => imagecreatefrompng($tmp),
            'image/webp' => imagecreatefromwebp($tmp),
            default      => null,
        };
        if (!$src) {
            json_response(['ok' => false, 'error' => 'ছবিটি পড়া যায়নি।'], 422);
        }

        // Resize to max 1200px width, preserve aspect ratio
        $orig_w = imagesx($src);
        $orig_h = imagesy($src);
        if ($orig_w > 1200) {
            $new_w = 1200;
            $new_h = (int)round($orig_h * (1200 / $orig_w));
            $dst   = imagecreatetruecolor($new_w, $new_h);
            // Preserve transparency for PNG/WebP
            imagealphablending($dst, false);
            imagesavealpha($dst, true);
            imagecopyresampled($dst, $src, 0, 0, 0, 0, $new_w, $new_h, $orig_w, $orig_h);
            imagedestroy($src);
            $src = $dst;
        }

        // Save as WebP with random filename
        $filename = bin2hex(random_bytes(16)) . '.webp';
        imagewebp($src, $upload_dir . $filename, 80);
        imagedestroy($src);

        $new_images[] = '/uploads/' . $filename;
    }
}

$all_images = array_merge($existing_images, $new_images);

// --- Check slug uniqueness ---
if ($id > 0) {
    $slug_check = $pdo->prepare('SELECT id FROM products WHERE slug = ? AND id != ?');
    $slug_check->execute([$slug, $id]);
} else {
    $slug_check = $pdo->prepare('SELECT id FROM products WHERE slug = ?');
    $slug_check->execute([$slug]);
}
if ($slug_check->fetch()) {
    json_response(['ok' => false, 'error' => 'এই স্লাগটি ইতিমধ্যে ব্যবহৃত হচ্ছে।'], 422);
}

$sizes_json  = json_encode($sizes, JSON_UNESCAPED_UNICODE);
$images_json = json_encode($all_images);

if ($id > 0) {
    // Update
    $stmt = $pdo->prepare(
        'UPDATE products SET
            title = ?, slug = ?, description = ?, fabric = ?,
            regular_price = ?, offer_price = ?,
            inside_dhaka_charge = ?, outside_dhaka_charge = ?,
            sizes = ?, image_urls = ?, size_chart = ?, updated_at = NOW()
         WHERE id = ?'
    );
    $stmt->execute([
        $title, $slug, $description, $fabric ?: null,
        $regular_price, $offer_price,
        $dhaka_in, $dhaka_out,
        $sizes_json, $images_json, $size_chart, $id,
    ]);
    if ($stmt->rowCount() === 0) {
        json_response(['ok' => false, 'error' => 'পণ্য পাওয়া যায়নি।'], 404);
    }
    json_response(['ok' => true, 'id' => $id, 'slug' => $slug]);
} else {
    // Create
    $stmt = $pdo->prepare(
        'INSERT INTO products
            (slug, title, description, fabric, regular_price, offer_price,
             inside_dhaka_charge, outside_dhaka_charge, sizes, image_urls, size_chart,
             is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW(), NOW())'
    );
    $stmt->execute([
        $slug, $title, $description, $fabric ?: null,
        $regular_price, $offer_price,
        $dhaka_in, $dhaka_out,
        $sizes_json, $images_json, $size_chart,
    ]);
    $new_id = (int)$pdo->lastInsertId();
    json_response(['ok' => true, 'id' => $new_id, 'slug' => $slug]);
}

// --- Helper: generate slug from Bangla/English title ---
function make_slug(string $title): string
{
    // Transliterate common Bangla vowel markers to nothing (keep consonant sounds as letters)
    // For simplicity: strip non-ASCII, replace spaces with hyphens, lowercase
    $slug = preg_replace('/[^\x20-\x7E]/', '', $title); // keep ASCII only
    $slug = strtolower($slug);
    $slug = preg_replace('/[^a-z0-9\s-]/', '', $slug);
    $slug = preg_replace('/[\s]+/', '-', trim($slug));
    $slug = preg_replace('/-+/', '-', $slug);
    // If nothing survived (pure Bangla title), use a timestamp fallback
    if (strlen($slug) < 2) {
        $slug = 'product-' . time();
    }
    return trim($slug, '-');
}
