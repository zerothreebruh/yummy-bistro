import { listReservations, listOrders } from './db.js';
import { adminPage, esc, icon, statusCell, ERRORS, ADMIN_MOTION_JS } from './admin-ui.js';

const TZ = 'Europe/Tirane';
const money = n => { try { return Number(n).toLocaleString('sq-AL'); } catch { return String(n); } };
// Rows come from users: a 38k-character address must not become a 38k-pixel table.
const clamp = (v, n = 80) => { const s = String(v ?? ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

// The Workers ICU falls back to English month names for sq-AL, so the month
// labels are spelled here instead of trusting Intl for anything but numbers.
const MONTHS = ['jan', 'shk', 'mar', 'pri', 'maj', 'qer', 'kor', 'gsh', 'sht', 'tet', 'nën', 'dhj'];
const keyFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const clockFmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false });

const keyOf = d => keyFmt.format(d);
const humanDay = key => {
  const [, m, d] = key.split('-').map(Number);
  return `${d} ${MONTHS[m - 1] || ''}`.trim();
};

/** "Sot", "Nesër", "Dje" or "6 dhj" — an owner scans the day, not the ISO string. */
function dayWord(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return String(dateStr ?? '');
  if (dateStr === keyOf(new Date())) return 'Sot';
  if (dateStr === keyOf(new Date(Date.now() + 86400000))) return 'Nesër';
  if (dateStr === keyOf(new Date(Date.now() - 86400000))) return 'Dje';
  return humanDay(dateStr);
}

/** "tani", "para 5 min", then a day + 24h clock. */
function ago(iso) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return String(iso ?? '');
  const mins = Math.floor((Date.now() - t) / 60000);
  if (mins < 1) return 'tani';
  if (mins < 60) return `para ${mins} min`;
  const hrs = Math.floor(mins / 60);
  const key = keyOf(new Date(t));
  if (hrs < 6 && key === keyOf(new Date())) return `para ${hrs} orë`;
  return `${dayWord(key)} · ${clockFmt.format(new Date(t))}`;
}

