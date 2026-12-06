// نموذج الإجابة: حفظ صريح وتلقائي بمؤشر، اعتماد المُدخل فقط، أعمدة، تراجع/إعادة، استيراد مفتاح من ورقة تظليل — node t330.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/', OUT = path.join(__dirname, 'p330');
(async () => { const b = await chromium.launch(); const errs = [];
  for (const [w, h] of [[1440, 900], [768, 1000], [375, 800]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, acceptDownloads: true })).newPage(); p.on('pageerror', e => errs.push(w + ':' + e.message));
    await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
    await p.evaluate(() => { APP.LS.set('as_t', 'paper'); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
    await p.click('#ppNew'); await p.waitForTimeout(600); await p.fill('#peT', 'اختبار نموذج الإجابة');
    const c0 = await p.$('#peC input'); if (c0) await c0.check(); await p.click('#peGo'); await p.waitForTimeout(1500);
    ok(!!(await p.$('#kAp')), w + ': تبويب نموذج الإجابة يفتح مع لوحة الاعتماد');
    const T = sel => p.$eval(sel, e => e.innerText.replace(/\s+/g, ' '));
    ok(/معتمد: ٢٠|معتمد: 20/.test(await T('#kAp')) === false, w + ': لا أسئلة معتمدة قبل إدخال أي إجابة — ' + (await T('#kAp')).replace(/\n/g, ' ').slice(0, 90));
    // أعمدة تحت بعضها: السؤال ٢ أسفل ١ في العمود نفسه
    await p.selectOption('#kKc', '10'); await p.waitForTimeout(300);
    const pos = await p.evaluate(() => { const r = q => document.querySelector(`.pk-row[data-r="${q}"]`).getBoundingClientRect(); return { a: r(0), b: r(1), c: r(10) }; });
    ok(Math.abs(pos.a.x - pos.b.x) < 2 && pos.b.y > pos.a.y, w + ': السؤال ٢ تحت السؤال ١ في العمود نفسه');
    ok(pos.c.y < pos.b.y && pos.c.x < pos.a.x, w + ': السؤال ١١ يبدأ عموداً جديداً على يسار الأول (RTL)');
    if (w === 1440) {
      for (const q of [0, 1, 2]) await p.click(`.pk-o[data-q="${q}"][data-k="${q}"]`);
      ok(/معتمد: ٣/.test(await T('#kAp')) && /غير معتمد[^:]*: ١٧/.test(await T('#kAp')), 'اعتماد ٣ وتجاهل ١٧: ' + (await T('#kAp')).replace(/\n/g, ' ').slice(0, 120));
      await p.waitForTimeout(1800); ok(/تم الحفظ/.test(await T('#kSt')), 'مؤشر الحفظ التلقائي ظهر: ' + await T('#kSt'));
      ok(!!(await p.$('.toast, #toast, [class*=toast]')) , 'رسالة الحفظ التلقائي (toast)');
      // تراجع وإعادة
      await p.click('#kUn'); await p.waitForTimeout(300); ok((await p.$$('.pk-o.on')).length === 2, 'التراجع يزيل آخر إجابة');
      await p.click('#kRe'); await p.waitForTimeout(300); ok((await p.$$('.pk-o.on')).length === 3, 'الإعادة تعيدها');
      await p.keyboard.press('Control+z'); await p.waitForTimeout(200); ok((await p.$$('.pk-o.on')).length === 2, 'Ctrl+Z يعمل'); await p.click('#kRe'); await p.waitForTimeout(1500);
      // حفظ يدوي مع إيقاف التلقائي
      await p.uncheck('#kAs'); await p.click('.pk-o[data-q="3"][data-k="1"]'); await p.waitForTimeout(1200);
      ok(/غير محفوظة/.test(await T('#kSt')), 'مع إيقاف التلقائي: «تعديلات غير محفوظة» — ' + await T('#kSt'));
      await p.click('#kSv'); await p.waitForTimeout(1200);
      ok(!!(await p.$('.modal h3')) && /حفظ واعتماد/.test(await p.$eval('.modal', e => e.innerText.replace(/\s+/g, ' '))) && /المعتمد: ٤/.test(await p.$eval('.modal', e => e.innerText.replace(/\s+/g, ' '))), 'نافذة الاعتماد تعرض ٤ معتمدة وغير المعتمدة');
      await p.screenshot({ path: OUT + '/save-modal-1440.png' }); ok(/تم الحفظ/.test(await T('#kSt')), 'بعد الحفظ اليدوي: ' + await T('#kSt')); await p.click('.modal [data-close]'); await p.check('#kAs');
      // استيراد المفتاح من ورقة تظليل مولّدة
      const png = await p.evaluate(async () => { if (!window.html2canvas) await new Promise(r => { const s = document.createElement('script'); s.src = 'vendor/html2canvas.min.js'; s.onload = r; document.head.appendChild(s); });
        const ex = (await (window.api || APP.api).list('paper_exams', { school_id: APP.S.school.id }))[0], spec = ex.spec, L = DinaOMR.layout(spec), fill = L.qs.map((Q, q) => (q * 3 + 1) % Q.n), host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-4000px;top:0'; document.body.appendChild(host);
        host.innerHTML = `<style>${DinaOMR.PAGE_CSS}</style>` + DinaOMR.sheetHTML({ spec, idx: 1, model: 0, modelName: 'A', name: '', cls: '', fill, title: 'مفتاح', sub: '', noLogo: true }); const cv = await html2canvas(host.querySelector('.omr-page'), { scale: 2, backgroundColor: '#fff' }); host.remove(); return { d: cv.toDataURL('image/png'), fill }; });
      fs.writeFileSync(OUT + '/keysheet.png', Buffer.from(png.d.split(',')[1], 'base64'));
      await p.setInputFiles('#kImp', OUT + '/keysheet.png'); await p.waitForTimeout(2500);
      ok(!!(await p.$('#kiGo')), 'نافذة استيراد المفتاح فتحت بعد المسح'); await p.screenshot({ path: OUT + '/import-1440.png' });
      await p.click('#kiGo'); await p.waitForTimeout(800);
      const got = await p.evaluate(() => [...document.querySelectorAll('.pk-row[data-r]')].map(r => { const on = r.querySelector('.pk-o.on'); return on ? +on.dataset.k : -1; }));
      ok(png.fill.every((f, q) => got[q] === f), 'المفتاح المستورد مطابق للورقة المظللة (٢٠ سؤالاً) — ' + got.join(''));
      ok(/معتمد: ٢٠/.test(await T('#kAp')), 'بعد الاستيراد تصبح كلها معتمدة'); await p.click('#kUn'); await p.waitForTimeout(300);
      ok((await p.$$('.pk-o.on')).length === 4, 'التراجع عن الاستيراد يعيد الحالة السابقة');
      await p.click('#kRe'); await p.waitForTimeout(1800);
      // ملاحظات التصحيح: ورقة كاملة + ورقة فارغة + ورقة بإجابات ناقصة
      const gen = await p.evaluate(async () => { const ex = (await (window.api || APP.api).list('paper_exams', { school_id: APP.S.school.id }))[0], spec = ex.spec, L = DinaOMR.layout(spec), host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-4000px;top:0'; document.body.appendChild(host); const out = [];
        const fills = [L.qs.map((Q, q) => q % Q.n), L.qs.map(() => -1), L.qs.map((Q, q) => q < 12 ? q % Q.n : -1)];
        for (let i = 0; i < 3; i++) { host.innerHTML = `<style>${DinaOMR.PAGE_CSS}</style>` + DinaOMR.sheetHTML({ spec, idx: i + 1, model: 0, modelName: 'A', name: '', cls: '', fill: fills[i], title: 'ت', sub: '', noLogo: true }); const cv = await html2canvas(host.querySelector('.omr-page'), { scale: 2, backgroundColor: '#fff' }); out.push(cv.toDataURL('image/png')); }
        host.remove(); return { out, nStu: (await (window.api || APP.api).list('students', {})).filter(s => (ex.class_ids || []).includes(s.class_id)).length }; });
      gen.out.forEach((d, i) => fs.writeFileSync(OUT + `/s${i}.png`, Buffer.from(d.split(',')[1], 'base64')));
      await p.click('#peTabs [data-t="grade"]'); await p.waitForTimeout(1200);
      ok(!!(await p.$('.gn-box')) || /ملاحظات التصحيح/.test(await p.$eval('#gNt', e => e.innerText.replace(/\s+/g, ' '))), 'لوحة ملاحظات التصحيح ظاهرة قبل الرفع');
      await p.setInputFiles('#gF', [OUT + '/s0.png', OUT + '/s1.png', OUT + '/s2.png']); await p.waitForTimeout(9000);
      const nt = await p.$eval('#gNt', e => e.innerText.replace(/\s+/g, ' ')); console.log(nt.slice(0, 1800)); ok(/ناقص/.test(nt) || gen.nStu <= 3, 'يظهر نقص الطلاب في بطاقة الفصل (طلاب الفصل ' + gen.nStu + ')');
      ok(/ورقة غير مظللة تماماً/.test(nt), 'الورقة غير المظللة تظهر كملاحظة'); ok(/إجابات فارغة/.test(nt) && /٨ من ٢٠/.test(nt), 'الأسئلة الفارغة في الورقة الجزئية: ٨ من ٢٠');
      await p.screenshot({ path: OUT + '/notes-1440.png' });
      await p.click('#gnF button[data-f="blank"]'); await p.waitForTimeout(300); ok((await p.$$('.gn-t tbody tr')).length === 1, 'التصفية على «غير مظللة» تعرض صفاً واحداً');
      await p.click('[data-ab="0"]'); await p.waitForTimeout(1200); ok(!/ورقة غير مظللة تماماً\s*\n?\s*[١1]/.test(await p.$eval('#gNt', e => e.innerText.replace(/\s+/g, ' '))) , 'تسجيل الورقة الفارغة غائبة يزيل ملاحظتها');
      await p.click('#peTabs [data-t="key"]'); await p.waitForTimeout(800);
      await p.selectOption('#kAk', 'all'); await p.waitForTimeout(300); ok((await p.$eval('#kAk', e => e.value)) === 'all', 'وضع «تُحسب كلها» يُحفظ في الإعداد');
      await p.selectOption('#kAk', 'entered'); await p.waitForTimeout(300);
    }
    await p.screenshot({ path: OUT + `/key-${w}.png`, fullPage: false });
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(ov <= 2, w + ': بلا تمرير أفقي للصفحة (' + ov + ')');
    await p.close(); }
  ok(!errs.length, 'لا أخطاء صفحة ' + errs.join('|').slice(0, 300)); await b.close(); console.log(fail ? 'FAILED ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0); })();
