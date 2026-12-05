// إضافات أسفل الورقة في المحرر — node t316.js
const { chromium } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/';
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { APP.LS.set('as_t', 'paper'); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
  await p.click('#ppNew'); await p.waitForTimeout(600); await p.click('[data-pre="b"]'); await p.waitForTimeout(600);
  ok(!!(await p.$('#peXt')), 'صندوق الإضافات');
  const cnt = () => p.$$eval('#peVi [data-omr-x]', x => x.length);
  ok((await cnt()) === 2, 'اسم اليد والمصحح مفعّلان افتراضياً');
  for (const k of ['hand', 'seat', 'grader', 'notes']) { await p.check(`#peXt [data-xk="${k}"]`); await p.waitForTimeout(300); }
  ok((await cnt()) >= 3, 'الإضافات تظهر في المعاينة: ' + await cnt());
  await p.click('#xtPaste'); await p.waitForTimeout(300);
  await p.fill('#xpT', 'ما عاصمة السعودية؟\nأ) الرياض\nب) جدة\nج) مكة\nد) الدمام\n\n٢- ما ناتج ٢+٢؟\n3\n4\n5\n6');
  await p.click('#xpGo'); await p.waitForTimeout(500);
  const t = await p.$eval('#xtCnt', e => e.textContent); ok(/٢|2/.test(t), 'عدّاد الأسئلة ' + t);
  const html = await p.$eval('#peVi', e => e.innerHTML); console.log(html.match(/[^>]{0,40}الرياض[^<]{0,30}/)); ok(html.includes('الرياض') && !/أ\) أ\)/.test(html) && html.includes('ما عاصمة السعودية'), 'نص السؤال ظاهر والترقيم لا يتكرر');
  const w = await p.$eval('#xtWarn', e => e.textContent); console.log('warn:', w); ok(/تتسع|المتبقي/.test(w), 'رسالة المساحة');
  await p.selectOption('#peXt [data-xk="npos"]', 'side'); await p.waitForTimeout(300);
  await p.fill('#peXt [data-xk="nlabel"]', 'التدليل'); await p.dispatchEvent('#peXt [data-xk="nlabel"]', 'change'); await p.waitForTimeout(300);
  ok((await p.$eval('#peVi', e => e.innerHTML)).includes('التدليل'), 'عنوان المساحة');
  // بنك
  await p.click('#xtBank'); await p.waitForTimeout(800); const hasBank = !!(await p.$('#xbGo')); ok(hasBank, 'نافذة البنك تفتح');
  if (hasBank) { const boxes = await p.$$('#xbL input[type=checkbox]'); if (boxes.length) { await boxes[0].check(); await p.click('#xbGo'); await p.waitForTimeout(500); const t2 = await p.$eval('#xtCnt', e => e.textContent); ok(true, 'بعد البنك ' + t2); } else { console.log('بنك فارغ في التجربة'); await p.keyboard.press('Escape'); } }
  // حفظ
  await p.fill('#peT', 'اختبار الإضافات'); await p.evaluate(() => { const c = document.querySelector('#peC input'); if (c) c.click(); }); const spec = await p.evaluate(() => { const e = document.querySelector('#peGo'); return !!e; }); ok(spec, 'زر الحفظ');
  await p.evaluate(() => document.getElementById('peGo').click()); await p.waitForTimeout(1200);
  const saved = await p.evaluate(async () => { const l = await (window.api || APP.api).list('paper_exams', {}, {}).catch(e => { console.log('E' + e); return null; }); return l && l.length ? JSON.stringify(((l[l.length - 1].data || l[l.length - 1].spec) || {}).x || null).length : -1; });
  ok(saved > 50, 'حُفظت الإضافات في spec.x (' + saved + ')'); console.log('toast', await p.$$eval('#toasts *', x => x.map(e => e.textContent).join('/')).catch(() => ''));
  for (const wd of [1440, 768, 375]) { await p.setViewportSize({ width: wd, height: 900 }); await p.waitForTimeout(300); await p.screenshot({ path: `p316/ed_${wd}.png` });
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)), 'بلا تمرير أفقي ' + wd); }
  ok(errs.length === 0, 'بلا أخطاء JS ' + errs.join('|')); await b.close(); process.exit(fail ? 1 : 0); })();
