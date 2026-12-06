// إضافة الأوراق تلقائياً، الاستبدال بتأكيد، التصحيح الأولي غير المعتمد، إعادة قراءة ورقة محددة — node t334.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/', OUT = path.join(__dirname, 'p334'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await chromium.launch(); const errs = [];
  for (const [w, h] of [[1440, 900], [375, 800]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', e => errs.push(w + ':' + e.message));
    await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
    await p.evaluate(() => { APP.LS.set('as_t', 'paper'); APP.LS.set('pp_gs', ''); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
    await p.click('#ppNew'); await p.waitForTimeout(600); await p.fill('#peT', 'إضافة تلقائية'); const c0 = await p.$('#peC input'); if (c0) await c0.check(); await p.click('#peGo'); await p.waitForTimeout(1500);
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
    await p.setInputFiles('#gF', [OUT + '/s0.png', OUT + '/s1.png', OUT + '/s2.png']); await p.waitForTimeout(9000);
    let c = await cnt(); ok(c.n === 2 && c.pre === 0, w + ': الوضع «الجاهزة»: حُفظت ورقتان سليمتان تلقائياً (' + JSON.stringify(c) + ')');
    ok((await p.$$('.om-card')).length === 1, w + ': ورقة التظليل المتعدد بقيت للمراجعة');
    // إعادة رفع الورقة نفسها → تأكيد الاستبدال
    await p.setInputFiles('#gF', [OUT + '/s0.png']); await p.waitForTimeout(5000);
    ok(/أوراق لها نتائج سابقة/.test(await p.$eval('.modal', e => e.innerText).catch(() => '')), w + ': نافذة تأكيد الاستبدال ظهرت');
    await p.screenshot({ path: OUT + `/dup-${w}.png` }); await p.click('[data-c="replace"]'); await p.waitForTimeout(1500);
    c = await cnt(); ok(c.n === 2, w + ': الاستبدال لم يكرّر الصف (' + c.n + ')');
    // الوضع «الكل»: ما يحتاج مراجعة يُحفظ أولياً
    await p.click('#gClr'); await p.selectOption('#gsA', 'all'); await p.setInputFiles('#gF', [OUT + '/s2.png']); await p.waitForTimeout(5000);
    c = await cnt(); ok(c.n === 3 && c.pre === 1, w + ': الوضع «الكل»: حُفظت ورقة التظليل المتعدد كتصحيح أولي (' + JSON.stringify(c) + ')');
    await p.click('#peTabs [data-t="results"]'); await p.waitForTimeout(1500);
    ok(!!(await p.$('#rApAll')) && /أولي/.test(await p.$eval('table:has([data-rr])', e => e.innerText)), w + ': شارة «أولي» وزر الاعتماد ظاهران');
    await p.screenshot({ path: OUT + `/res-${w}.png` });
    await p.click('#rApAll'); await p.waitForTimeout(500); await p.click('[data-yes]'); await p.waitForTimeout(1500);
    c = await cnt(); ok(c.pre === 0, w + ': الاعتماد حوّل الأولي إلى معتمد (' + JSON.stringify(c) + ')');
    // إعادة قراءة ورقة محددة
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-rr]')]); await fc.setFiles(OUT + '/s1.png'); await p.waitForTimeout(3500);
    ok(/استبدال الورقة/.test(await p.$eval('.modal', e => e.innerText).catch(() => '')), w + ': مراجعة إعادة القراءة ظهرت قبل الاستبدال');
    await p.click('#seOk'); await p.waitForTimeout(800); ok(!!(await p.$('[data-c="replace"]')), w + ': تأكيد الاستبدال بعد إعادة القراءة');
    await p.click('[data-c="replace"]'); await p.waitForTimeout(1500); c = await cnt(); ok(c.n === 3, w + ': إعادة القراءة لم تكرر الصفوف');
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(ov <= 2, w + ': بلا تمرير أفقي (' + ov + ')');
    await p.close(); }
  ok(!errs.length, 'لا أخطاء صفحة ' + errs.join('|').slice(0, 300)); await b.close(); console.log(fail ? 'FAILED ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0); })();
