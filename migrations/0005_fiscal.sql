-- Fiscalization (Albania eFiskalizimi v3) — skeleton, disabled by default.
-- Money is stored as integer Lekë, matching orders.total.

CREATE TABLE IF NOT EXISTS fiscal_settings (
  id              INTEGER PRIMARY KEY CHECK (id = 1),
  nuis            TEXT    NOT NULL DEFAULT '',
  soft_code       TEXT    NOT NULL DEFAULT '',
  maintainer_code TEXT    NOT NULL DEFAULT '',
  environment     TEXT    NOT NULL DEFAULT 'test',
  in_vat          INTEGER NOT NULL DEFAULT 0,
  enabled         INTEGER NOT NULL DEFAULT 0,
  updated_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);
INSERT OR IGNORE INTO fiscal_settings (id) VALUES (1);

-- A TCR is a cash-register/device identity, registered once, not per invoice.
CREATE TABLE IF NOT EXISTS fiscal_tcr (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  tcr_int_id      TEXT    NOT NULL UNIQUE,
  tcr_code        TEXT,
  busin_unit_code TEXT    NOT NULL DEFAULT '',
  operator_code   TEXT    NOT NULL DEFAULT '',
  status          TEXT    NOT NULL DEFAULT 'pending', -- pending | active | revoked
  cis_uuid        TEXT,
  valid_from      TEXT,
  valid_to        TEXT,
  registered_at   TEXT,
  created_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Ordinals are per TCR and per fiscal year; allocation is atomic.
CREATE TABLE IF NOT EXISTS fiscal_sequence (
  tcr_code     TEXT    NOT NULL,
  year         INTEGER NOT NULL,
  next_ordinal INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (tcr_code, year)
);

CREATE TABLE IF NOT EXISTS invoices (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id         INTEGER UNIQUE,
  tcr_code         TEXT    NOT NULL,
  inv_ord_num      INTEGER NOT NULL,
  inv_num          TEXT    NOT NULL,
  issue_datetime   TEXT    NOT NULL,
  iic              TEXT    NOT NULL,
  iic_signature    TEXT    NOT NULL,
  is_vat           INTEGER NOT NULL DEFAULT 0,
  tot_price_wo_vat INTEGER NOT NULL DEFAULT 0,
  tot_vat_amt      INTEGER NOT NULL DEFAULT 0,
  tot_price        INTEGER NOT NULL DEFAULT 0,
  status           TEXT    NOT NULL DEFAULT 'draft', -- draft|queued|submitting|accepted|rejected|failed|void
  fic              TEXT,
  cis_uuid         TEXT,
  cis_request_uuid TEXT,
  accepted_at      TEXT,
  last_error       TEXT,
  created_at       TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at       TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE (tcr_code, inv_ord_num)
);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_order  ON invoices(order_id);

CREATE TABLE IF NOT EXISTS invoice_lines (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_id   INTEGER NOT NULL,
  menu_item_id TEXT,
  name         TEXT    NOT NULL,
  qty          INTEGER NOT NULL,
  unit_price   INTEGER NOT NULL,
  line_total   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_invoice_lines ON invoice_lines(invoice_id);

-- Transactional outbox: written in the same batch as the invoice.
CREATE TABLE IF NOT EXISTS invoice_outbox (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_id      INTEGER NOT NULL UNIQUE,
  status          TEXT    NOT NULL DEFAULT 'queued', -- queued|in_flight|done|failed
  attempts        INTEGER NOT NULL DEFAULT 0,
  next_attempt_at TEXT    NOT NULL DEFAULT (datetime('now')),
  last_error      TEXT,
  created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_outbox_due ON invoice_outbox(status, next_attempt_at);

-- Every CIS call is archived; this is the audit trail and the only SOAP debugger.
CREATE TABLE IF NOT EXISTS invoice_attempts (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_id   INTEGER NOT NULL,
  attempt_no   INTEGER NOT NULL,
  ok           INTEGER NOT NULL DEFAULT 0,
  http_status  INTEGER,
  error_code   TEXT,
  request_xml  TEXT,
  response_xml TEXT,
  created_at   TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_attempts_invoice ON invoice_attempts(invoice_id);
