// End-to-end smoke test against a running site.
//
//   Terminal 1:  npm run dev
//   Terminal 2:  npm run smoke
//
// Env: SMOKE_BASE (default http://127.0.0.1:8787)
//      ADMIN_USER / ADMIN_PASS (default admin / test123 — start dev with
//      `--var ADMIN_USER:admin --var ADMIN_PASS:test123` or set .dev.vars)
//
// Public endpoints are rate limited to 5 req/min per IP and route. Each check
// therefore uses its own documentation-range IP (203.0.113.x) so the suite is
// deterministic; one dedicated check verifies the limiter itself.
const BASE = process.env.SMOKE_BASE || 'http://127.0.0.1:8787';
const USER = process.env.ADMIN_USER || 'admin';
const PASS = process.env.ADMIN_PASS || 'test123';
const AUTH = 'Basic ' + Buffer.from(`${USER}:${PASS}`).toString('base64');

let failures = 0;
let ipCounter = 10;
/** Isolated rate-limit bucket per check (203.0.113.0/24 is TEST-NET-3). */
const nextIp = () => `203.0.113.${++ipCounter}`;

function check(name, condition, detail = '') {
  if (condition) console.log(`  PASS  ${name}`);
  else { failures++; console.log(`  FAIL  ${name}${detail ? ' — ' + detail : ''}`); }
}

async function call(method, path, body, headers = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), 'CF-Connecting-IP': nextIp(), ...headers },
    body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
    redirect: 'manual',
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch { /* html/plain */ }
  return { status: res.status, text, data, headers: res.headers };
}

const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

console.log(`Smoke testing ${BASE}\n`);

// --- public API -----------------------------------------------------------
const health = await call('GET', '/api/health');
check('GET /api/health → 200 ok', health.status === 200 && health.data?.ok === true);

const unknownApi = await call('GET', '/api/does-not-exist');
check('unknown /api/* → 404 JSON', unknownApi.status === 404 && unknownApi.data?.error === 'not_found');

// --- reservations ---------------------------------------------------------
const resOk = await call('POST', '/api/reservations', { date: tomorrow, time: '19:30', guests: '2', seating: 'indoor', name: 'Smoke Test', phone: '+355 69 123 4567', notes: 'smoke' });
check('valid reservation → 201', resOk.status === 201 && resOk.data?.ok === true, `got ${resOk.status} ${resOk.text}`);

const resPast = await call('POST', '/api/reservations', { date: '2020-01-01', time: '19:30', guests: '2', seating: 'indoor', name: 'Smoke', phone: '123456' });
check('past date rejected → 422 date_past', resPast.status === 422 && resPast.data?.errors?.includes('date_past'), resPast.text);

const resTime = await call('POST', '/api/reservations', { date: tomorrow, time: '09:00', guests: '2', seating: 'indoor', name: 'Smoke', phone: '123456' });
check('invalid time slot rejected → 422 time', resTime.status === 422 && resTime.data?.errors?.includes('time'), resTime.text);

const resXss = await call('POST', '/api/reservations', { date: tomorrow, time: '19:30', guests: '2', seating: 'indoor', name: '<img src=x onerror=alert(1)>', phone: '123456' });
check('HTML in name is accepted as data → 201', resXss.status === 201, resXss.text);

// --- orders ---------------------------------------------------------------
const priceTamper = await call('POST', '/api/orders', { customerName: 'Smoke', phone: '0691234567', items: [{ id: 'b1', qty: 2, price: 1, subtotal: 2 }], total: 2 });
check('server-side pricing ignores client total → 201 & 1400', priceTamper.status === 201 && priceTamper.data?.total === 1400, priceTamper.text);

const badType = await call('POST', '/api/orders', { customerName: 'Smoke', phone: '0691234567', orderType: 'injection', items: [{ id: 'b1', qty: 1 }] });
check('invalid orderType rejected → 422 orderType', badType.status === 422 && badType.data?.errors?.includes('orderType'), badType.text);

const bigQty = await call('POST', '/api/orders', { customerName: 'Smoke', phone: '0691234567', items: [{ id: 'b1', qty: 21 }] });
check('qty > 20 rejected → 422 item_qty', bigQty.status === 422 && bigQty.data?.errors?.includes('item_qty'), bigQty.text);

const dupQty = await call('POST', '/api/orders', { customerName: 'Smoke', phone: '0691234567', items: [{ id: 'b1', qty: 20 }, { id: 'b1', qty: 20 }] });
check('repeated id cannot exceed the per-item cap → 422 item_qty', dupQty.status === 422 && dupQty.data?.errors?.includes('item_qty'), dupQty.text);

