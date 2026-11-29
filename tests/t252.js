// ترقيم لكل صف + جدول الاختبارات قابل للتعديل بعد الاعتماد — node t252.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { APP.LS.set('lj_open', ''); location.hash = '#/lijan'; }); await p.waitForTimeout(1200);
  await p.click('#ljNew'); await p.waitForTimeout(600); await p.click('#ljAll'); await p.waitForTimeout(500);
  await p.click('[data-tb="rooms"]'); await p.click('#ljBulk'); await p.fill('#bN', '3'); await p.fill('#bC', '15'); await p.click('#bGo'); await p.waitForTimeout(300);
  await p.click('#ljAq'); await p.click('[data-tb="seat"]'); await p.selectOption('#sN', 'grade'); await p.waitForTimeout(200);
  const gp = await p.$$('[data-gp]'); console.log('gradeInputs', gp.length);
  for (let i = 0; i < gp.length; i++) await gp[i].fill(String((i + 1) * 10)); await p.waitForTimeout(100);
  await p.click('#sGo'); await p.waitForTimeout(700);
  console.log('labels', await p.$$eval('#sB tr b', L => L.slice(0, 6).map(x => x.textContent)));
  await p.click('#ljApp'); await p.waitForTimeout(400); const ok = await p.$('.ovl .btn:not(.ghost)'); if (ok) { await ok.click(); await p.waitForTimeout(500); } console.log('approved', await p.$eval('.lj-st', x => x.textContent));
  await p.evaluate(() => { const S = APP.S, sec = S.sections.find(z => z.id === S.sectionId) || S.section; sec.bell = { schedules: [{ id: 's1', name: 'أساسي', start: '07:00', dur: 45, np: 7, pass: 5, breaks: [] }], def: 's1' }; }); await p.click('[data-tb="sched"]'); await p.waitForTimeout(300);
  await p.click('.ex-fm summary'); const fm = await p.$('[data-fm]'); console.log('fmDisabled', await fm.isDisabled()); await fm.click(); await p.click('#hAdd'); await p.fill('[data-k="d"]', '2026-12-20'); await p.press('[data-k="d"]', 'Tab'); await p.waitForTimeout(300); if (await p.$('[data-per]')) { await p.selectOption('[data-per]', '2'); console.log('from', await p.$eval('[data-k="from"]', x => x.value), await p.$eval('[data-k="to"]', x => x.value)); }
  await p.fill('[data-k="d"] >> nth=0', '2026-12-20').catch(()=>{}); console.log('per', await p.$$eval('[data-per]', L => L.length)); console.log('fmChecked', await p.$eval('[data-fm]', x => x.checked), 'errs', errs);
  await b.close();
})();
