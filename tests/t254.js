// إنشاء اختبار ورقي من يوم الجدول — node t254.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { APP.LS.set('lj_open', ''); location.hash = '#/lijan'; }); await p.waitForTimeout(1000);
  await p.click('#ljNew'); await p.click('#ljAll'); await p.waitForTimeout(300); await p.click('[data-tb="sched"]'); await p.click('#hAdd');
  const sid = await p.evaluate(() => APP.S.subjects[0].id); await p.selectOption('[data-sub]', sid); await p.waitForTimeout(200);
  await p.click('[data-mk]'); await p.waitForTimeout(800);
  console.log('paperSelected', await p.$eval('[data-paper]', s => s.value), 'errs', errs); await b.close();
})();
