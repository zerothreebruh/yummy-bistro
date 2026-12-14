// Small XML helpers for the eFiskalizimi envelope.

export function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** Integer Lekë -> decimal string the schema accepts. */
export function money(n) {
  return (Number(n) || 0).toFixed(2);
}

export function utcStamp(d = new Date()) {
  return d.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export function randomHex(bytes = 16) {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return [...buf].map(b => b.toString(16).padStart(2, '0')).join('');
}

/** Fiscal year in the bistro's timezone, for the per-year ordinal. */
export function tiraneYear(d = new Date()) {
  return Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Tirane', year: 'numeric' }).format(d));
}

export function uuid() {
  return crypto.randomUUID();
}
