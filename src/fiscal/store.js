// Fiscalization: settings, TCRs, sequence allocation and invoice persistence.

export const MAX_ATTEMPTS = 5;
const BACKOFF_SECONDS = [30, 120, 600, 1800, 3600];

export function fiscalEnabled(env) {
  return String(env.FISCAL_ENABLED ?? 'false') === 'true';
}

export async function getSettings(db) {
  const row = await db.prepare('SELECT * FROM fiscal_settings WHERE id = 1').first();
  return row || { id: 1, nuis: '', soft_code: '', maintainer_code: '', environment: 'test', in_vat: 0, enabled: 0 };
}

export async function saveSettings(db, patch) {
  const cur = await getSettings(db);
  const next = {
    nuis: String(patch.nuis ?? cur.nuis).trim(),
    soft_code: String(patch.soft_code ?? cur.soft_code).trim(),
    maintainer_code: String(patch.maintainer_code ?? cur.maintainer_code).trim(),
    in_vat: patch.in_vat === undefined ? cur.in_vat : (patch.in_vat ? 1 : 0),
    enabled: patch.enabled === undefined ? cur.enabled : (patch.enabled ? 1 : 0),
    environment: String(patch.environment ?? cur.environment).trim() || 'test',
  };
  await db.prepare(`UPDATE fiscal_settings SET nuis = ?, soft_code = ?, maintainer_code = ?, in_vat = ?, enabled = ?, environment = ?, updated_at = datetime('now') WHERE id = 1`)
    .bind(next.nuis, next.soft_code, next.maintainer_code, next.in_vat, next.enabled, next.environment).run();
  return getSettings(db);
}

export async function getActiveTcr(db) {
  // The most recently registered active TCR wins; re-registering a device
  // (new certificate, new BU) must take effect without DB surgery.
  return db.prepare("SELECT * FROM fiscal_tcr WHERE status = 'active' ORDER BY registered_at DESC, id DESC LIMIT 1").first();
}

export async function listTcrs(db) {
  return (await db.prepare('SELECT * FROM fiscal_tcr ORDER BY id DESC').all()).results;
}

export async function upsertPendingTcr(db, { tcrIntId, businUnitCode, operatorCode }) {
  await db.prepare(`INSERT INTO fiscal_tcr (tcr_int_id, busin_unit_code, operator_code, status)
                    VALUES (?, ?, ?, 'pending')
                    ON CONFLICT(tcr_int_id) DO UPDATE SET busin_unit_code = excluded.busin_unit_code,
                      operator_code = excluded.operator_code`)
    .bind(tcrIntId, businUnitCode, operatorCode).run();
  return db.prepare('SELECT * FROM fiscal_tcr WHERE tcr_int_id = ?').bind(tcrIntId).first();
}

export async function activateTcr(db, { tcrIntId, tcrCode, cisUuid }) {
  await db.prepare(`UPDATE fiscal_tcr SET tcr_code = ?, cis_uuid = ?, status = 'active',
                    registered_at = datetime('now'), valid_from = date('now')
                    WHERE tcr_int_id = ?`).bind(tcrCode, cisUuid, tcrIntId).run();
}

/** Atomic per-(TCR, year) ordinal; returns the number to use on this invoice. */
export async function allocateOrdinal(db, tcrCode, year) {
  const row = await db.prepare(`INSERT INTO fiscal_sequence (tcr_code, year, next_ordinal)
      VALUES (?, ?, 2)
      ON CONFLICT(tcr_code, year) DO UPDATE SET next_ordinal = next_ordinal + 1
      RETURNING next_ordinal - 1 AS ordinal`).bind(tcrCode, year).first();
  return row.ordinal;
}

