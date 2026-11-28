// الدفعة ٢: صفحة الموظفين «طلبات وتقييم الأولياء» (وضع التجربة) + بوابة ولي الأمر بمحاكاة الـ RPC
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|fonts|ERR_/.test(m.text())) errs.push(m.text()); });
  const R = {};
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { location.hash = '#/preq'; }); await p.waitForTimeout(1200);
  R.tabs = await p.$$eval('[data-t]', L => L.map(x => x.textContent));
  R.cards = await p.$$eval('.pq-card', L => L.length);
  await p.fill('[data-rb="d1"]', 'نعمل على معالجة الأمر'); await p.click('[data-rp="d1"]'); await p.waitForTimeout(700);
  R.afterReply = await p.$eval('[data-rb="d1"]', x => !!x).catch(() => false);
  R.notes = await p.$$eval('.pq-card:first-of-type .pq-note', L => L.length);
  await p.click('[data-rc="d1"]').catch(() => { }); await p.waitForTimeout(600);
  R.closedBtn = await p.$$eval('[data-ro]', L => L.length);
  await p.click('[data-t="rate"]'); await p.waitForTimeout(700);
  R.rateRows = await p.$$eval('.pq-tbl tbody tr', L => L.length); R.waiting = await p.$$eval('.pq-tbl', L => L[0] ? L[0].textContent.includes('بانتظار اكتمال العدد') : false);
  await p.click('[data-t="stats"]'); await p.waitForTimeout(700);
  R.kp = await p.$$eval('.pq-kp b', L => L.map(x => x.textContent));
  for (const w of [375, 768, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(300); R['ov' + w] = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); await p.screenshot({ path: `/tmp/t243_${w}.png` }); }
  // غير المالك: مخفي
  await p.evaluate(() => { APP.S.me = Object.assign({}, APP.S.me, { is_owner: false }); location.hash = '#/home'; }); await p.waitForTimeout(500);
  R.navHiddenForOthers = await p.evaluate(() => !(APP.NAV.find(n => n[0] === 'preq') || [0, 0, () => true])[2]());
  console.log(JSON.stringify(R)); console.log('ERRS', JSON.stringify(errs)); await b.close();
})();
