// Kitchen board: what the pass actually needs, and nothing else.
// Reads /api/admin/board on an interval, chimes when a new ticket lands, and
// moves tickets through pending → preparing → ready with one tap each.

import { adminPage } from './admin-ui.js';

const OPEN = ['pending', 'preparing', 'ready'];

export async function renderKitchen(env) {
  const { results } = await env.DB.prepare(
    `SELECT id, created_at, customer_name, phone, order_type, items_json, total, status
       FROM orders
      WHERE status IN ('pending','preparing','ready')
      ORDER BY id ASC
      LIMIT 24`
  ).all();

  const initial = results.map(o => {
    let items = [];
    try { items = JSON.parse(o.items_json || '[]'); } catch { items = []; }
    return {
      id: o.id,
      at: o.created_at,
      name: o.customer_name,
      phone: o.phone,
      type: o.order_type,
      total: o.total,
      status: o.status,
      items: Array.isArray(items) ? items.map(i => ({ qty: i.qty, name: i.name })) : [],
    };
  });

  const body = `

<style>
  .kb-bar{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin:0 0 12px}
  .kb-counts{display:flex;gap:8px;flex-wrap:wrap}
  .kb-pill{display:inline-flex;gap:6px;align-items:center;border:1px solid #D8D2C6;border-radius:999px;padding:6px 12px;font:600 13px/1 Archivo,sans-serif;color:#2C2623;background:#fff}
  .kb-pill b{font-size:15px}
  .kb-pill.is-new{background:#6B2737;color:#FBF8F1;border-color:#6B2737}
  .kb-pill.is-ready{background:#3D4F3D;color:#FBF8F1;border-color:#3D4F3D}
  .kb-actions{display:flex;gap:8px}
  .kb-btn{appearance:none;border:1px solid #C9C1B3;background:#fff;color:#2C2623;border-radius:10px;padding:10px 16px;font:600 14px/1 Archivo,sans-serif;cursor:pointer;min-height:44px}
  .kb-btn:hover{border-color:#6B2737}
  .kb-btn:disabled{opacity:.5;cursor:default}
  .kb-toggle{appearance:none;border:1px solid #C9C1B3;background:#fff;color:#2C2623;border-radius:10px;padding:10px 14px;font:600 13px/1 Archivo,sans-serif;cursor:pointer;min-height:44px}
  .kb-toggle.is-on{background:#3D4F3D;border-color:#3D4F3D;color:#fff}
  .kb-hint{color:#5E554F;font:400 13px/1.5 Archivo,sans-serif;margin:0 0 16px}
  .kb-hint.is-alert{color:#6B2737;font-weight:700}
  .kb-grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(232px,1fr))}
  .kb-ticket{background:#2C2623;color:#F1F0EA;border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:10px}
  .kb-ticket.kb-warm{outline:2px solid #B88B4A;outline-offset:-2px}
  .kb-ticket.kb-late{outline:3px solid #873448;outline-offset:-3px}
  .kb-ticket-head{display:flex;justify-content:space-between;align-items:baseline}
  .kb-id{font:700 22px/1 Archivo,sans-serif;letter-spacing:-.02em}
  .kb-age{font:600 13px/1 Archivo,sans-serif;color:#D9C9A8}
  .kb-type{margin:0;font:600 13px/1.4 Archivo,sans-serif;color:#C9C1B3}
  .kb-items{list-style:none;margin:0;padding:0;display:grid;gap:4px}
  .kb-items li{font:500 16px/1.35 Archivo,sans-serif}
  .kb-items b{color:#F0C879}
  .kb-ticket-foot{display:flex;justify-content:space-between;align-items:center;border-top:1px solid rgba(241,240,234,.15);padding-top:8px;font:600 13px/1 Archivo,sans-serif;color:#C9C1B3}
  .kb-total{color:#F1F0EA;font-size:15px}
  .kb-ticket-actions{display:flex;gap:8px}
  .kb-btn.kb-primary{background:#873448;border-color:#873448;color:#fff;flex:1}
  .kb-empty{color:#5E554F;font:500 15px/1.5 Archivo,sans-serif;padding:28px 0}
</style>
  <div class="kb-bar">
    <div class="kb-counts" id="kb-counts"></div>
    <div class="kb-actions">
      <button id="kb-sound" class="kb-toggle" type="button" aria-pressed="false">Zëri: fikur</button>
      <button id="kb-install" class="kb-btn" type="button" hidden>Instalo në telefon</button>
      <button id="kb-refresh" class="kb-btn" type="button">Rifresko</button>
    </div>
  </div>
  <p class="kb-hint" id="kb-hint">Bordi përditësohet vetë çdo 15 sekonda. Kur të hyjë një porosi e re, faqja bie zile.</p>
  <div class="kb-grid" id="kb-grid" aria-live="polite"></div>
  <p class="kb-empty" id="kb-empty" hidden>Asnjë porosi në pritje. </p>
  <script>window.__KITCHEN__ = ${JSON.stringify(initial).replace(/</g, '\\u003c')};</script>`;

  return adminPage({
    title: 'Kuzhina',
    meta: 'Porositë që duan duar tani',
    head: `<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#2C2623">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Kuzhina">
<link rel="icon" href="/icon-kitchen.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">`,
    current: 'kitchen',
    body,
    script: KITCHEN_SCRIPT,
  });
}

