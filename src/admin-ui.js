// Shared chrome for the two admin screens. One stylesheet, one header, one
// set of controls — so /admin and /admin/menu read as the same product.

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

export const STATUS = {
  pending: { label: 'Në pritje', dot: 'dot-pending' },
  confirmed: { label: 'Konfirmuar', dot: 'dot-live' },
  preparing: { label: 'Në përgatitje', dot: 'dot-preparing' },
  ready: { label: 'Gati për marrje', dot: 'dot-ready' },
  completed: { label: 'Përfunduar', dot: 'dot-off' },
  cancelled: { label: 'Anuluar', dot: 'dot-danger' },
};

export const statusCell = status => {
  const s = STATUS[status] || { label: status, dot: 'dot-off' };
  return `<span class="status"><span class="dot ${s.dot}"></span>${esc(s.label)}</span>`;
};

// Server error codes become sentences the owner can act on; the raw code is
// never shown. Shared by both screens' inline scripts.
export const ERRORS = {
  not_found: 'Nuk u gjet — mund të jetë fshirë ndërkohë.',
  invalid_status: 'Ky status nuk pranohet.',
  invalid_available: 'Vlera e statusit nuk pranohet.',
  json_required: 'Kërkesa nuk u dërgua siç duhet.',
  bad_json: 'Kërkesa nuk u dërgua siç duhet.',
  method_not_allowed: 'Veprimi nuk pranohet.',
  too_many_requests: 'Shumë kërkesa. Prit një minutë.',
  server_error: 'Gabim në server. Provo përsëri.',
  file_too_large: 'Fotoja është mbi 5 MB.',
  unsupported_type: 'Formati nuk pranohet — JPEG, PNG ose WebP.',
  images_not_configured: 'Ngarkimi i fotove nuk është aktiv.',
  empty_file: 'Skedari është bosh.',
  file_required: 'Zgjidh një foto.',
  multipart_required: 'Fotoja nuk u dërgua siç duhet.',
  bad_form: 'Fotoja nuk u dërgua siç duhet.',
  cat: 'Kategoria nuk pranohet.',
  name_sq: 'Emri shqip mungon ose është shumë i gjatë.',
  name_en: 'Emri anglisht mungon ose është shumë i gjatë.',
  desc_sq: 'Përshkrimi shqip është shumë i gjatë.',
  desc_en: 'Përshkrimi anglisht është shumë i gjatë.',
  price: 'Çmimi duhet të jetë 1–100000 L.',
  image: 'Adresa e fotos nuk pranohet.',
  sort_order: 'Renditja duhet të jetë 0–10000.',
  item_qty: 'Sasia është jashtë kufirit.',
  item_unknown: 'Artikulli nuk është më në menu.',
  item_unavailable: 'Artikulli nuk ofrohet sot.',
};

export const ICONS = {  plus: '<path d="M12 5v14M5 12h14"/>',
  pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  power: '<path d="M12 2v10"/><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/>',
};

export const icon = (name, size = 16) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