function itemsOf(o) {
  try {
    const parsed = JSON.parse(o.items_json);
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

const fullTime = iso => {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return String(iso ?? '');
  const key = keyOf(new Date(t));
  return `${humanDay(key)} ${key.slice(0, 4)} · ${clockFmt.format(new Date(t))}`;
};

// ── the queue, not the archive ───────────────────────────────────────────
const VIEWS = [
  ['pending', 'Për t’u trajtuar'],
  ['today', 'Sot'],
  ['all', 'Të gjitha'],
];

function viewOf(url) {
  const v = url?.searchParams?.get('v');
  return VIEWS.some(([k]) => k === v) ? v : 'pending';
}

const isToday = (r) => r.date === keyOf(new Date());

/** Past bookings sink; the next one to arrive comes first. */
function byUrgency(a, b) {
  const today = keyOf(new Date());
  const pa = a.date < today ? 1 : 0, pb = b.date < today ? 1 : 0;
  if (pa !== pb) return pa - pb;
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  if (a.time !== b.time) return a.time < b.time ? -1 : 1;
  return a.id - b.id;
}

/** Action set derived from status, so a completed row cannot be "completed" twice. */
function actionsFor(kind, row) {
  const attrs = (status) => `data-kind="${kind}" data-id="${esc(row.id)}" data-name="${esc(row.name || row.customer_name || '')}" data-status="${status}"`;
  const cancelLabel = kind === 'orders' ? 'Anulo porosinë' : 'Anulo rezervimin';
  const closeBtn = (status, label) => `<button type="button" class="btn btn-icon danger" ${attrs(status)} aria-label="${label}" title="Anulo">${icon('close')}</button>`;

  if (row.status === 'pending') {
    return `<button type="button" class="btn btn-sm" ${attrs('confirmed')}>Konfirmo</button>${closeBtn('cancelled', cancelLabel)}`;
  }
  if (kind === 'orders' && row.status === 'confirmed') {
    return `<button type="button" class="btn btn-sm" ${attrs('preparing')}>Në përgatitje</button>${closeBtn('cancelled', cancelLabel)}`;
  }
  if (kind === 'orders' && row.status === 'preparing') {
    return `<button type="button" class="btn btn-sm" ${attrs('ready')}>Gati</button>${closeBtn('cancelled', cancelLabel)}`;
  }
  if (row.status === 'confirmed' || row.status === 'ready') {
    return `<button type="button" class="btn btn-sm" ${attrs('completed')}>${kind === 'orders' ? 'Përfundo' : 'Përfundo'}</button>${closeBtn('cancelled', cancelLabel)}`;
  }
  if (row.status === 'cancelled') {
    return `<button type="button" class="btn btn-sm btn-ghost" ${attrs('pending')}>Rikthe</button>`;
  }
  return '<span class="muted">—</span>';
}

export async function renderAdmin(db, url) {
  const view = viewOf(url);
  const [allReservations, allOrders] = await Promise.all([listReservations(db), listOrders(db)]);
  const today = keyOf(new Date());

  const pendingRes = allReservations.filter(r => r.status === 'pending').length;
  const pendingOrd = allOrders.filter(o => o.status === 'pending').length;
  const todayRes = allReservations.filter(isToday).length;
  const todayOrd = allOrders.filter(o => keyOf(new Date(o.created_at)) === today).length;

  const reservations = (view === 'pending' ? allReservations.filter(r => r.status === 'pending')
    : view === 'today' ? allReservations.filter(isToday)
    : allReservations).sort(byUrgency);

  const orders = (view === 'pending' ? allOrders.filter(o => o.status === 'pending')
    : view === 'today' ? allOrders.filter(o => keyOf(new Date(o.created_at)) === today)
    : allOrders).sort((a, b) => (view === 'pending' ? a.id - b.id : b.id - a.id));

  const resRows = reservations.map(r => `<tr data-row data-kind="reservations" data-id="${esc(r.id)}" data-status="${esc(r.status)}">
      <td class="muted" data-label="#">${esc(r.id)}</td>
      <td data-label="Data">${esc(dayWord(r.date))} <span class="muted">${esc(r.time)}</span></td>
      <td data-label="Klienti">${esc(clamp(r.name, 60))}<div class="small">${esc(clamp(r.phone, 24))}</div></td>
      <td data-label="Persona">${esc(r.guests)}</td>
      <td data-label="Ambienti">${r.seating === 'indoor' ? 'Salla' : 'Verandë'}</td>
      <td class="muted" data-label="Shënime">${esc(clamp(r.notes || '—', 90))}</td>
      <td data-label="Statusi" data-status-cell>${statusCell(r.status)}</td>
      <td class="row-actions-cell" data-actions-cell><div class="row-actions">${actionsFor('reservations', r)}</div></td>
    </tr>`).join('');

  const ordRows = orders.map(o => {
    const items = itemsOf(o).map(it => `${esc(it.qty)}× ${esc(clamp(it.name, 48))}`).join('<br>');
    const where = o.order_type === 'delivery' ? `Dërgesa · ${esc(clamp(o.address || '—', 90))}` : 'Takeaway';
    return `<tr data-row data-kind="orders" data-id="${esc(o.id)}" data-status="${esc(o.status)}">
      <td class="muted" data-label="#">${esc(o.id)}</td>
      <td data-label="Kur" title="${esc(fullTime(o.created_at))}">${esc(ago(o.created_at))}</td>
      <td data-label="Klienti">${esc(clamp(o.customer_name, 60))}<div class="small">${esc(clamp(o.phone || '—', 24))}</div><div class="small">${where}</div></td>
      <td data-label="Artikuj">${items}</td>
      <td class="num" data-label="Totali"><span class="price">${esc(money(o.total))}</span><span class="currency">L</span></td>
      <td data-label="Statusi" data-status-cell>${statusCell(o.status)}</td>
      <td class="row-actions-cell" data-actions-cell><div class="row-actions">${actionsFor('orders', o)}</div></td>
    </tr>`;
  }).join('');

  const views = VIEWS.map(([key, label]) => {
    const count = key === 'pending' ? pendingRes + pendingOrd : key === 'today' ? todayRes + todayOrd : allReservations.length + allOrders.length;
    const current = key === view ? ' aria-current="true"' : '';
    return `<a href="/admin?v=${key}"${current}>${label}<span class="count">${count}</span></a>`;
  }).join('');

  const body = `
  <nav class="views" aria-label="Pamja e radhës">${views}</nav>

  <h2>Rezervime <span class="muted" style="font-weight:400;font-size:13px">${reservations.length}</span></h2>
  <div class="panel">${resRows
    ? `<table><thead><tr><th>#</th><th>Data</th><th>Klienti</th><th>Persona</th><th>Ambienti</th><th>Shënime</th><th>Statusi</th><th></th></tr></thead><tbody>${resRows}</tbody></table>`
    : `<div class="empty">${view === 'pending' ? 'Asnjë rezervim në pritje.' : 'Asnjë rezervim për këtë pamje.'}</div>`}</div>

  <h2>Porosi <span class="muted" style="font-weight:400;font-size:13px">${orders.length}</span></h2>
  <div class="panel">${ordRows
    ? `<table><thead><tr><th>#</th><th>Kur</th><th>Klienti</th><th>Artikuj</th><th style="text-align:right">Totali</th><th>Statusi</th><th></th></tr></thead><tbody>${ordRows}</tbody></table>`
    : `<div class="empty">${view === 'pending' ? 'Asnjë porosi në pritje.' : 'Asnjë porosi për këtë pamje.'}</div>`}</div>`;

  const script = `${ADMIN_MOTION_JS}
var ERRORS = ${JSON.stringify(ERRORS)};
var STATUS = { pending:{l:'Në pritje',d:'dot-pending'}, confirmed:{l:'Konfirmuar',d:'dot-ok'}, preparing:{l:'Në përgatitje',d:'dot-preparing'}, ready:{l:'Gati për marrje',d:'dot-ready'}, completed:{l:'Përfunduar',d:'dot-ok'}, cancelled:{l:'Anuluar',d:'dot-off'} };
function human(code, fallback) { return ERRORS[code] || fallback || 'Provo përsëri.'; }
function pill(status) {
  var s = STATUS[status] || { l: status, d: 'dot-off' };
  return '<span class="status"><span class="dot ' + s.d + '"></span>' + s.l + '</span>';
}
function recount() {
  var p = document.querySelectorAll('tr[data-row][data-status="pending"]').length;
  var bar = document.querySelector('.views a[href="/admin?v=pending"] .count');
  if (bar) { bar.textContent = String(p); bar.classList.remove('bump'); void bar.offsetWidth; bar.classList.add('bump'); }
}
function retire(tr) {
  tr.style.transition = 'opacity .18s ease';
  tr.style.opacity = '0';
  setTimeout(function () { tr.remove(); recount(); }, 180);
}
document.addEventListener('click', async function (e) {
  var btn = e.target.closest('button[data-kind]');
  if (!btn) return;
  var kind = btn.dataset.kind, status = btn.dataset.status, name = btn.dataset.name || '';
  if (status === 'cancelled') {
    var q = kind === 'orders' ? 'Anulo porosinë e ' + name + '?' : 'Anulo rezervimin e ' + name + '?';
    if (!confirm(q)) return;
  }
  var tr = btn.closest('tr[data-row]');
  var cell = tr && tr.querySelector('[data-status-cell]');
  var actions = tr && tr.querySelector('[data-actions-cell]');
  btn.disabled = true;
  try {
    var res = await fetch('/api/admin/' + kind + '/' + btn.dataset.id + '/status', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: status })
    });
    if (!res.ok) {
      var data = await res.json().catch(function () { return null; });
      var err = new Error(data && data.error); err.code = data && data.error; throw err;
    }
    if (tr) {
      tr.dataset.status = status;
      if (cell) {
        cell.innerHTML = pill(status);
        var fresh = cell.querySelector('.status');
        if (fresh) fresh.classList.add('swap');
      }
      if (actions) {
        actions.innerHTML = '<div class="row-actions">' + (function () {
          var a = function (next, label) { return '<button type="button" class="btn btn-sm" data-kind="' + kind + '" data-id="' + btn.dataset.id + '" data-status="' + next + '">' + label + '</button>'; };
          if (status === 'cancelled') return '<button type="button" class="btn btn-sm btn-ghost" data-kind="' + kind + '" data-id="' + btn.dataset.id + '" data-status="pending">Rikthe</button>';
          if (status === 'pending') return a('confirmed', 'Konfirmo');
          if (kind === 'orders' && status === 'confirmed') return a('preparing', 'Në përgatitje');
          if (kind === 'orders' && status === 'preparing') return a('ready', 'Gati');
          if (status === 'ready' || status === 'confirmed') return a('completed', 'Përfundo');
          return ''; // finished rows keep no action, same as the server render
        })() + '</div>';
      }
      var view = new URLSearchParams(location.search).get('v') || 'pending';
      if (view === 'pending' && status !== 'pending') retire(tr);
      else if (btn) btn.disabled = false;
    }
  } catch (err) {
    adminToast(human(err.code), 'error');
    btn.disabled = false;
  }
});`;

  const stamp = clockFmt.format(new Date());
  return adminPage({
    title: 'Rezervime & porosi',
    meta: `Përditësuar ${stamp} · <a href="/admin?v=${view}">Rifresko</a>`,
    current: 'admin',
    body,
    script,
  });
}
