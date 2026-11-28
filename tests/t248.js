// ثيم «كراسة دينا» في استوديو التقارير — node t248.js
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const errs = []; let ok = true; const chk = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) ok = false; };
  const p = await (await b.newContext({ viewport: { width: 1440, height: 1000 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2000);
  await p.evaluate(() => APP.printDoc('تقرير تجريبي', 'الفصل الأول', '<h3>مؤشرات</h3><div class="k"><b>٨٥٪</b>الحضور</div><h3>جدول</h3><table><thead><tr><th>الاسم</th><th>الدرجة</th></tr></thead><tbody><tr><td>أحمد</td><td>90</td></tr><tr><td>سارة</td><td>95</td></tr></tbody></table>'));
  await p.waitForTimeout(1500);
  chk(await p.locator('[data-th="booklet"]').count() === 1, 'خيار «كراسة دينا» ظاهر في النمط');
  await p.click('[data-th="booklet"]'); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => { const f = document.querySelector('iframe'); const d = f && f.contentDocument; const h = d && d.querySelector('.hero'); return { hero: !!h, bg: h && getComputedStyle(h, ':before').backgroundImage.slice(0, 20), th: d && getComputedStyle(d.querySelector('th')).backgroundColor }; });
  chk(r.hero && /url/.test(r.bg) && /rgb\(8, 43, 90\)/.test(r.th), 'الثيم مطبّق ' + JSON.stringify(r));
  await p.screenshot({ path: 'p0/t248-studio.png' });
  chk(!errs.length, 'بلا أخطاء JS ' + errs.slice(0, 3).join(' | '));
  await b.close(); process.exit(ok ? 0 : 1);
})();
