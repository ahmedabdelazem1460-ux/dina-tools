// خطة صفوف مقاعد اللجنة — node t256.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { APP.LS.set('lj_open', ''); location.hash = '#/lijan'; }); await p.waitForTimeout(1000);
  await p.click('#ljNew'); await p.click('#ljAll'); await p.click('[data-tb="rooms"]'); await p.click('#ljBulk'); await p.fill('#bN', '3'); await p.fill('#bC', '20'); await p.click('#bGo'); await p.waitForTimeout(300);
  await p.click('#ljAq'); await p.click('[data-tb="seat"]'); await p.selectOption('#sN', 'grade'); await p.click('#sGo'); await p.waitForTimeout(600);
  await p.click('#sPlan'); await p.waitForTimeout(600);
  console.log('planEditor', !!(await p.$('.lj-plan')));
  await p.fill('#pR', '4'); await p.press('#pR', 'Tab'); await p.fill('#pC', '5'); await p.press('#pC', 'Tab'); await p.waitForTimeout(300);
  console.log('rowsInPlan', await p.$$eval('.lj-plan tbody tr', L => L.length));
  await p.click('#pgAuto'); await p.waitForTimeout(400);
  console.log('checked', await p.$$eval('[data-pg]:checked', L => L.length));
  await p.selectOption('[data-pd="0"]', 'far'); await p.selectOption('[data-pd="1"]', 'door'); await p.waitForTimeout(300);
  const t1 = await p.$$eval('#mRoom .lj-seat', L => L.map(g => [+g.dataset.k, (g.querySelector('text') || {}).textContent || '']).sort((a, b) => a[0] - b[0]).map(x => x[1]));
  console.log('labels', t1.length, t1.slice(0, 8));
  await p.click('#pgClr'); await p.waitForTimeout(300); console.log('afterClear', await p.$$eval('[data-pg]:checked', L => L.length));
  for (const w of [375, 768, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(250); await p.screenshot({ path: `p0/t256_${w}.png`, fullPage: true }); console.log('hs', w, await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)); }
  console.log('errs', errs); await b.close();
})();
