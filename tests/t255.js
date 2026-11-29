// موسوعة دينا: استيراد + بطاقات + عرض أولياء الأمور — node t255.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { location.hash = '#/enc'; }); await p.waitForTimeout(1200);
  console.log('page', await p.$eval('h2', x => x.textContent));
  await p.click('#eImp'); await p.waitForTimeout(500); const ok = await p.$('.ovl .btn:not(.ghost)'); if (ok) { await ok.click(); await p.waitForTimeout(900); }
  console.log('cards', await p.$$eval('.enc-c', L => L.length), await p.$$eval('.enc-c h4', L => L.map(x => x.textContent).slice(0, 3)));
  console.log('link', await p.$eval('.enc-c .ls a', a => a.href));
  await p.click('[data-vi] >> nth=0'); await p.waitForTimeout(500); console.log('offAfterHide', await p.$$eval('.enc-c.off', L => L.length));
  // عرض ولي الأمر
  const html = await p.evaluate(async () => { const its = await APP.api.list('parent_items', { school_id: APP.S.school.id, cat: 'enc' }); return DinaItems.html({ cfg: {}, items: its.filter(i => i.status === 'published').map(i => ({ id: i.id, cat: i.cat, title: i.title, att: i.att, opts: i.opts })) }, { preview: true }); });
  console.log('parentCards', (html.match(/class="pi-ec"/g) || []).length);
  for (const w of [375, 768, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(300); await p.screenshot({ path: `p0/t255_${w}.png` }); console.log('hs', w, await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)); }
  console.log('errs', errs); await b.close();
})();
