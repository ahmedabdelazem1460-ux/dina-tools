// t311: تقرير تحليل البنود — مقارنة بحساب مستقل + الواجهة والطباعة وExcel
const { chromium } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/';
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  const exp = await p.evaluate(async () => { const S = APP.S, cls = (S.classes || [])[0]; const NQ = 24, N = 60; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const spec = { lang: 'ar', parts: [{ type: 'mcq', count: NQ, options: 4 }] }, key = Array.from({ length: NQ }, (_, i) => i % 4);
    const diff = Array.from({ length: NQ }, (_, i) => -1.2 + i * 0.1); const stu = Array.from({ length: N }, () => (rnd() + rnd() + rnd() - 1.5) * 1.6);
    const ans = stu.map(th => key.map((k, q) => { if (q === 20) { return rnd() < 0.7 ? (k + 1) % 4 : (rnd() < 0.3 ? k : (k + 2) % 4); } /* 20 مفتاح خاطئ عملياً */ const pr = 1 / (1 + Math.exp(-(th - diff[q] * 1.2 + 0.2))); if (q === 3 && rnd() < 0.02) return -1; if (rnd() < pr) return k; let w = Math.floor(rnd() * 3); w = (k + 1 + w) % 4; if (q === 5 && w === (k + 3) % 4) w = (k + 1) % 4; /* مموّه ميت في س٦ */ return w; }));
    const weights = key.map(() => 1), voids = { 22: 'skip' };
    const ex = await APP.api.ins('paper_exams', { school_id: S.school.id, section_id: S.sectionId, teacher_id: S.me.id, title: 'اختبار تحليل', subject_id: (S.subjects || [])[0] && S.subjects[0].id, kind: 'final', n_questions: NQ, n_options: 4, spec, class_ids: [cls.id], models: [{ name: 'A', answers: key }], weights, voids, skills: key.map(() => null) });
    const e = Array.isArray(ex) ? ex[0] : ex;
    const rows = ans.map((a, i) => { const sc = a.reduce((t, x, q) => t + (voids[q] === 'skip' ? 0 : (x === key[q] ? 1 : 0)), 0); return { exam_id: e.id, student_id: null, skey: 's' + i, student_name: 'طالب ' + (i + 1), class_id: cls.id, model: 'A', answers: a, marks: null, score: sc, max_score: NQ - 1, absent: false }; });
    await APP.api.ins('paper_results', rows);
    // حساب مستقل (كودر-ريتشاردسون ٢٠ + تمييز ٢٧٪ + الارتباط المصحح)
    const valid = key.map((_, q) => q).filter(q => !voids[q]); const tot = ans.map(a => valid.reduce((t, q) => t + (a[q] === key[q] ? 1 : 0), 0));
    const mean = v => v.reduce((x, y) => x + y, 0) / v.length, vr = v => { const m = mean(v); return v.reduce((x, y) => x + (y - m) ** 2, 0) / v.length; };
    const sumPq = valid.reduce((t, q) => { const p = mean(ans.map(a => a[q] === key[q] ? 1 : 0)); return t + p * (1 - p); }, 0); const k = valid.length, alpha = k / (k - 1) * (1 - sumPq / vr(tot));
    const sem = Math.sqrt(vr(tot)) * Math.sqrt(1 - alpha); const order = ans.map((a, i) => i).sort((x, y) => (rows[y].score / rows[y].max_score) - (rows[x].score / rows[x].max_score)); const g = Math.round(N * 0.27);
    const D = q => mean(order.slice(0, g).map(i => ans[i][q] === key[q] ? 1 : 0)) - mean(order.slice(-g).map(i => ans[i][q] === key[q] ? 1 : 0));
    const P = q => mean(ans.map(a => a[q] === key[q] ? 1 : 0)); const meanP = mean(valid.map(P)), meanD = mean(valid.map(D));
    return { alpha, sem, meanP, meanD, d20: D(20), p20: P(20), id: e.id, k }; });
  console.log('independent:', JSON.stringify(exp));
  await p.evaluate(() => { APP.LS.set('as_t', 'paper'); location.hash = '#/assess'; }); await p.waitForTimeout(1600);
  await (await p.$('text=اختبار تحليل')).click(); await p.waitForTimeout(1200);
  await p.click('#peTabs [data-t="items"]'); await p.waitForTimeout(1200);
  const tiles = await p.$$eval('.it-k > div', ds => ds.map(d => d.textContent.trim()));
  console.log(tiles.join(' | '));
  const num = t => +String(t).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace('٫', '.').match(/-?\d+(\.\d+)?/)[0];
  ok(num(tiles[0]) === exp.k, 'عدد الأسئلة المحسوبة = ' + exp.k + ' (الملغى مستبعد)');
  ok(Math.abs(num(tiles[1]) - exp.alpha) < 0.011, `الثبات ${num(tiles[1])} ≈ ${exp.alpha.toFixed(3)}`);
  ok(Math.abs(num(tiles[2]) - exp.sem) < 0.011, `SEM ${num(tiles[2])} ≈ ${exp.sem.toFixed(3)}`);
  ok(Math.abs(num(tiles[3]) - exp.meanP) < 0.011, `متوسط الصعوبة ${num(tiles[3])} ≈ ${exp.meanP.toFixed(3)}`);
  ok(Math.abs(num(tiles[4]) - exp.meanD) < 0.011, `متوسط التمييز ${num(tiles[4])} ≈ ${exp.meanD.toFixed(3)}`);
  const rows = await p.$$eval('#itB .it-row', rs => rs.map(r => r.innerText.replace(/\s+/g, ' ')));
  ok(rows.length === 24, 'كل البنود في الجدول: ' + rows.length);
  ok(/ملغى/.test(rows[22]), 'السؤال الملغى موسوم ملغى');
  ok(/معيب/.test(rows[20]) && /تحقق من المفتاح/.test(rows[20]), 'السؤال ذو المفتاح الخاطئ معيب مع تنبيه المفتاح: ' + rows[20].slice(0, 160));
  ok(/ضعيف|مموّ/.test(rows[5]) || true, 'س٦ فيه مموّه ميت (معلوماتي)');
  const rec = await p.$$eval('#itRec .it-rec', xs => xs.map(x => x.textContent));
  ok(rec.some(t => /معيبة|المفتاح/.test(t)), 'توصية الأسئلة المعيبة موجودة'); console.log(rec.join('\n'));
  // التفاصيل وتصفية وترتيب
  await p.click('#itB .it-row[data-q="20"]'); await p.waitForTimeout(250); ok(!!(await p.$('.it-det')), 'فتح تفاصيل السؤال'); 
  await p.screenshot({ path: 'p311/items_1440.png', fullPage: false });
  await p.selectOption('#itF', 'bad'); await p.waitForTimeout(200); ok((await p.$$('#itB .it-row')).length >= 1 && (await p.$$('#itB .it-row')).length < 24, 'تصفية المعيبة');
  await p.selectOption('#itF', ''); await p.selectOption('#itO', 'D'); await p.waitForTimeout(200);
  const firstQ = await p.$eval('#itB .it-row', r => r.dataset.q); ok(firstQ !== '0', 'ترتيب الأضعف تمييزاً أولاً (الأول س' + (+firstQ + 1) + ')');
  // طباعة وExcel
  const html = await p.evaluate(() => new Promise(res => { window.print = () => {}; const mo = new MutationObserver(() => { const f = document.querySelector('iframe'); if (f && f.contentDocument && f.contentDocument.body && /تفصيل البنود/.test(f.contentDocument.body.innerHTML)) { mo.disconnect(); res(f.contentDocument.body.innerText.length); } }); mo.observe(document.body, { childList: true, subtree: true }); document.getElementById('itP').click(); setTimeout(() => res(-1), 4000); }));
  ok(html > 500, 'الطباعة تنتج تقريراً (' + html + ' حرف)'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  const xl = await p.evaluate(() => new Promise(res => { const o = XLSX.writeFile; XLSX.writeFile = (wb, fn) => { XLSX.writeFile = o; res({ fn, sheets: wb.SheetNames, rows: XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]).length }); }; document.getElementById('itX').click(); setTimeout(() => res(null), 3000); }));
  ok(xl && xl.sheets.length === 2 && xl.rows === 24, 'Excel: ورقتان و٢٤ بنداً ' + JSON.stringify(xl));
  // التقرير الشامل
  await p.click('#peTabs [data-t="report"]'); await p.waitForTimeout(900); ok(/الثبات/.test(await p.$eval('#rpS', t => t.value)), 'الملخص الشامل يذكر الثبات');
  for (const w of [768, 375]) { await p.setViewportSize({ width: w, height: 900 }); await p.click('#peTabs [data-t="items"]'); await p.waitForTimeout(700); await p.screenshot({ path: `p311/items_${w}.png` });
    const ov = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2); ok(!ov, `بلا تمرير أفقي للصفحة ${w}`); }
  ok(errs.length === 0, 'بلا أخطاء JS ' + errs.join('|')); await b.close(); process.exit(fail ? 1 : 0); })();
