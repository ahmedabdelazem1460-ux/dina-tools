// استيراد أسئلة من PDF/صورة/نص إلى ورقة التظليل — node t317.js
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/';
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
(async () => { const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const doc = '<html dir="rtl" lang="ar"><body style="font:34px Tahoma;padding:30px"><h2>اختبار الرياضيات</h2><p>١) ما ناتج ٣ × ٤ ؟</p><p>أ) ٧</p><p>ب) ١٢</p><p>ج) ١٤</p><p>د) ١٥</p><br><p>٢) عاصمة المملكة العربية السعودية هي:</p><p>أ) جدة</p><p>ب) الرياض</p><p>ج) مكة</p><p>د) الدمام</p><br><p>٣) الشمس هي نجم</p><p>أ) صحيح</p><p>ب) خطأ</p></body></html>';
  const q = await (await b.newContext({ viewport: { width: 1000, height: 900 }, deviceScaleFactor: 2 })).newPage(); await q.setContent(doc); await q.pdf({ path: 'p317/q.pdf', format: 'A4' }); await q.screenshot({ path: 'p317/q.png', fullPage: true }); await q.close();
  await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { APP.LS.set('as_t', 'paper'); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
  await p.click('#ppNew'); await p.waitForTimeout(600); await p.click('[data-pre="b"]'); await p.waitForTimeout(600);
  await p.check('#peXt [data-xk="grader"]');
  for (const f of ['q.pdf', 'q.png']) {
    await p.setInputFiles('#xtFile', 'p317/' + f);
    await p.waitForSelector('#xfGo, #xfL .empty, #xfL .box', { timeout: 120000 }).catch(() => { }); await p.waitForTimeout(500);
    const n = await p.$$eval('#xfL textarea[data-b]', x => x.map(e => e.value)); console.log(f, 'extracted', n.length, JSON.stringify(n).slice(0, 200));
    ok(n.length >= 2, f + ': استُخرجت أسئلة (' + n.length + ')');
    await p.screenshot({ path: `p317/${f}.png` });
    if (n.length) { await p.evaluate(() => document.getElementById('xfGo').click()); await p.waitForTimeout(600);
      ok((await p.$eval('#xtCnt', e => e.textContent)).length > 3, f + ': أُضيفت للورقة ' + await p.$eval('#xtCnt', e => e.textContent));
      ok((await p.$$('#peVi [data-omr-x]')).length >= 1, f + ': تظهر في المعاينة'); await p.click('#xtClr'); }
    else { await p.keyboard.press('Escape'); }
  }
  ok(errs.length === 0, 'بلا أخطاء JS ' + errs.join('|')); await b.close(); process.exit(fail ? 1 : 0); })();
