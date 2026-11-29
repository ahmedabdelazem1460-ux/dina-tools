// اختيار تكويني لكل صف + إنشاء الجدول + ترتيب الصفوف + تحرير التقرير — node t253.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { const S = APP.S, sec = S.sections.find(z => z.id === S.sectionId) || S.section; sec.bell = { schedules: [{ id: 's1', name: 'أساسي', start: '07:00', dur: 45, np: 7, pass: 5, breaks: [] }], def: 's1' }; APP.LS.set('lj_open', ''); location.hash = '#/lijan'; }); await p.waitForTimeout(1200);
  await p.click('#ljNew'); await p.waitForTimeout(500); await p.click('#ljAll'); await p.waitForTimeout(400);
  await p.click('[data-tb="rooms"]'); await p.click('#ljBulk'); await p.fill('#bN', '3'); await p.fill('#bC', '15'); await p.click('#bGo'); await p.waitForTimeout(300);
  await p.click('#ljAq'); await p.click('[data-tb="seat"]'); await p.selectOption('#sN', 'grade'); await p.selectOption('#sDir', 'rev'); const go = await p.$('[data-go]'); await go.selectOption('alpha');
  await p.click('#sGo'); await p.waitForTimeout(600); console.log('labels', await p.$$eval('#sB tr b', L => L.slice(0, 4).map(x => x.textContent)));
  await p.click('[data-tb="sched"]'); await p.waitForTimeout(300); await p.click('.ex-fm summary');
  const g0 = await p.$eval('#fmScope option:nth-child(2)', o => o.value); await p.selectOption('#fmScope', g0); await p.click('[data-fm] >> nth=0'); await p.waitForTimeout(200);
  console.log('fmg', await p.evaluate(() => JSON.stringify(Object.keys(Object.values(APP.S)[0] ? {} : {}))), await p.$eval('[data-fm] >> nth=0', x => x.checked));
  await p.click('#gen'); await p.fill('#gD', '2026-12-20'); await p.click('#gGo'); await p.waitForTimeout(400);
  console.log('rows', await p.$$eval('[data-sub]', L => L.length), 'from', await p.$eval('[data-k="from"]', x => x.value));
  await p.click('[data-tb="print"]'); await p.waitForTimeout(300); await p.click('[data-r="schedStage"]'); await p.waitForTimeout(500);
  console.log('editor', !!(await p.$('#edBox')));
  console.log('rowsBefore', await p.$$eval('#edBox tr', L => L.length)); await p.check('#edDel'); await p.click('#edBox tr >> nth=2'); console.log('rowsAfter', await p.$$eval('#edBox tr', L => L.length));
  console.log('errs', errs); await b.close();
})();
