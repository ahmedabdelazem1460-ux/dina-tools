// نموذج الإجابة: حذف/إلغاء سؤال مع بقاء الورقة، تنبيه الدرجة صفر وضبطها، درجة افتراضية عند إدخال الإجابة
const { chromium } = require('playwright'); const path = require('path'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/', OUT = path.join(__dirname, 'p331');
(async () => { const b = await chromium.launch(); const errs = [];
  for (const [w, h] of [[1440, 900], [768, 1000], [375, 800]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', e => errs.push(w + ':' + e.message));
    await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
    await p.evaluate(() => { APP.LS.set('as_t', 'paper'); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
    await p.click('#ppNew'); await p.waitForTimeout(600); await p.fill('#peT', 'حذف وإلغاء'); const c0 = await p.$('#peC input'); if (c0) await c0.check(); await p.click('#peGo'); await p.waitForTimeout(1500);
    const vq = async (q, v) => { await p.click(`[data-qm="${q}"]`); await p.waitForTimeout(250); await p.check(`[name="qmV"][value="${v}"]`); await p.click('#qmGo'); await p.waitForTimeout(450); };
    const T = sel => p.$eval(sel, e => e.innerText.replace(/\s+/g, ' '));
    // درجات صفر موروثة + 6 إجابات
    await p.evaluate(() => { const e = APP.S._pe || null; });
    for (let q = 0; q < 6; q++) await p.click(`.pk-o[data-q="${q}"][data-k="1"]`);
    ok(/معتمد: ٦/.test(await T('#kAp')), w + ': ٦ معتمدة — ' + (await T('#kAp')).slice(0, 90));
    ok((await p.$eval('[data-w="0"]', e => +e.value)) > 0, w + ': درجة السؤال تصبح افتراضية (>0) عند إدخال إجابته');
    // صفّر ثلاثة أسئلة ثم اضبطها من التنبيه
    for (const q of [0, 1, 2]) { await p.fill(`[data-w="${q}"]`, '0'); await p.dispatchEvent(`[data-w="${q}"]`, 'change'); }
    ok(/معتمد بدرجة صفر: ٣/.test(await T('#kAp')), w + ': تنبيه ٣ أسئلة بدرجة صفر');
    await p.click('#kZ'); await p.waitForTimeout(300); await p.fill('#zV', '2'); await p.click('#zGo'); await p.waitForTimeout(400);
    ok(!/بدرجة صفر/.test(await T('#kAp')) && (await p.$eval('[data-w="1"]', e => +e.value)) === 2, w + ': زر ضبط الدرجة يعالجها');
    // حذف سؤال
    const before = await T('#kAp'); await vq(3, 'skip');
    ok(/محذوف من التصحيح: ١/.test(await T('#kAp')) && /معتمد: ٥/.test(await T('#kAp')), w + ': حذف سؤال → معتمد ٥ ومحذوف ١ — ' + (await T('#kAp')).slice(0, 120));
    ok(!!(await p.$('.pk-row.pk-d[data-r="3"] .pk-tag')), w + ': السؤال المحذوف يظهر مميزاً مع علامة الحذف');
    await vq(4, 'full');
    ok(/ملغى \(درجته كاملة للجميع\): ١/.test(await T('#kAp')), w + ': إلغاء سؤال (درجة كاملة) ظاهر في اللوحة');
    await p.waitForTimeout(1500);
    const ex = await p.evaluate(async () => { const e = (await (window.api || APP.api).list('paper_exams', { school_id: APP.S.school.id }))[0]; return e.voids; });
    ok(ex && ex[3] === 'skip' && ex[4] === 'full', w + ': الحفظ التلقائي خزّن الحذف والإلغاء ' + JSON.stringify(ex));
    await vq(3, ''); ok(!/محذوف من التصحيح/.test(await T('#kAp')), w + ': الاستعادة تعيد السؤال');
    await p.click('#kUn'); await p.waitForTimeout(400); ok(/محذوف من التصحيح: ١/.test(await T('#kAp')), w + ': التراجع عن الاستعادة يعيد الحذف');
    await p.screenshot({ path: OUT + `/key-${w}.png` });
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(ov <= 2, w + ': بلا تمرير أفقي (' + ov + ')');
    await p.close(); }
  ok(!errs.length, 'لا أخطاء صفحة ' + errs.join('|').slice(0, 300)); await b.close(); console.log(fail ? 'FAILED ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0); })();
