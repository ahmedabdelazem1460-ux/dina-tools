// تقارير الدفعة ١: تُفتح بلا أخطاء وفيها محتوى — node t240b.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { APP.LS.set('lj_open', ''); location.hash = '#/lijan'; }); await p.waitForTimeout(1200);
  await p.click('#ljNew'); await p.waitForTimeout(600); await p.click('#ljAll'); await p.waitForTimeout(600);
  await p.click('[data-tb="rooms"]'); await p.click('#ljBulk'); await p.fill('#bN', '4'); await p.fill('#bC', '30'); await p.click('#bGo'); await p.click('#ljAq');
  await p.click('[data-tb="seat"]'); await p.click('#sGo'); await p.waitForTimeout(600);
  await p.click('[data-tb="sched"]'); await p.waitForTimeout(300);
  const subj = await p.evaluate(() => APP.S.subjects.slice(0, 3).map(s => s.id));
  for (let i = 0; i < 3; i++) { await p.click('#hAdd'); await p.selectOption(`[data-sub] >> nth=${i}`, subj[i]); await p.fill(`[data-k="d"] >> nth=${i}`, `2026-12-${20 + i}`); await p.press(`[data-k="d"] >> nth=${i}`, 'Tab'); await p.waitForTimeout(150); }
  await p.click('[data-tb="obs"]'); await p.waitForTimeout(400); await p.click('#obGen'); await p.waitForTimeout(800);
  await p.click('[data-tb="print"]'); await p.waitForTimeout(300);
  const out = {};
  for (const k of ['handover', 'obsRoster', 'obsPerson', 'schedStage', 'schedMatrix']) {
    const html = await p.evaluate(k2 => new Promise(res => { const old = APP.printDoc; APP.printDoc = (t, s, h) => { APP.printDoc = old; res({ s, n: h.length, tables: (h.match(/<table/g) || []).length, sample: h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 160) }); }; document.querySelector(`[data-r="${k2}"]`).click(); }), k);
    out[k] = html;
  }
  console.log(JSON.stringify(out, null, 1), 'errors', errs); await b.close();
})();
