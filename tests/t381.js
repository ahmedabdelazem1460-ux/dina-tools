// التصحيح الآلي: أوراق صف آخر تُكتشف فوراً برسالة واضحة، فتح الاختبار المطابق (يدوياً/تلقائياً)، ونافذة الحفظ والتقرير والحذف
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const BASE = process.env.BASE || 'http://localhost:8766/', OUT = path.join(__dirname, 'p381'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await chromium.launch(); const errs = [];
  for (const [w, h] of [[1440, 900], [768, 900], [375, 800]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', e => errs.push(w + ':' + e.message));
    await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
    await p.evaluate(() => { APP.LS.set('as_t', 'paper'); APP.LS.set('pp_gs', ''); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
    const mk = async (title, k) => { await p.click('#ppNew'); await p.waitForTimeout(600); await p.fill('#peT', title); const cs = await p.$$('#peC input'); await cs[k].check(); await p.click('#peGo'); await p.waitForTimeout(1500); for (let q = 0; q < 6; q++) await p.click(`.pk-o[data-q="${q}"][data-k="1"]`); await p.waitForTimeout(1600); await p.click('#peBack'); await p.waitForTimeout(1200); };
    await mk('اختبار الصف الأول', 0); await mk('اختبار الصف الثالث', 1);
    const gen = await p.evaluate(async () => { if (!window.html2canvas) await new Promise(r => { const s = document.createElement('script'); s.src = 'vendor/html2canvas.min.js'; s.onload = r; document.head.appendChild(s); });
      const exs = await APP.api.list('paper_exams', {}), ex1 = exs.find(x => x.title === 'اختبار الصف الأول'), stu = (await APP.api.list('students', { class_id: ex1.class_ids[0] })).filter(x => x.active !== false).sort((a, b) => a.full_name.localeCompare(b.full_name, 'ar')).slice(0, 2);
      const spec = ex1.spec, L = DinaOMR.layout(spec), host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-4000px;top:0'; document.body.appendChild(host); const out = [];
      for (let i = 0; i < 2; i++) { host.innerHTML = `<style>${DinaOMR.PAGE_CSS}</style>` + DinaOMR.sheetHTML({ spec, idx: i + 1, model: 0, modelName: 'A', name: stu[i].full_name, cls: '', nid: stu[i].national_id, fill: L.qs.map((Q, q) => (q < 6 ? 1 : 0) % Q.n), title: 'ت', sub: '', noLogo: true });
        const cv = await html2canvas(host.querySelector('.omr-page'), { scale: 2, backgroundColor: '#fff' }); out.push(cv.toDataURL('image/png')); }
      host.remove(); return out; });
    gen.forEach((d, i) => fs.writeFileSync(OUT + `/s${i}.png`, Buffer.from(d.split(',')[1], 'base64')));
    const openEx = async t => { const bk = await p.$('#peBack'); if (bk) { await bk.click(); await p.waitForTimeout(1200); } await p.evaluate(() => { location.hash = '#/home'; }); await p.waitForTimeout(300); await p.evaluate(() => { location.hash = '#/assess'; }); await p.waitForTimeout(1400); await p.click(`text=${t}`); await p.waitForTimeout(1200); await p.click('#peTabs [data-t="grade"]'); await p.waitForTimeout(1200); };
    // ١) رفع أوراق الصف الأول داخل اختبار الصف الثالث ← رسالة فورية ولا ربط بالترتيب
    await openEx('اختبار الصف الثالث');
    await p.setInputFiles('#gF', [OUT + '/s0.png', OUT + '/s1.png']); await p.waitForTimeout(7000);
    const dlg = await p.$('.pe-fx[role=alert]'); const dt = dlg ? await p.evaluate(() => document.querySelector('h3').closest('div').innerText) : ''; ok(/لا تخص هذا الاختبار/.test(await p.evaluate(() => document.body.innerText)), w + ': رسالة خطأ فورية بعدم التوافق');
    ok(!!(await p.$('[data-c="go"]')) && !!(await p.$('#fxE')), w + ': عرض الاختبار المطابق وزر فتحه');
    await p.screenshot({ path: OUT + `/dlg-${w}.png` });
    // إغلاق والتحقق أنها لم تُربط بأي طالب
    await p.click('[data-c="drop"]'); await p.waitForTimeout(500); ok((await p.$$('.om-card')).length === 0, w + ': «إزالتها» تفرغ القائمة');
    await p.setInputFiles('#gF', [OUT + '/s0.png', OUT + '/s1.png']); await p.waitForTimeout(7000);
    if (!(await p.$('[data-c="go"]'))) { await p.screenshot({ path: OUT + `/dbg-${w}.png` }); console.log('DBG', (await p.evaluate(() => document.querySelector('#gOut').innerText)).slice(0, 400)); }
    await p.click('[data-c="go"]'); await p.waitForTimeout(3500);
    const body = await p.evaluate(() => document.body.innerText); ok(/فُتح الاختبار المطابق/.test(body) && /اختبار الصف الأول/.test(body), w + ': فُتح اختبار الصف الأول مع رسالة');
    await p.screenshot({ path: OUT + `/moved-${w}.png` });
    await p.click('[data-x]'); await p.waitForTimeout(300);
    const cards = await p.$$eval('.om-card select[data-ps]', s => s.map(x => x.value).filter(Boolean).length); ok(cards === 2, w + ': الأوراق رُبطت بطلابها في الاختبار الصحيح (' + cards + ')');
    console.log('CARDS', (await p.$$eval('.om-card .om-fl', x => x.map(y => y.innerText.replace(/\s+/g,' ')))).join(' || '));
    // ٢) الحفظ ← نافذة واضحة بالتقرير والحذف
    await p.click('#gSave'); await p.waitForTimeout(2500);
    const sv = await p.evaluate(() => document.body.innerText); ok(/تم حفظ التصحيح/.test(sv) && !!(await p.$('[data-k="rep"]')) && !!(await p.$('[data-k="del"]')), w + ': نافذة الحفظ: التقرير والحذف ظاهران');
    await p.screenshot({ path: OUT + `/saved-${w}.png` });
    await p.click('[data-k="res"]'); await p.waitForTimeout(1500);
    ok(!!(await p.$('#rRc2')) && !!(await p.$('#rDel')), w + ': شريط النتائج: التقرير والحذف');
    await p.screenshot({ path: OUT + `/res-${w}.png` });
    await p.click('#peTabs [data-t="grade"]'); await p.waitForTimeout(1200); ok(!!(await p.$('.pe-sv [data-sv="del"]')) && /محفوظ في المنصة/.test(await p.$eval('#gSv', e => e.innerText)), w + ': شريط المحفوظ في التصحيح');
    await p.click('.pe-sv [data-sv="del"]'); await p.waitForTimeout(500); await p.click('#drGo'); await p.waitForTimeout(500);
    const cb = await p.$$('.modal button'); for (const x of cb) { const t = await x.innerText(); if (t.trim() === 'حذف') { await x.click(); break; } } await p.waitForTimeout(1500);
    const left = await p.evaluate(async () => { const ex = (await APP.api.list('paper_exams', {})).find(x => x.title === 'اختبار الصف الأول'); return (await APP.api.list('paper_results', { exam_id: ex.id })).length; }); ok(left === 0, w + ': حذف النتائج (' + left + ')');
    // ٣) الانتقال التلقائي
    await p.evaluate(() => APP.LS.set('pp_gs', JSON.stringify({ v: 2, fx: 'auto' })));
    await openEx('اختبار الصف الثالث'); ok((await p.$eval('#gsF', e => e.value)) === 'auto', w + ': إعداد الانتقال التلقائي محفوظ');
    await p.setInputFiles('#gF', [OUT + '/s0.png']); await p.waitForTimeout(6000);
    ok(/انتقلت تلقائياً/.test(await p.evaluate(() => document.body.innerText)), w + ': انتقال تلقائي مع رسالة');
    await p.screenshot({ path: OUT + `/auto-${w}.png` });
    await p.close(); }
  ok(!errs.length, 'لا أخطاء صفحة ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fail ? 'FAILED ' + fail : 'ALL OK'); process.exit(fail ? 1 : 0); })();