const unknownItem = await call('POST', '/api/orders', { customerName: 'Smoke', phone: '0691234567', items: [{ id: 'nope', qty: 1 }] });
check('unknown item rejected → 422 item_unknown', unknownItem.status === 422 && unknownItem.data?.errors?.includes('item_unknown'), unknownItem.text);

const longAddress = await call('POST', '/api/orders', { customerName: 'Smoke', phone: '0691234567', orderType: 'delivery', address: 'A'.repeat(5000), items: [{ id: 'pi1', qty: 1 }] });
check('over-long address rejected → 422 address', longAddress.status === 422 && longAddress.data?.errors?.includes('address'), longAddress.text);

// --- order tracking (/order/status) ---------------------------------------
const trackPage = await fetch(BASE + '/order/status');
const trackHtml = await trackPage.text();
check('tracking page served → 200 with form', trackPage.status === 200 && trackHtml.includes('id="track-form"'), String(trackPage.status));

const trackOrder = await call('POST', '/api/orders', { customerName: 'Track', phone: '0691234567', items: [{ id: 'b1', qty: 2 }] });
const trackOk = await call('POST', '/api/orders/status', { id: trackOrder.data?.id, phone: '069 123 4567' });
check('tracking with order + phone → 200 pending', trackOk.status === 200 && trackOk.data?.order?.status === 'pending', trackOk.text);

const trackWrong = await call('POST', '/api/orders/status', { id: trackOrder.data?.id, phone: '0699999999' });
check('tracking with the wrong phone → 404 not_found', trackWrong.status === 404 && trackWrong.data?.error === 'not_found', trackWrong.text);

const trackBad = await call('POST', '/api/orders/status', { id: 'abc', phone: '1' });
check('tracking with junk input → 400 invalid_input', trackBad.status === 400 && trackBad.data?.error === 'invalid_input', trackBad.text);

// --- rate limiting (its own IP) ------------------------------------------
const limitIp = '198.51.100.' + (1 + (Date.now() % 250));
const limitStatuses = [];
for (let i = 0; i < 7; i++) {
  const r = await fetch(BASE + '/api/reservations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': limitIp },
    body: JSON.stringify({ date: tomorrow, time: '19:30', guests: '2', seating: 'indoor', name: 'Limit Test', phone: '0691234567' }),
  });
  limitStatuses.push(r.status);
  await r.text();
}
const allowed = limitStatuses.filter(s => s === 201).length;
check('rate limit allows 5/min then 429', allowed === 5 && limitStatuses[5] === 429 && limitStatuses[6] === 429, limitStatuses.join(','));

// --- admin ----------------------------------------------------------------
check('GET /admin without auth → 401', (await call('GET', '/admin')).status === 401);
check('GET /admin with bad creds → 401', (await call('GET', '/admin', undefined, { Authorization: 'Basic ' + Buffer.from('admin:nope').toString('base64') })).status === 401);

const adminPage = await call('GET', '/admin', undefined, { Authorization: AUTH });
check('GET /admin with auth → 200', adminPage.status === 200 && adminPage.text.includes('data-screen="admin"'), `got ${adminPage.status}`);
check('GET /admin/menu with auth → 200', (await call('GET', '/admin/menu', undefined, { Authorization: AUTH })).status === 200);
check('admin page is noindex + framing denied + CSP',
  (adminPage.headers.get('x-robots-tag') || '').includes('noindex') && adminPage.headers.get('x-frame-options') === 'DENY' && !!adminPage.headers.get('content-security-policy'));
check('admin page escapes stored HTML in names', !adminPage.text.includes('<img src=x onerror=alert'));

const badStatus = await call('POST', '/api/admin/orders/1/status', { status: 'HACKED' }, { Authorization: AUTH });
check('invalid admin status rejected → 400 invalid_status', badStatus.status === 400 && badStatus.data?.error === 'invalid_status', badStatus.text);

const missingRow = await call('POST', '/api/admin/orders/999999/status', { status: 'completed' }, { Authorization: AUTH });
check('status update for missing row → 404', missingRow.status === 404, missingRow.text);

const noCt = await call('POST', '/api/admin/orders/1/status', '{"status":"completed"}', { Authorization: AUTH, 'Content-Type': 'text/plain' });
check('non-JSON admin POST → 415', noCt.status === 415, noCt.text);

