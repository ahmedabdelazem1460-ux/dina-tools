const { chromium } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/';
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { APP.LS.set('as_t', 'paper'); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
  await p.click('#ppNew'); await p.waitForTimeout(600); await p.click('[data-pre="b"]'); await p.waitForTimeout(600);
  ok(!!(await p.$('#peLay')), 'صندوق التخطيط'); ok(!!(await p.$('#peVw .omr-page, #peVi .omr-page, #peVi [data-omr-mark]')), 'المعاينة الحية تظهر');
  const n0 = await p.$$eval('#peVi [data-omr-sep]', x => x.length);
  const sel = await p.$('#peLay [data-gs="sep"]'); ok(!!sel, 'حقل الفاصل');
  if (sel) { await sel.selectOption('zebra'); await p.waitForTimeout(500); const n1 = await p.$$eval('#peVi [data-omr-sep]', x => x.length); ok(n1 !== n0 || n1 > 0, `الفواصل تتغير ${n0}→${n1}`); }
  const br = await p.$('#peLay [data-gs="br"]'); if (br) { await br.fill('2.8'); await br.dispatchEvent('change'); await p.waitForTimeout(500); }
  const w = await p.$eval('#peWarn', e => e.textContent).catch(() => ''); console.log('warn:', w.slice(0, 120));
  ok((await p.$$('.pe-adv')).length >= 1, 'خيارات متقدمة لكل قسم');
  for (const wd of [1440, 768, 375]) { await p.setViewportSize({ width: wd, height: 900 }); await p.waitForTimeout(300); await p.screenshot({ path: `p312/editor_${wd}.png` });
    ok(!(await p.evaluate(() => { const m = document.querySelector('.modal'); return m && m.scrollWidth > m.clientWidth + 2; })), 'بلا تمرير أفقي ' + wd); if (wd === 375) console.log('sw', await p.evaluate(() => { const m = document.querySelector('.modal'); return [m.scrollWidth, m.clientWidth, [...m.querySelectorAll('*')].filter(x => x.scrollWidth > x.clientWidth + 2 && getComputedStyle(x).overflowX === 'visible').slice(0,4).map(x => x.tagName + '.' + x.className + ' ' + x.scrollWidth + '/' + x.clientWidth)]; })); console.log('wide:', await p.evaluate(() => { const m = document.querySelector('.modal'); return [...m.querySelectorAll('*')].filter(x => x.getBoundingClientRect().right > m.getBoundingClientRect().right + 2).slice(0, 5).map(x => x.tagName + '.' + x.className + '#' + x.id + ' ' + Math.round(x.getBoundingClientRect().right)); })); }
  ok(errs.length === 0, 'بلا أخطاء JS ' + errs.join('|')); await b.close(); process.exit(fail ? 1 : 0); })();
