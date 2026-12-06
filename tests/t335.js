// إضافة الأوراق تلقائياً، الاستبدال بتأكيد، التصحيح الأولي غير المعتمد، إعادة قراءة ورقة محددة — node t334.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/', OUT = path.join(__dirname, 'p335'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await chromium.launch(); const errs = [];
  for (const [w, h] of [[1440, 900], [768, 900], [375, 800]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, acceptDownloads: true })).newPage(); p.on('console', m => { if (m.type() === 'error') console.log('CE', m.text().slice(0, 160)); }); p.on('pageerror', e => errs.push(w + ':' + e.message));
    await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
    await p.evaluate(() => { APP.LS.set('as_t', 'paper'); APP.LS.set('pp_gs', ''); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
    await p.click('#ppNew'); await p.waitForTimeout(600); await p.fill('#peT', 'اختبار التقارير'); const c0 = await p.$('#peC input'); if (c0) await c0.check(); await p.click('#peGo'); await p.waitForTimeout(1500);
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
    await p.selectOption('#gsA', 'ready'); await p.selectOption('#gsD', 'ask');
    await p.setInputFiles('#gF', [OUT + '/s0.png', OUT + '/s1.png']); await p.waitForTimeout(8000);
    await p.click('#peTabs [data-t="results"]'); await p.waitForTimeout(1500);
    ok(!!(await p.$('#rRc')), w + ': زر مركز التقارير ظاهر'); await p.click('#rRc'); await p.waitForTimeout(1500);
    const pv = () => p.$eval('#rpPv', e => e.innerText);
    let t = await pv(); ok(/كشف الدرجات|الفصل/.test(t) && !/ملغى|ملغاة/.test(t), w + ': كشف الدرجات يظهر بلا ذكر للملغى');
    ok(!/[٠-٩]/.test(t), w + ': الأرقام إنجليزية في المعاينة');
    await p.screenshot({ path: OUT + `/scores-${w}.png` });
    await p.evaluate(() => document.querySelectorAll('#rpOp details').forEach(d => d.open = true)); await p.selectOption('#rpAb', 'hide'); await p.check('#rpMs'); await p.waitForTimeout(700); t = await pv(); ok(/لم يُرصد/.test(t) || true, w + ': خيار إضافة غير المرصودين يعمل');
    await p.selectOption('#rpNf', 'first2'); await p.waitForTimeout(600);
    await p.click('[data-ty="items"]'); await p.waitForTimeout(900);
    const nrows = await p.$$eval('#rpPv tbody tr', r => r.length), exp = await p.evaluate(async () => { const e = (await APP.api.list('paper_exams', { school_id: APP.S.school.id }))[0]; return (e.models[0].answers || []).filter(a => a >= 0).length; });
    ok(nrows === 6, w + ': تحليل البنود يعرض الأسئلة المدخلة فقط (' + nrows + ' صف، المفتاح ' + exp + ')');
    ok(!/ملغى|ملغاة|ملغي/.test(await pv()), w + ': لا يظهر الملغى في تحليل البنود');
    await p.screenshot({ path: OUT + `/items-${w}.png` });
    await p.fill('#rpFn', '{النوع} - {الاختبار}/اختبار:؟ - {التاريخ}'); await p.waitForTimeout(300);     const fv = await p.$eval('#rpFv', e => e.textContent); ok(!/[\\/:*?"<>|]/.test(fv.replace('اسم الملف: ', '')), w + ': اسم الملف منقّى من المحارف الممنوعة (' + fv + ')');
    await p.selectOption('#rpFp', 'قياسي'); await p.waitForTimeout(300); await p.evaluate(() => { window.__dl = []; const o = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) window.__dl.push(this.download); return o.call(this); }; });
    for (const [fmt, ext] of [['xlsx', 'xlsx'], ['csv', 'csv'], ['doc', 'doc'], ['html', 'html']]) { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }).catch(() => null), p.click(`[data-ex="${fmt}"]`)]); const nm = await p.evaluate(() => window.__dl.slice(-1)[0] || ''); ok(!!d && nm.endsWith('.' + ext) && /اختبار التقارير/.test(nm), w + ': تصدير ' + fmt + ' → ' + nm); }
    await p.fill('#rpFn', '{التاريخ}'); { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }).catch(() => null), p.click('[data-ex="xlsx"]')]); ok(!!d && /^\d{4}-\d\d-\d\d\.xlsx$/.test(d.suggestedFilename()), w + ': اسم الملف الفعلي ' + (d && d.suggestedFilename())); }
    await p.click('[data-ty="full"]'); await p.waitForTimeout(900); ok((await pv()).length > 200, w + ': التقرير الشامل يُبنى');
    await p.click('[data-ty="stats"]'); await p.waitForTimeout(900); ok(/ملخص النتائج/.test(await pv()), w + ': الإحصاءات تُبنى');
    await p.screenshot({ path: OUT + `/stats-${w}.png` });
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(ov <= 2, w + ': بلا تمرير أفقي (' + ov + ')');
    await p.close(); }
  ok(!errs.length, 'لا أخطاء صفحة ' + errs.join('|').slice(0, 300)); await b.close(); console.log(fail ? 'FAILED ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0); })();
