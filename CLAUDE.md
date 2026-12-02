# Project: Ladies Dress Order Site (Uncle's Factory)

Small f-commerce site for a ladies dress factory in Bangladesh.
Each dress gets its own landing page. Customers order with Cash on Delivery.
Uncle (the admin) sees orders, calls the customer, confirms, and ships.
Orders are tracked by source: Facebook vs TikTok.

**Current stage: LOCAL DEVELOPMENT ONLY.** No hosting yet. Everything must run on
localhost. Later the `public_html/` folder is uploaded to cPanel shared hosting
(Apache, PHP 8.3, MariaDB). Do not add anything that needs Node.js on the server.

---

## Tech stack (fixed — do not change without asking)

- Frontend: React 18 + Vite + Tailwind CSS + React Router. Mobile-first.
- Backend: Plain PHP 8.3 with PDO (MySQL). No framework, no Composer packages.
- Database: MariaDB/MySQL, charset `utf8mb4`, collation `utf8mb4_unicode_ci`.
- Local tools: Laragon (provides PHP 8.3 + MySQL), Node.js LTS, Git.

## Local dev setup

- MySQL from Laragon (default user `root`, empty password, port 3306).
- PHP API served by PHP's built-in server:
  `php -S localhost:8000 -t public_html`
- React dev server: `cd frontend && npm run dev` (port 5173).
- Vite proxy: `/api` and `/uploads` -> `http://localhost:8000`.
  The frontend ALWAYS calls relative URLs like `/api/order.php` so the same
  code works locally and on the live server. Never hardcode `localhost` in code.

## Folder structure

```
project/
  CLAUDE.md
  BUILD_GUIDE.md
  database/
    schema.sql            # full schema, safe to re-run on empty DB
    seed.sql              # 2 sample products for testing
  tools/
    create_admin.php      # CLI only: php tools/create_admin.php <user> <pass>
  frontend/               # React app (source)
  public_html/            # EXACTLY what gets uploaded to cPanel
    .htaccess
    api/
      config.example.php  # committed
      config.php          # NOT committed (gitignored), real credentials
      db.php              # PDO connection
      helpers.php         # json_response, require_admin, validation helpers
      ...endpoint files
    uploads/
      .htaccess           # blocks PHP execution
```

`frontend` builds to `frontend/dist`. A script `npm run build:copy` copies
`dist/*` into `public_html/` WITHOUT touching `api/` or `uploads/`.

---

## Database schema

All tables InnoDB, utf8mb4. Times stored in Asia/Dhaka.

### admins
- id INT PK AI
- username VARCHAR(50) UNIQUE
- password_hash VARCHAR(255)
- created_at DATETIME

### products
- id INT PK AI
- slug VARCHAR(120) UNIQUE (lowercase, a-z 0-9 and hyphens)
- title VARCHAR(200)
- description TEXT
- fabric VARCHAR(200) NULL
- regular_price INT (taka, whole numbers)
- offer_price INT
- inside_dhaka_charge INT DEFAULT 70
- outside_dhaka_charge INT DEFAULT 130
- sizes JSON (e.g. ["M","L","XL","XXL"])
- image_urls JSON (array of paths like "/uploads/abc123.webp")
- size_chart TEXT NULL
- is_active TINYINT(1) DEFAULT 1
- created_at, updated_at DATETIME

### orders
- id INT PK AI
- order_number VARCHAR(20) UNIQUE  (format `ORD-` + (1000 + id), set right after insert, same transaction)
- product_id INT FK -> products.id
- product_title VARCHAR(200)   (snapshot at order time)
- unit_price INT               (snapshot of offer_price)
- quantity INT (1–10)
- selected_size VARCHAR(10)
- delivery_area ENUM('inside_dhaka','outside_dhaka')
- delivery_charge INT          (snapshot)
- total_amount INT             (unit_price * quantity + delivery_charge, computed on SERVER only)
- customer_name VARCHAR(100)
- phone VARCHAR(11)            (normalized 01XXXXXXXXX)
- address TEXT
- notes TEXT NULL              (admin notes)
- source ENUM('facebook','tiktok','direct') DEFAULT 'direct'
- status ENUM('pending','confirmed','shipped','delivered','returned','cancelled') DEFAULT 'pending'
- ip VARCHAR(45), user_agent VARCHAR(255)
- created_at, updated_at DATETIME
- Indexes: (created_at), (source, created_at), (status), (phone, created_at), (ip, created_at)

### login_attempts
- id INT PK AI, ip VARCHAR(45), attempted_at DATETIME, index (ip, attempted_at)

---

## API contract

All responses JSON: success `{ "ok": true, ...data }`, error
`{ "ok": false, "error": "message in Bangla" }` with a proper HTTP status code.

### Public
| Method | File | Purpose |
|---|---|---|
| GET | `/api/product.php?slug=` | Active product by slug. 404 if missing/inactive. |
| POST | `/api/order.php` | Create order (JSON body). Returns `order_number`, `total_amount`. |