const CSS = `
:root{color-scheme:light}
*{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0;background:#F6F1E7;color:#2C2623;font:14px/1.5 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
a{color:#6B2737}
.shell{max-width:1320px;margin:0 auto;padding:32px 32px 72px}
.top{display:flex;align-items:flex-start;justify-content:space-between;gap:24px;padding-bottom:20px;border-bottom:1px solid rgba(107,39,55,.12)}
h1{font-family:Georgia,"Times New Roman",serif;font-size:26px;font-weight:400;letter-spacing:-.2px;margin:0 0 4px}
.meta{margin:0;color:#6B615A;font-size:13px}
nav{display:flex;gap:24px;font-size:13px;font-weight:500;padding-top:4px}
nav a{color:#5E554F;text-decoration:none;padding:2px 0 6px;border-bottom:2px solid transparent}
nav a:hover{color:#6B2737}
nav a[aria-current="page"]{color:#6B2737;border-bottom-color:#6B2737}
.bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:24px 0 16px}
.spacer{flex:1}
input,select,textarea{font:inherit;font-size:13.5px;color:#2C2623;background:#fff;border:1px solid rgba(107,39,55,.16);border-radius:8px;height:40px;padding:0 12px;min-width:0}
textarea{height:auto;padding:10px 12px;resize:vertical;line-height:1.55}
input:focus,select:focus,textarea:focus{outline:none;border-color:#6B2737;box-shadow:0 0 0 3px rgba(107,39,55,.12)}
input::placeholder{color:#A2968B}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:40px;padding:0 14px;border-radius:8px;border:1px solid rgba(107,39,55,.18);background:transparent;color:#2C2623;font:inherit;font-size:13.5px;font-weight:500;cursor:pointer;transition:background-color .12s ease,border-color .12s ease,color .12s ease}
.btn:hover{background:#F1E9DA}
.btn:focus-visible{outline:2px solid #6B2737;outline-offset:2px}
.btn-primary{background:#6B2737;border-color:#6B2737;color:#F6F1E7}
.btn-primary:hover{background:#521C29;border-color:#521C29}
.btn-icon{width:32px;height:32px;padding:0;border-color:transparent;background:transparent;color:#5E554F}
.btn-icon:hover{background:#F1E9DA;color:#2C2623}
.btn-icon.danger:hover{background:rgba(139,42,42,.08);color:#8B2A2A}
.btn-sm{height:32px;padding:0 10px;font-size:12.5px;border-radius:7px}
.panel{background:#FBF8F1;border:1px solid rgba(107,39,55,.12);border-radius:14px;overflow:hidden}
table{width:100%;border-collapse:collapse}
th{font-size:11.5px;font-weight:500;color:#6B615A;text-align:left;padding:12px 16px;border-bottom:1px solid rgba(107,39,55,.12);white-space:nowrap}
td{padding:12px 16px;border-bottom:1px solid rgba(107,39,55,.08);vertical-align:middle;font-size:13.5px}
tbody tr:last-child td{border-bottom:0}
tbody tr:hover{background:#F7F1E5}
.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.thumb{width:48px;height:36px;border-radius:6px;object-fit:cover;display:block;background:#EFE7D8}
.thumb-empty{width:48px;height:36px;border-radius:6px;background:#F1EADB;display:block}
.dot{width:6px;height:6px;border-radius:50%;display:inline-block;margin-right:8px;vertical-align:1px}
.dot-live{background:#3D4F3D}.dot-preparing{background:#6B2737}.dot-ready{background:#3D4F3D}.dot-off{background:#B4A89C}.dot-pending{background:#B88B4A}.dot-danger{background:#8B2A2A}
.status{color:#5E554F;font-size:13px;white-space:nowrap}
.price{font-variant-numeric:tabular-nums;font-weight:500}
.dish{font-weight:500}
.currency{color:#6B615A;font-size:11.5px;margin-left:3px}
h2{font-family:Georgia,"Times New Roman",serif;font-size:18px;font-weight:400;margin:32px 0 12px}
h2:first-of-type{margin-top:28px}
.muted{color:#6B615A}
.small{font-size:12px;color:#6B615A;overflow-wrap:anywhere}
.panel td,.panel th{overflow-wrap:anywhere;word-break:break-word}
.empty{padding:36px 16px;text-align:center;color:#6B615A;font-size:13px}
.row-actions{display:flex;align-items:center;gap:4px;justify-content:flex-end}
dialog{border:1px solid rgba(107,39,55,.16);border-radius:16px;padding:0;width:min(720px,94vw);background:#FBF8F1;color:#2C2623;box-shadow:0 24px 64px -24px rgba(44,38,35,.45)}
dialog::backdrop{background:rgba(44,38,35,.42)}
.dlg-head{display:flex;align-items:center;justify-content:space-between;padding:18px 24px;border-bottom:1px solid rgba(107,39,55,.12)}
.dlg-head h2{margin:0;font-size:20px}
.dlg-body{padding:24px;display:grid;grid-template-columns:1fr 1fr;gap:16px}
.field{display:flex;flex-direction:column;gap:6px}
.field.wide{grid-column:1/-1}
.field label{font-size:11.5px;font-weight:500;color:#6B615A}
.checks{display:flex;gap:20px;flex-wrap:wrap;align-items:center;grid-column:1/-1;font-size:13.5px}
.checks label{display:flex;align-items:center;gap:8px;color:#2C2623;font-weight:400}
.checks input{accent-color:#6B2737;width:16px;height:16px;height:16px;padding:0}
.img-row{display:flex;gap:16px;align-items:flex-start;grid-column:1/-1}
#f-preview{width:96px;height:72px;object-fit:cover;border-radius:8px;background:#F1EADB;border:1px solid rgba(107,39,55,.12);flex:none}
.img-fields{flex:1;display:flex;flex-direction:column;gap:8px;min-width:0}
.file-row{display:flex;align-items:center;gap:12px}
.dlg-foot{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:16px 24px;border-top:1px solid rgba(107,39,55,.12)}
.msg{font-size:12.5px;color:#8B2A2A;min-height:16px}
.msg.ok{color:#3D4F3D}
.btn-ghost{background:transparent;border-color:rgba(107,39,55,.2);color:#5E554F}
.views{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 20px}
.views a{display:inline-flex;align-items:center;gap:8px;padding:9px 15px;border-radius:999px;border:1px solid rgba(107,39,55,.18);font-size:13px;font-weight:700;color:#5E554F;text-decoration:none;min-height:44px}
.views a[aria-current="true"]{background:#6B2737;color:#FBF8F1;border-color:#6B2737}
.views .count{font-variant-numeric:tabular-nums;opacity:1}
.views a{transition:background-color 150ms ease,color 150ms ease,border-color 150ms ease}
.btn{transition:background-color 150ms ease,border-color 150ms ease,transform 120ms cubic-bezier(.16,1,.3,1)}
.btn:active{transform:scale(.97)}
/* feedback only: this is an operate surface, no page choreography */
@keyframes toast-in{from{opacity:0;transform:translate(-50%,8px)}to{opacity:1;transform:translate(-50%,0)}}
.toast{position:fixed;left:50%;bottom:22px;transform:translate(-50%,0);background:#2C2623;color:#FBF8F1;padding:12px 16px;border-radius:12px;font-size:13px;font-weight:600;box-shadow:0 12px 30px rgba(0,0,0,.28);z-index:60;animation:toast-in 200ms cubic-bezier(.16,1,.3,1) both;max-width:min(92vw,420px);transition:opacity 220ms ease,transform 220ms ease}
.toast[data-tone="error"]{background:#8B2A2A}
@keyframes pill-swap{from{opacity:.25;transform:scale(.96)}to{opacity:1;transform:none}}
.status.swap{animation:pill-swap 200ms cubic-bezier(.16,1,.3,1)}
@keyframes count-bump{0%{transform:scale(1)}45%{transform:scale(1.18)}100%{transform:scale(1)}}
.count.bump{display:inline-block;animation:count-bump 240ms cubic-bezier(.16,1,.3,1)}
.dlg{animation:dlg-in 180ms cubic-bezier(.16,1,.3,1) both}
@keyframes dlg-in{from{opacity:0;transform:scale(.98)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){
  .toast,.status.swap,.count.bump,.dlg{animation:none!important}
  .toast{transition:none}
  .btn:active{transform:none}
}
@media(max-width:720px){.shell{padding:20px 16px 48px}.top{flex-direction:column;gap:12px}.dlg-body{grid-template-columns:1fr}th,td{padding:10px 12px}}
@media(max-width:760px){
  .panel{background:transparent;border:0;border-radius:0;overflow:visible}
  .panel table,.panel thead,.panel tbody,.panel tr,.panel td{display:block;width:auto}
  .panel thead{display:none}
  .panel tr{background:#FBF8F1;border:1px solid rgba(107,39,55,.12);border-radius:14px;padding:12px 14px;margin:0 0 10px}
  .panel td{padding:6px 0;border:0;display:flex;justify-content:space-between;align-items:flex-start;gap:14px;text-align:left}
  .panel td::before{content:attr(data-label);color:#6B615A;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;flex:0 0 38%}
  .panel td[data-label=""]{display:block}
  .panel td[data-label=""]::before{display:none}
  .row-actions-cell{padding-top:12px!important;border-top:1px solid rgba(107,39,55,.1)!important;margin-top:6px}
  .row-actions{justify-content:flex-start;gap:12px}
  .btn-icon{width:44px;height:44px}
  .btn-sm{padding:11px 16px;min-height:44px}
}
`;

