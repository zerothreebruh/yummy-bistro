const now = () => new Date().toISOString();
export async function insertReservation(db, r, ip) {
  const res = await db.prepare(`INSERT INTO reservations (created_at, date, time, guests, seating, name, phone, notes, ip) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(now(), r.date, r.time, r.guests, r.seating, r.name, r.phone, r.notes || null, ip).run();
  return res.meta.last_row_id;
}
export async function insertOrder(db, o, ip) {
  const res = await db.prepare(`INSERT INTO orders (created_at, customer_name, phone, address, order_type, items_json, total, ip) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).bind(now(), o.customerName || 'Klient', o.phone, o.address, o.orderType, JSON.stringify(o.items), o.total, ip).run();
  return res.meta.last_row_id;
}
export async function listReservations(db, limit = 200) {
  return (await db.prepare(`SELECT * FROM reservations ORDER BY date DESC, time DESC, id DESC LIMIT ?`).bind(limit).all()).results;
}
export async function listOrders(db, limit = 200) {
  return (await db.prepare(`SELECT * FROM orders ORDER BY id DESC LIMIT ?`).bind(limit).all()).results;
}
export async function setReservationStatus(db, id, status) {
  const res = await db.prepare(`UPDATE reservations SET status = ? WHERE id = ?`).bind(status, id).run();
  return res.meta.changes;
}
export async function getOrderForStatus(db, id) {
  return db.prepare('SELECT id, status, created_at, total, order_type, phone, items_json FROM orders WHERE id = ?').bind(id).first();
}

export async function setOrderStatus(db, id, status) {
  const res = await db.prepare(`UPDATE orders SET status = ? WHERE id = ?`).bind(status, id).run();
  return res.meta.changes;
}