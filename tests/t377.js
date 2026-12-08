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
    await openQ(ids[1]); await p.waitForSelector('#qpPt'); await p.fill('#qpPt', 'نموذج معدّل'); await p.$eval('#qpSv', x => x.click()); await p.waitForTimeout(1200);
    ok(/نموذج معدّل/.test(await perfOf(ids[1])), `${w}: تعديل المهمة يُحفظ في الخطة`);
    // (٣) نافذة «المهمة الأدائية أثناء الأسبوع»: تعبئة مسبقة وحذف
    await p.evaluate(i => { const e = APP.S.entries.find(x => x.id === i); const d = document.createElement('div'); d.id = 'tx'; d.innerHTML = `<div class="exrow" data-id="${i}"><div class="acts"></div></div>`; document.body.appendChild(d); APP.exExtras(d, [e], {}, false); }, ids[2]);
    ok(/✎/.test(await p.innerText('#tx [data-pf]')), `${w}: الزر يصبح «✎ المهمة الأدائية» عند وجودها`);
    await p.$eval('#tx [data-pf]', x => x.click()); await p.waitForSelector('#pfDel'); ok((await p.inputValue('#pfT')) === 'مطوية 2', `${w}: النص الحالي معبأ للتعديل`);
    await p.screenshot({ path: `/tmp/t377_pf_${w}.png` });
    await p.$eval('#pfDel', x => x.click()); await p.waitForTimeout(400); const cb = await p.$$('.modal .btn.bad, .modal button'); await p.evaluate(() => { const b = [...document.querySelectorAll('.modal button')].find(x => /^حذف$/.test(x.textContent.trim())); b && b.click(); }); await p.waitForTimeout(1500);
    ok((await perfOf(ids[2])) === 'null', `${w}: «حذف المهمة» يحذفها فعلاً`);
    await p.evaluate(() => document.getElementById('tx').remove());
    // (٤) المحرر الأساسي ما زال سليماً
    await p.close();
  }
  console.log(errs.length ? '✗ أخطاء: ' + errs.slice(0, 5).join(' | ') : '✓ بلا أخطاء صفحة'); if (errs.length) fail++;
  await b.close(); console.log(fail ? `فشل ${fail}` : 'نجحت كل الفحوص'); process.exit(fail ? 1 : 0);
})();
