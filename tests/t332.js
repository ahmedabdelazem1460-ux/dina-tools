// تفاوت درجات الأسئلة: درجة لكل قسم، أزرار سريعة (½ ١ ٢)، مدى من الأسئلة، درجة افتراضية لكل قسم
const { chromium } = require('playwright'); const path = require('path'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/';
(async () => { const b = await chromium.launch(); const errs = [];
  for (const [w, h] of [[1440, 900], [768, 1000], [375, 800]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', e => errs.push(w + ':' + e.message));
    await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
    await p.evaluate(() => { APP.LS.set('as_t', 'paper'); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
    await p.click('#ppNew'); await p.waitForTimeout(600); await p.fill('#peT', 'تفاوت الدرجات'); const c0 = await p.$('#peC input'); if (c0) await c0.check(); await p.click('#peGo'); await p.waitForTimeout(1500);
    const T = sel => p.$eval(sel, e => e.innerText.replace(/\s+/g, ' ')), W = q => p.$eval(`[data-w="${q}"]`, e => +e.value);
    for (let q = 0; q < 8; q++) await p.click(`.pk-o[data-q="${q}"][data-k="1"]`);
    await p.click('[data-pwq="0"][data-v="0.5"]'); await p.waitForTimeout(300);
    ok((await W(0)) === 0.5 && (await W(19)) === 0.5, w + ': زر ½ يضبط درجة كل أسئلة القسم'); ok(/مجموع الدرجات ٤/.test(await T('#kAp')), w + ': المجموع ٨ × ٠٫٥ = ٤ — ' + (await T('#kAp')).slice(0, 70));
    await p.fill('#kRa', '3'); await p.fill('#kRb', '5'); await p.fill('#kRm', '2'); await p.click('#kRg'); await p.waitForTimeout(300);
    ok((await W(1)) === 0.5 && (await W(2)) === 2 && (await W(4)) === 2 && (await W(5)) === 0.5, w + ': درجة لمدى (٣–٥) = ٢ والباقي ٠٫٥');
    ok(/مجموع الدرجات ٨٫٥|مجموع الدرجات ٨.٥|8\.5/.test(await T('#kAp')), w + ': مجموع متفاوت ٨٫٥ — ' + (await T('#kAp')).slice(0, 70));
    await p.click('.pk-o[data-q="9"][data-k="1"]'); ok((await W(9)) === 0.5, w + ': السؤال الجديد يأخذ درجة القسم الافتراضية');
    ok((await p.$eval('[data-pw="0"]', e => e.placeholder)) === 'متفاوتة' && (await p.$eval('[data-pw="0"]', e => e.value)) === '', w + ': حقل القسم يوضح أن الدرجات متفاوتة');
    await p.waitForTimeout(1500); const ws = await p.evaluate(async () => (await (window.api || APP.api).list('paper_exams', { school_id: APP.S.school.id }))[0].weights.slice(0, 6));
    ok(JSON.stringify(ws) === '[0.5,0.5,2,2,2,0.5]', w + ': حُفظت الدرجات المتفاوتة ' + JSON.stringify(ws));
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(ov <= 2, w + ': بلا تمرير أفقي (' + ov + ')'); await p.close(); }
  ok(!errs.length, 'لا أخطاء صفحة ' + errs.join('|').slice(0, 300)); await b.close(); console.log(fail ? 'FAILED ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0); })();
