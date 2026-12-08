// نموذج الإجابة: حذف/إلغاء قسم كامل، صف واحد (الرقم+البدائل+الدرجة)، درجة خاصة مميزة، إظهار الخاصة فقط، تقييم خاص بإجابات مقبولة إضافية
const { chromium } = require('playwright'); const path = require('path'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/', OUT = path.join(__dirname, 'p372');
(async () => { const b = await chromium.launch(); const errs = [];
  for (const [w, h] of [[1440, 900], [768, 1000], [375, 800]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', e => errs.push(w + ':' + e.message));
    await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
    await p.evaluate(() => { APP.LS.set('pp_kw', '1'); APP.LS.set('as_t', 'paper'); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
    await p.click('#ppNew'); await p.waitForTimeout(600); await p.fill('#peT', 'أقسام وتقييم خاص'); const c0 = await p.$('#peC input'); if (c0) await c0.check(); await p.click('#peGo'); await p.waitForTimeout(1500);
    const T = sel => p.$eval(sel, e => e.innerText.replace(/\s+/g, ' '));
    for (let q = 0; q < 20; q++) await p.click(`.pk-o[data-q="${q}"][data-k="${q % 4}"]`);
    ok(/معتمد: ٢٠/.test(await T('#kAp')), w + ': ٢٠ معتمدة');
    // صف واحد: الرقم والبدائل والدرجة على نفس السطر
    const one = await p.$eval('.pk-row[data-r="0"]', r => { const n = r.querySelector('.pk-n').getBoundingClientRect(), o = r.querySelector('.pk-o').getBoundingClientRect(), wv = r.querySelector('.pk-w').getBoundingClientRect(), m = r.querySelector('.pk-more').getBoundingClientRect(); const c = x => x.top + x.height / 2; return [r.offsetWidth, n.top, o.top, wv.top, m.top, Math.max(Math.abs(c(n) - c(o)), Math.abs(c(o) - c(wv)), Math.abs(c(wv) - c(m)))]; });
    ok(one[5] < 8, w + ': الرقم والبدائل والدرجة وزر الخيارات في سطر واحد ' + JSON.stringify(one.map(Math.round)));
    // درجة القسم للكل ثم درجة خاصة لسؤال
    await p.fill('[data-pw="0"]', '2'); await p.click('[data-pwa="0"]'); await p.waitForTimeout(300);
    await p.fill('[data-w="5"]', '4'); await p.dispatchEvent('[data-w="5"]', 'change'); await p.waitForTimeout(200);
    await p.evaluate(() => { const x = document.querySelector('#kWa'); x.click(); }); await p.waitForTimeout(300);
    ok(!(await p.$('[data-w="0"]')) && !!(await p.$('[data-w="5"].sp')), w + ': «الخاصة فقط» تُخفي الدرجة العادية وتُظهر الخاصة مميزة');
    await p.evaluate(() => document.querySelector('#kWa').click()); await p.waitForTimeout(300);
    ok(!!(await p.$('[data-w="5"].sp')) && !(await p.$('[data-w="0"].sp')), w + ': عرض الكل: الخاصة بلون مميز فقط');
    // تقييم خاص: قبول إجابة إضافية للسؤال ٢ (المفتاح = 1 ونقبل 2)
    await p.click('[data-qm="1"]'); await p.waitForTimeout(250); await p.check('[data-qa="2"]'); await p.click('#qmGo'); await p.waitForTimeout(400);
    ok(!!(await p.$('.pk-o.alt[data-q="1"][data-k="2"]')) && !!(await p.$('.pk-o.on[data-q="1"][data-k="1"]')), w + ': الإجابة المقبولة الإضافية تظهر بجانب المفتاح');
    await p.waitForTimeout(1200);
    const sc = await p.evaluate(async () => { const e = (await APP.api.list('paper_exams', { school_id: APP.S.school.id })).find(x => x.title === 'أقسام وتقييم خاص'); const ans = e.models[0].answers.slice(); const a2 = ans.slice(); a2[1] = 2; const a3 = ans.slice(); a3[1] = 3; return { full: APP.peScore(e, 'A', ans), alt: APP.peScore(e, 'A', a2), wrong: APP.peScore(e, 'A', a3), alt0: e.models[0].alt }; });
    ok(sc.alt[0] === sc.full[0] && sc.wrong[0] === sc.full[0] - 2, w + ': الدرجة: الإجابة المقبولة تأخذ الدرجة كاملة والخطأ لا ' + JSON.stringify(sc));
    // حذف القسم كله ثم استعادته، ثم إلغاؤه (درجة كاملة)
    await p.click('[data-sv="skip"]'); await p.waitForTimeout(300); await p.click('[data-yes]'); await p.waitForTimeout(500);
    ok(/محذوف من التصحيح: ٢٠/.test(await T('#kAp')) && /القسم محذوف/.test(await T('.pk-sec')), w + ': حذف القسم كاملاً — ' + (await T('#kAp')).slice(0, 80));
    await p.click('[data-sv=""]'); await p.waitForTimeout(400);
    ok(/معتمد: ٢٠/.test(await T('#kAp')) && !/محذوف/.test(await T('#kAp')), w + ': استعادة القسم');
    await p.click('[data-sv="full"]'); await p.waitForTimeout(300); await p.click('[data-yes]'); await p.waitForTimeout(500);
    ok(/ملغى \(درجته كاملة للجميع\): ٢٠/.test(await T('#kAp')), w + ': إلغاء القسم بدرجة كاملة');
    await p.click('#kUn'); await p.waitForTimeout(400); ok(/معتمد: ٢٠/.test(await T('#kAp')), w + ': التراجع عن إلغاء القسم');
    await p.waitForTimeout(1200); await p.screenshot({ path: OUT + `/key-${w}.png` });
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(ov <= 2, w + ': بلا تمرير أفقي (' + ov + ')');
    await p.close(); }
  ok(!errs.length, 'لا أخطاء صفحة ' + errs.join('|').slice(0, 300)); await b.close(); console.log(fail ? 'FAILED ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0); })();
