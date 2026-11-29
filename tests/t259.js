// تصميم طباعة جدول الاختبارات + ترتيب العرض — node t259.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { location.hash = '#/xsch'; }); await p.waitForTimeout(1000);
  await p.click('#xImp'); await p.waitForTimeout(500); const ok = await p.$('.ovl .btn:not(.ghost)'); if (ok) { await ok.click(); await p.waitForTimeout(1000); }
  await p.click('#xDs'); await p.waitForTimeout(900);
  console.log('previewHasTable', (await (await p.$('#dI')).evaluate(f => f.srcdoc.includes('<table'))));
  await p.fill('#dT', 'جدول اختبارات الفترة الثانية — الأول المتوسط (النهائي)'); await p.selectOption('#dO', 'l'); await p.fill('#dFt', 'للاستفسار: إدارة المدرسة'); await p.waitForTimeout(700);
  console.log('landscape', await p.$eval('#dI', f => f.srcdoc.includes('landscape')), 'foot', await p.$eval('#dI', f => f.srcdoc.includes('للاستفسار')));
  await p.screenshot({ path: 'p0/t259_editor.png' });
  await p.check('#dAll'); await p.click('#dOk'); await p.waitForTimeout(1000);
  const saved = await p.evaluate(async () => (await APP.api.list('parent_items', { school_id: APP.S.school.id, cat: 'xs' })).map(i => i.opts.xs.pr && i.opts.xs.pr.orient));
  console.log('saved', JSON.stringify(saved));
  // طباعة: نافذة منبثقة + لقطات للتصميم
  const [pop] = await Promise.all([ctx.waitForEvent('page'), p.click('#xPr')]); await pop.waitForLoadState(); await pop.waitForTimeout(800);
  console.log('popTable', await pop.$$eval('table tr', L => L.length), 'img', await pop.$$eval('img', L => L.map(i => i.complete && i.naturalWidth > 0)));
  await pop.setViewportSize({ width: 1123, height: 800 }); await pop.screenshot({ path: 'p0/t259_land.png', fullPage: true }); await pop.close();
  // طولي افتراضي
  const doc = await p.evaluate(async () => { const it = (await APP.api.list('parent_items', { school_id: APP.S.school.id, cat: 'xs' })).find(i => i.title.includes('الرابع')); it.opts.xs.pr = {}; const d = DinaItems.xsDoc(it); return `<!doctype html><html dir="rtl"><head><meta charset="utf-8"><base href="${location.href}"><style>${d.css}</style></head><body>${d.html}</body></html>`; });
  const q = await ctx.newPage(); await q.setViewportSize({ width: 794, height: 1123 }); await q.goto('http://localhost:8766/index.html?demo=1'); await q.setContent(doc); await q.waitForTimeout(800); await q.screenshot({ path: 'p0/t259_port.png', fullPage: true });
  console.log('portH', await q.evaluate(() => document.querySelector('.pg').scrollHeight));
  // ترتيب العرض (الكل): الجدول أولاً
  const ord = await p.evaluate(() => { const xs = { id: 'a', cat: 'xs', title: 'جدول — س', att: [], opts: { xs: { rows: [], n: [] } }, sort: 9 }, e = { id: 'b', cat: 'enc', title: 'م', att: [{ t: 'link', url: 'https://x.com', name: 'ف' }], opts: {}, sort: 0 }, o = { id: 'c', cat: 'tips', title: 'ن', att: [], opts: {}, sort: 1 }; const h = DinaItems.html({ cfg: {}, items: [e, o, xs] }, { preview: true }); return [h.indexOf('pi-xs"'), h.indexOf('pi-ec"'), h.indexOf('pi-it"') > 0 ? h.indexOf('class="pi-it"') : h.indexOf('pi-it')]; });
  console.log('order', JSON.stringify(ord), ord[0] < ord[1] && ord[1] < ord[2]);
  console.log('errs', errs); await b.close();
})();