const KITCHEN_SCRIPT = `
const OPEN_STATUS = ['pending', 'preparing', 'ready'];
const STATUS_WORD = { pending: 'E re', preparing: 'Në përgatitje', ready: 'Gati' };
const grid = document.getElementById('kb-grid');
const countsEl = document.getElementById('kb-counts');
const emptyEl = document.getElementById('kb-empty');
const soundBtn = document.getElementById('kb-sound');
const hintEl = document.getElementById('kb-hint');

let tickets = window.__KITCHEN__ || [];
let known = new Set(tickets.map(t => t.id));
let soundOn = localStorage.getItem('kb-sound') === 'on';

/* A short two-note chime, synthesised so it needs no asset and works offline. */
function chime() {
  if (!soundOn) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.18;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.35, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start); osc.stop(start + 0.4);
    });
    setTimeout(() => ctx.close(), 900);
  } catch { /* silence is acceptable */ }
}

function setSound(on) {
  soundOn = on;
  localStorage.setItem('kb-sound', on ? 'on' : 'off');
  soundBtn.textContent = on ? 'Zëri: ndezur' : 'Zëri: fikur';
  soundBtn.setAttribute('aria-pressed', String(on));
  soundBtn.classList.toggle('is-on', on);
  if (on) chime();
}

soundBtn.addEventListener('click', () => setSound(!soundOn));
setSound(soundOn);

const mins = iso => {
  const t = Date.parse(iso);
  return Number.isFinite(t) ? Math.max(0, Math.round((Date.now() - t) / 60000)) : 0;
};

function elapsedLabel(m) {
  if (m < 1) return 'tani';
  if (m < 60) return m + ' min';
  if (m >= 360) return Math.floor(m / 60) + ' h';
  return Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
}

function ticketHTML(t) {
  const items = t.items.map(i => '<li><b>' + i.qty + '×</b> ' + escapeHtml(i.name) + '</li>').join('');
  const age = mins(t.at);
  const late = age >= 15 ? ' kb-late' : age >= 8 ? ' kb-warm' : '';
  const next = t.status === 'pending'
    ? '<button class="kb-btn kb-primary" data-act="preparing" data-id="' + t.id + '">Prano</button>'
    : t.status === 'preparing'
      ? '<button class="kb-btn kb-primary" data-act="ready" data-id="' + t.id + '">Gati</button>'
      : '<button class="kb-btn" data-act="completed" data-id="' + t.id + '">Dorëzuar</button>';
  return '<article class="kb-ticket' + late + '" data-ticket="' + t.id + '">'
    + '<header class="kb-ticket-head"><span class="kb-id">#' + t.id + '</span>'
    + '<span class="kb-age">' + elapsedLabel(age) + '</span></header>'
    + '<p class="kb-type">' + (t.type === 'delivery' ? 'Dërgesë' : 'Marrje në lokal') + ' · ' + escapeHtml(t.name || 'Klient') + '</p>'
    + '<ul class="kb-items">' + items + '</ul>'
    + '<footer class="kb-ticket-foot"><span class="kb-total">' + t.total + ' L</span>'
    + '<span class="kb-state">' + STATUS_WORD[t.status] + '</span></footer>'
    + '<div class="kb-ticket-actions">' + next + '</div></article>';
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function render() {
  tickets.sort((a, b) => a.id - b.id);
  grid.innerHTML = tickets.map(ticketHTML).join('');
  emptyEl.hidden = tickets.length > 0;
  const pending = tickets.filter(t => t.status === 'pending').length;
  const preparing = tickets.filter(t => t.status === 'preparing').length;
  const ready = tickets.filter(t => t.status === 'ready').length;
  countsEl.innerHTML = '<span class="kb-pill is-new">Të reja <b>' + pending + '</b></span>'
    + '<span class="kb-pill">Në përgatitje <b>' + preparing + '</b></span>'
    + '<span class="kb-pill is-ready">Gati <b>' + ready + '</b></span>';
  document.title = pending ? '(' + pending + ') Kuzhina — Yummy Bistro' : 'Kuzhina — Yummy Bistro';
}

async function load() {
  try {
    const res = await fetch('/api/admin/board', { headers: { Accept: 'application/json' }, cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    const next = (data.orders || []).filter(o => OPEN_STATUS.includes(o.status));
    const fresh = next.filter(t => !known.has(t.id));
    tickets = next;
    known = new Set(next.map(t => t.id));
    render();
    if (fresh.length) {
      chime();
      hintEl.textContent = fresh.length === 1 ? 'Porosi e re #' + fresh[0].id : fresh.length + ' porosi të reja';
      hintEl.classList.add('is-alert');
      setTimeout(() => hintEl.classList.remove('is-alert'), 4000);
      if (window.Notification && Notification.permission === 'granted') {
        new Notification('Porosi e re #' + fresh[0].id, { body: fresh[0].items.map(i => i.qty + '× ' + i.name).join(', '), tag: 'kb-' + fresh[0].id });
      }
    }
  } catch { /* keep the last board on screen */ }
}

grid.addEventListener('click', async e => {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const id = Number(btn.dataset.id), status = btn.dataset.act;
  btn.disabled = true;
  try {
    const res = await fetch('/api/admin/orders/' + id + '/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const t = tickets.find(x => x.id === id);
      if (t) t.status = status;
      if (status === 'completed') { tickets = tickets.filter(x => x.id !== id); known.delete(id); }
      render();
      if (status !== 'completed') load();
    } else {
      btn.disabled = false;
    }
  } catch { btn.disabled = false; }
});

document.getElementById('kb-refresh').addEventListener('click', load);

// Ask for notification permission the first time the operator turns sound on,
// which is the only moment a prompt is not a surprise.
soundBtn.addEventListener('click', () => {
  if (soundOn && window.Notification && Notification.permission === 'default') Notification.requestPermission();
});


/* Installable on the phone: register the worker, offer the install prompt. */
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js', { scope: '/admin/' }).catch(() => {});
}

const installBtn = document.getElementById('kb-install');
let installEvent = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installEvent = e;
  installBtn.hidden = false;
});
installBtn.addEventListener('click', async () => {
  if (!installEvent) return;
  installEvent.prompt();
  await installEvent.userChoice;
  installEvent = null;
  installBtn.hidden = true;
});
window.addEventListener('appinstalled', () => { installBtn.hidden = true; });

// iOS never fires beforeinstallprompt: say how, once, on the board itself.
if (window.navigator.standalone === false && /iPhone|iPad|iPod/.test(navigator.userAgent)) {
  hintEl.textContent = 'Për ta pasur si aplikacion: Shpërndaj → Shto në ekranin bazë.';
}

render();
load();
setInterval(load, 15000);
setInterval(render, 30000);
`;
