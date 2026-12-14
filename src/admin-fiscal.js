// Admin: fiscalization provisioning (TCR registration) and the invoice queue.
// Only reachable when FISCAL_ENABLED=true.

import { adminPage } from './admin-ui.js';
import {
  getSettings, saveSettings, listTcrs, upsertPendingTcr, activateTcr, listInvoices,
  fiscalEnabled,
} from './fiscal/store.js';
import { callCis, registerInvoiceBody } from './fiscal/cis.js';
import { processOutbox } from './fiscal/process.js';
import { utcStamp, uuid, esc } from './fiscal/xml.js';
import { createSigner } from './fiscal/signer.js';

const STATUS_LABEL = {
  draft: 'Draft', queued: 'Në radhë', submitting: 'Duke dërguar',
  accepted: 'Pranuar', rejected: 'Refuzuar', failed: 'Dështuar', void: 'Anuluar',
};

export async function renderFiscalAdmin(env, message = '') {
  const settings = await getSettings(env.DB);
  const tcrs = await listTcrs(env.DB);
  const invoices = await listInvoices(env.DB, 20);
  const store = env.R2 ? 'R2' : '—';

  const body = `
  <h1>Fiskalizimi</h1>
  <p class="meta">Statusi: <strong>${settings.enabled ? 'aktiv' : 'joaktiv'}</strong> · mjedisi: ${esc(settings.environment)} · <code>FISCAL_ENABLED=${fiscalEnabled(env)}</code></p>
  ${message ? `<p class="empty">${esc(message)}</p>` : ''}

  <h2>1 · Cilësimet</h2>
  <form class="card" method="post" action="/api/admin/fiscal/settings">
    <label>NUIS <input name="nuis" value="${esc(settings.nuis)}" placeholder="L12345678A" required></label>
    <label>SoftCode <input name="soft_code" value="${esc(settings.soft_code)}" placeholder="kodi i softuerit" required></label>
    <label>MaintainerCode <input name="maintainer_code" value="${esc(settings.maintainer_code)}"></label>
    <label class="row"><input type="checkbox" name="in_vat" ${settings.in_vat ? 'checked' : ''}> I regjistruar për TVSH (20%)</label>
    <label class="row"><input type="checkbox" name="enabled" ${settings.enabled ? 'checked' : ''}> Aktivizo fiskalizimin</label>
    <button class="btn" type="submit">Ruaj cilësimet</button>
  </form>

  <h2>2 · TCR (kasat)</h2>
  ${
    tcrs.length
      ? `<table><thead><tr><th>TCRIntID</th><th>TCRCode</th><th>Statusi</th><th>Regjistruar</th></tr></thead><tbody>${
          tcrs.map(t => `<tr><td>${esc(t.tcr_int_id)}</td><td>${esc(t.tcr_code || '—')}</td><td>${esc(t.status)}</td><td>${esc(t.registered_at || '—')}</td></tr>`).join('')
        }</tbody></table>`
      : '<p class="empty">Asnjë TCR i regjistruar. Regjistroni njërin më poshtë para se të lëshohen faturat.</p>'
  }
  <form class="card" method="post" action="/api/admin/fiscal/tcr">
    <label>TCRIntID <input name="tcr_int_id" placeholder="kasat-1" required></label>
    <label>BiznisUnitCode <input name="busin_unit_code" placeholder="BU1" required></label>
    <label>OperatorCode <input name="operator_code" placeholder="OP1" required></label>
    <button class="btn" type="submit">Regjistro TCR</button>
  </form>

  <h2>3 · Radha e faturës</h2>
  <form method="post" action="/api/admin/fiscal/sweep"><button class="btn btn-ghost" type="submit">Përpunoni radhën tani</button></form>
  ${
    invoices.length
      ? `<table><thead><tr><th>#</th><th>InvNum</th><th>Totali</th><th>Statusi</th><th>FIC</th><th>Gabim</th></tr></thead><tbody>${
          invoices.map(i => `<tr><td>${i.id}</td><td>${esc(i.inv_num)}</td><td class="num">${i.tot_price} L</td><td>${esc(STATUS_LABEL[i.status] || i.status)}</td><td><code>${esc(i.fic || '—')}</code></td><td class="meta">${esc(i.last_error || '')}</td></tr>`).join('')
        }</tbody></table>`
      : '<p class="empty">Asnjë faturë ende. Faturat krijohen automatikisht për porositë e reja.</p>'
  }
  <p class="meta">Ruajtja lokale e imazheve: ${store} · nënshkruesi: <code>${esc(env.FISCAL_SIGNER || 'dev')}</code> (dev = jo i vlefshëm për CIS)</p>
  `;

  return adminPage({ title: 'Fiskalizimi', current: 'fiscal', body });
}

