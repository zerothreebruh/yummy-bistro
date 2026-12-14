# Yummy Bistro — yummybistrotirane.com

Website for **Yummy Bistro**, Rruga Muhamet Gjallosha, Tiranë — a single Cloudflare
Worker that serves the static marketing site plus a small JSON API for table
reservations and takeaway/delivery orders. The menu lives in D1 and is edited from
`/admin/menu`; dish photos are uploaded to R2.

## Stack

| Piece | What |
| --- | --- |
| Runtime | Cloudflare Workers (`nodejs_compat`) |
| Static site | Workers Static Assets from `public/` |
| Data | D1 (SQLite) — `reservations`, `orders`, `menu_items` |
| Menu photos | R2 bucket `yummy-bistro-menu-images`, served from `/images/menu/*` |
| Abuse control | Workers Rate Limiting binding `SUBMIT_LIMITER` (5 req / 60 s / IP / route) |
| Transactional e-mail | [Resend](https://resend.com) HTTP API (optional) |
| Frontend | Plain HTML + Tailwind Play CDN + one shared `public/app.js` |

## Layout

```
src/
  index.js       router: /api/*, /admin, /admin/menu, /images/menu/*, assets
  validate.js    server-side validation, menu-item payloads, order pricing
  categories.js  category ids + sq/en labels (published by /api/menu)
  menu-store.js  D1 queries for the menu
  db.js          D1 queries for reservations and orders
  auth.js        HTTP Basic auth for /admin (constant-time comparison)
  admin.js       dashboard: reservations + orders
  admin-menu.js  dashboard: menu editor (CRUD + photo upload)
  mailer.js      Resend notifications
migrations/
  0001_init.sql           reservations, orders
  0002_add_delivery.sql   phone / address / order_type
  0003_menu_items.sql     menu_items table
  0004_seed_menu.sql      the original 107 dishes
  0005_fiscal.sql         fiscal receipt columns
  0006_fix_menu_photos.sql    drop photos that misrepresent the dish
  0007_menu_photos_brand.sql  verified brand photos for sa4 + m2
public/
  index.html · menu.html · app.js · 404.html
  _headers · robots.txt · sitemap.xml · favicon.svg
  images/         raw photography (originals, never served to menu items)
  images/food/    graded brand photos + manifest.json (alt text, dimensions)
scripts/
  smoke.mjs             end-to-end HTTP checks against a running instance
  style-photos.mjs      brand grade for raw dish photos -> public/images/food/
  photo-compare.mjs     before/after review sheet -> docs/photo-style-compare.jpg
  build-og-image.mjs    social card in the brand photo style -> public/og-image.jpg
  photo-catalog.json    dish, category, alt text and confidence per raw photo
docs/
  architecture.html  self-contained architecture + data-flow diagram
  architecture.png   same diagram as a raster image
  photography-style.md  the photographic style, grade recipe and shoot brief
```

## Photography

`docs/photography-style.md` is the style guide: warm directional natural light,
clean ceramic on dark slate or neutral stone, crisp texture, and a palette limited
to Bordeaux `#6B2737`, Warm Cream `#F6F1E7` and Mediterranean Olive `#3D4F3D`.

```bash
npm run photos          # grade public/images/* -> public/images/food/ + manifest
npm run photos:compare  # before/after sheet for sign-off
npm run photos:og       # rebuild the social card from a graded photo
```

Photos uploaded through `/admin/menu` land in R2 and cannot be graded at build
time, so the site applies the `.photo-brand` CSS filter to them instead. Only
attach a graded photo to a menu row once `photo-catalog.json` marks it
`confidence: high` — a wrong picture is worse than no picture.

## Local development

```bash
npm install
cp .dev.vars.example .dev.vars     # set ADMIN_USER / ADMIN_PASS
npm run db:migrate                 # apply migrations to the local D1
npm run dev                        # http://127.0.0.1:8787
```

Local R2 is simulated by Miniflare, so photo uploads work in `npm run dev` without
creating a bucket. In production create it once:

```bash
npm run r2:create
```

`/admin` and `/admin/menu` use HTTP Basic auth. Without `ADMIN_USER`/`ADMIN_PASS`
they return 503.

## Editing the menu

Open **`/admin/menu`** (linked from the dashboard). You can:

- add a dish, or edit any field — name and description in Albanian **and** English,
  category, price in Lekë, sort order, vegetarian / popular badges;
- upload a photo (resized to 1280 px in the browser, max 5 MB, JPEG/PNG/WebP/AVIF)
  or paste an image URL;
- toggle **“Në menu” / “S’ka sot”** to sell out a dish without deleting it;
- delete a dish.

The public site reads `GET /api/menu` on load, so changes appear on the next page
view; the API response is cached client-side for 30 seconds. Any category you type
becomes a new tab automatically — unknown categories fall back to their id as label.

Orders are priced from D1 at submit time, and a sold-out dish is rejected with
`item_unavailable`.

## Checks

```bash
npm run smoke        # end-to-end HTTP assertions against `npm run dev`
npm run build        # bundle only, no upload
```

## Configuration

| Name | Kind | Purpose |
| --- | --- | --- |
| `DB` | D1 binding | reservations, orders, menu |
| `ASSETS` | Assets binding | `public/` |
| `MENU_IMAGES` | R2 binding | uploaded dish photos |
| `SUBMIT_LIMITER` | Rate limit binding | throttles public POSTs |
| `SITE_ORIGIN` | var | canonical origin |
| `MAIL_TO`, `MAIL_FROM` | var | notification recipient / sender |
| `ADMIN_USER`, `ADMIN_PASS` | **secret** | `/admin` Basic auth credentials |
| `RESEND_API_KEY` | **secret** | enables e-mail notifications (omitted → silently skipped) |

Set production secrets with:

```bash
npx wrangler secret put ADMIN_USER
npx wrangler secret put ADMIN_PASS
npx wrangler secret put RESEND_API_KEY
```

## Deploy

```bash
npm run build                      # sanity check
npm run db:migrate:remote          # apply D1 migrations to production
npm run deploy
```

## API

| Method | Path | Notes |
| --- | --- | --- |
| `GET` | `/api/health` | liveness probe |
| `GET` | `/api/menu` | public menu + categories, `max-age=30` |
| `POST` | `/api/reservations` | `{date,time,guests,seating,name,phone,notes?}` |
| `POST` | `/api/orders` | `{customerName,phone,address,orderType,items:[{id,qty}]}`; prices recomputed from D1 |
| `GET` | `/admin` · `/admin/menu` | Basic-auth dashboards |
| `POST` | `/api/admin/menu` | create dish |
| `PUT` | `/api/admin/menu/:id` | replace dish |
| `POST` | `/api/admin/menu/:id/availability` | `{available: boolean}` |
| `DELETE` | `/api/admin/menu/:id` | delete dish |
| `POST` | `/api/admin/menu/upload` | multipart `file` → `{url}` |
| `POST` | `/api/admin/{reservations,orders}/:id/status` | status from a fixed set |
| `GET` | `/images/menu/:key` | uploaded photo (immutable cache) |

## Known limitations

- **Tailwind is loaded from the Play CDN** (`cdn.tailwindcss.com`), which is intended
  for prototyping: it ships a JIT compiler to the browser and logs a console warning
  in production. Moving to a pre-built stylesheet is the next meaningful perf win.
- **Photos are stored as uploaded originals** (already downscaled to 1280 px by the
  browser). There is no server-side re-encoding or Cloudflare Images transform.
- **Deleting a dish does not delete its photo** from R2; the key remains orphaned.
- The site is bilingual (sq/en) via a client-side toggle; translations live in
  `public/app.js` and there is no per-language URL/`hreflang`.
- `public/images/` still holds 24 unused phone snapshots from the original build.