// Shared by both admin screens: an error that arrives as a quiet toast instead
// of a browser alert, so the page underneath keeps its place.
export const ADMIN_MOTION_JS = `
function adminToast(message, tone) {
  var el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  if (tone) el.dataset.tone = tone;
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(function () { el.style.opacity = '0'; el.style.transform = 'translate(-50%, 6px)'; }, 3800);
  setTimeout(function () { el.remove(); }, 4100);
}
`;

export function adminPage({ title, meta = '', current, body, script = '', head = '' }) {
  const tabs = [
    ['/admin', 'Rezervime & porosi', 'admin'],
    ['/admin/menu', 'Menu', 'menu'],
    ['/admin/kitchen', 'Kuzhina', 'kitchen'],
  ].map(([href, label, key]) =>
    `<a href="${href}"${key === current ? ' aria-current="page"' : ''}>${label}</a>`
  ).join('');

  return `<!DOCTYPE html>
<html lang="sq"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)} — Yummy Bistro</title>
<style>${CSS}</style>${head}</head>
<body data-screen="${current}">
<div class="shell">
  <header class="top">
    <div><h1>${esc(title)}</h1>${meta ? `<p class="meta">${meta}</p>` : ''}</div>
    <nav>${tabs}</nav>
  </header>
  ${body}
</div>
${script ? `<script>${script}</script>` : ''}
</body></html>`;
}
