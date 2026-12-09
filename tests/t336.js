// عدّاد أمور المراجعة، اختفاؤها بعد الاعتماد، والسجل السري للمالك فقط — node t336.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/', OUT = path.join(__dirname, 'p336'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await chromium.launch(); const errs = [];
  for (const [w, h] of [[1440, 900], [768, 900], [375, 800]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', e => errs.push(w + ':' + e.message));
    await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
    await p.evaluate(() => { APP.LS.set('as_t', 'paper'); APP.LS.set('pp_gs', ''); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
    await p.click('#ppNew'); await p.waitForTimeout(600); await p.fill('#peT', 'اختبار المراجعات'); const c0 = await p.$('#peC input'); if (c0) await c0.check(); await p.click('#peGo'); await p.waitForTimeout(1500);
    for (let q = 0; q < 6; q++) await p.click(`.pk-o[data-q="${q}"][data-k="1"]`); await p.waitForTimeout(1600);
    const gen = await p.evaluate(async () => { if (!window.html2canvas) await new Promise(r => { const s = document.createElement('script'); s.src = 'vendor/html2canvas.min.js'; s.onload = r; document.head.appendChild(s); });
      const ex = (await (window.api || APP.api).list('paper_exams', { school_id: APP.S.school.id }))[0], spec = ex.spec, L = DinaOMR.layout(spec), host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-4000px;top:0'; document.body.appendChild(host); const out = [];
      for (let i = 0; i < 3; i++) { host.innerHTML = `<style>${DinaOMR.PAGE_CSS}</style>` + DinaOMR.sheetHTML({ spec, idx: i + 1, model: 0, modelName: 'A', name: '', cls: '', fill: L.qs.map((Q, q) => (q < 6 ? 1 : 0) % Q.n), title: 'ت', sub: '', noLogo: true });
        const cv = await html2canvas(host.querySelector('.omr-page'), { scale: 2, backgroundColor: '#fff' }), x = cv.getContext('2d'), mm = cv.width / 210;
        if (i === 2) { x.setTransform(1, 0, 0, 1, 0, 0); const [px, py] = L.pos(0, 2); x.fillStyle = '#111'; x.beginPath(); x.arc(px * mm, py * mm, L.R * mm * 0.8, 0, 7); x.fill(); } // تظليل متعدد في السؤال الأول
        out.push(cv.toDataURL('image/png')); }
      host.remove(); return out; });
    gen.forEach((d, i) => fs.writeFileSync(OUT + `/s${i}.png`, Buffer.from(d.split(',')[1], 'base64')));
    await p.click('#peTabs [data-t="grade"]'); await p.waitForTimeout(1200);
    await p.selectOption('#gsA', 'off'); await p.setInputFiles('#gF', [OUT + '/s0.png', OUT + '/s1.png', OUT + '/s2.png']); await p.waitForTimeout(9000);
    console.log('tiles', await p.$$eval('.om-sum button', bs => bs.map(x => x.innerText.replace(/\s+/g, ' ')).join(' / ')), await p.$$eval('.om-card', cs => cs.map(c => c.className).join(','))); const tile = await p.$eval('[data-sf="rev"]', e => e.innerText.replace(/\s+/g, ' '));
    ok(/١/.test(tile) && /أمر/.test(tile), w + ': بطاقة «تحتاج مراجعة» تعرض عدد الأمور — ' + tile);
    const pill = await p.$eval('.om-card.warn .om-fl', e => e.innerText.replace(/\s+/g, ' ')); ok(/١ أمر يحتاج مراجعة/.test(pill), w + ': شارة العدد على البطاقة — ' + pill);
    await p.screenshot({ path: OUT + `/before-${w}.png` });
    await p.click('.om-card.warn [data-ov]'); await p.waitForTimeout(900);
    ok(/١ أمر يحتاج مراجعة/.test(await p.$eval('.modal', e => e.innerText)), w + ': عدّاد الأمور في نافذة المراجعة');
    await p.click('#seOk'); await p.waitForTimeout(900);
    ok((await p.$$('.om-card.warn')).length === 0, w + ': بعد الاعتماد لا بطاقة «تحتاج مراجعة»');
    const tile2 = await p.$eval('[data-sf="rev"]', e => e.innerText.replace(/\s+/g, ' ')); ok(/٠/.test(tile2) && !/أمر/.test(tile2), w + ': العدّاد صفر بعد الاعتماد — ' + tile2);
    ok(!/تظليل متعدد/.test(await p.$eval('#gNt', e => e.innerText).catch(() => '')), w + ': لا ملاحظة «تظليل متعدد» بعد الاعتماد');
    await p.click('#gSave'); await p.waitForTimeout(2500); { const sd = await p.$('[data-k="res"]'); if (sd) { await sd.click(); await p.waitForTimeout(600); } }
    const db = await p.evaluate(async () => { const a = window.api || APP.api; const r = await a.list('paper_results', {}); let l = []; try { l = await a.list('paper_review_log', {}); } catch (_) {} return { n: r.length, rv: r.filter(x => x.reviewed_at).length, pre: r.filter(x => x.prelim).length, log: l.length, items: l[0] && l[0].n_items }; });
    ok(db.n === 3 && db.pre === 0 && db.rv === 1, w + ': حُفظت ٣ نتائج والمعتمدة واحدة بختم المراجعة ' + JSON.stringify(db)); ok(db.log === 1 && db.items === 1, w + ': سجل المراجعات سُجّل فيه أمر واحد');
    await p.click('#peTabs [data-t="results"]'); await p.waitForTimeout(1500);
    ok(!!(await p.$('#rRv')), w + ': زر السجل السري ظاهر للمالك');
    await p.click('#rRv'); await p.waitForTimeout(800); const mt = await p.$eval('.modal', e => e.innerText); ok(/تظليل متعدد/.test(mt) && /١ ورقة/.test(mt), w + ': التقرير السري يعرض الورقة المعتمدة');
    await p.screenshot({ path: OUT + `/secret-${w}.png` }); await p.keyboard.press('Escape'); await p.waitForTimeout(300); const cl = await p.$('.modal .m-x, .modal [data-close]'); if (cl) await cl.click().catch(() => {});
    // غير المالك: لا زر ولا أثر
    await p.evaluate(() => { APP.S.me = { ...APP.S.me, is_owner: false }; location.hash = '#/home'; }); await p.waitForTimeout(500); await p.evaluate(() => { location.hash = '#/assess'; }); await p.waitForTimeout(1500);
    const own = await p.evaluate(() => !!document.querySelector('#rRv, #gnRv') || /سجل المراجعات|المراجعات السري/.test(document.body.innerText)); ok(!own, w + ': لا أثر للسجل السري لغير المالك');
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(ov <= 2, w + ': بلا تمرير أفقي (' + ov + ')');
    await p.close(); }
  ok(!errs.length, 'لا أخطاء صفحة ' + errs.join('|').slice(0, 300)); await b.close(); console.log(fail ? 'FAILED ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0); })();
