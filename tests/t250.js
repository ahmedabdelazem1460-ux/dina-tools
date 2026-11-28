// حماية محتوى اختبار الطالب: منع النسخ/القائمة/الاختصارات + مغادرة الصفحة (تنبيه/تسليم تلقائي) — node t250.js
const { chromium } = require('playwright');
const Q = { title: 'واجب الكسور العشرية', kind: 'homework', state: 'open', subject: 'الرياضيات', school: 'مدارس دينا العالمية', teacher: 'أ. خالد الشهري', settings: { attempts: 2, show: 'after_submit', time: 15, shuffle: false, labels: 'auto' }, classes: [{ id: 'c1', name: 'رابع ابتدائي أ' }],
  questions: [{ id: 'q1', type: 'mcq', body: 'ناتج ٣ × ٤ يساوي', points: 1, options: ['٧', '١٢', '١٤', '١٦'] }, { id: 'q2', type: 'tf', body: 'الشمس نجم.', points: 1, options: [] }, { id: 'q3', type: 'blank', body: 'عاصمة المملكة هي ......', points: 1, blanks: 1, options: [] }, { id: 'q4', type: 'match', body: 'صل كل دولة بعاصمتها', points: 2, left: ['السعودية', 'مصر'], right: ['القاهرة', 'الرياض'], options: [] }, { id: 'q5', type: 'order', body: 'رتّب المراحل', points: 2, items: ['نبتة', 'بذرة', 'زهرة'], options: [] }] };
(async () => { const b = await chromium.launch(); const errs = []; let ok = true; const chk = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) ok = false; };
  async function open(protect) {
    const p = await (await b.newContext({ viewport: { width: 1000, height: 800 } })).newPage(); p.on('pageerror', e => errs.push(e.message)); p.dialogs = [];
    p.on('dialog', d => { p.dialogs.push(d.message()); d.dismiss(); });
    await p.route('**/rpc/quiz_public', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ...Q, settings: { ...Q.settings, time: 0, protect } }) }));
    await p.route('**/rpc/quiz_submit', r => { p.submitted = (p.submitted || 0) + 1; r.fulfill({ contentType: 'application/json', body: JSON.stringify({ score: 1, max: 7, attempt: 1, review: [] }) }); });
    await p.goto('http://localhost:8766/student.html?q=abc'); await p.waitForTimeout(800);
    await p.fill('#nm', 'محمد أحمد العتيبي'); await p.click('#go'); await p.waitForTimeout(600); return p; }
  const leave = async p => { await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'hidden', { value: false, configurable: true }); }); await p.waitForTimeout(1000); };
  // بلا حماية: لا منع
  let p = await open(null);
  chk(await p.evaluate(() => { const e = new Event('contextmenu', { cancelable: true }); document.querySelector('.q.slide.cur').dispatchEvent(Object.assign(e, {})); return !e.defaultPrevented; }), 'بلا حماية: القائمة تعمل');
  await p.close();
  // نسخ + مغادرة بتسليم تلقائي بعد ٢
  p = await open({ copy: true, leave: 'submit', max: 2 });
  const r = await p.evaluate(() => { const o = {}; ['contextmenu', 'copy', 'selectstart'].forEach(n => { const e = new Event(n, { cancelable: true, bubbles: true }); document.querySelector('.q.slide.cur').dispatchEvent(e); o[n] = e.defaultPrevented; }); const k = new KeyboardEvent('keydown', { key: 'c', ctrlKey: true, cancelable: true, bubbles: true }); document.body.dispatchEvent(k); o.ctrlC = k.defaultPrevented; o.sel = getComputedStyle(document.querySelector('.q.slide.cur')).userSelect; return o; });
  chk(r.contextmenu && r.copy && r.selectstart && r.ctrlC && r.sel === 'none', 'تمنع النقر الأيمن والنسخ والتحديد والاختصار ' + JSON.stringify(r));
  await leave(p); chk(p.dialogs.length === 1 && !p.submitted, 'المغادرة الأولى: تنبيه فقط');
  await leave(p); await p.waitForTimeout(800); chk(p.submitted === 1, 'المغادرة الثانية: تسليم تلقائي (' + p.dialogs.length + ' تنبيهات)');
  await p.close();
  // تنبيه فقط
  p = await open({ copy: false, leave: 'warn', max: 1 }); await leave(p); await leave(p);
  chk(p.dialogs.length >= 1 && !p.submitted, 'وضع التنبيه لا يُسلّم أبداً');
  chk(!errs.length, 'بلا أخطاء JS ' + errs.slice(0, 3).join(' | '));
  await b.close(); process.exit(ok ? 0 : 1);
})();
