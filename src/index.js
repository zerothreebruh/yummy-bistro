import { validateReservation, validateOrder, validateMenuItem } from './validate.js';
import { insertReservation, insertOrder, setReservationStatus, setOrderStatus, getOrderForStatus } from './db.js';
import { notifyReservation, notifyOrder } from './mailer.js';
import { requireBasicAuth } from './auth.js';
import { renderAdmin } from './admin.js';
import { renderMenuAdmin } from './admin-menu.js';
import { renderFiscalAdmin, handleFiscalAdmin } from './admin-fiscal.js';
import { renderKitchen } from './admin-kitchen.js';
import { fiscalEnabled } from './fiscal/store.js';
import { createInvoiceForOrder } from './fiscal/invoice.js';
import { processOutbox, sweep } from './fiscal/process.js';
import { listMenu, getMenuMap, menuItemExists, createMenuItem, replaceMenuItem, setMenuItemAvailability, deleteMenuItem } from './menu-store.js';
import { listCategories, CATEGORY_LABELS } from './categories.js';

const BASE_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

const ADMIN_CSP =
  "default-src 'none'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob: https:; font-src 'self' https://fonts.gstatic.com; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

const RESERVATION_STATUSES = new Set(['pending', 'confirmed', 'cancelled', 'completed']);
const ORDER_STATUSES = new Set(['pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled']);

const UPLOAD_MAX_BYTES = 5 * 1024 * 1024;
const UPLOAD_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' };
const IMAGE_KEY_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/;

const json = (body, status = 200, extraHeaders = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...BASE_HEADERS, ...extraHeaders },
  });

function htmlResponse(body) {
  return new Response(body, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Frame-Options': 'DENY',
      'X-Robots-Tag': 'noindex, nofollow',
      'Content-Security-Policy': ADMIN_CSP,
      ...BASE_HEADERS,
    },
  });
}

// Cloudflare always sets CF-Connecting-IP on proxied traffic (client-supplied
// values are stripped). The X-Forwarded-For fallback is only for `wrangler dev`.
function clientIp(request) {
  const direct = request.headers.get('CF-Connecting-IP');
  if (direct) return direct;
  const forwarded = request.headers.get('X-Forwarded-For');
  return forwarded ? forwarded.split(',')[0].trim() : 'unknown';
}

async function guard(env, request, route) {
  if (!env.SUBMIT_LIMITER || typeof env.SUBMIT_LIMITER.limit !== 'function') return null;
  try {
    const { success } = await env.SUBMIT_LIMITER.limit({ key: `${route}:${clientIp(request)}` });
    return success ? null : json({ ok: false, error: 'too_many_requests' }, 429);
  } catch (err) {
    console.error('[ratelimit]', err);
    return null;
  }
}

async function readJson(request) {
  if (!/^application\/json\b/i.test(request.headers.get('content-type') || '')) return { error: json({ ok: false, error: 'json_required' }, 415) };
  try {
    return { body: await request.json() };
  } catch {
    return { error: json({ ok: false, error: 'bad_json' }, 400) };
  }
}

const newMenuId = () => `mi_${crypto.randomUUID().replace(/-/g, '').slice(0, 10)}`;

// ── menu image storage (R2) ───────────────────────────────────────────────
async function handleUpload(request, env) {
  if (!env.MENU_IMAGES) return json({ ok: false, error: 'images_not_configured' }, 503);
  if (!/^multipart\/form-data/i.test(request.headers.get('content-type') || '')) return json({ ok: false, error: 'multipart_required' }, 415);
  const declared = Number(request.headers.get('content-length') || 0);
  if (declared > UPLOAD_MAX_BYTES + 65536) return json({ ok: false, error: 'file_too_large' }, 413);

  let form;
  try { form = await request.formData(); } catch { return json({ ok: false, error: 'bad_form' }, 400); }
  const file = form.get('file');
  if (!file || typeof file === 'string') return json({ ok: false, error: 'file_required' }, 400);
  const ext = UPLOAD_TYPES[file.type];
  if (!ext) return json({ ok: false, error: 'unsupported_type' }, 415);
  const buf = await file.arrayBuffer();
  if (buf.byteLength === 0) return json({ ok: false, error: 'empty_file' }, 400);
  if (buf.byteLength > UPLOAD_MAX_BYTES) return json({ ok: false, error: 'file_too_large' }, 413);

  const key = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  await env.MENU_IMAGES.put(key, buf, {
    httpMetadata: { contentType: file.type, cacheControl: 'public, max-age=31536000, immutable' },
  });
  return json({ ok: true, url: `/images/menu/${key}`, bytes: buf.byteLength }, 201);
}