export async function handleFiscalAdmin(request, env, url) {
  const { body, error } = await readJsonish(request);
  if (error) return error;

  if (url.pathname === '/api/admin/fiscal/settings') {
    await saveSettings(env.DB, body || {});
    return htmlResponse(await renderFiscalAdmin(env, 'Cilësimet u ruajtën.'));
  }

  if (url.pathname === '/api/admin/fiscal/tcr') {
    const tcrIntId = String(body?.tcr_int_id || '').trim();
    const businUnitCode = String(body?.busin_unit_code || '').trim();
    const operatorCode = String(body?.operator_code || '').trim();
    if (!tcrIntId || !businUnitCode || !operatorCode) return htmlResponse(await renderFiscalAdmin(env, 'Plotësoni TCRIntID, BU dhe OperatorCode.'));
    const settings = await getSettings(env.DB);
    const tcr = await upsertPendingTcr(env.DB, { tcrIntId, businUnitCode, operatorCode });

    const signer = createSigner(env);
    const unsigned = `<al:RegisterTCRRequest xmlns:al="https://eFiskalizimi.tatime.gov.al/FiscalizationService" xmlns:als="https://eFiskalizimi.tatime.gov.al/FiscalizationService/schema" Id="Request" Version="3">` +
      `<als:Header UUID="${uuid()}" SendDateTime="${utcStamp()}"/>` +
      `<als:TCR IssuerNUIS="${esc(settings.nuis)}" BusinUnitCode="${esc(businUnitCode)}" TCRIntID="${esc(tcrIntId)}" SoftwareCode="-" SoftCode="${esc(settings.soft_code)}" MaintainerCode="${esc(settings.maintainer_code)}" Type="REGULAR" />` +
      `</al:RegisterTCRRequest>`;
    const { signatureXml } = await signer.signRequest(unsigned);
    const bodyXml = unsigned.replace('</al:RegisterTCRRequest>', `${signatureXml}</al:RegisterTCRRequest>`);
    const res = await callCis(env, { operation: 'RegisterTCR', bodyXml, environment: settings.environment });

    if (!res.ok) {
      return htmlResponse(await renderFiscalAdmin(env, `Regjistrimi i TCR dështoi: ${res.error}`));
    }
    await activateTcr(env.DB, { tcrIntId, tcrCode: res.tcrCode, cisUuid: res.cisUuid });
    return htmlResponse(await renderFiscalAdmin(env, `TCR u regjistrua: ${res.tcrCode}`));
  }

  if (url.pathname === '/api/admin/fiscal/sweep') {
    const force = url.searchParams.get('force') === '1';
    const results = await processOutbox(env, { limit: 25, force });
    const ok = results.filter(r => r.status === 'accepted').length;
    return htmlResponse(await renderFiscalAdmin(env, `U përpunuan ${results.length} fatura, ${ok} u pranuan.`));
  }

  return json({ ok: false, error: 'not_found' }, 404);
}

async function readJsonish(request) {
  try {
    const ct = request.headers.get('content-type') || '';
    if (ct.includes('application/json')) return { body: await request.json() };
    const text = await request.text();
    const params = new URLSearchParams(text);
    const body = {};
    for (const [k, v] of params) body[k] = v === 'on' ? '1' : v;
    return { body };
  } catch (err) {
    return { error: json({ ok: false, error: 'bad_request' }, 400) };
  }
}

function htmlResponse(html) {
  return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
