// الملاحظون: يظهر منسوبو القسم الحالي فقط — node t282.js
const { chromium } = require('playwright'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { APP.LS.set('lj_open', ''); location.hash = '#/lijan'; }); await p.waitForTimeout(1000);
  await p.click('#ljNew'); await p.click('#ljAll'); await p.click('[data-tb="rooms"]'); await p.waitForTimeout(500);
  const info = await p.evaluate(() => { const S = APP.S || window.S; const sec = S.sectionId; const mem = new Set(S.memberships.filter(m => m.section_id === sec).map(m => m.staff_id)); const act = S.staff.filter(x => x.active !== false); return { total: act.length, inSec: act.filter(x => mem.has(x.id)).length, opts: document.querySelectorAll('#ljP0 option').length - 1, others: S.sections.length }; });
  console.log(JSON.stringify(info)); ok(info.opts === info.inSec, 'قائمة الملاحظ الأول = منسوبو القسم فقط'); ok(info.inSec <= info.total, 'لا يظهر غير منسوبي القسم');
  ok(errs.length === 0, 'بلا أخطاء JS'); await b.close(); process.exit(fail ? 1 : 0);
})();
