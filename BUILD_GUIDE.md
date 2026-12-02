# Build Guide — step by step with Claude Code (CLI)

Follow the phases in order. One phase = one Claude Code conversation (or a few).
After each phase: **test it yourself → git commit → tick the box → next phase.**

---

## Phase 0 — Set up your computer (you do this, about 1 hour)

1. Install **Laragon** (Full). In Laragon's menu, make sure PHP is **8.3** (Menu → PHP → Version).
   Click **Start All**. MySQL should be running.
2. Install **Node.js LTS** from nodejs.org.
3. Install **Git** from git-scm.com.
4. Install **Claude Code**. Follow the official guide: https://docs.claude.com/en/docs/claude-code/setup
5. Check everything works. Open a new terminal and run:
   ```
   php -v        # should show 8.3.x
   node -v
   git --version
   claude --version
   ```
   If `php` is not found, add Laragon's PHP folder (e.g. `C:\laragon\bin\php\php-8.3.x`) to your Windows PATH.
6. Create the project folder:
   ```
   mkdir mamar-shop
   cd mamar-shop
   git init
   ```
7. Put **CLAUDE.md** and **BUILD_GUIDE.md** into this folder.
8. Start Claude: run `claude` inside the `mamar-shop` folder. It reads CLAUDE.md automatically.

### How to work with Claude Code
- Paste ONE phase prompt at a time (below).
- For big phases, ask it to **plan first**: "Show me the plan before writing code."
- Read what it creates. If you don't understand something, ask: "Explain this file simply."
- If something breaks, paste the **exact error message** and say what you clicked.
- After each phase works:
  ```
  git add .
  git commit -m "Phase X done"
  ```
- If a phase goes badly wrong, you can return to the last commit: `git checkout .`

---

## Checklist

- [x] Phase 1 — Project skeleton
- [x] Phase 2 — Database
- [x] Phase 3 — Public API (product + order)
- [ ] Phase 4 — Customer landing page + order form + success page
- [ ] Phase 5 — Admin login + auth API
- [ ] Phase 6 — Admin orders dashboard
- [ ] Phase 7 — Admin products (add / edit / upload / copy links)
- [ ] Phase 8 — Telegram notification + static pages
- [ ] Phase 9 — Full testing on phone + demo for uncle
- [ ] Phase 10 — (after hosting bought) Go live, Pixel, Facebook, TikTok

---

## Phase 1 — Project skeleton

**Prompt to paste:**
```
Read CLAUDE.md. Do Phase 1 only:
- Create the folder structure from CLAUDE.md.
- Create .gitignore (node_modules, dist, public_html/api/config.php, public_html/uploads/* except .htaccess and .gitkeep).
- Create the React + Vite + Tailwind app inside frontend/ with React Router.
- Configure the Vite proxy for /api and /uploads to http://localhost:8000.
- Add the Hind Siliguri font.
- Create public_html/api/config.example.php, config.php (Laragon defaults), db.php, helpers.php.
- Create public_html/api/health.php that returns {"ok":true,"db":true} if the DB connects.
- Add npm script build:copy as described in CLAUDE.md.
Then tell me exactly how to run both servers and test.
```

**You test:**
- Terminal 1: `php -S localhost:8000 -t public_html`
- Terminal 2: `cd frontend && npm run dev`
- Open http://localhost:5173 → React page shows.
- Open http://localhost:5173/api/health.php → after Phase 2 it should say `"db":true`.

---

## Phase 2 — Database

**Prompt:**
```
Do Phase 2: write database/schema.sql and database/seed.sql exactly following CLAUDE.md
(database name: mamar_shop). Seed 2 sample dresses with placeholder images.
Also write tools/create_admin.php (CLI only, refuses to run from a browser).
Tell me how to import them using Laragon's database tool or phpMyAdmin and how to create my admin user.
```

**You test:**
- In Laragon, click **Database** (HeidiSQL), create database `mamar_shop`, then run schema.sql and seed.sql.
- `php tools/create_admin.php mama yourStrongPassword`
- http://localhost:5173/api/health.php shows `"db":true`.

---

## Phase 3 — Public API

**Prompt:**
```
Do Phase 3: build public_html/api/product.php and public_html/api/order.php
following every rule in CLAUDE.md (phone normalization, server-side total, honeypot,
duplicate check, IP rate limit, order_number generation in a transaction).
Give me curl commands (Windows-friendly) to test success and each error case.
```

**You test (have Claude give you exact commands):**
- Valid order → returns `ORD-1001`.
- Wrong phone `0123` → error.
- Same phone again within 10 minutes → same order number returned, no duplicate row.
- Send a fake price in the body → total in the DB still uses the real DB price.