export async function insertInvoice(db, invoice, lines) {
  const statements = [
    db.prepare(`INSERT INTO invoices (order_id, tcr_code, inv_ord_num, inv_num, issue_datetime, iic, iic_signature,
        is_vat, tot_price_wo_vat, tot_vat_amt, tot_price, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'queued')`)
      .bind(invoice.orderId, invoice.tcrCode, invoice.ordinal, invoice.invNum, invoice.issueDateTime, invoice.iic,
        invoice.iicSignature, invoice.isVat, invoice.totWoVat, invoice.totVat, invoice.totPrice),
    ...lines.map(l => db.prepare('INSERT INTO invoice_lines (invoice_id, menu_item_id, name, qty, unit_price, line_total) VALUES (last_insert_rowid(), ?, ?, ?, ?, ?)')
      .bind(l.menuItemId, l.name, l.qty, l.unitPrice, l.lineTotal)),
    db.prepare("INSERT INTO invoice_outbox (invoice_id, status) VALUES (last_insert_rowid(), 'queued')"),
  ];
  await db.batch(statements);
  return db.prepare('SELECT * FROM invoices WHERE order_id = ?').bind(invoice.orderId).first();
}

export async function dueOutbox(db, limit = 10, force = false) {
  const sql = `SELECT o.id AS outbox_id, o.attempts, i.* FROM invoice_outbox o
      JOIN invoices i ON i.id = o.invoice_id
      WHERE o.status IN ('queued', 'retrying')${force ? '' : ' AND o.next_attempt_at <= datetime(\'now\')'}
      ORDER BY o.next_attempt_at LIMIT ?`;
  return (await db.prepare(sql).bind(limit).all()).results;
}

/** Claim one row so two consumers cannot submit the same invoice. */
export async function claimOutbox(db, outboxId) {
  const row = await db.prepare(`UPDATE invoice_outbox SET status = 'in_flight', updated_at = datetime('now')
      WHERE id = ? AND status IN ('queued', 'retrying') RETURNING id`).bind(outboxId).first();
  return Boolean(row);
}

export async function recordAttempt(db, { invoiceId, attemptNo, ok, httpStatus, errorCode, requestXml, responseXml }) {
  await db.prepare(`INSERT INTO invoice_attempts (invoice_id, attempt_no, ok, http_status, error_code, request_xml, response_xml)
      VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .bind(invoiceId, attemptNo, ok ? 1 : 0, httpStatus ?? null, errorCode ?? null, requestXml ?? null, responseXml ?? null).run();
}

export async function markAccepted(db, { invoiceId, outboxId, fic, cisUuid, requestUuid }) {
  await db.batch([
    db.prepare(`UPDATE invoices SET status = 'accepted', fic = ?, cis_uuid = ?, cis_request_uuid = ?,
        accepted_at = datetime('now'), updated_at = datetime('now'), last_error = NULL WHERE id = ?`)
      .bind(fic, cisUuid, requestUuid, invoiceId),
    db.prepare("UPDATE invoice_outbox SET status = 'done', updated_at = datetime('now') WHERE id = ?").bind(outboxId),
  ]);
}

export async function markFailed(db, { invoiceId, outboxId, attempts, error, terminal }) {
  const nextAttempts = attempts + 1;
  const delay = BACKOFF_SECONDS[Math.min(nextAttempts - 1, BACKOFF_SECONDS.length - 1)];
  const outboxStatus = terminal ? 'failed' : 'retrying';
  await db.batch([
    db.prepare(`UPDATE invoices SET status = ?, last_error = ?, updated_at = datetime('now') WHERE id = ?`)
      .bind(terminal ? 'failed' : 'rejected', error, invoiceId),
    db.prepare(`UPDATE invoice_outbox SET status = ?, attempts = ?, last_error = ?,
        next_attempt_at = datetime('now', ?), updated_at = datetime('now') WHERE id = ?`)
      .bind(outboxStatus, nextAttempts, error, `+${delay} seconds`, outboxId),
  ]);
  return { nextAttempts, delay, terminal };
}

export async function listInvoices(db, limit = 25) {
  return (await db.prepare('SELECT * FROM invoices ORDER BY id DESC LIMIT ?').bind(limit).all()).results;
}

export async function countUnsettled(db) {
  const row = await db.prepare("SELECT COUNT(*) AS n FROM invoices WHERE status IN ('draft','queued','submitting','rejected')").first();
  return row ? row.n : 0;
}
