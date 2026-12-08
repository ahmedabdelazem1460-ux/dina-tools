// نسخ نموذج الإجابة للفصول والمواد + تعيينه افتراضياً + الفصول أعلى نافذة الاختبار — node t368.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/', OUT = path.join(__dirname, 'p368'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await chromium.launch(); const errs = [];
  for (const [w, h] of [[1440, 900], [768, 900], [375, 800]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', e => errs.push(w + ':' + e.message));
    await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
    await p.evaluate(() => { APP.LS.set('as_t', 'paper'); APP.LS.set('pp_gs', ''); APP.LS.set('paper_def_' + APP.S.school.id, ''); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
    await p.click('#ppNew'); await p.waitForTimeout(700);
    const order = await p.evaluate(() => { const m = document.querySelector('.modal'), c = m.querySelector('#peC'), s = m.querySelector('#peP'); return !!(c && s && (c.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING)); });
    ok(order, w + ': الفصول أعلى النافذة قبل أقسام الأسئلة');
    await p.screenshot({ path: OUT + `/edit-${w}.png` });
    await p.fill('#peT', 'تشخيصي ١'); await p.click('#peCa'); await p.selectOption('#peM', '2'); await p.click('#peGo'); await p.waitForTimeout(1500);
    for (let q = 0; q < 4; q++) await p.click(`.pk-o[data-q="${q}"][data-k="1"]`); await p.waitForTimeout(1800);
    const kSv = await p.$('#kSv'); if (kSv) { await kSv.click(); await p.waitForTimeout(1200); }
    const mt = await p.evaluate(() => { const o = document.querySelector('.ovl'); return o ? o.innerText.slice(0, 200) : ''; }); if (mt) console.log('modal:', mt.replace(/\s+/g, ' '));
    for (let i = 0; i < 3 && await p.$('.ovl'); i++) { const okb = await p.$('.ovl .btn.ok, .ovl .btn:not(.ghost)'); if (okb) await okb.click().catch(() => {}); else await p.keyboard.press('Escape'); await p.waitForTimeout(800); }
    await p.click('#peBack'); await p.waitForTimeout(1200);
    await p.click('[data-cp]'); await p.waitForTimeout(700);
    await p.screenshot({ path: OUT + `/copy-${w}.png`, fullPage: false });
    const info = await p.evaluate(() => ({ cls: document.querySelectorAll('#cpC input').length, sub: document.querySelectorAll('#cpS input').length, cur: document.querySelectorAll('#cpS input:checked').length }));
    ok(info.cls > 1 && info.sub > 1 && info.cur === 1, w + ': نافذة النسخ فيها الفصول والمواد والمادة الحالية محددة ' + JSON.stringify(info));
    // فصلان × مادتان، دون تقييد الجدول
    await p.evaluate(() => { const c = [...document.querySelectorAll('#cpC input')]; c[0].checked = true; c[1].checked = true; const s = [...document.querySelectorAll('#cpS input')]; s[1].checked = true; const o = document.querySelector('#cpOnly'); if (o) o.checked = false; document.querySelector('#cpC').dispatchEvent(new Event('change', { bubbles: true })); });
    const sm = await p.$eval('#cpSum', e => e.innerText); ok(/٤ نماذج/.test(sm), w + ': الملخص يعرض ٤ نماذج — ' + sm);
    await p.check('#cpDef'); await p.click('#cpGo'); await p.waitForTimeout(1800);
    const db = await p.evaluate(async () => { const a = window.api || APP.api, L = await a.list('paper_exams', { school_id: APP.S.school.id }); const src = L.find(x => x.title === 'تشخيصي ١'), cp = L.filter(x => x !== src); let d = APP.LS.get('paper_def_' + APP.S.school.id); if (typeof d === 'string') d = JSON.parse(d);
      return { n: cp.length, one: cp.every(x => x.class_ids.length === 1), keySame: cp.filter(x => x.subject_id === src.subject_id).every(x => x.models[0].answers[0] === 1), keyOther: cp.filter(x => x.subject_id !== src.subject_id).every(x => x.models[0].answers[0] === -1), titles: cp.map(x => x.title), def: d && d.src === src.id && d.t && d.t.parts.length > 0 && d.models === 2 }; });
    ok(db.n === 4 && db.one, w + ': أُنشئ نموذج لكل مادة في كل فصل ' + JSON.stringify(db.titles));
    ok(db.keySame && db.keyOther, w + ': المفتاح نُسخ للمادة نفسها فقط');
    ok(db.def, w + ': عُيّن التخطيط افتراضياً (الأقسام وعدد النماذج)');
    ok(/افتراضي/.test(await p.$eval('#ppG', e => e.innerText)), w + ': شارة «افتراضي» في القائمة');
    await p.screenshot({ path: OUT + `/list-${w}.png`, fullPage: true });
    const grp = await p.$$eval('.hb-grp > summary b', bs => bs.map(b => b.innerText)); ok(grp.length >= 2, w + ': التجميع حسب المادة ' + grp.join('، '));
    ok((await p.$$('.hb-row [data-go$="|items|"]')).length >= 5 && (await p.$$('.hb-chip')).length >= 4, w + ': أزرار البنود والمهارات وشرائح الفصول');
    await p.click('#ppV [data-v="cls"]'); await p.waitForTimeout(1200); const g2 = await p.$$eval('.hb-grp > summary b', bs => bs.map(b => b.innerText)); ok(g2.some(x => /رابع ابتدائي أ/.test(x)) && g2.some(x => /رابع ابتدائي ب/.test(x)), w + ': التجميع حسب الفصل ' + g2.join('، '));
    await p.screenshot({ path: OUT + `/bycls-${w}.png`, fullPage: true });
    await p.click('.hb-grp [data-go*="|skills|"]'); await p.waitForTimeout(1500); ok(await p.$eval('#peTabs .on', e => e.dataset.t) === 'skills' && await p.$eval('#fC', e => e.value).catch(() => 'x') !== '', w + ': فتح المهارات مباشرة مع تصفية الفصل');
    await p.click('#peBack'); await p.waitForTimeout(1200); await p.click('#ppV [data-v="subj"]'); await p.waitForTimeout(1200);
    await p.click('#ppSt'); await p.waitForTimeout(800); const mx = await p.$$eval('.hb-mx tbody tr', r => r.length); ok(mx >= 3, w + ': مصفوفة الإحصاءات العامة (' + mx + ' صفوف)'); await p.screenshot({ path: OUT + `/stats-${w}.png` }); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    for (let i = 0; i < 2 && await p.$('.ovl'); i++) { const x = await p.$('.ovl .m-x, .ovl [data-close], .ovl button[aria-label="إغلاق"]'); if (x) await x.click().catch(() => {}); await p.waitForTimeout(300); }
    await p.click('#ppNew'); await p.waitForTimeout(700); ok(await p.$eval('#peM', e => e.value) === '2', w + ': الاختبار الجديد يأخذ عدد النماذج الافتراضي');
    await p.close();
  }
  ok(!errs.length, 'لا أخطاء صفحة ' + errs.join(' | ')); await b.close(); console.log(fail ? 'FAILED ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0); })();
