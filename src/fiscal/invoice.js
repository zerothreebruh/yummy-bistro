// Composes a simplified fiscal invoice for a takeaway/delivery order.
// Prices are integers (Lekë) everywhere; VAT is only split out when the
// business is flagged as VAT-registered.

import { esc, money, utcStamp, tiraneYear, uuid } from './xml.js';
import { createSigner } from './signer.js';
import { getSettings, getActiveTcr, allocateOrdinal, insertInvoice } from './store.js';

const VAT_RATE = 0.20; // Albania standard rate
const SELLER = {
  name: 'Yummy Bistro',
  address: 'Rruga Muhamet Gjallosha, përballë Inxhinierisë',
  town: 'Tiranë',
  country: 'AL',
};

async function menuNames(db, ids) {
  if (!ids.length) return new Map();
  const placeholders = ids.map(() => '?').join(',');
  const rows = (await db.prepare(`SELECT id, name_sq, name_en, price FROM menu_items WHERE id IN (${placeholders})`).bind(...ids).all()).results;
  return new Map(rows.map(r => [r.id, r]));
}

export async function buildLines(db, order) {
  let items = [];
  try { items = JSON.parse(order.items_json || '[]'); } catch { items = []; }
  const names = await menuNames(db, items.map(i => i.id));
  return items.map(it => {
    const row = names.get(it.id);
    const unit = Number(row?.price ?? 0);
    const qty = Number(it.qty) || 0;
    return {
      menuItemId: it.id,
      name: row?.name_sq || it.id,
      qty,
      unitPrice: unit,
      lineTotal: unit * qty,
    };
  });
}

export function totalsFor(lines, isVat) {
  const totPrice = lines.reduce((s, l) => s + l.lineTotal, 0);
  if (!isVat) return { isVat: 0, totWoVat: totPrice, totVat: 0, totPrice, taxFree: totPrice };
  const totWoVat = Math.round(totPrice / (1 + VAT_RATE));
  return { isVat: 1, totWoVat, totVat: totPrice - totWoVat, totPrice, taxFree: 0 };
}

export function buildInvoiceElement({ settings, invoice, lines }) {
  const isVat = Boolean(invoice.is_vat);
  const items = lines.map(l => {
    const pa = l.lineTotal;
    const pb = isVat ? Math.round(pa / (1 + VAT_RATE)) : pa;
    const va = pa - pb;
    const upb = l.qty ? Math.round(pb / l.qty) : pb;
    return `<als:Items><als:Item N="${esc(l.name)}" C="${esc(l.menu_item_id || '')}" U="copë" Q="${l.qty}" ` +
      `UPB="${money(upb)}" UPA="${money(l.unitPrice)}" PB="${money(pb)}" PA="${money(pa)}" ` +
      `VR="${isVat ? '20' : '0'}" VA="${money(va)}"/></als:Items>`;
  }).join('');

  return `<als:Invoice TypeOfInv="SALE" IsSimplifiedInv="true" IssueDateTime="${esc(invoice.issue_datetime)}" ` +
    `InvNum="${esc(invoice.inv_num)}" InvOrdNum="${invoice.inv_ord_num}" TCRCode="${esc(invoice.tcr_code)}" ` +
    `IsIssuerInVAT="${isVat}" TotPriceWoVAT="${money(invoice.tot_price_wo_vat)}" TotVATAmt="${money(invoice.tot_vat_amt)}" ` +
    `TotPrice="${money(invoice.tot_price)}"${isVat ? '' : ` TaxFreeAmt="${money(invoice.tot_price)}"`} ` +
    `OperatorCode="${esc(settings.operator_code || 'OP1')}" BusinUnitCode="${esc(settings.busin_unit_code || 'BU1')}" ` +
    `SoftCode="${esc(settings.soft_code)}" IIC="${esc(invoice.iic)}" IICSignature="${esc(invoice.iic_signature)}" ` +
    `IsReverseCharge="false">` +
    `<als:PayMethods><als:PayMethod Type="CASH" Amt="${money(invoice.tot_price)}"/></als:PayMethods>` +
    `<als:Seller IDType="NUIS" IDNum="${esc(settings.nuis)}" Name="${esc(SELLER.name)}" Address="${esc(SELLER.address)}" Town="${esc(SELLER.town)}" Country="${SELLER.country}"/>` +
    items +
    `</als:Invoice>`;
}

/**
 * Create + enqueue the invoice for an order. Safe to call twice: the order_id
 * uniqueness and the outbox uniqueness make it idempotent.
 */
export async function createInvoiceForOrder(env, order) {
  const settings = await getSettings(env.DB);
  if (!settings.enabled) return { skipped: 'disabled' };
  const existing = await env.DB.prepare('SELECT * FROM invoices WHERE order_id = ?').bind(order.id).first();
  if (existing) return { skipped: 'exists', invoice: existing };

  const tcr = await getActiveTcr(env.DB);
  if (!tcr || !tcr.tcr_code) return { skipped: 'no_active_tcr' };

  const year = tiraneYear();
  const ordinal = await allocateOrdinal(env.DB, tcr.tcr_code, year);
  const issueDateTime = utcStamp();
  const lines = await buildLines(env.DB, order);
  if (!lines.length) return { skipped: 'no_lines' };
  const totals = totalsFor(lines, settings.in_vat === 1);

  const signer = createSigner(env);
  // IIC is not random: it is md5(RSA-SHA256(params)); IICSignature is that RSA
  // signature in hex. The params are the invoice identity, not client input.
  const { iic, iicSignature } = await signer.signIicParams(
    [String(year), String(ordinal), issueDateTime, tcr.tcr_code, settings.nuis, String(totals.totPrice)].join('|'),
  );

  const invoice = await insertInvoice(env.DB, {
    orderId: order.id,
    tcrCode: tcr.tcr_code,
    ordinal,
    invNum: `${ordinal}/${year}/${tcr.tcr_code}`,
    issueDateTime,
    iic,
    iicSignature,
    isVat: totals.isVat,
    totWoVat: totals.totWoVat,
    totVat: totals.totVat,
    totPrice: totals.totPrice,
  }, lines);

  return { invoice, signerMode: signer.mode };
}

export { uuid };
