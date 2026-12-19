// The Fiscal Worker: drains the outbox, signs, calls CIS, records every attempt.
// Runs from the queue consumer, the cron sweeper, and an admin "sweep" button.

import { utcStamp, uuid } from './xml.js';
import { createSigner } from './signer.js';
import { registerInvoiceBody, callCis } from './cis.js';
import { buildInvoiceElement } from './invoice.js';
import {
  getSettings, dueOutbox, claimOutbox, recordAttempt, markAccepted, markFailed, MAX_ATTEMPTS,
} from './store.js';

async function linesFor(db, invoiceId) {
  return (await db.prepare('SELECT * FROM invoice_lines WHERE invoice_id = ? ORDER BY id').bind(invoiceId).all()).results;
}

/** One submission attempt for one invoice. Returns a result row. */
export async function submitInvoice(env, row) {
  const settings = await getSettings(env.DB);
  const lines = await linesFor(env.DB, row.id);
  const invoiceXml = buildInvoiceElement({ settings, invoice: row, lines });
  const signer = createSigner(env);

  // The signature covers Header + Invoice, so build the body first, sign the
  // unsigned serialisation, then splice the signature element in.
  const unsigned = registerInvoiceBody({
    requestId: 'Request',
    headerUuid: uuid(),
    sendDateTime: utcStamp(),
    invoiceXml,
    signatureXml: '',
  });
  const { signatureXml } = await signer.signRequest(unsigned);
  const bodyXml = unsigned.replace('</al:RegisterInvoiceRequest>', `${signatureXml}</al:RegisterInvoiceRequest>`);

  const res = await callCis(env, { operation: 'RegisterInvoice', bodyXml, environment: settings.environment });
  const attemptNo = (row.attempts || 0) + 1;

  await recordAttempt(env.DB, {
    invoiceId: row.id,
    attemptNo,
    ok: res.ok,
    httpStatus: res.httpStatus,
    errorCode: res.ok ? null : res.error,
    requestXml: bodyXml,
    responseXml: res.raw,
  });

  if (res.ok) {
    await markAccepted(env.DB, {
      invoiceId: row.id,
      outboxId: row.outbox_id,
      fic: res.fic,
      cisUuid: res.cisUuid,
      requestUuid: res.requestUuid,
    });
    return { invoiceId: row.id, invNum: row.inv_num, status: 'accepted', fic: res.fic, attemptNo };
  }

  const terminal = attemptNo >= MAX_ATTEMPTS;
  const { delay } = await markFailed(env.DB, {
    invoiceId: row.id,
    outboxId: row.outbox_id,
    attempts: row.attempts || 0,
    error: String(res.error || 'unknown'),
    terminal,
  });
  return {
    invoiceId: row.id, invNum: row.inv_num,
    status: terminal ? 'failed' : 'retrying',
    error: res.error, attemptNo, retryInSeconds: terminal ? null : delay,
  };
}

export async function processOutbox(env, { limit = 10, force = false } = {}) {
  const startedAt = Date.now();
  const outOfTime = () => Date.now() - startedAt > 20000;
  const due = await dueOutbox(env.DB, limit, force);
  const results = [];
  for (const row of due) {
    if (outOfTime()) {
      console.warn('[fiscal] sweep deadline reached, deferring remainder');
      break;
    }
    // Claim first so a second consumer (queue + cron) cannot double-submit.
    if (!(await claimOutbox(env.DB, row.outbox_id))) continue;
    try {
      results.push(await submitInvoice(env, row));
    } catch (err) {
      console.error('[fiscal] submit failed', row.id, err);
      await markFailed(env.DB, {
        invoiceId: row.id, outboxId: row.outbox_id, attempts: row.attempts || 0,
        error: String(err?.message || err), terminal: (row.attempts || 0) + 1 >= MAX_ATTEMPTS,
      });
      results.push({ invoiceId: row.id, status: 'error', error: String(err?.message || err) });
    }
  }
  return results;
}

/** Cron sweeper: re-enqueue anything the queue may have dropped. */
export async function sweep(env, { force = false } = {}) {
  const results = await processOutbox(env, { limit: 20, force });
  if (results.length) console.log('[fiscal] sweep', JSON.stringify(results));
  return results;
}
