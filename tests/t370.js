// «وضع التجمع»: إعدادات المالك (اعتماد/وقت) وشاشة الفصل تعرض كل الفصول — ثلاثة مقاسات
const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch(), errs = []; let fail = 0;
  const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fail++; };
  const G = () => APP.S.school.settings.pickup.gather.groups;
  for (const w of [1440, 768, 375]) {
    const p = await br.newPage({ viewport: { width: w, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForSelector('#onlineBtn', { timeout: 15000 });
    await p.evaluate(() => location.hash = '#/pcall'); await p.waitForSelector('[data-pt=gath]'); await p.click('[data-pt=gath]'); await p.waitForSelector('[data-gs]');
    ok(await p.locator('.ga-help').count() === 1, `${w}: شرح الإعدادات`);
    await p.locator('[data-gs]').first().click(); await p.waitForSelector('[data-g="0"]');
    ok(await p.evaluate(`(${G})()[0].classes.length > 1`), `${w}: مجموعة قسم بكل فصوله`);
    await p.click('[data-g="0"] [data-gt]'); await p.waitForSelector('.ga-card.live');
    ok(await p.evaluate(`!!(${G})()[0].on`), `${w}: اعتماد التجميع`);
    await p.click('[data-g="0"] [data-gt]'); await p.waitForSelector('.ga-card:not(.live)');
    ok(await p.evaluate(`!(${G})()[0].on && !!(${G})()[0].off`), `${w}: إنهاء التجمع`);
    await p.check('[data-ga]');
    const R = p.locator('[data-gday]');
    ok(await R.count() >= 5, `${w}: صف لكل يوم`);
    await R.nth(0).locator('[data-gm]').selectOption('bell'); await R.nth(0).locator('[data-goff]').selectOption('-10');
    ok(/:/.test(await R.nth(0).locator('[data-gpv]').innerText()), `${w}: معاينة وقت الجدول المعتمد`);
    await p.click('[data-gcp]');
    const dw = await p.evaluate(() => new Date(Date.now() + 3 * 3600e3).getUTCDay());
    const row = p.locator(`[data-gday="${dw}"]`);
    if (await row.count()) { await row.locator('[data-gm]').selectOption('time'); await row.locator('[data-gf]').fill('00:00'); }
    else { await p.evaluate(d => { const g = APP.S.school.settings.pickup.gather.groups[0]; }, dw); }
    await p.click('[data-gv]'); await p.waitForTimeout(600);
    ok(await p.evaluate(`(g => g.auto && g.week[0].m === 'bell' && g.week[0].off === -10 && g.week[1].m === 'bell' && !g.days)((${G})()[0])`) || dw === 0, `${w}: حفظ الأسبوع (بالجدول ونسخ الأيام)`);
    if (await p.evaluate(() => new Date(Date.now() + 3 * 3600e3).getUTCDay()) < 5) ok(await p.locator('.ga-card.live').count() === 1, `${w}: الوقت الجديد يعمل حتى بعد إيقاف اليوم`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${w}: بلا تمرير أفقي`);
    await p.screenshot({ path: `/tmp/t370_set_${w}.png`, fullPage: true });
    await p.click('[data-pt=today]'); await p.waitForSelector('[data-gq]'); ok(/التجميع/.test(await p.innerText('.ga-bar')), `${w}: «التجميع الآن» في لوحة البوابة`);
    ok(await p.evaluate(() => { const b = [...document.querySelectorAll('.ga-bar button')]; return b.length === APP.S.sections.length && APP.S.sections.every(s => b.some(x => x.textContent.includes(s.name))); }), `${w}: زر «التجميع الآن» مستقل لكل قسم`);
    ok(!(await p.$('[data-gms]')), `${w}: لا دمج للأقسام`);
    await p.locator('[data-gnew]').first().click(); await p.waitForTimeout(700); ok(await p.evaluate(`(${G})().some(g => g.on)`), `${w}: التجميع الآن لقسم`);
    await p.close();
  }
  const mk = (i, n, cl, st) => ({ id: String(i), status: st || 'called', name: n, class: cl, class_id: 'c' + i, at: new Date(Date.now() - (60 - i) * 1000).toISOString(), trail: [], recalls: 0 });
  const calls = [mk(1, 'عبد الله محمد القحطاني', 'الأول الابتدائي أ'), mk(2, 'سلمان فهد الحربي', 'الثالث الابتدائي ب'), mk(3, 'يزيد خالد الغامدي', 'السادس الابتدائي أ'), mk(4, 'ريان علي الزهراني', 'الثاني المتوسط ج'), mk(5, 'تركي سعد العتيبي', 'الأول المتوسط أ', 'released')];
  for (const [w, h] of [[1440, 810], [768, 1024], [375, 800]]) {
    const p = await br.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => errs.push(e.message));
    let gather = { names: 'قسم البنين' };
    await p.route('**/rest/v1/rpc/**', r => { const u = r.request().url(); r.fulfill({ json: /pickup_screen(\?|$)/.test(u) ? { locked: true, school: 'x', voice: false, gather, cls: { on: true }, classes: [{ id: 'c1', name: 'الأول الابتدائي أ' }], calls } : u.includes('screen_day') ? { error: 'x' } : { ok: true } }); });
    await p.goto('http://localhost:8766/call.html?t=abc'); await p.click('#go'); await p.waitForSelector('#gatB');
    ok(/قسم البنين/.test(await p.innerText('#gatB')) && await p.locator('.call').count() === 5, `${w}: الشاشة تعرض كل الفصول`);
    ok(!(await p.$('#pop')) && (await p.locator('.call .cl').allInnerTexts()).includes('الثاني المتوسط ج'), `${w}: قائمة بأسماء الفصول بلا نافذة تحجبها`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${w}: بلا تمرير أفقي`);
    await p.screenshot({ path: `/tmp/t370_scr_${w}.png` });
    gather = null; calls.length; await p.waitForSelector('#gatB', { state: 'detached', timeout: 12000 }); ok(!!(await p.$('#pop')), `${w}: بعد الانتهاء يعود التنبيه المعتاد`);
    await p.close();
  }
  { // الشاشة تبدأ التجمع عند نهاية آخر حصة بالجدول المعتمد
    const p = await br.newPage({ viewport: { width: 1440, height: 810 } }); p.on('pageerror', e => errs.push(e.message)); let went = 0;
    await p.route('**/rest/v1/rpc/**', r => { const u = r.request().url();
      if (u.includes('pickup_gather_go')) { went++; return r.fulfill({ json: { ok: true } }); }
      if (u.includes('screen_day')) return r.fulfill({ json: { now: new Date().toISOString(), day: new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10), bell: { schedules: [{ id: 's', name: 'حضوري', start: '00:00', dur: 1, np: 1 }], def: 's' }, periods: 1, days: 7, disp: [], class: { id: 'c1', name: 'أ' }, slots: [] } });
      r.fulfill({ json: /pickup_screen(\?|$)/.test(u) ? { locked: true, school: 'x', voice: false, gdue: went ? [] : [{ id: 'g1', off: 0 }], cls: { on: true }, classes: [{ id: 'c1', name: 'أ' }], calls: [] } : { ok: true } }); });
    await p.goto('http://localhost:8766/call.html?t=abc'); await p.click('#go'); await p.waitForTimeout(9000);
    ok(went === 1, 'الشاشة طلبت بدء التجمع مرة واحدة بعد نهاية آخر حصة');
    await p.close();
  }
  console.log(errs.length ? 'أخطاء: ' + [...new Set(errs)].join(' | ') : 'بلا أخطاء'); await br.close(); process.exit(fail || errs.length ? 1 : 0);
})();
