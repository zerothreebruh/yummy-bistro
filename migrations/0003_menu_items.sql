-- Menu moves out of code and into D1 so it can be edited from /admin.
CREATE TABLE IF NOT EXISTS menu_items (
  id         TEXT PRIMARY KEY,
  category   TEXT    NOT NULL,
  name_sq    TEXT    NOT NULL,
  name_en    TEXT    NOT NULL,
  desc_sq    TEXT    NOT NULL DEFAULT '',
  desc_en    TEXT    NOT NULL DEFAULT '',
  price      INTEGER NOT NULL,
  image      TEXT,
  veg        INTEGER NOT NULL DEFAULT 0,
  popular    INTEGER NOT NULL DEFAULT 0,
  available  INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT    NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_menu_category ON menu_items(category, sort_order);
