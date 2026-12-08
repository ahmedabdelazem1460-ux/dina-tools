// تعديل المهمة الأدائية وحذفها (نافذة التحضير + نافذة المهمة أثناء الأسبوع) — node t377.js
const { chromium } = require('playwright');
const path = require('path'), ROOT = 'file://' + path.resolve(__dirname, '..') + '/';
(async () => { const b = await chromium.launch(), errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fail++; };
  for (const w of [1440, 375]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } }); p.on('pageerror', e => errs.push(w + ':' + e.message));
    await p.goto((process.env.BASE || ROOT) + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
    const ids = await p.evaluate(async () => { const L = APP.S.entries.filter(x => x.subject_id && x.teacher_id && x.status !== 'approved').slice(0, 3);
      for (const [i, e] of L.entries()) { const r = await APP.api.saveEntry(e.id, { topic: 'درس ' + i, perf_task: { type: 'folding', text: 'مطوية ' + i, due: '' }, status: 'submitted' }); Object.assign(e, r); }
      return L.map(e => e.id); });
    const perfOf = id => p.evaluate(async i => JSON.stringify((await APP.api.list('plan_entries', { id: i }))[0].perf_task), id);
    const openQ = id => p.evaluate(i => { const e = APP.S.entries.find(x => x.id === i); APP.quickPrep([e], () => { }); }, id);
    // (١) حذف من نافذة التحضير
    await openQ(ids[0]); await p.waitForSelector('#qpPt'); ok((await p.inputValue('#qpPt')) === 'مطوية 0', `${w}: المهمة المدخلة تظهر في نافذة التحضير`);
    await p.fill('#qpPt', ''); await p.screenshot({ path: `/tmp/t377_q_${w}.png` }); await p.$eval('#qpSv', x => x.click()); await p.waitForTimeout(1200);
    ok((await perfOf(ids[0])) === 'null', `${w}: مسح المهمة ثم الحفظ يحذفها من الخطة`);
    // (٢) تعديل من نافذة التحضير
    await p.evaluate(async i => { const e = APP.S.entries.find(x => x.id === i); Object.assign(e, await APP.api.saveEntry(i, { status: 'draft' })); }, ids[1]);
    await openQ(ids[1]); await p.waitForSelector('#qpPt'); await p.fill('#qpPt', 'نموذج معدّل'); await p.$eval('#qpSv', x => x.click()); await p.waitForTimeout(1200);
    ok(/نموذج معدّل/.test(await perfOf(ids[1])), `${w}: تعديل المهمة يُحفظ في الخطة`);
    ok((await p.evaluate(async i => (await APP.api.list('plan_entries', { id: i }))[0].status, ids[1])) === 'submitted', `${w}: الحفظ من نافذة التحضير يرسل الحصة (لا تبقى مسودة)`);
    // (٣) نافذة «المهمة الأدائية أثناء الأسبوع»: تعبئة مسبقة وحذف
    await p.evaluate(i => { const e = APP.S.entries.find(x => x.id === i); const d = document.createElement('div'); d.id = 'tx'; d.innerHTML = `<div class="exrow" data-id="${i}"><div class="acts"></div></div>`; document.body.appendChild(d); APP.exExtras(d, [e], {}, false); }, ids[2]);
    ok(/✎/.test(await p.innerText('#tx [data-pf]')), `${w}: الزر يصبح «✎ المهمة الأدائية» عند وجودها`);
    await p.$eval('#tx [data-pf]', x => x.click()); await p.waitForSelector('#pfDel'); ok((await p.inputValue('#pfT')) === 'مطوية 2', `${w}: النص الحالي معبأ للتعديل`);
    await p.screenshot({ path: `/tmp/t377_pf_${w}.png` });
    await p.$eval('#pfDel', x => x.click()); await p.waitForTimeout(400); const cb = await p.$$('.modal .btn.bad, .modal button'); await p.evaluate(() => { const b = [...document.querySelectorAll('.modal button')].find(x => /^حذف$/.test(x.textContent.trim())); b && b.click(); }); await p.waitForTimeout(1500);
    ok((await perfOf(ids[2])) === 'null', `${w}: «حذف المهمة» يحذفها فعلاً`);
    await p.evaluate(() => document.getElementById('tx').remove());
    // (٤) الحذف/التعديل يشمل نسخ المهمة نفسها في حصص الأسبوع الأخرى لنفس الفصل والمادة
    const pair = await p.evaluate(async () => { const S = APP.S, g = {}; S.entries.filter(x => x.subject_id && x.teacher_id && x.status !== 'approved').forEach(x => { const k = x.class_id + x.subject_id; (g[k] = g[k] || []).push(x); });
      const L = Object.values(g).find(a => a.length >= 3); for (const e of L.slice(0, 3)) { Object.assign(e, await APP.api.saveEntry(e.id, { topic: 'د', perf_task: { type: 'research', text: 'بحث مشترك', due: '' }, status: 'submitted' })); }
      const t = S.staff.find(y => y.id === L[0].teacher_id); APP.S.realMe = APP.S.me; APP.S.me = Object.assign({}, t, { is_owner: false }); location.hash = '#/home'; return L.slice(0, 3).map(e => e.id); });
    await p.waitForTimeout(500); await p.evaluate(() => { location.hash = '#/my'; }); await p.waitForTimeout(2500);
    const inp = await p.$(`[data-eid="${pair[0]}"] [data-p=text]`);
    if (inp) { await inp.evaluate(x => x.closest('details').open = true); await inp.fill(''); await inp.dispatchEvent('input'); await inp.evaluate(x => x.blur()); await p.waitForTimeout(2500); }
    const after = await Promise.all(pair.map(perfOf)); ok(!!inp && after.every(x => x === 'null'), `${w}: حذف المهمة من حصة يحذف نسخها في الحصص الأخرى (${after.join(',')})`);
    { const t2 = await p.$(`[data-eid="${pair[1]}"] [data-k=topic]`); await t2.fill('درس معدّل'); await t2.dispatchEvent('input'); await t2.evaluate(x => x.blur()); await p.waitForTimeout(2000);
      ok((await perfOf(pair[1])) === 'null' && /درس معدّل/.test(await p.evaluate(async i => (await APP.api.list('plan_entries', { id: i }))[0].topic, pair[1])), `${w}: تعديل الدرس في حصة أخرى لا يعيد المهمة المحذوفة`); }
    { await p.evaluate(async i => { const e = APP.S.entries.find(x => x.id === i); Object.assign(e, await APP.api.saveEntry(i, { status: 'draft', topic: 'مكتملة' })); location.hash = '#/home'; }, pair[2]); await p.waitForTimeout(400); await p.evaluate(() => { location.hash = '#/my'; }); await p.waitForTimeout(2500);
      const b2 = await p.$('#myDrGo'); ok(!!b2, `${w}: تنبيه المعلم «حصص مكتملة لم تُرسل»`); if (b2) { await b2.evaluate(x => x.click()); await p.waitForTimeout(1200); ok((await p.evaluate(async i => (await APP.api.list('plan_entries', { id: i }))[0].status, pair[2])) === 'submitted' && /تم إرسال/.test(await p.innerText('#myDr')), `${w}: «إرسال الآن» يرسلها ويظهر «تم الإرسال»`); } }
    ok(/سُلّمت: |حُفظت: /.test(await p.innerText(`[data-eid="${pair[1]}"]`)), `${w}: وقت التسليم ظاهر للمعلم على الحصة`);
    await p.screenshot({ path: `/tmp/t377_my_${w}.png` });
    await p.evaluate(() => { APP.S.me = APP.S.realMe; APP.S.realMe = null; });
    await p.close();
  }
  console.log(errs.length ? '✗ أخطاء: ' + errs.slice(0, 5).join(' | ') : '✓ بلا أخطاء صفحة'); if (errs.length) fail++;
  await b.close(); console.log(fail ? `فشل ${fail}` : 'نجحت كل الفحوص'); process.exit(fail ? 1 : 0);
})();
