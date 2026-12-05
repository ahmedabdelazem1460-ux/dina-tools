// الإعدادات الافتراضية لإضافات الورقة (شخصي/مدرسة/إعادة) — node t320.js
const { chromium } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/';
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  const open = async () => { await p.evaluate(() => { APP.LS.set('as_t', 'paper'); location.hash = '#/assess'; }); await p.waitForTimeout(1200); await p.click('#ppNew'); await p.waitForTimeout(800); };
  const st = () => p.evaluate(() => ({ hand: document.querySelector('[data-xk=hand]').checked, seat: document.querySelector('[data-xk=seat]').checked, grader: document.querySelector('[data-xk=grader]').checked, notes: document.querySelector('[data-xk=notes]').checked, year: document.querySelector('[data-hk=year]').value, src: document.getElementById('xtDs').textContent }));
  await open(); let s = await st(); ok(s.hand && s.grader && !s.seat && s.src === 'المضمّن', 'الافتراضي المضمّن ' + JSON.stringify(s));
  await p.check('[data-xk=seat]'); await p.check('[data-xk=notes]'); await p.fill('[data-hk=year]', '١٤٤٨هـ'); await p.uncheck('[data-xk=grader]');
  await p.evaluate(() => document.getElementById('xtDefMe').click()); await p.waitForTimeout(500);
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); await p.evaluate(() => { const x = document.querySelector('.ovl .x'); x && x.click(); }); await p.waitForTimeout(300);
  await open(); s = await st(); ok(s.seat && s.notes && s.hand && !s.grader && s.year === '١٤٤٨هـ' && s.src === 'شخصي', 'الافتراضي الشخصي يُطبَّق ' + JSON.stringify(s));
  await p.evaluate(() => document.getElementById('xtDefRs').click()); await p.waitForTimeout(700);
  await p.evaluate(() => { const x = document.querySelector('.ovl .x'); x && x.click(); }); await p.waitForTimeout(300);
  await open(); s = await st(); ok(s.hand && s.grader && !s.seat && s.src === 'المضمّن', 'بعد الإعادة يعود المضمّن ' + JSON.stringify(s));
  // المدرسة (المالك)
  await p.check('[data-xk=seat]'); await p.evaluate(() => document.getElementById('xtDefSc').click()); await p.waitForTimeout(700);
  ok(await p.evaluate(() => !!(APP.S.school.settings || {}).paper_def), 'حُفظ في إعدادات المدرسة');
  await p.evaluate(() => { const x = document.querySelector('.ovl .x'); x && x.click(); }); await p.waitForTimeout(300);
  await open(); s = await st(); ok(s.seat && s.src === 'المدرسة', 'افتراضي المدرسة يُطبَّق ' + JSON.stringify(s));
  ok(errs.length === 0, 'بلا أخطاء JS ' + errs.join('|')); await b.close(); process.exit(fail ? 1 : 0); })();