`order.php` rules:
- Body: product_id, selected_size, quantity, customer_name, phone, address, delivery_area, source, website (honeypot).
- If honeypot `website` is non-empty -> return fake success, save nothing.
- Normalize phone: strip spaces/dashes, `+880`/`880` -> `0`. Must match `^01[3-9]\d{8}$`.
- Size must be in product's sizes. Quantity 1–10. Name 2–100 chars. Address 10–500 chars.
- Unknown source -> `direct`.
- Prices and total are ALWAYS taken from the database, never from the request.
- Anti-spam: same phone + same product within 10 minutes -> return the existing order number (no duplicate).
  More than 5 orders from one IP in 1 hour -> 429 with Bangla message.
- After saving, send Telegram notification if configured. Failure must NOT break the order.

### Admin (requires session)
| Method | File | Purpose |
|---|---|---|
| POST | `/api/login.php` | Login. Max 5 failed attempts per IP per 15 min. |
| POST | `/api/logout.php` | Logout. |
| GET | `/api/me.php` | Returns current admin or 401. |
| GET | `/api/admin_stats.php?date=YYYY-MM-DD` | Counts for that day: total, facebook, tiktok, direct, pending. |
| GET | `/api/admin_orders.php?date=&source=&status=&page=` | Paginated (20/page), newest first. |
| POST | `/api/update_status.php` | `{ id, status, notes? }` |
| GET | `/api/admin_products.php` | All products incl. inactive. |
| POST | `/api/admin_product.php` | Create or update (multipart, `id` present = update). |
| POST | `/api/admin_product_toggle.php` | `{ id }` toggles is_active. |

---

## Security rules (always follow)

- PDO prepared statements ONLY. Never concatenate user input into SQL.
- `password_hash()` / `password_verify()` for admin passwords.
- PHP sessions: cookie `HttpOnly`, `SameSite=Lax`, `Secure` when HTTPS. `session_regenerate_id(true)` on login.
- Every admin endpoint calls `require_admin()` first.
- Admin POSTs must include header `X-Requested-With: XMLHttpRequest` (simple CSRF guard); reject otherwise.
- `config.php` is gitignored and must never be printed or committed.
- Image upload: max 5 images, max 5 MB each. Check real type with `finfo` (jpeg/png/webp only).
  Re-encode with GD: resize to max 1200px width, save as WebP quality 80, random filename (`bin2hex(random_bytes(16))`).
- `public_html/uploads/.htaccess` must disable PHP execution.
- Escape all output in React (default) — never use `dangerouslySetInnerHTML` with user data.
- Set `date_default_timezone_set('Asia/Dhaka')` and MySQL `SET time_zone = '+06:00'` in db.php.

---

## Frontend routes

| Route | Page |
|---|---|
| `/p/:slug` | Customer landing page + order form at bottom |
| `/success/:orderNumber` | Order confirmation |
| `/admin/login` | Admin login |
| `/admin` | Dashboard: today's stats + order list |
| `/admin/products` | Product list with copy-link buttons |
| `/admin/products/new` | Add product |
| `/admin/products/:id/edit` | Edit product |
| `/privacy`, `/return-policy`, `/contact` | Simple static pages (needed for Meta ads) |

### Customer side (Bangla text)
- Font: Hind Siliguri (Google Fonts).
- On load, detect source and store in `sessionStorage` key `order_source`:
  `?source=facebook|tiktok` -> that; else `fbclid` in URL -> facebook; else `ttclid` -> tiktok;
  else `document.referrer` contains facebook/tiktok -> that; else keep existing value; else `direct`.
- Landing page: image gallery (swipe on mobile), title, fabric, description, size chart,
  regular price crossed out + offer price, sticky "অর্ডার করুন" button that scrolls to form.
- Order form: size buttons, quantity +/-, name, phone, address, delivery area radio,
  live total (display only), hidden honeypot input named `website`, submit button with loading state.
- Show Bangla validation messages. Disable button while submitting (no double orders).
- Success page: green tick, order number, "আমাদের প্রতিনিধি শীঘ্রই কল করে অর্ডার কনফার্ম করবেন।"

### Admin side (mobile-first, uncle uses phone)
- Stat cards: Today total / Facebook / TikTok / Pending.
- Filters: date picker, All | Facebook | TikTok | Direct, status dropdown.
- Order card: order number, time, source badge (FB blue / TikTok black), name, product, size, qty,
  area, total, address, big green 📞 Call button (`tel:`), WhatsApp button (`https://wa.me/88{phone}`),
  status dropdown, notes field.
- Product list: each product has "Copy Facebook link" and "Copy TikTok link" buttons
  (`{origin}/p/{slug}?source=facebook` / `?source=tiktok`).

---

## Later phases (not now, only when hosting is bought)
- `.htaccess` SPA rewrite + `/p/:slug` served through `api/landing.php` that injects Open Graph tags into index.html.
- Meta Pixel + TikTok Pixel (IDs in config; disabled when empty). Fire `Lead` on order success with `event_id = order_number`.
- Server-side Conversions API / TikTok Events API.
- Courier API (Steadfast / Pathao).

## Working rules for Claude
- Work ONE phase at a time from BUILD_GUIDE.md. Do not jump ahead.
- Before writing code for a phase, briefly list the files you will create/change.
- Keep code simple and readable — the owner is a learner. Add short comments for non-obvious parts.
- After each phase, tell me exactly how to test it (commands + what I should see).
- Ask before adding any new dependency.
- Update the checklist in BUILD_GUIDE.md when a phase is done.
