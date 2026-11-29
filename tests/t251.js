// إلغاء سؤال وسجل الدرجات (مفتاح examvoid) في «الاختبارات الورقية» — node t251.js
// سؤال خاطئ لطالب: الدرجة n-1 ← إلغاؤه «درجة كاملة» = n ← «يُستبعد» = n-1 من n-1 ← إعادة الاحتساب تُسجَّل في paper_score_log
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const R = {}; const ok = (k, v) => { R[k] = v; };
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  const ex = await p.evaluate(async () => { const A = APP, S = A.S, cls = S.classes.filter(c => c.active).slice(0, 1).map(c => c.id);
    const spec = { lang: 'ar', parts: [{ type: 'mcq', count: 5, options: 4 }] }, qs = DinaOMR.expand(spec).qs, n = qs.length;
    const key = qs.map((Q, q) => (q * 3 + 1) % Q.n);
    const e = (await A.api.ins('paper_exams', { title: 'اختبار إلغاء سؤال', subject_id: S.subjects[0].id, kind: 'periodic', exam_date: null, n_questions: n, n_options: 4, spec, class_ids: cls, models: [{ name: 'A', answers: key }], weights: qs.map(() => 1), skills: qs.map(() => ''), voids: {} }))[0] || null;
    return { id: e && e.id, n, key, ok: !!e, flag: A.tfeat('examvoid') };
  });
  ok('examCreated', ex.ok); ok('flagVisibleToOwner', ex.flag);
  if (!ex.ok) { console.log(JSON.stringify(R, null, 1)); await b.close(); return; }
  await p.evaluate(async ex => { const wrong = ex.key.slice(); wrong[0] = (wrong[0] + 1) % 4;
    await APP.api.ins('paper_results', [{ exam_id: ex.id, skey: 's1', student_name: 'طالب ١', model: 0, answers: wrong, score: ex.n - 1, max_score: ex.n, absent: false }]); }, ex);
  await p.evaluate(() => { APP.LS.set('as_t', 'paper'); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
  await p.click('text=اختبار إلغاء سؤال'); await p.waitForTimeout(1200);
  ok('tabs', await p.$$eval('#peTabs button', L => L.map(x => x.textContent.trim())));
  ok('voidSelects', (await p.$$('.pk-v')).length);
  const read = () => p.evaluate(async id => { const r = (await APP.api.list('paper_results', { exam_id: id }))[0]; const lg = await APP.api.list('paper_score_log', { exam_id: id }); return { s: +r.score, mx: +r.max_score, log: lg.length, last: lg.length ? lg[0].reason : '' }; }, ex.id);
  ok('before', await read());
  await p.selectOption('.pk-v[data-v="0"]', 'full'); await p.waitForTimeout(1800);
  ok('afterFull', await read());
  await p.selectOption('.pk-v[data-v="0"]', 'skip'); await p.waitForTimeout(1800);
  ok('afterSkip', await read());
  await p.selectOption('.pk-v[data-v="0"]', ''); await p.waitForTimeout(1800);
  ok('afterRestore', await read());
  await p.click('#peTabs [data-t="log"]'); await p.waitForTimeout(900);
  ok('logRows', await p.$$eval('.tbl tbody tr', L => L.length));
  for (const w of [375, 768, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(300); ok('hscroll' + w, await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)); await p.screenshot({ path: `p0/t251_log_${w}.png` }); }
  ok('errors', errs);
  console.log(JSON.stringify(R, null, 1)); await b.close(); })();