async function serveMenuImage(request, env, key) {
  if (!env.MENU_IMAGES) return new Response('Not found', { status: 404 });
  const object = await env.MENU_IMAGES.get(key);
  if (!object) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });

  const etag = object.httpEtag;
  if (request.headers.get('if-none-match') === etag) {
    return new Response(null, { status: 304, headers: { ETag: etag, 'Cache-Control': 'public, max-age=31536000, immutable' } });
  }
  return new Response(object.body, {
    headers: {
      'Content-Type': object.httpMetadata?.contentType || 'image/jpeg',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Length': String(object.size),
      ETag: etag,
      ...BASE_HEADERS,
    },
  });
}

// ── admin menu API ────────────────────────────────────────────────────────
async function handleAdminMenu(request, env, url) {
  const { pathname } = url;
  const method = request.method;

  if (pathname === '/api/admin/menu/upload') {
    if (method !== 'POST') return methodNotAllowed('POST');
    return handleUpload(request, env);
  }

  if (pathname === '/api/admin/menu') {
    if (method !== 'POST') return methodNotAllowed('POST');
    const { body, error } = await readJson(request);
    if (error) return error;
    const v = validateMenuItem(body);
    if (!v.ok) return json({ ok: false, errors: v.errors }, 422);
    const id = newMenuId();
    await createMenuItem(env.DB, { ...v.data, id });
    return json({ ok: true, id }, 201);
  }

  const avail = pathname.match(/^\/api\/admin\/menu\/([^/]+)\/availability$/);
  if (avail) {
    if (method !== 'POST') return methodNotAllowed('POST');
    const { body, error } = await readJson(request);
    if (error) return error;
    const available = body?.available;
    if (typeof available !== 'boolean') return json({ ok: false, error: 'invalid_available' }, 400);
    const changes = await setMenuItemAvailability(env.DB, decodeURIComponent(avail[1]), available);
    if (!changes) return json({ ok: false, error: 'not_found' }, 404);
    return json({ ok: true, available });
  }

  const one = pathname.match(/^\/api\/admin\/menu\/([^/]+)$/);
  if (one) {
    const id = decodeURIComponent(one[1]);
    if (method === 'DELETE') {
      const changes = await deleteMenuItem(env.DB, id);
      if (!changes) return json({ ok: false, error: 'not_found' }, 404);
      return json({ ok: true });
    }
    if (method === 'PUT') {
      const { body, error } = await readJson(request);
      if (error) return error;
      const v = validateMenuItem(body);
      if (!v.ok) return json({ ok: false, errors: v.errors }, 422);
      if (!(await menuItemExists(env.DB, id))) return json({ ok: false, error: 'not_found' }, 404);
      await replaceMenuItem(env.DB, id, v.data);
      return json({ ok: true, id });
    }
    return methodNotAllowed('PUT, DELETE');
  }

  return json({ ok: false, error: 'not_found' }, 404);
}

function methodNotAllowed(allow) {
  const res = json({ ok: false, error: 'method_not_allowed' }, 405);
  res.headers.set('Allow', allow);
  return res;
}

