// صلاحية «التصحيح الآلي» الممنوحة: يرى كل اختبارات المدرسة الورقية من حسابه ولو كان بند الاختبارات مخفياً، والمالك يمنحها ويسحبها من نافذة «صلاحيات التصحيح»
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/', OUT = path.join(__dirname, 'p375'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await chromium.launch(); const errs = [];
  for (const [w, h] of [[1440, 900], [768, 900], [375, 800]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', e => errs.push(w + ':' + e.message));
    await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
    await p.evaluate(() => { APP.LS.set('as_t', 'paper'); APP.LS.set('pp_t', 'exams'); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
    await p.click('#ppNew'); await p.waitForTimeout(600); await p.fill('#peT', 'اختبار المالك'); const c0 = await p.$('#peC input'); if (c0) await c0.check(); await p.click('#peGo'); await p.waitForTimeout(1500);
    await p.evaluate(() => { location.hash = '#/home'; }); await p.waitForTimeout(600); await p.evaluate(() => { location.hash = '#/assess'; }); await p.waitForTimeout(1200);
    const back = await p.$('#peBack'); if (back) { await back.click(); await p.waitForTimeout(1000); }
    await p.evaluate(() => { APP.LS.set('pp_v', 'tbl'); location.hash = '#/home'; }); await p.waitForTimeout(400); await p.evaluate(() => { location.hash = '#/assess'; }); await p.waitForTimeout(1300);
    ok(!!(await p.$('[data-d]')), w + ': المالك يرى زر الحذف');
    ok(!!(await p.$('#ppGr')), w + ': زر «صلاحيات التصحيح» للمالك');
    await p.click('#ppGr'); await p.waitForTimeout(800);
    const tid = await p.evaluate(() => { const t = APP.S.staff.find(x => x.active && !x.is_owner); return t.id; });
    await p.check(`[data-pg="${tid}"]`); await p.waitForTimeout(900);
    ok(/الممنوحون: (1|١)/.test(await p.$eval('#pgN', e => e.textContent)), w + ': المنح يُحفظ ويُعدّ');
    await p.check('#pgOn'); await p.waitForTimeout(300); ok((await p.$$('[data-pg]')).length === 1, w + ': تصفية «الممنوحون فقط»');
    await p.screenshot({ path: OUT + `/dlg-${w}.png` });
    await p.keyboard.press('Escape'); await p.waitForTimeout(300); await p.evaluate(() => document.querySelectorAll('.modal-bg,.modal-back,.mdl').forEach(x => x.remove()));
    // التحول إلى المعلم الممنوح مع إخفاء بند الاختبارات عن المعلمين
    const asT = async () => p.evaluate(async id => { const S = APP.S; S.school.settings = { ...(S.school.settings || {}), features: { ...((S.school.settings || {}).features || {}), assess: 'off' } }; S.me = S.staff.find(x => x.id === id); S.grants = await APP.api.moduleGrants(); APP.renderNav && APP.renderNav(); location.hash = '#/home'; await new Promise(r => setTimeout(r, 300)); location.hash = '#/assess'; }, tid);
    await asT(); await p.waitForTimeout(1800);
    const tabs = await p.$$eval('.tabs button', l => l.map(x => x.dataset.t)); ok(tabs.length === 1 && tabs[0] === 'paper', w + ': الممنوح يرى تبويب التصحيح فقط: ' + tabs.join(','));
    ok(/اختبار المالك/.test(await p.$eval('#asb', e => e.innerText)), w + ': الممنوح يرى اختبارات غيره في المدرسة');
    ok(!!(await p.$('#ppNew')) && !(await p.$('#ppGr')), w + ': ينشئ اختبارات ولا يرى نافذة المنح');
    await p.evaluate(() => APP.LS.set('pp_v', 'tbl')); await asT(); await p.waitForTimeout(1500);
    ok(/اختبار المالك/.test(await p.$eval('#asb', e => e.innerText)) && !(await p.$('[data-d]')), w + ': الممنوح لا يرى زر حذف الاختبار');
    await p.screenshot({ path: OUT + `/granted-${w}.png`, fullPage: true });
    // سحب الصلاحية
    await p.evaluate(async id => { await APP.api.revokeModule(id, 'paper'); }, tid); await asT(); await p.waitForTimeout(1500);
    ok(await p.evaluate(() => location.hash !== '#/assess' && !APP.NAV.filter(APP.navOK).some(n => n[0] === 'assess')), w + ': بعد السحب يختفي البند ولا يُفتح برابطه');
    await p.context().close();
  }
  ok(!errs.length, 'بلا أخطاء صفحة ' + errs.join(' | ').slice(0, 300)); await b.close(); console.log(fail ? 'FAILED ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
})();
