// الدفعة ١: جدول الاختبارات (مادة/صفوف/تكويني) + الملاحظون + كشوف الاستلام والتسليم — node t240.js
const { chromium } = require('playwright');
const W = [375, 768, 1440];
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|fonts|ERR_/.test(m.text())) errs.push(m.text()); });
  const R = {}; const ok = (k, v) => { R[k] = v; };
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { APP.LS.set('lj_open', ''); location.hash = '#/lijan'; }); await p.waitForTimeout(1200);
  await p.click('#ljNew'); await p.waitForTimeout(600); await p.click('#ljAll'); await p.waitForTimeout(600);
  await p.click('[data-tb="rooms"]'); await p.waitForTimeout(400);
  await p.click('#ljBulk'); await p.fill('#bN', '4'); await p.fill('#bC', '30'); await p.click('#bGo'); await p.waitForTimeout(400);
  await p.click('#ljAq'); await p.waitForTimeout(300);
  await p.click('[data-tb="seat"]'); await p.waitForTimeout(300); await p.click('#sGo'); await p.waitForTimeout(700);
  await p.click('[data-tb="sched"]'); await p.waitForTimeout(400);
  ok('tabs', await p.$$eval('.lj-tabs button', L => L.map(x => x.textContent)));
  const subj = await p.evaluate(() => APP.S.subjects.slice(0, 4).map(s => ({ id: s.id, n: s.name })));
  ok('subjects', subj.length);
  await p.click('.ex-fm summary'); await p.click(`[data-fm="${subj[3].id}"]`); await p.waitForTimeout(200);
  await p.click('#hAdd'); await p.waitForTimeout(200);
  const opts = await (await p.$('[data-sub]')).$$eval('option', L => L.map(o => o.textContent));
  ok('fmHidden', !opts.some(t => t.includes(subj[3].n)));
  await p.click('.ex-fm summary'); await p.check('#fmShow'); await p.waitForTimeout(200);
  const opts2 = await (await p.$('[data-sub]')).$$eval('option', L => L.map(o => o.textContent));
  ok('fmShownWithTag', opts2.some(t => t.includes('(تكويني)')));
  await p.uncheck('#fmShow');
  await p.selectOption('[data-sub] >> nth=0', subj[0].id); await p.waitForTimeout(150);
  await p.fill('[data-k="d"] >> nth=0', '2026-12-20'); await p.press('[data-k="d"] >> nth=0', 'Tab'); await p.waitForTimeout(250);
  await p.click('.ex-gp summary'); await p.click('[data-sg]'); await p.waitForTimeout(250);
  ok('gradeSummary', await p.$eval('.ex-gp summary', x => x.textContent));
  await p.click('#hAdd'); await p.waitForTimeout(150);
  await p.selectOption('[data-sub] >> nth=1', subj[1].id); await p.fill('[data-k="d"] >> nth=1', '2026-12-21'); await p.press('[data-k="d"] >> nth=1', 'Tab'); await p.waitForTimeout(250);
  ok('rows', await p.$$eval('[data-sub]', L => L.length));
  for (const w of W) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(250); await p.screenshot({ path: `p0/t240_sched_${w}.png`, fullPage: true }); ok('hscroll_sched_' + w, await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)); }
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.click('[data-tb="obs"]'); await p.waitForTimeout(500);
  await p.click('#obGen'); await p.waitForTimeout(900);
  ok('assignCells', await p.$$eval('[data-as]', L => L.length));
  ok('filled', await p.$$eval('[data-as]', L => L.filter(s => s.value).length));
  ok('noDupInSession', await p.evaluate(() => ![...document.querySelectorAll('.ex-sess')].some(sess => { const v = [...sess.querySelectorAll('[data-as]')].map(s => s.value).filter(Boolean); return new Set(v).size !== v.length; })));
  ok('loadRows', await p.$$eval('.ex-ld', L => L.length));
  for (const w of W) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(250); await p.screenshot({ path: `p0/t240_obs_${w}.png`, fullPage: true }); ok('hscroll_obs_' + w, await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)); }
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.click('[data-tb="print"]'); await p.waitForTimeout(400);
  ok('reportKeys', await p.$$eval('[data-r]', L => L.map(b => b.dataset.r).filter(k => /obs|handover|sched/.test(k))));
  ok('errors', errs.slice(0, 6));
  console.log(JSON.stringify(R, null, 1)); await b.close();
})();
