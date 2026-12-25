const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const leke = n => {
  const v = Number(n);
  try { return v.toLocaleString('sq-AL'); } catch { return String(v); }
};
// Subjects are plain text: strip CR/LF so user input cannot inject headers upstream.
const clean = s => String(s ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, 200);

async function send(env, subject, text, html) {
  if (!env.RESEND_API_KEY) return;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_FROM || 'Yummy Bistro <noreply@yummybistrotirane.com>', to: [env.MAIL_TO || 'yummybistro@yummybistrotirane.com'], subject: clean(subject), text, html }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error('[mailer] Resend error', res.status, await res.text());
  } catch (err) {
    console.error('[mailer] request failed', err);
  }
}

export function notifyReservation(env, r) {
  const seating = r.seating === 'indoor' ? 'Salla Business-Casual' : 'Verandë (Jashtë)';
  const subject = `Rezervim i ri: ${r.name} — ${r.date} ${r.time} (${r.guests} persona)`;
  const html = `<div style="font-family:system-ui,sans-serif"><h2 style="color:#6B2737">Rezervim i Ri</h2><p><b>Emri:</b> ${esc(r.name)}<br><b>Telefoni:</b> ${esc(r.phone)}<br><b>Data:</b> ${esc(r.date)}<br><b>Ora:</b> ${esc(r.time)}<br><b>Persona:</b> ${esc(r.guests)}<br><b>Ambienti:</b> ${esc(seating)}<br><b>Shënime:</b> ${esc(r.notes || '—')}</p></div>`;
  return send(env, subject, subject, html);
}

export function notifyOrder(env, o) {
  const typeLabel = o.orderType === 'delivery' ? 'DËRGESË (DELIVERY)' : 'TAKEAWAY (MARRJE NË LOKAL)';
  const subject = `${typeLabel}: ${o.customerName} — ${leke(o.total)} L`;
  const rows = o.items.map(it => `<tr><td style="padding:6px 8px">${it.qty}× ${esc(it.name)}</td><td style="padding:6px 8px;text-align:right">${leke(it.subtotal)} L</td></tr>`).join('');
  const html = `<div style="font-family:system-ui,sans-serif"><h2 style="color:#6B2737">Porosi e Re: ${typeLabel}</h2><p><b>Klienti:</b> ${esc(o.customerName)}<br><b>Telefoni:</b> ${esc(o.phone)}<br>${o.orderType === 'delivery' ? `<b>Adresa:</b> ${esc(o.address)}<br>` : ''}</p><table style="width:100%">${rows}</table><p style="font-size:18px;color:#6B2737"><b>Totali: ${leke(o.total)} L</b></p></div>`;
  return send(env, subject, subject, html);
}