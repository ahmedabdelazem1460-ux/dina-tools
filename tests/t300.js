// تبويب «طباعة الأوراق» لاختبار فيه أسئلة مقالية + العلامات الأربع السوداء — node t300.js
const { chromium } = require('playwright'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  const made = await p.evaluate(async () => { const S = APP.S, cls = (S.classes || [])[0]; if (!cls) return 'no-class';
    const spec = { lang: 'ar', parts: [{ type: 'mcq', count: 40, options: 4, perCol: 10 }, { type: 'tf', count: 10, options: 2, join: true }, { type: 'match', count: 10, options: 10 }, { type: 'essay', count: 7, max: 5 }] }, n = 67;
    const qs = DinaOMR.expand(spec).qs;
    await APP.api.ins('paper_exams', { school_id: S.school.id, section_id: S.sectionId, teacher_id: S.me.id, title: 'اختبار اختباري', subject_id: (S.subjects || [])[0] && S.subjects[0].id, kind: 'final', n_questions: n, n_options: 4, spec, class_ids: [cls.id], models: [{ name: 'A', answers: Array.from({ length: n }, () => -1) }], weights: qs.map(q => q.teacher ? q.max : 1), skills: Array.from({ length: n }, () => null) });
    return 'ok'; });
  console.log('seed:', made);
  await p.evaluate(() => { APP.LS.set('as_t', 'paper'); location.hash = '#/assess'; }); await p.waitForTimeout(1800);
  await p.screenshot({ path: 'p0/t300_list.png' });
  const card = await p.$('text=اختبار اختباري'); if (!card) { console.log('لا بطاقة'); await b.close(); process.exit(1); }
  await card.click(); await p.waitForTimeout(1200);
  await p.click('#peTabs [data-t="sheets"]'); await p.waitForTimeout(1500);
  const txt = await p.innerText('#peB'); await p.screenshot({ path: 'p0/t300_sheets.png' });
  ok(!/تعذّر التحميل|Cannot read/.test(txt), 'تبويب طباعة الأوراق يُحمَّل بلا خطأ: ' + txt.slice(0, 80).replace(/\n/g, ' '));
  ok(!!(await p.$('#shGo')), 'زر طباعة الأوراق ظاهر');
  // كل تبويبات الاختبار المقالي المختلط تعمل
  for (const t of ['key', 'grade', 'results', 'items', 'skills', 'report', 'share', 'sheets']) { await p.click(`#peTabs [data-t="${t}"]`); await p.waitForTimeout(900); const x = await p.innerText('#peB'); ok(!/تعذّر التحميل|Cannot read/.test(x), 'تبويب ' + t + ' بلا خطأ'); }
  // الطباعة فعلياً: نلتقط HTML الإطار ونتحقق من وجود العلامات الأربع
  await p.evaluate(() => { window.__pr = null; const orig = HTMLIFrameElement.prototype; });
  const frame = await p.evaluate(() => new Promise(res => { const mo = new MutationObserver(() => { const f = document.querySelector('iframe[style*="-9999px"]'); if (f && f.contentDocument && f.contentDocument.body && f.contentDocument.body.innerHTML.length > 500) { mo.disconnect(); res({ marks: f.contentDocument.querySelectorAll('[data-omr-mark]').length, pages: f.contentDocument.querySelectorAll('.omr-page').length, css: f.contentDocument.head.innerHTML.includes('print-color-adjust') }); } }); mo.observe(document.body, { childList: true, subtree: true }); window.print = () => {}; document.querySelector('#shOne').click(); setTimeout(() => res({ timeout: true }), 6000); }));
  console.log('frame:', JSON.stringify(frame)); ok(frame.marks === 4 && frame.pages === 1, 'الورقة المطبوعة فيها أربع علامات سوداء'); ok(frame.css, 'طباعة الألوان مفعّلة في إطار الطباعة');
  // العلامات: أربعة مربعات سوداء حقيقية (SVG/عناصر) في صفحة الورقة
  const mk = await p.evaluate(() => { const h = DinaOMR.sheetHTML({ spec: { lang: 'ar', parts: [{ type: 'mcq', count: 10, options: 4 }] }, title: 't', idx: 1, model: 0, modelName: 'A' }); const d = document.createElement('div'); d.innerHTML = h; return { n: d.querySelectorAll('[data-omr-mark]').length, css: DinaOMR.PAGE_CSS.includes('print-color-adjust') }; });
  ok(mk.n === 4, 'أربع علامات زوايا (data-omr-mark) = ' + mk.n); ok(mk.css, 'PAGE_CSS يفرض طباعة الألوان');
  ok(errs.length === 0, 'بلا أخطاء JS ' + errs.join('|'));
  await b.close(); process.exit(fail ? 1 : 0);
})();
