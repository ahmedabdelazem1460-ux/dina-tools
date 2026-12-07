// إضافة القسم العالمي: المعالج ← القسم والفصول والتوقيت ← يظهر في الخيارات وأدوات البحث
const { chromium } = require('playwright');
let bad = 0; const ok = (c, t, x) => { console.log((c ? '✓ ' : '✗ ') + t + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) bad++; };
(async () => {
  const b = await chromium.launch();
  for (const w of [1440, 375]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(1500);
    await p.evaluate(() => { APP.LS.set('admtab', 'org'); location.hash = '#/admin'; }); await p.waitForTimeout(1500);
    await p.click('#nsi'); for (const n of ['KG1 A', 'Grade 1 A', 'Grade 1 B']) { await p.fill('.modal [data-custom]', n); await p.click('.modal [data-addc]'); } await p.screenshot({ path: `/tmp/t353_wiz_${w}.png` });
    await p.click('#iwGo'); await p.waitForTimeout(1500);
    const r = await p.evaluate(async () => { const s = APP.S.sections.find(x => x.name === 'القسم العالمي'); const c = s ? await APP.api.list('classes', { section_id: s.id }) : []; return { s: !!s, n: c.length, st: c.map(x => x.stage + '/' + x.class_label), bell: !!(s && s.bell), opt: [...document.querySelectorAll('select option')].some(o => /العالمي/.test(o.textContent)) }; });
    ok(r.s && r.n === 3, w + ': أُنشئ القسم بفصوله', r); ok(r.opt, w + ': يظهر في قائمة الأقسام', r.opt);
    // أدوات البحث في لوحة البوابة
    await p.evaluate(() => { location.hash = '#/pcall'; }); await p.waitForTimeout(1500);
    const hasBtn = await p.getByText('بحث ونداء', { exact: false }).count();
    if (hasBtn) { await p.getByText('بحث ونداء', { exact: false }).first().click(); await p.waitForTimeout(800); ok(/العالمي/.test(await p.locator('body').innerText()), w + ': القسم العالمي ضمن مرشحات البحث'); await p.screenshot({ path: `/tmp/t353_search_${w}.png` }); }
    else ok(false, w + ': زر البحث غير ظاهر');
    ok(!errs.length, w + ': بلا أخطاء', errs); await p.close();
  }
  await b.close(); console.log(bad ? bad + ' فشل' : 'كل الفحوص نجحت'); process.exit(bad ? 1 : 0);
})();
