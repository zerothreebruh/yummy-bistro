import { CATEGORY_LABELS } from './categories.js';
import { adminPage, esc, icon, ERRORS, ADMIN_MOTION_JS } from './admin-ui.js';

const money = n => { try { return Number(n).toLocaleString('sq-AL'); } catch { return String(n); } };

function categoryLabel(id) {
  return CATEGORY_LABELS[id]?.sq || id.replace(/_/g, ' ');
}

export function renderMenuAdmin(items) {
  const categories = [...new Set(items.map(i => i.cat))];
  const available = items.filter(i => i.available).length;
  const unavailable = items.length - available;

  const rows = items.map(item => `
    <tr data-id="${esc(item.id)}" data-cat="${esc(item.cat)}" data-search="${esc(`${item.name_sq} ${item.name_en} ${item.cat}`.toLowerCase())}">
      <td data-label="Foto">${item.image
        ? `<img class="thumb" src="${esc(item.image)}" alt="" loading="lazy" onerror="this.hidden=true;this.nextElementSibling.hidden=false" /><span class="thumb-empty" hidden></span>`
        : '<span class="thumb-empty"></span>'}</td>
      <td data-label="Pjata"><span class="dish">${esc(item.name_sq)}</span><div class="small">${esc(item.name_en)}</div></td>
      <td class="muted" data-label="Kategoria">${esc(categoryLabel(item.cat))}</td>
      <td class="num" data-label="Çmimi"><span class="price">${esc(money(item.price))}</span><span class="currency">L</span></td>
      <td class="num muted small" data-label="Renditja">${esc(item.sort_order)}</td>
      <td data-label="Statusi"><span class="status"><span class="dot ${item.available ? 'dot-live' : 'dot-off'}"></span>${item.available ? 'Në menu' : 'S’ka sot'}</span></td>
      <td class="row-actions-cell" data-label=""><div class="row-actions">
        <button type="button" class="btn btn-sm" data-act="edit">Ndrysho</button>
        <button type="button" class="btn btn-icon" data-act="toggle" aria-label="${item.available ? 'Hiq nga menuja' : 'Kthe në menu'}" title="${item.available ? 'Hiq nga menuja' : 'Kthe në menu'}">${icon('power')}</button>
        <button type="button" class="btn btn-icon danger" data-act="delete" aria-label="Fshi pjatën" title="Fshi">${icon('trash')}</button>
      </div></td>
    </tr>`).join('');

  const catOptions = categories.map(c => `<option value="${esc(c)}">${esc(categoryLabel(c))}</option>`).join('');

  const body = `
  <div class="bar">
    <input type="search" id="q" placeholder="Kërko" aria-label="Kërko pjatë" style="width:280px" />
    <select id="filt-cat" aria-label="Filtro sipas kategorisë"><option value="">Të gjitha kategoritë</option>${catOptions}</select>
    <span class="spacer"></span>
    <button type="button" class="btn btn-primary" id="add-btn">${icon('plus')} Shto pjatë</button>
  </div>

  <div class="panel">${rows
    ? `<table>
        <thead><tr><th>Foto</th><th>Pjata</th><th>Kategoria</th><th style="text-align:right">Çmimi</th><th style="text-align:right">Renditja</th><th>Statusi</th><th></th></tr></thead>
        <tbody>${rows}</tbody>
      </table>`
    : '<div class="empty">Menuja është bosh. Shto pjatën e parë.</div>'}</div>

  <dialog id="editor">
    <form id="editor-form" novalidate>
      <div class="dlg-head">
        <h2 id="dlg-title">Shto pjatë</h2>
        <button type="button" class="btn btn-icon" id="close-btn" aria-label="Mbyll">${icon('close')}</button>
      </div>
      <div class="dlg-body">
        <div class="field"><label for="f-name-sq">Emri (SQ)</label><input id="f-name-sq" type="text" maxlength="100" required /></div>
        <div class="field"><label for="f-name-en">Emri (EN)</label><input id="f-name-en" type="text" maxlength="100" required /></div>
        <div class="field"><label for="f-cat">Kategoria</label><input id="f-cat" type="text" list="cat-list" maxlength="40" placeholder="mengjesi" /><datalist id="cat-list">${catOptions}</datalist></div>
        <div class="field"><label for="f-price">Çmimi (L)</label><input id="f-price" type="number" min="0" max="100000" step="10" inputmode="numeric" required /></div>
        <div class="field wide"><label for="f-desc-sq">Përshkrimi (SQ)</label><textarea id="f-desc-sq" rows="2" maxlength="500"></textarea></div>
        <div class="field wide"><label for="f-desc-en">Përshkrimi (EN)</label><textarea id="f-desc-en" rows="2" maxlength="500"></textarea></div>
        <div class="field"><label for="f-sort">Renditja</label><input id="f-sort" type="number" min="0" max="10000" value="99" /><span class="small">Më i vogli shfaqet i pari.</span></div>
        <div class="field"><label for="f-image">Adresa e fotos</label><input id="f-image" type="text" maxlength="500" placeholder="/images/menu/…" /></div>
        <div class="img-row">
          <img id="f-preview" alt="" />
          <div class="img-fields">
            <div class="file-row">
              <button type="button" class="btn" id="upload-btn">${icon('upload')} Ngarko foto</button>
              <input id="f-file" type="file" accept="image/jpeg,image/png,image/webp" hidden />
              <span class="msg" id="upload-state"></span>
            </div>
            <span class="small">Zgjidh një foto — zvogëlohet vetë. Deri 5 MB.</span>
          </div>
        </div>
        <div class="checks">
          <label><input type="checkbox" id="f-veg" /> Vegjetariane</label>
          <label><input type="checkbox" id="f-popular" /> Më e kërkuar</label>
          <label><input type="checkbox" id="f-available" checked /> Në menu</label>
        </div>
      </div>
      <div class="dlg-foot">
        <span class="msg" id="form-error"></span>
        <span style="display:flex;gap:8px">
          <button type="button" class="btn" id="cancel-btn">Anulo</button>
          <button type="button" class="btn btn-primary" id="save-btn">Ruaj</button>
        </span>
      </div>
    </form>
  </dialog>`;

  const script = `${ADMIN_MOTION_JS}
(function () {
  var ITEMS = ${JSON.stringify(items).replace(/</g, '\\u003c')};
  var ERRORS = ${JSON.stringify(ERRORS)};
  function human(code, fallback) { return ERRORS[code] || fallback || 'Provo përsëri.'; }
  var byId = {};
  ITEMS.forEach(function (i) { byId[i.id] = i; });

  var dlg = document.getElementById('editor');
  var form = document.getElementById('editor-form');
  var errEl = document.getElementById('form-error');
  var upEl = document.getElementById('upload-state');
  var preview = document.getElementById('f-preview');
  var editingId = null;
  var saving = false;

  function f(id) { return document.getElementById(id); }
  function setErr(msg) { errEl.textContent = msg || ''; }

  function showPreview(url) {
    if (url) { preview.src = url; preview.style.visibility = 'visible'; }
    else { preview.removeAttribute('src'); preview.style.visibility = 'hidden'; }
  }

  function openEditor(item) {
    editingId = item ? item.id : null;
    document.getElementById('dlg-title').textContent = item ? 'Ndrysho pjatën' : 'Shto pjatë';
    f('f-name-sq').value = item ? item.name_sq : '';
    f('f-name-en').value = item ? item.name_en : '';
    f('f-cat').value = item ? item.cat : 'mengjesi';
    f('f-price').value = item ? item.price : '';
    f('f-desc-sq').value = item ? item.desc_sq : '';
    f('f-desc-en').value = item ? item.desc_en : '';
    f('f-sort').value = item ? item.sort_order : 99;
    f('f-image').value = item ? item.image : '';
    f('f-veg').checked = !!(item && item.veg);
    f('f-popular').checked = !!(item && item.popular);
    f('f-available').checked = item ? !!item.available : true;
    setErr(''); upEl.textContent = ''; upEl.className = 'msg';
    showPreview(item && item.image);
    dlg.showModal();
    f('f-name-sq').focus();
  }

  function collect() {
    return {
      name_sq: f('f-name-sq').value.trim(),
      name_en: f('f-name-en').value.trim(),
      cat: f('f-cat').value.trim().toLowerCase(),
      price: Number(f('f-price').value),
      desc_sq: f('f-desc-sq').value.trim(),
      desc_en: f('f-desc-en').value.trim(),
      sort_order: Number(f('f-sort').value || 0),
      image: f('f-image').value.trim(),
      veg: f('f-veg').checked,
      popular: f('f-popular').checked,
      available: f('f-available').checked
    };
  }

  function api(method, url, body) {
    var opt = { method: method, headers: {} };
    if (body) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
    return fetch(url, opt).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (data) {
        if (!res.ok || (data && data.ok === false)) {
          var code = data && (data.error || (data.errors && data.errors[0]));
          var err = new Error(code || ('HTTP ' + res.status));
          err.code = code;
          throw err;
        }
        return data;
      });
    });
  }

  function resizeFile(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        var scale = Math.min(1, 1280 / img.naturalWidth);
        var w = Math.max(1, Math.round(img.naturalWidth * scale));
        var h = Math.max(1, Math.round(img.naturalHeight * scale));
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        c.toBlob(function (blob) { blob ? resolve(blob) : reject(new Error('encode')); }, 'image/jpeg', 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('image')); };
      img.src = url;
    });
  }

  document.getElementById('upload-btn').addEventListener('click', function () { f('f-file').click(); });

  f('f-file').addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file) return;
    upEl.className = 'msg';
    upEl.textContent = 'Ngarkim…';
    resizeFile(file).then(function (blob) {
      var fd = new FormData();
      fd.append('file', blob, 'menu.jpg');
      return fetch('/api/admin/menu/upload', { method: 'POST', body: fd }).then(function (res) {
        return res.json().catch(function () { return null; }).then(function (data) {
          if (!res.ok || !data || !data.ok) {
            var uerr = new Error((data && data.error) || ('HTTP ' + res.status));
            uerr.code = data && data.error;
            throw uerr;
          }
          f('f-image').value = data.url;
          showPreview(data.url);
          upEl.className = 'msg ok';
          upEl.textContent = 'U ngarkua · ' + Math.round(blob.size / 1024) + ' KB';
        });
      });
    }).catch(function (err) {
      upEl.className = 'msg';
      upEl.textContent = human(err.code, 'Ngarkimi dështoi. Provo përsëri.');
    });
  });

  f('f-image').addEventListener('input', function () { showPreview(this.value.trim()); });

  function saveForm() {
    if (saving) return;
    setErr('');
    var payload = collect();
    if (!payload.name_sq || !payload.name_en) { setErr('Emri (SQ dhe EN) është i detyrueshëm.'); return; }
    if (!payload.cat) { setErr('Kategoria është e detyrueshme.'); return; }
    if (!(payload.price > 0)) { setErr('Çmimi duhet të jetë më i madh se 0.'); return; }
    saving = true;
    f('save-btn').disabled = true;
    var req = editingId ? api('PUT', '/api/admin/menu/' + encodeURIComponent(editingId), payload)
                        : api('POST', '/api/admin/menu', payload);
    req.then(function () { location.reload(); })
       .catch(function (err) { setErr(human(err.code, 'Ruajtja dështoi. Provo përsëri.')); saving = false; f('save-btn').disabled = false; });
  }

  f('save-btn').addEventListener('click', saveForm);
  // Enter inside a field must save, not close the dialog (form has no method="dialog").
  form.addEventListener('submit', function (e) { e.preventDefault(); saveForm(); });

  [f('cancel-btn'), f('close-btn')].forEach(function (b) { b.addEventListener('click', function () { dlg.close(); }); });
  f('add-btn').addEventListener('click', function () { openEditor(null); });

  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('button[data-act]') : null;
    if (!btn) return;
    var tr = btn.closest('tr');
    var id = tr.getAttribute('data-id');
    var item = byId[id];
    if (!item) return;

    if (btn.getAttribute('data-act') === 'edit') { openEditor(item); return; }
    if (btn.getAttribute('data-act') === 'delete') {
      if (!confirm('Fshi "' + item.name_sq + '" përgjithmonë?')) return;
      btn.disabled = true;
      api('DELETE', '/api/admin/menu/' + encodeURIComponent(id))
        .then(function () { location.reload(); })
        .catch(function (err) { adminToast(human(err.code, 'Fshirja dështoi. Provo përsëri.'), 'error'); btn.disabled = false; });
      return;
    }
    if (btn.getAttribute('data-act') === 'toggle') {
      btn.disabled = true;
      api('POST', '/api/admin/menu/' + encodeURIComponent(id) + '/availability', { available: !item.available })
        .then(function () { location.reload(); })
        .catch(function (err) { adminToast(human(err.code, 'Nuk u ndryshua. Provo përsëri.'), 'error'); btn.disabled = false; });
    }
  });

  function applyFilter() {
    var q = f('q').value.trim().toLowerCase();
    var cat = document.getElementById('filt-cat').value;
    var rows = document.querySelectorAll('tbody tr[data-id]');
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var okQ = !q || row.getAttribute('data-search').indexOf(q) !== -1;
      var okC = !cat || row.getAttribute('data-cat') === cat;
      row.style.display = (okQ && okC) ? '' : 'none';
    }
  }
  f('q').addEventListener('input', applyFilter);
  document.getElementById('filt-cat').addEventListener('change', applyFilter);
})();`;

  return adminPage({
    title: 'Menu',
    meta: `${items.length} pjata · ${categories.length} kategori${unavailable ? ` · ${unavailable} s’kanë sot` : ''}`,
    current: 'menu',
    body,
    script,
  });
}