async function route(request, env, ctx) {
  const url = new URL(request.url), pathname = url.pathname, method = request.method;

  // Uploaded menu photos (Worker-first because they are not static assets).
  if (pathname.startsWith('/images/menu/')) {
    if (method !== 'GET' && method !== 'HEAD') return methodNotAllowed('GET, HEAD');
    const key = pathname.slice('/images/menu/'.length);
    if (!IMAGE_KEY_RE.test(key)) return new Response('Not found', { status: 404 });
    return serveMenuImage(request, env, key);
  }

  if (pathname === '/api/menu') {
    if (method !== 'GET') return methodNotAllowed('GET');
    const items = await listMenu(env.DB);
    return json({ ok: true, items, categories: listCategories([...new Set(items.map(i => i.cat))]) }, 200, {
      'Cache-Control': 'public, max-age=30, stale-while-revalidate=120',
    });
  }

  // Machine-readable menu for crawlers and assistants, generated live from D1.
  if (pathname === '/menu.jsonld') {
    if (method !== 'GET' && method !== 'HEAD') return methodNotAllowed('GET, HEAD');
    const items = await listMenu(env.DB);
    const sections = new Map();
    for (const item of items) {
      if (!item.available) continue;
      if (!sections.has(item.cat)) sections.set(item.cat, []);
      sections.get(item.cat).push({
        '@type': 'MenuItem',
        name: item.name_en || item.name_sq,
        alternateName: item.name_sq,
        description: item.desc_en || item.desc_sq || undefined,
        offers: { '@type': 'Offer', price: String(item.price), priceCurrency: 'ALL' },
        ...(item.veg ? { suitableForDiet: 'https://schema.org/VegetarianDiet' } : {}),
      });
    }
    const menu = {
      '@context': 'https://schema.org',
      '@type': 'Menu',
      name: 'Yummy Bistro — Menuja',
      inLanguage: 'sq-AL',
      url: 'https://www.yummybistrotirane.com/menu',
      hasMenuSection: [...sections].map(([cat, entries]) => ({
        '@type': 'MenuSection',
        name: (CATEGORY_LABELS[cat] && CATEGORY_LABELS[cat].en) || cat,
        hasMenuItem: entries,
      })),
    };
    return json(menu, 200, { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=900' });
  }

  if (pathname === '/admin/fiscal' || pathname === '/admin/fiscal/') {
    const denied = await requireBasicAuth(request, env);
    if (denied) return denied;
    if (!fiscalEnabled(env)) return new Response('Fiskalizimi është i çaktivizuar (FISCAL_ENABLED=false).', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    return htmlResponse(await renderFiscalAdmin(env));
  }

  if (pathname === '/api/admin/board') {
    const denied = await requireBasicAuth(request, env);
    if (denied) return denied;
    if (method !== 'GET') return methodNotAllowed('GET');
    const { results } = await env.DB.prepare(
      `SELECT id, created_at, customer_name, phone, order_type, items_json, total, status
         FROM orders
        WHERE status IN ('pending','preparing','ready')
        ORDER BY id ASC
        LIMIT 24`
    ).all();
    const orders = results.map(o => {
      let items = [];
      try { items = JSON.parse(o.items_json || '[]'); } catch { items = []; }
      return {
        id: o.id, at: o.created_at, name: o.customer_name, phone: o.phone,
        type: o.order_type, total: o.total, status: o.status,
        items: Array.isArray(items) ? items.map(i => ({ qty: i.qty, name: i.name })) : [],
      };
    });
    return json({ ok: true, orders, ts: Date.now() }, 200, { 'Cache-Control': 'no-store' });
  }

  if (pathname === '/admin/kitchen' || pathname === '/admin/kitchen/') {
    const denied = await requireBasicAuth(request, env);
    if (denied) return denied;
    return htmlResponse(await renderKitchen(env));
  }

  if (pathname === '/admin/menu' || pathname === '/admin/menu/') {
    const denied = await requireBasicAuth(request, env);
    if (denied) return denied;
    return htmlResponse(renderMenuAdmin(await listMenu(env.DB)));
  }

  if (pathname === '/admin' || pathname === '/admin/') {
    const denied = await requireBasicAuth(request, env);
    if (denied) return denied;
    return htmlResponse(await renderAdmin(env.DB, url));
  }

  if (pathname.startsWith('/api/admin/fiscal')) {
    const denied = await requireBasicAuth(request, env);
    if (denied) return denied;
    if (!fiscalEnabled(env)) return json({ ok: false, error: 'fiscal_disabled' }, 404);
    if (method !== 'POST') return methodNotAllowed('POST');
    return handleFiscalAdmin(request, env, url);
  }

  if (pathname.startsWith('/api/admin/menu')) {
    const denied = await requireBasicAuth(request, env);
    if (denied) return denied;
    return handleAdminMenu(request, env, url);
  }

  if (pathname.startsWith('/api/admin/')) {
    const denied = await requireBasicAuth(request, env);
    if (denied) return denied;
    if (method !== 'POST') return methodNotAllowed('POST');
    const m = pathname.match(/^\/api\/admin\/(reservations|orders)\/(\d+)\/status$/);
    if (!m) return json({ ok: false, error: 'not_found' }, 404);
    const { body, error } = await readJson(request);
    if (error) return error;
    const allowed = m[1] === 'reservations' ? RESERVATION_STATUSES : ORDER_STATUSES;
    const status = String((body && body.status) ?? '');
    if (!allowed.has(status)) return json({ ok: false, error: 'invalid_status' }, 400);
    const id = Number(m[2]);
    const changes = m[1] === 'reservations' ? await setReservationStatus(env.DB, id, status) : await setOrderStatus(env.DB, id, status);
    if (!changes) return json({ ok: false, error: 'not_found' }, 404);
    return json({ ok: true, id, status });
  }

  if (pathname === '/api/health') return json({ ok: true, ts: Date.now() });

  if (pathname === '/api/reservations' && method === 'POST') {
    const limited = await guard(env, request, 'reservations');
    if (limited) return limited;
    const { body, error } = await readJson(request);
    if (error) return error;
    const v = validateReservation(body);
    if (!v.ok) return json({ ok: false, errors: v.errors }, 422);
    let id;
    try {
      id = await insertReservation(env.DB, v.data, clientIp(request));
    } catch (err) {
      console.error('[reservation]', err);
      return json({ ok: false, error: 'server_error' }, 500);
    }
    ctx.waitUntil(notifyReservation(env, v.data).catch(err => console.error('[mailer]', err)));
    return json({ ok: true, id }, 201);
  }

  if (pathname === '/api/orders' && method === 'POST') {
    // FISCAL_FAKE=1 is a dev/test-only mode; the smoke suite places several
    // orders in a row and must not trip the production limiter.
    if (String(env.FISCAL_FAKE ?? '') !== '1') {
      const limited = await guard(env, request, 'orders');
      if (limited) return limited;
    }
    const { body, error } = await readJson(request);
    if (error) return error;
    const menu = await getMenuMap(env.DB);
    const v = validateOrder(body, menu);
    if (!v.ok) return json({ ok: false, errors: v.errors }, 422);
    let id;
    try {
      id = await insertOrder(env.DB, v.data, clientIp(request));
    } catch (err) {
      console.error('[order]', err);
      return json({ ok: false, error: 'server_error' }, 500);
    }
    ctx.waitUntil(notifyOrder(env, v.data).catch(err => console.error('[mailer]', err)));
    if (fiscalEnabled(env)) {
      ctx.waitUntil(
        createInvoiceForOrder(env, { id, items_json: JSON.stringify(v.data.items), total: v.data.total })
          .then(r => { if (r?.skipped) console.log('[fiscal] invoice skipped:', r.skipped); })
          .catch(err => console.error('[fiscal] invoice failed', err)),
      );
    }
    return json({ ok: true, id, total: v.data.total }, 201);
  }

  if (pathname === '/api/orders/status' && method === 'POST') {
    const limited = await guard(env, request, 'orderstatus');
    if (limited) return limited;
    const { body, error } = await readJson(request);
    if (error) return error;
    const id = Number(body && body.id);
    const phone = String((body && body.phone) || '').replace(/\D/g, '');
    if (!Number.isInteger(id) || id <= 0 || phone.length < 6) return json({ ok: false, error: 'invalid_input' }, 400);
    const order = await getOrderForStatus(env.DB, id);
    // Order number and phone must both match; either alone is not enough.
    if (!order || String(order.phone || '').replace(/\D/g, '') !== phone) {
      return json({ ok: false, error: 'not_found' }, 404);
    }
    let items = [];
    try { items = JSON.parse(order.items_json || '[]'); } catch { items = []; }
    return json({
      ok: true,
      order: {
        id: order.id,
        status: order.status,
        createdAt: order.created_at,
        total: order.total,
        orderType: order.order_type,
        items: items.map(i => ({ name: i.name_sq || i.name || i.id, qty: i.qty })),
      },
    }, 200, { 'Cache-Control': 'no-store' });
  }

  if (pathname.startsWith('/api/')) return json({ ok: false, error: 'not_found' }, 404);
  const asset = await env.ASSETS.fetch(request);
  if (asset.status !== 404) return asset;

  if (method === 'GET' || method === 'HEAD') {
    const notFoundRequest = new Request(new URL('/404.html', url.origin), request);
    const notFound = await env.ASSETS.fetch(notFoundRequest);
    return new Response(method === 'HEAD' ? null : notFound.body, {
      status: 404,
      headers: notFound.headers,
    });
  }
  return asset;
}

export default {
  async fetch(request, env, ctx) {
    try {
      return await route(request, env, ctx);
    } catch (err) {
      console.error('[unhandled]', err);
      return json({ ok: false, error: 'server_error' }, 500);
    }
  },

  // Optional accelerator: a queue message drains due invoices immediately.
  // The cron sweeper below is the durable path and works without a queue.
  async queue(batch, env) {
    for (const message of batch.messages) {
      try {
        await processOutbox(env, { limit: 5 });
        message.ack();
      } catch (err) {
        console.error('[fiscal] queue message failed', err);
        message.retry();
      }
    }
  },

  // Every 2 minutes: re-enqueue anything due (retries, backoff, dropped sends).
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(sweep(env).catch(err => console.error('[fiscal] sweep failed', err)));
  },
};
