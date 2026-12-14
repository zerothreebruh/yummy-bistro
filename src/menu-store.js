// Menu persistence. The catalogue lives in D1 (`menu_items`) so it can be
// edited from /admin; `migrations/0004_seed_menu.sql` holds the original list.

import { CATEGORY_ORDER } from './categories.js';

const rowToItem = r => ({
  id: r.id,
  cat: r.category,
  name_sq: r.name_sq,
  name_en: r.name_en,
  desc_sq: r.desc_sq || '',
  desc_en: r.desc_en || '',
  price: r.price,
  image: r.image || '',
  veg: !!r.veg,
  popular: !!r.popular,
  available: !!r.available,
  sort_order: r.sort_order,
});

const categoryRank = id => {
  const i = CATEGORY_ORDER.indexOf(id);
  return i === -1 ? Number.MAX_SAFE_INTEGER : i;
};

/** Menu in the order the site presents it: canonical category order, then sort_order. */
export async function listMenu(db) {
  const { results } = await db.prepare('SELECT * FROM menu_items').all();
  return results.map(rowToItem).sort((a, b) => {
    const ra = categoryRank(a.cat), rb = categoryRank(b.cat);
    if (ra !== rb) return ra - rb;
    if (a.cat !== b.cat) return a.cat < b.cat ? -1 : 1;
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

/** id → { price, name, available } — used to price orders server-side. */
export async function getMenuMap(db) {
  const { results } = await db.prepare('SELECT id, price, name_sq, available FROM menu_items').all();
  return new Map(results.map(r => [r.id, { price: r.price, name: r.name_sq, available: !!r.available }]));
}

export async function menuItemExists(db, id) {
  const row = await db.prepare('SELECT 1 AS ok FROM menu_items WHERE id = ?').bind(id).first();
  return !!row;
}

export async function createMenuItem(db, item) {
  const now = new Date().toISOString();
  await db.prepare(
    `INSERT INTO menu_items (id, category, name_sq, name_en, desc_sq, desc_en, price, image, veg, popular, available, sort_order, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(item.id, item.cat, item.name_sq, item.name_en, item.desc_sq, item.desc_en, item.price, item.image || null, item.veg ? 1 : 0, item.popular ? 1 : 0, item.available ? 1 : 0, item.sort_order, now).run();
  return item.id;
}

export async function replaceMenuItem(db, id, item) {
  const now = new Date().toISOString();
  const res = await db.prepare(
    `UPDATE menu_items SET category = ?, name_sq = ?, name_en = ?, desc_sq = ?, desc_en = ?, price = ?, image = ?, veg = ?, popular = ?, available = ?, sort_order = ?, updated_at = ?
     WHERE id = ?`
  ).bind(item.cat, item.name_sq, item.name_en, item.desc_sq, item.desc_en, item.price, item.image || null, item.veg ? 1 : 0, item.popular ? 1 : 0, item.available ? 1 : 0, item.sort_order, now, id).run();
  return res.meta.changes;
}

export async function setMenuItemAvailability(db, id, available) {
  const res = await db.prepare('UPDATE menu_items SET available = ?, updated_at = ? WHERE id = ?')
    .bind(available ? 1 : 0, new Date().toISOString(), id).run();
  return res.meta.changes;
}

export async function deleteMenuItem(db, id) {
  const res = await db.prepare('DELETE FROM menu_items WHERE id = ?').bind(id).run();
  return res.meta.changes;
}
