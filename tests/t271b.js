// صفحة ولي الأمر lijan.html: الأرقام في أماكنها الفعلية عند الترقيم بالأعمدة (ردود مُحاكاة) — node t271b.js
const { chromium } = require('playwright'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 375, height: 800 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const pl = Array.from({ length: 12 }, (_, i) => ({ p: i < 6 ? i : i + 1, l: String(i + 1) })); // مقعد ٦ فارغ (معطّل)
  const room = { name: 'لجنة ١', w: 4, d: 3, x: 0, y: 0, f: 0, b: 0, door: 'r', board: 'near', rows: 5, cols: 4, from: 'door', nm: 'col', off: ['4-3'], pl, n: 12, first: '1', last: '12', classes: ['رابع'] };
  await p.route('**/rest/v1/rpc/lijan_public', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ title: 'اختبار', school: 'مدرسة', section: 'بنين', sched: [], map: {}, msg: '', lookup: 'id', rooms: [room], total: 12 }) }));
  await p.route('**/rest/v1/rpc/lijan_find', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ name: 'طالب', cls: 'رابع', room: 0, label: '8', seat: 8, k: 7, pos: 8 }) }));
  await p.goto('http://localhost:8766/lijan.html?t=abcdefghijklmnopqrstu'); await p.waitForTimeout(1200);
  await p.click('.rc'); await p.waitForTimeout(500);
  const L = await p.$$eval('.dlg g.lj-seat', gs => gs.map(g => ({ k: +g.dataset.k, t: (g.querySelector('text') || {}).textContent || '' })).sort((a, b) => a.k - b.k));
  ok(L.length === 20, 'عُرضت ٢٠ مقعداً'); ok(L[6].t === '' && L[7].t === '7', 'الأرقام في أماكنها (المقعد ٧ فارغ والرقم ٧ في المقعد ٨)');
  ok(L.filter(x => x.t).length === 12, 'اثنا عشر رقماً');
  await p.screenshot({ path: 'p271/parent_375.png' });
  console.log('errs', errs); ok(errs.length === 0, 'بلا أخطاء'); await b.close(); console.log(fail ? 'FAILED' : 'ALL OK'); process.exit(fail ? 1 : 0);
})();