---

## Phase 4 — Customer pages

**Prompt:**
```
Do Phase 4: build the customer pages /p/:slug and /success/:orderNumber following CLAUDE.md
(source detection into sessionStorage, gallery, prices, sticky order button, order form
with Bangla validation, honeypot, live total, loading state). Mobile-first, clean and
trustworthy design. Show a friendly Bangla 404 for unknown slugs.
```

**You test:**
- http://localhost:5173/p/<seed-slug>?source=facebook → place an order → success page.
- Check the DB: the order has `source = facebook`.
- Repeat with `?source=tiktok` and with no parameter (should be `direct`).
- Chrome DevTools → mobile view (iPhone / small Android). Everything must be easy to tap.

---

## Phase 5 — Admin login

**Prompt:**
```
Do Phase 5: build login.php, logout.php, me.php with sessions and the login rate limit,
plus require_admin() in helpers.php. Build /admin/login page and a protected-route
wrapper in React that redirects to /admin/login when me.php returns 401.
```

**You test:**
- Wrong password 6 times → blocked message.
- Correct login → /admin. Refresh → still logged in. Logout → back to login.
- Open http://localhost:5173/api/admin_orders.php in a private window → must say 401.

---

## Phase 6 — Orders dashboard

**Prompt:**
```
Do Phase 6: build admin_stats.php, admin_orders.php, update_status.php and the /admin
dashboard page exactly as described in CLAUDE.md (stat cards, filters, order cards,
Call and WhatsApp buttons, status dropdown, notes). Phone-first layout.
```

**You test:**
- Place 5–6 test orders from different sources → counts are correct.
- Filters work. Changing status saves (refresh to confirm).
- On your phone (same Wi-Fi): open `http://<your-PC-IP>:5173/admin`, tap Call → the phone dialer opens.
  (If the page doesn't load on the phone, ask Claude to set Vite `server.host: true`.)

---

## Phase 7 — Products admin

**Prompt:**
```
Do Phase 7: build admin_products.php, admin_product.php (create/update with image
upload, resize to WebP with GD, all checks in CLAUDE.md), admin_product_toggle.php,
uploads/.htaccess, and the React pages /admin/products, /admin/products/new,
/admin/products/:id/edit. Auto-generate the slug from the title (editable). Add
"Copy Facebook link" and "Copy TikTok link" buttons. First check that GD with WebP
support is enabled in my PHP and tell me how to enable it in Laragon if not.
```

**You test:**
- Add a dress with 3 real photos from your phone → landing page shows them, fast.
- Try uploading a .pdf renamed to .jpg → must be rejected.
- Turn a product inactive → its landing page shows 404.
- Copy links → they include `?source=facebook` / `?source=tiktok`.

---

## Phase 8 — Notifications + static pages

**Prompt:**
```
Do Phase 8: add optional Telegram notification on new orders (bot token + chat id
in config.php; skip silently if empty; 3-second timeout). Build the simple
/privacy, /return-policy, /contact pages in Bangla with placeholders for the
business name, phone and address. Add footer links to them on the landing page.
```

**You test:**
- Create a bot with @BotFather in Telegram, put the token + your chat id in config.php → place an order → message arrives.
- Remove the token → orders still work.

---

## Phase 9 — Final local testing + demo

**Prompt:**
```
Do Phase 9: review the whole project against CLAUDE.md. List any missing rule,
security issue or bug. Then run npm run build and build:copy, and tell me how to
test the built version locally with Apache from Laragon so .htaccess is also tested.
```

**Demo checklist for uncle:**
1. Open the Facebook link on the phone → see the dress → order.
2. Open the admin on uncle's phone → the order is there with an FB badge → tap Call.
3. Change the status to Confirmed.
4. Show the TikTok link working the same way.
5. Show adding a new dress in under 2 minutes.

To let uncle open it from his own phone anywhere, ask Claude:
"How do I share my local site temporarily with Cloudflare Tunnel?"

**Budget to ask uncle:** hosting (~৳1,400/yr) + .com domain (check the current price) + money for boosting posts.

---

## Phase 10 — Go live (after hosting is bought)

**Prompt (later):**
```
Hosting is bought (SNBD HOST cPanel, PHP 8.3). Do the "Later phases" from CLAUDE.md:
.htaccess, Open Graph landing.php, Meta Pixel + TikTok Pixel. Then give me a step-by-step
cPanel deployment checklist (create DB, import schema, upload public_html, config.php,
set PHP version, SSL check, create admin, test order).
```
Then: Meta domain verification, Facebook Order Now button, TikTok bio link, as in the original plan.
