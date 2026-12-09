// كشف الدرجات: إحصاءات أسفل الكشف (متوسط/وسيط…)، إحصائية الغياب، كشف كامل افتراضياً، Excel من المعاينة، إخفاء معدّ التقرير؛ وزر ✕ وتصغير لتنبيهات النداء
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/', OUT = path.join(__dirname, 'p373'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await chromium.launch(); const errs = [];
  for (const [w, h] of [[1440, 900], [768, 900], [375, 800]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, acceptDownloads: true })).newPage(); p.on('console', m => { if (m.type() === 'error') console.log('CE', m.text().slice(0, 160)); }); p.on('pageerror', e => errs.push(w + ':' + e.message));
    await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
    await p.evaluate(() => { APP.LS.set('as_t', 'paper'); APP.LS.set('pp_gs', ''); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
    await p.click('#ppNew'); await p.waitForTimeout(600); await p.fill('#peT', 'كشف كامل'); const c0 = await p.$('#peC input'); if (c0) await c0.check(); await p.click('#peGo'); await p.waitForTimeout(1500);
    for (let q = 0; q < 6; q++) await p.click(`.pk-o[data-q="${q}"][data-k="1"]`); await p.waitForTimeout(1600);
    const gen = await p.evaluate(async () => { if (!window.html2canvas) await new Promise(r => { const s = document.createElement('script'); s.src = 'vendor/html2canvas.min.js'; s.onload = r; document.head.appendChild(s); });
      const ex = (await (window.api || APP.api).list('paper_exams', { school_id: APP.S.school.id }))[0], spec = ex.spec, L = DinaOMR.layout(spec), host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-4000px;top:0'; document.body.appendChild(host); const out = [];
      for (let i = 0; i < 3; i++) { host.innerHTML = `<style>${DinaOMR.PAGE_CSS}</style>` + DinaOMR.sheetHTML({ spec, idx: i + 1, model: 0, modelName: 'A', name: '', cls: '', fill: L.qs.map((Q, q) => (q < 6 ? 1 : 0) % Q.n), title: 'ت', sub: '', noLogo: true });
        const cv = await html2canvas(host.querySelector('.omr-page'), { scale: 2, backgroundColor: '#fff' }), x = cv.getContext('2d'), mm = cv.width / 210;
        if (i === 2) { x.setTransform(1, 0, 0, 1, 0, 0); const [px, py] = L.pos(0, 2); x.fillStyle = '#111'; x.beginPath(); x.arc(px * mm, py * mm, L.R * mm * 0.8, 0, 7); x.fill(); } // تظليل متعدد في السؤال الأول
        out.push(cv.toDataURL('image/png')); }
      host.remove(); return out; });
    gen.forEach((d, i) => fs.writeFileSync(OUT + `/s${i}.png`, Buffer.from(d.split(',')[1], 'base64')));
    const cnt = () => p.evaluate(async () => { const l = await (window.api || APP.api).list('paper_results', {}); return { n: l.length, pre: l.filter(r => r.prelim).length }; });
    await p.click('#peTabs [data-t="grade"]'); await p.waitForTimeout(1200);
    ok((await p.$eval('#gsA', e => e.value)) === 'off', w + ': الافتراضي: المراجعة ثم اعتماد الكل');
    await p.setInputFiles('#gF', [OUT + '/s0.png', OUT + '/s1.png']); await p.waitForTimeout(8000);
    const bt = await p.$eval('.om-bt', e => e.innerText.replace(/\s+/g, ' ')); ok(/إجمالي الطلاب/.test(bt) && /ناقص/.test(bt) && /غائب/.test(bt) && /جاهزة/.test(bt), w + ': ملخص التصحيح: ' + bt.slice(0, 160));
    ok((await p.evaluate(async () => (await APP.api.list('paper_results', {})).length)) === 0, w + ': لا يُحفظ شيء قبل الاعتماد');
    ok((await p.$$('.om-card')).length === 2, w + ': الأوراق الجاهزة ظاهرة في القائمة');
    await p.click('[data-sf="miss"]'); await p.waitForTimeout(300); ok(!!(await p.$('#gMiss')), w + ': أسماء الناقصين تظهر بالنقر');
    await p.screenshot({ path: OUT + `/sum-${w}.png`, fullPage: true });
    await p.click('#gSave'); await p.waitForTimeout(2500);
    const res = await p.evaluate(async () => (await APP.api.list('paper_results', {})).length); ok(res >= 2, w + ': «اعتماد وتصحيح الكل» رصد الدرجات (' + res + ')');
    { const sd = await p.$('[data-k="res"]'); if (sd) await sd.click(); await p.waitForTimeout(800); } // نافذة «تم حفظ التصحيح» (t381)
    await p.click('#peTabs [data-t="results"]'); await p.waitForTimeout(1500);
    await p.click('#rRc'); await p.waitForTimeout(1500); const pv = () => p.$eval('#rpPv', e => e.innerText);
    let t = await pv(); ok(/المتوسط/.test(t) && /الوسيط/.test(t), w + ': المتوسط والوسيط أسفل الكشف');
    ok(/الحاضرون \d+ · الغائبون \d+/.test(t), w + ': إحصائية الحضور والغياب');
    ok(/لم يُرصد/.test(t) && /لم تُرصد أوراقهم/.test(t), w + ': الكشف كامل بكل طلاب الفصل افتراضياً');
    await p.evaluate(() => document.querySelectorAll('#rpOp details').forEach(d => d.open = true));
    await p.check('[data-ck="stats"][value="max"]'); await p.uncheck('[data-ck="stats"][value="med"]'); await p.waitForTimeout(700); t = await pv();
    ok(/الأعلى/.test(t) && !/الوسيط/.test(t), w + ': اختيار الإحصاءات مرن (إضافة/حذف)');
    await p.uncheck('#rpAs'); await p.waitForTimeout(600); ok(!/الغائبون \d/.test(await pv()), w + ': إخفاء إحصائية الغياب من الإعدادات');
    await p.uncheck('#rpTo'); await p.waitForTimeout(600); ok(!/الأعلى|المتوسط/.test(await pv()), w + ': إخفاء الإحصاءات كلها');
    await p.check('#rpTo'); await p.check('#rpAs'); await p.waitForTimeout(600);
    await p.screenshot({ path: OUT + `/rc-${w}.png` });
    await p.click('#rpPr'); await p.waitForTimeout(1500);
    const fr = () => p.frameLocator('#rsF'); ok(/أعدّه/.test(await fr().locator('.hero').innerText()), w + ': المعدّ ظاهر افتراضياً');
    await p.uncheck('[data-o="by"]'); await p.waitForTimeout(700); ok(!/أعدّه/.test(await fr().locator('.hero').innerText()), w + ': إخفاء معدّ التقرير');
    ok(/المتوسط/.test(await fr().locator('body').innerText()), w + ': الإحصاءات في الطباعة');
    await p.evaluate(() => { window.__dl = []; const o = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) window.__dl.push(this.download); return o.call(this); }; }); const [d] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }).catch(() => null), p.click('#rsXl')]); const dn = await p.evaluate(() => window.__dl.slice(-1)[0] || ''); ok(!!d && /\.xlsx$/.test(dn), w + ': Excel من نافذة الطباعة ' + dn);
    await p.screenshot({ path: OUT + `/studio-${w}.png` });
    await p.click('#rsX'); await p.evaluate(() => { localStorage.removeItem('dina-print-style'); });
    // تنبيهات النداء: ✕ وتصغير
    await p.evaluate(async () => { document.querySelectorAll('.modal-bg,.modal-back,.overlay').forEach(x => x.remove()); const s = APP.S.school; s.settings = Object.assign({}, s.settings, { pickup: { mode: 'all', lat: 21.5, lng: 39.1, cls: { on: true, teacher: true, alert: 'full' } } }); location.hash = '#/home';
      const st = await APP.api.list('students', {}); const D = APP.__pickDemo; [0, 1].forEach(i => D.calls.push({ id: 'z' + i, student_id: st[i].id, reason: 't', person: 'الأب', day: '2026-11-30', status: 'called', called_at: new Date().toISOString(), trail: [{ st: 'called', at: new Date().toISOString(), name: 'م' }], at: new Date().toISOString() })); });
    await p.waitForTimeout(400); await p.evaluate(() => APP.pickupAlertPoll()); await p.waitForTimeout(900);
    const n0 = await p.$$eval('#pcAlert .pa', x => x.length); ok(n0 === 2 && !!(await p.$('#pcAlert .px')), w + ': لكل تنبيه زر ✕ (' + n0 + ')');
    await p.screenshot({ path: OUT + `/alert-${w}.png` });
    await p.click('#pcAlert .pa .px'); await p.waitForTimeout(300); ok((await p.$$eval('#pcAlert .pa', x => x.length)) === 1, w + ': ✕ يغلق التنبيه');
    await p.evaluate(() => APP.pickupAlertPoll()); await p.waitForTimeout(700); ok((await p.$$eval('#pcAlert .pa', x => x.length)) === 1, w + ': المغلق لا يعود إلا بإعادة النداء');
    await p.click('#paAll'); await p.waitForTimeout(300); ok(!(await p.$('#pcAlert .pa')) && !!(await p.$('#paMini')), w + ': تصغير التنبيهات إلى شارة');
    await p.click('#paMini'); await p.waitForTimeout(300); ok(!!(await p.$('#pcAlert .pa')), w + ': الشارة تعيد عرضها');
    await p.evaluate(() => { const c = APP.__pickDemo.calls.find(x => x.id === 'z0'); if (c) c.recalls = 1; }); await p.evaluate(() => APP.pickupAlertPoll()); await p.waitForTimeout(700);
    ok((await p.$$eval('#pcAlert .pa', x => x.length)) === 2, w + ': إعادة النداء تُظهر المغلق من جديد');
    await p.close(); }
  ok(!errs.length, 'لا أخطاء صفحة ' + errs.join('|').slice(0, 300)); await b.close(); console.log(fail ? 'FAILED ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0); })();
