// واجهة التحكم بخانة الاسم ومربع المصحح — node t322b.js
const { chromium } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/';
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { APP.LS.set('as_t', 'paper'); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
  await p.click('#ppNew'); await p.waitForTimeout(600); await p.click('[data-pre="b"]'); await p.waitForTimeout(600);
  const set = async (k, v) => { await p.fill(`#peXt [data-xk="${k}"]`, String(v)); await p.dispatchEvent(`#peXt [data-xk="${k}"]`, 'change'); await p.waitForTimeout(150); };
  const geo = () => p.evaluate(() => { const vi = document.querySelector('#peVi'), pr = vi.querySelector('.omr-page').getBoundingClientRect(), k = pr.width / 210; const xs = [...vi.querySelectorAll('[data-omr-x]')]; const hb = xs.find(e => /بخط اليد/.test(e.textContent)), gb = xs.find(e => /المصحح/.test(e.textContent)); return { hH: hb && hb.getBoundingClientRect().height / k, hW: hb && hb.firstElementChild.getBoundingClientRect().width / k, gH: gb && gb.getBoundingClientRect().height / k, q: vi.querySelector('svg, .omr-q, [data-q]') ? 1 : 0 }; });
  const g0 = await geo(); ok(g0.hH > 5 && g0.gH > 14, 'افتراضي: ' + JSON.stringify(g0));
  await set('hW', 100); await set('hH', 12); await set('hFs', 10); await p.selectOption('#peXt [data-xk="hAl"]', 'center');
  const g1 = await geo(); ok(Math.abs(g1.hW - 100) < 1 && Math.abs(g1.hH - 12) < 0.6, 'تحكم الاسم: ' + JSON.stringify(g1));
  await set('gPt', 4); await set('gPb', 4); await set('gGp', 3); await set('gFs', 9); await p.selectOption('#peXt [data-xk="gAl"]', 'center');
  const g2 = await geo(); ok(g2.gH > g0.gH + 3, 'المربع كبر بالفراغات: ' + g2.gH.toFixed(1));
  const w = await p.$eval('#xtWarn', e => e.textContent); ok(/تتسع|المتبقي/.test(w), 'الرسالة: ' + w);
  // الحفظ والتحميل
  const sx = await p.evaluate(() => { const i = document.querySelector('#peXt [data-xk="gPt"]'); return i.value; }); ok(sx === '4', 'القيمة في الحقل');
  await set('hW', ''); const g3 = await geo(); ok(g3.hW > 120, 'مسح العرض يعيد الكامل: ' + g3.hW.toFixed(0));
  for (const wd of [1440, 768, 375]) { await p.setViewportSize({ width: wd, height: 900 }); await p.waitForTimeout(300); await p.locator('#peXt').scrollIntoViewIfNeeded(); await p.screenshot({ path: `p322/ui_${wd}.png` });
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)), 'بلا تمرير أفقي ' + wd); }
  ok(errs.length === 0, 'بلا أخطاء JS ' + errs.join('|')); await b.close(); process.exit(fail ? 1 : 0); })();
