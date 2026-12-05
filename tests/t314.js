const { chromium } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/';
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { APP.LS.set('as_t', 'paper'); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
  const nSub = await p.evaluate(() => APP.S.subjects.length); ok(nSub >= 3, 'مواد كافية للاختبار: ' + nSub);
  await p.click('#ppNew'); await p.waitForTimeout(600); await p.click('[data-pre="b"]'); await p.waitForTimeout(500);
  await p.selectOption('[data-gs="sep"]', 'group'); await p.waitForTimeout(300);
  await p.click('#tpSv'); await p.waitForTimeout(300); await p.fill('#tqN', 'قالب ٤٠ + صح/خطأ'); await p.click('#tqGo'); await p.waitForTimeout(700);
  const tp = await p.evaluate(() => (APP.S.school.settings || {}).paper_tpls || []); ok(tp.length === 1 && tp[0].spec.parts.length === 4 && tp[0].spec.sep === 'group' && !tp[0].spec.lang, 'القالب حُفظ للمدرسة بلا لغة: ' + JSON.stringify(tp[0] && Object.keys(tp[0].spec)));
  ok((await p.$$eval('#tpS option', o => o.length)) === 1, 'القالب في القائمة');
  // نسخ القالب لمادتين
  await p.click('#tpCp'); await p.waitForTimeout(300); const bx = await p.$$('#tcS input'); await bx[0].check(); await bx[1].check(); await p.click('#tcGo'); await p.waitForTimeout(700);
  ok((await p.$$eval('#tpS option', o => o.length)) === 3, 'نُسخ القالب لمادتين (٣ قوالب)');
  await p.click('.ovl .x'); await p.waitForTimeout(300);
  // تطبيق الإنجليزي في اختبار جديد
  await p.click('#ppNew'); await p.waitForTimeout(600);
  await p.selectOption('#tpS', { index: 0 }); await p.click('#tpEn'); await p.waitForTimeout(600);
  ok((await p.$eval('#peL', e => e.value)) === 'en', 'اللغة صارت English');
  ok((await p.$$('.pe-part')).length === 4, 'الأقسام الأربعة طُبّقت');
  ok((await p.$eval('[data-gs="sep"]', e => e.value)) === 'group', 'الفاصل من القالب');
  const vw = await p.$eval('#peVi', e => e.innerText); ok(/Name|Student|Class/i.test(vw) || /[A-D]/.test(vw), 'المعاينة بالإنجليزية');
  await p.click('#tpAr'); await p.waitForTimeout(500); ok((await p.$eval('#peL', e => e.value)) === 'ar', 'التبديل للعربي');
  await p.screenshot({ path: 'p312/tpl_1440.png' });
  await p.setViewportSize({ width: 375, height: 800 }); await p.waitForTimeout(300); await p.screenshot({ path: 'p312/tpl_375.png' });
  ok(!(await p.evaluate(() => { const m = document.querySelector('.modal'); return m.scrollWidth > m.clientWidth + 2; })), 'بلا تمرير أفقي 375');
  await p.setViewportSize({ width: 1440, height: 900 });
  // حفظ اختبار ثم نسخه من القائمة
  await p.fill('#peT', 'رياضيات ٤'); await p.evaluate(() => { document.querySelectorAll('#peC input').forEach((c, i) => { if (i === 0) c.checked = true; }); });
  await p.evaluate(() => document.getElementById('peGo').click()); await p.waitForTimeout(1200);
  console.log('exams:', await p.evaluate(async () => (await APP.api.list('paper_exams', { school_id: APP.S.school.id })).length)); const bk = await p.$('text=/كل الاختبارات|القائمة|رجوع/'); if (bk) { await bk.click(); await p.waitForTimeout(1200); }
  const before = await p.$$eval('#ppL tr[data-o]', r => r.length);
  if (before) { await p.click('#ppL [data-cp]'); await p.waitForTimeout(400); const bs = await p.$$('#cpS input'); await bs[0].check(); await p.check('#cpB'); await p.click('#cpGo'); await p.waitForTimeout(1200);
    const after = await p.$$eval('#ppL tr[data-o]', r => r.length); ok(after === before + 2, `نسخ الاختبار لمادة بالنسختين: ${before}→${after}`);
    const langs = await p.evaluate(async () => (await APP.api.list('paper_exams', { school_id: APP.S.school.id })).map(e => (e.spec || {}).lang + ':' + e.title)); console.log(langs.join(' | ')); }
  else ok(false, 'لم يُحفظ الاختبار الأول');
  ok(errs.length === 0, 'بلا أخطاء JS ' + errs.join('|')); await b.close(); process.exit(fail ? 1 : 0); })();