// --- menu: public read, admin CRUD, image upload -------------------------
const menuPublic = await call('GET', '/api/menu');
check('GET /api/menu → 100+ dishes + categories', menuPublic.status === 200 && (menuPublic.data?.items?.length || 0) >= 100 && (menuPublic.data?.categories?.length || 0) >= 15, `${menuPublic.data?.items?.length} items`);
check('public menu is cacheable', (menuPublic.headers.get('cache-control') || '').includes('max-age'));

const newDish = await call('POST', '/api/admin/menu', {
  cat: 'test_cat', name_sq: 'Smoke Dish', name_en: 'Smoke Dish', desc_sq: '', desc_en: '',
  price: 1234, veg: false, popular: false, available: true, sort_order: 0,
}, { Authorization: AUTH });
check('admin create dish → 201', newDish.status === 201 && /^mi_/.test(newDish.data?.id || ''), newDish.text);
const dishId = newDish.data?.id;

const afterCreate = await call('GET', '/api/menu');
check('new dish appears in the public menu', (afterCreate.data?.items || []).some(i => i.id === dishId && i.price === 1234));

const putRes = await call('PUT', '/api/admin/menu/' + dishId, {
  cat: 'test_cat', name_sq: 'Smoke Dish', name_en: 'Smoke Dish', price: 1500, available: true,
}, { Authorization: AUTH });
check('admin update dish → 200', putRes.status === 200, putRes.text);

const orderNew = await call('POST', '/api/orders', { customerName: 'Smoke', phone: '0691234567', items: [{ id: dishId, qty: 2 }] });
check('order priced from D1 → 3000', orderNew.status === 201 && orderNew.data?.total === 3000, orderNew.text);

const soldOut = await call('POST', `/api/admin/menu/${dishId}/availability`, { available: false }, { Authorization: AUTH });
check('mark dish sold out → 200', soldOut.status === 200);

const orderSoldOut = await call('POST', '/api/orders', { customerName: 'Smoke', phone: '0691234567', items: [{ id: dishId, qty: 1 }] });
check('sold-out dish rejected → 422 item_unavailable', orderSoldOut.status === 422 && orderSoldOut.data?.errors?.includes('item_unavailable'), orderSoldOut.text);

const delRes = await call('DELETE', '/api/admin/menu/' + dishId, undefined, { Authorization: AUTH });
check('admin delete dish → 200', delRes.status === 200);
check('updated dish requires auth → 401', (await call('PUT', '/api/admin/menu/' + dishId, { cat: 'test_cat', name_sq: 'x', name_en: 'x', price: 1 })).status === 401);

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const fd = new FormData();
fd.append('file', new Blob([png], { type: 'image/png' }), 'dot.png');
const upRes = await fetch(BASE + '/api/admin/menu/upload', { method: 'POST', body: fd, headers: { 'CF-Connecting-IP': nextIp(), Authorization: AUTH } });
const upData = await upRes.json().catch(() => null);
check('photo upload → 201 + url', upRes.status === 201 && /^\/images\/menu\/.+\.png$/.test(upData?.url || ''), JSON.stringify(upData));

if (upData?.url) {
  const img = await fetch(BASE + upData.url);
  check('uploaded photo served immutably', img.status === 200 && img.headers.get('content-type') === 'image/png' && (img.headers.get('cache-control') || '').includes('immutable'));
  const etag = img.headers.get('etag');
  check('photo conditional GET → 304', (await fetch(BASE + upData.url, { headers: { 'If-None-Match': etag } })).status === 304);
}

// --- static assets --------------------------------------------------------
const home = await call('GET', '/');
check('GET / → 200 html', home.status === 200 && /<html/i.test(home.text));
check('home has OG tags + JSON-LD', home.text.includes('property="og:title"') && home.text.includes('application/ld+json'));

const menu = await call('GET', '/menu');
check('GET /menu → 200 html with menu-grid', menu.status === 200 && menu.text.includes('id="menu-grid"'));

const missing = await call('GET', '/definitely-not-a-page');
check('unknown page → 404 with branded body', missing.status === 404 && missing.text.includes('404'), `got ${missing.status}`);

check('robots.txt served', (await call('GET', '/robots.txt')).status === 200);
check('sitemap.xml served', (await call('GET', '/sitemap.xml')).status === 200);
check('favicon.svg served', (await call('GET', '/favicon.svg')).status === 200);

console.log(failures === 0 ? '\nAll smoke checks passed.' : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
