CREATE TABLE IF NOT EXISTS reservations (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT    NOT NULL,
  date       TEXT    NOT NULL,
  time       TEXT    NOT NULL,
  guests     TEXT    NOT NULL,
  seating    TEXT    NOT NULL,
  name       TEXT    NOT NULL,
  phone      TEXT    NOT NULL,
  notes      TEXT,
  status     TEXT    NOT NULL DEFAULT 'pending',
  ip         TEXT
);

CREATE TABLE IF NOT EXISTS orders (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at    TEXT    NOT NULL,
  customer_name TEXT    NOT NULL,
  items_json    TEXT    NOT NULL,
  total         INTEGER NOT NULL,
  status        TEXT    NOT NULL DEFAULT 'pending',
  ip            TEXT
);

CREATE INDEX IF NOT EXISTS idx_res_date    ON reservations(date);
CREATE INDEX IF NOT EXISTS idx_ord_created ON orders(created_at);