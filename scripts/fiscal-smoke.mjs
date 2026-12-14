// Fiscal smoke: exercises the whole pipeline in-process against the fake CIS.
//   provision -> invoice -> outbox -> accept -> retry -> terminal failure
// Run with the dev server up and FISCAL_ENABLED=true FISCAL_FAKE=1.

const BASE = process.env.FISCAL_BASE || 'http://127.0.0.1:8787';
const AUTH = 'Basic ' + btoa(`${process.env.ADMIN_USER || 'admin'}:${process.env.ADMIN_PASS || 'test123'}`);
const results = [];
const check = (name, ok, detail = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  → ' + detail}`);

const post = async (path, body, type = 'application/json') => {
  const res = await fetch(BASE + path, {
    method: 'POST',
    headers: { Authorization: AUTH, 'Content-Type': type },
    body: type === 'application/json' ? JSON.stringify(body) : body,
  });
  return { status: res.status, text: await res.text() };
};
const get = async (path) => {
  const res = await fetch(BASE + path, { headers: { Authorization: AUTH } });
  return { status: res.status, text: await res.text() };
};

// 1. settings
let r = await post('/api/admin/fiscal/settings', { nuis: 'K99999999A', soft_code: 'YB-SOFT-1', maintainer_code: 'MT-1', in_vat: true, enabled: true });
check('settings save', r.status === 200 && /Cilësimet u ruajtën/.test(r.text), r.status + ' ' + r.text.slice(0, 120));

// 2. register a happy TCR
r = await post('/api/admin/fiscal/tcr', { tcr_int_id: 'kasat-1', busin_unit_code: 'BU1', operator_code: 'OP1' });
check('TCR registered', r.status === 200 && /TEST-TCR-1/.test(r.text), r.text.slice(0, 160));

// 3. create an order -> invoice + outbox
const menu = await (await fetch(BASE + '/api/menu')).json();
const item = menu.items.find(i => i.available);
const order = await post('/api/orders', { items: [{ id: item.id, qty: 2 }], customerName: 'Fiscal Test', phone: '0691234567', orderType: 'takeaway' });
check('order created', order.status === 201, order.status + ' ' + order.text.slice(0, 120));

// 4. sweep -> accepted with a FIC
r = await post('/api/admin/fiscal/sweep?force=1', '');
check('sweep accepted one', r.status === 200 && /1 u pranuan/.test(r.text), r.text.slice(0, 200));
let page = await get('/admin/fiscal');
check('invoice accepted with FIC', /Pranuar/.test(page.text) && /[0-9a-f]{8}-[0-9a-f]{4}/.test(page.text), page.text.slice(0, 160));
check('InvNum is ordinal/year/TCR', /\/\d{4}\/TEST-TCR-1/.test(page.text), 'no InvNum pattern');

// 5. idempotency: sweeping again must not issue a second invoice for the order
const before = (page.text.match(/TEST-TCR-1/g) || []).length;
r = await post('/api/admin/fiscal/sweep?force=1', '');
page = await get('/admin/fiscal');
const after = (page.text.match(/TEST-TCR-1/g) || []).length;
check('no duplicate invoice on re-sweep', after === before, `${before} -> ${after}`);

// 6. a rejecting TCR: invoice taken through retries to terminal failure
r = await post('/api/admin/fiscal/tcr', { tcr_int_id: 'kasat-rej', busin_unit_code: 'BU1', operator_code: 'OP1' });
check('rejecting TCR registered', r.status === 200 && /TEST-REJ/.test(r.text), r.text.slice(0, 160));
const order2 = await post('/api/orders', { items: [{ id: item.id, qty: 1 }], customerName: 'Fiscal Rej', phone: '0691234568', orderType: 'takeaway' });
check('second order created', order2.status === 201, order2.status);
r = await post('/api/admin/fiscal/sweep?force=1', '');
check('rejection retried not accepted', /0 u pranuan/.test(r.text), r.text.slice(0, 200));
for (let i = 0; i < 5; i++) await post('/api/admin/fiscal/sweep?force=1', '');
page = await get('/admin/fiscal');
check('terminal failure recorded', /Dështuar/.test(page.text) && /Simulated rejection/.test(page.text), page.text.slice(0, 200));

// 7. with issuance switched off in settings, new orders create no invoice
await post('/api/admin/fiscal/settings', { enabled: false });
const beforeOff = ((await get('/admin/fiscal')).text.match(/TEST-TCR-1/g) || []).length;
await post('/api/orders', { items: [{ id: item.id, qty: 1 }], customerName: 'Fiscal Off', phone: '0691234569', orderType: 'takeaway' });
await post('/api/admin/fiscal/sweep?force=1', '');
const afterOff = ((await get('/admin/fiscal')).text.match(/TEST-TCR-1/g) || []).length;
check('disabled settings stop new invoices', afterOff === beforeOff, `${beforeOff} -> ${afterOff}`);

console.log(results.join('\n'));
const fails = results.filter(x => x.startsWith('FAIL')).length;
console.log(fails ? `\n${fails} FAILED` : '\nAll fiscal checks passed.');
process.exit(fails ? 1 : 0);
