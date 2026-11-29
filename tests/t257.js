// جداول اختبارات الفترة الثانية: استيراد + عرض ولي الأمر + تعديل + طباعة — node t257.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { location.hash = '#/xsch'; }); await p.waitForTimeout(1200);
  console.log('page', await p.$eval('h2', x => x.textContent));
  await p.click('#xImp'); await p.waitForTimeout(500); const ok = await p.$('.ovl .btn:not(.ghost)'); if (ok) { await ok.click(); await p.waitForTimeout(1000); }
  const its = await p.evaluate(async () => (await APP.api.list('parent_items', { school_id: APP.S.school.id, cat: 'xs' })).map(i => [i.title, i.opts.xs.rows.length]));
  console.log('items', its.length, JSON.stringify(its.slice(0, 3)));
  console.log('rows', await p.$$eval('.xs-r', L => L.length), 'title', await p.$eval('.pi-xs .tt b', x => x.textContent));
  // حالات اليوم/القادم/المنتهي
  const st = await p.evaluate(() => { const it = JSON.parse(JSON.stringify(window.__it || {})); return 0; });
  const states = await p.evaluate(async () => { const all = await APP.api.list('parent_items', { school_id: APP.S.school.id, cat: 'xs' }); const it = all.find(i => i.title.includes('الأول المتوسط')); const d = new Date(); const f = n => { const x = new Date(d.getTime() + n * 864e5); return x.toLocaleDateString('en-CA'); };
    it.opts.xs.rows.forEach((r, i) => r.g = f(i - 2)); const h = DinaItems.xsCard(it); const w = document.createElement('div'); w.id = 'tst'; w.dir = 'rtl'; w.style.cssText = 'padding:12px;background:#fff;position:relative;z-index:99999'; w.innerHTML = h; document.body.prepend(w); return { past: (h.match(/xs-r past/g) || []).length, today: (h.match(/xs-r today/g) || []).length, next: (h.match(/xs-r next/g) || []).length, nx: (h.match(/xs-nx[^>]*>([^<]*)/) || [])[1] }; });
  console.log('states', JSON.stringify(states));
  for (const w of [375, 768, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(300); await (await p.$('#tst')).screenshot({ path: `p0/t257_${w}.png` }); console.log('hs', w, await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)); }
  await p.evaluate(() => document.getElementById('tst').remove());
  // تعديل
  await p.click('#xEd'); await p.waitForTimeout(500); console.log('editRows', await p.$$eval('.xs-row', L => L.length));
  await p.fill('[data-k="s"][data-i="0"]', 'الرياضيات (معدّل)'); await p.dispatchEvent('[data-k="s"][data-i="0"]', 'change'); await p.click('#xS'); await p.waitForTimeout(900);
  console.log('afterEdit', await p.$eval('.xs-r .sj', x => x.textContent));
  // إخفاء
  await p.click('#xVi'); await p.waitForTimeout(700); console.log('hiddenNote', await p.$$eval('.lj-left.n', L => L.length));
  // طباعة (محتوى)
  const doc = await p.evaluate(() => { const it = { cat: 'xs', title: 't', opts: { xs: { t: 'x', rows: [{ d: 'الأحد', h: '1448/6/26', g: '2026-12-06', s: 'الرياضيات', p: [['', 'من صفحة 1 الى صفحة 2']] }], n: ['ن'] } } }; return typeof DinaItems.printItem; });
  console.log('print', doc);
  console.log('errs', errs); await b.close();
})();
