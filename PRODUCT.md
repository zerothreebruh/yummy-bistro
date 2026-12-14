# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Diners in Tirana, on a phone.** Someone deciding where to eat — or already walking there — who needs the menu, the prices, the hours and the address without waiting on a phone call. They are usually comparing two or three places, so correctness matters more than persuasion.

**The owner and the waiting staff**, in the admin:

- The owner edits the menu: names and descriptions in both languages, prices, dish photos, and which dishes are off today. This happens before service or when a dish runs out, often one-handed on a phone.
- Waiting staff confirm reservations and close orders during service, between tables.

## Product Purpose

Keep the restaurant correct and findable online, and give the team a way to keep it correct themselves.

The site's job is to answer "is it open, what does it cost, where is it, can I book" accurately at any hour. Online reservations and takeaway orders exist and are used, but bookings and orders mostly still arrive by phone or in person: success is a diner trusting what the page says, and a booking or order that does arrive landing somewhere the staff actually look.

## Positioning

A restaurant site the team runs without a developer. The menu, its prices, its photos and its sold-out state are edited from the admin and read from the same database that prices the orders — so the page and the till cannot disagree, and no one has to file a ticket to change a price.

## Operating Context

- Open 08:00–22:30, every day. Reservations are offered in six fixed slots (08:30, 10:00, 12:30, 13:30, 19:30, 21:00), up to 90 days ahead.
- Two seating areas: "Salla" (indoor, business-casual) and "Verandë" (terrace).
- The physical setting is Rruga Muhamet Gjallosha, opposite the Faculty of Engineering; the site is both a menu to browse and a signpost.
- Menu is Albanian-first; English is a courtesy toggle for tourists.
- Prices are in Lekë (L). Dishes carry a category, a price, an optional photo, and vegetarian / most-ordered markers.
- Takeaway is offered on the site; delivery exists in the order form but is otherwise handled by phone and Wolt.

## Capabilities and Constraints

- Cloudflare Worker serving static pages plus a small JSON API; data in D1 (`reservations`, `orders`, `menu_items`), dish photos in R2.
- Public surface: full menu with search, category filters and a cart; reservation form; bilingual sq/en.
- Admin surface (`/admin`, `/admin/menu`): HTTP Basic auth; confirm/cancel reservations and complete/cancel orders; create, edit, delete and sell-out dishes; upload a photo per dish.
- A sold-out dish stays visible but cannot be ordered; its price and availability are checked again when the order is priced.
- Public submissions are rate limited (5 per minute per IP and route).
- **Constraint:** must stay within Cloudflare's free tier — no paid services, no new managed dependencies without a stated reason.
- **Undecided:** whether delivery is ever integrated (Wolt or similar); today it is deliberately not.

## Brand Commitments

- Name: **Yummy Bistro** — fixed.
- Address, phone and e-mail are fixed and must match the printed material: Rruga Muhamet Gjallosha (përballë Inxhinierisë), Tiranë; +355 68 488 8093; yummybistro@yummybistrotirane.com; site origin `https://yummybistrotirane.com`.
- Voice: Albanian, plain, hospitable; no marketing hype.
- Existing identity in daily use and not to be replaced casually: bordeaux `#6B2737`, olive `#3D4F3D`, cream `#F6F1E7`, gold `#B88B4A`; Playfair Display for display type, Inter for text; an editorial menu-card feel rather than a generic restaurant template.

## Evidence on Hand

- 107 dishes across 16 categories, with prices, kept in D1 and seeded from `migrations/0004_seed_menu.sql`.
- 12 dish photographs hot-linked from Unsplash; 24 unused phone snapshots sit in `public/images/` and are not currently shown anywhere.
- Real address, phone, e-mail and opening hours.
- **Absences future work must not fabricate:** no testimonials, no press mentions, no awards, no staff biographies, no customer counts, no delivery partnership claims.

## Product Principles

1. **Correct beats clever.** A wrong price or a dish that is not actually available does more damage than a plain page.
2. **One source of truth.** The menu the owner edits is the menu the page shows and the menu the order is priced from.
3. **Staff-first admin.** Designed for one hand, mid-service, in a hurry: short Albanian labels, no jargon, no internal codes.
4. **Albanian first, English as a courtesy** — never the other way round.
5. **Cheap to run.** Free tier is a product constraint, not an implementation detail.
