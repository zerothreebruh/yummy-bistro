const TIME_SLOTS = new Set(['08:30','10:00','12:30','13:30','19:30','21:00']);
const GUEST_OPTIONS = new Set(['1','2','3','4','5','6','8+']);
const SEATING = new Set(['indoor','terrace']);
const ORDER_TYPES = new Set(['takeaway','delivery']);
const PHONE_RE = /^[\d\s+\-()]{6,25}$/;
const CATEGORY_RE = /^[a-z0-9_]{2,40}$/;
const DAY = 86400000;
const MAX_ADDRESS = 200;
const MAX_NAME = 100;
const MAX_PRICE = 100000;
const MENU_IMAGE_PREFIX = '/images/menu/';
const LEAD_TIME_MINUTES = 30;

/** Wall clock in the bistro's timezone — the kitchen, not the edge, decides what is past. */
function tiraneNow() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Tirane', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date());
  const get = t => Number(parts.find(p => p.type === t).value);
  return {
    date: `${get('year')}-${String(get('month')).padStart(2, '0')}-${String(get('day')).padStart(2, '0')}`,
    minutes: get('hour') * 60 + get('minute'),
  };
}

export function validateReservation(input) {
  const errors = []; const b = input || {};
  const date = String(b.date ?? ''), time = String(b.time ?? ''), guests = String(b.guests ?? ''), seating = String(b.seating ?? ''), name = String(b.name ?? '').trim(), phone = String(b.phone ?? '').trim(), notes = String(b.notes ?? '').trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { errors.push('date_format'); } 
  else { const today = new Date(new Date().toDateString()); const target = new Date(date + 'T00:00:00'); const diff = Math.round((target - today) / DAY); if (diff < 0) errors.push('date_past'); if (diff > 90) errors.push('date_too_far'); }
  if (!TIME_SLOTS.has(time)) errors.push('time');
  else if (date === tiraneNow().date) {
    const [h, m] = time.split(':').map(Number);
    if (h * 60 + m <= tiraneNow().minutes + LEAD_TIME_MINUTES) errors.push('time_past');
  }
  if (!GUEST_OPTIONS.has(guests)) errors.push('guests');
  if (!SEATING.has(seating)) errors.push('seating');
  if (name.length < 2 || name.length > MAX_NAME) errors.push('name');
  if (!PHONE_RE.test(phone)) errors.push('phone');
  if (notes.length > 500) errors.push('notes');

  return errors.length ? { ok: false, errors } : { ok: true, data: { date, time, guests, seating, name, phone, notes } };
}

/**
 * `menu` is the Map from menu-store.getMenuMap(): prices and availability are
 * read from D1, never from the request body.
 */
export function validateOrder(input, menu) {
  const errors = []; const b = input || {}; const items = Array.isArray(b.items) ? b.items : null;
  const customerName = String(b.customerName ?? '').trim();
  const phone = String(b.phone ?? '').trim();
  const address = String(b.address ?? '').trim();
  const orderType = String(b.orderType ?? 'takeaway');
  
  if (!items || items.length === 0) errors.push('items_empty');
  else if (items.length > 50) errors.push('items_too_many');
  else {
    for (const it of items) {
      if (!it || typeof it.id !== 'string') { errors.push('item_id'); break; }
      const entry = menu.get(it.id);
      if (!entry) { errors.push('item_unknown'); break; }
      if (!entry.available) { errors.push('item_unavailable'); break; }
      if (!Number.isInteger(it.qty) || it.qty < 1 || it.qty > 20) { errors.push('item_qty'); break; }
    }
  }
  if (!ORDER_TYPES.has(orderType)) errors.push('orderType');
  if (customerName.length > MAX_NAME) errors.push('customerName');
  if (!PHONE_RE.test(phone)) errors.push('phone');
  if (address.length > MAX_ADDRESS) errors.push('address');
  if (orderType === 'delivery' && address.length < 5) errors.push('address');
  
  if (errors.length) return { ok: false, errors };

  const merged = new Map();
  for (const it of items) merged.set(it.id, (merged.get(it.id) || 0) + it.qty);
  // A client can repeat the same id, so re-check the per-item cap on the merged total.
  if ([...merged.values()].some(qty => qty > 20)) return { ok: false, errors: ['item_qty'] };
  const normalized = [...merged.entries()].map(([id, qty]) => {
    const entry = menu.get(id);
    return { id, qty, name: entry.name, price: entry.price, subtotal: entry.price * qty };
  });
  const total = normalized.reduce((s, it) => s + it.subtotal, 0);
  
  return { ok: true, data: { customerName, phone, address: orderType === 'delivery' ? address : '', orderType, items: normalized, total } };
}

/** Full replace payload for creating or updating a menu item (admin only). */
export function validateMenuItem(input) {
  const errors = []; const b = input || {};
  const cat = String(b.cat ?? '').trim().toLowerCase();
  const name_sq = String(b.name_sq ?? '').trim();
  const name_en = String(b.name_en ?? '').trim();
  const desc_sq = String(b.desc_sq ?? '').trim();
  const desc_en = String(b.desc_en ?? '').trim();
  const image = String(b.image ?? '').trim();
  const price = Number(b.price);
  const sortOrderRaw = b.sort_order === undefined || b.sort_order === '' ? 0 : Number(b.sort_order);
  const truthy = v => v === true || v === 1 || v === '1' || v === 'true' || v === 'on';

  if (!CATEGORY_RE.test(cat)) errors.push('cat');
  if (name_sq.length < 1 || name_sq.length > 100) errors.push('name_sq');
  if (name_en.length < 1 || name_en.length > 100) errors.push('name_en');
  if (desc_sq.length > 500) errors.push('desc_sq');
  if (desc_en.length > 500) errors.push('desc_en');
  if (!Number.isInteger(price) || price < 1 || price > MAX_PRICE) errors.push('price');
  if (image.length > 500) errors.push('image');
  else if (image && !/^https?:\/\//i.test(image) && !image.startsWith(MENU_IMAGE_PREFIX)) errors.push('image');
  if (!Number.isInteger(sortOrderRaw) || sortOrderRaw < 0 || sortOrderRaw > 10000) errors.push('sort_order');

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    data: {
      cat,
      name_sq,
      name_en,
      desc_sq,
      desc_en,
      image,
      price,
      veg: truthy(b.veg),
      popular: truthy(b.popular),
      available: b.available === undefined ? true : truthy(b.available),
      sort_order: sortOrderRaw,
    },
  };
}
