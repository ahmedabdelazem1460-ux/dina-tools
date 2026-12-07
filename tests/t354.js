// «خط سير النداء»: الإعدادات تُحفظ وتغيّر سلوك البوابة وشاشة الفصل — ثلاثة مقاسات
const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch(), errs = []; let fail = 0;
  const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fail++; };
  for (const w of [1440, 768, 375]) {
    const p = await br.newPage({ viewport: { width: w, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForSelector('#onlineBtn', { timeout: 15000 });
    await p.evaluate(() => location.hash = '#/pcall'); await p.waitForSelector('[data-pt=gset]'); await p.click('[data-pt=gset]'); await p.click('#gsQuick'); await p.click('#qsGo'); await p.waitForSelector('.pill.st-approved');
    await p.click('[data-pt=gset]'); await p.waitForSelector('#gsFlow');
    ok(/موافقة/.test(await p.innerText('#fwPath')) && await p.isHidden('#fwExc'), `${w}: المسار يعرض الموافقة`);
    await p.check('#gsDirect'); ok(!/موافقة/.test(await p.innerText('#fwPath')) && await p.isVisible('#fwExc'), `${w}: المباشر يحذفها ويظهر الاستثناءات`);
    await p.locator('[data-nr]').first().check(); await p.check('#fwNeed'); await p.selectOption('#fwGap', '60'); await p.selectOption('#fwDone', '5');
    await p.locator('#gsFlow').screenshot({ path: `/tmp/t354_set_${w}.png` });
    await p.click('#gsSave2'); await p.waitForTimeout(600);
    ok(await p.evaluate(() => { const c = APP.S.school.settings.pickup, f = c.flow; return c.direct && f.need_release && f.urge && f.urge_gap === 60 && f.done_min === 5 && f.need_reasons.length === 1 && c.stages.release && c.gate_on; }), `${w}: حُفظ خط السير`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${w}: بلا تمرير أفقي`);
    await p.click('[data-pt=today]'); await p.waitForSelector('#gkFind'); await p.click('#gkFind'); await p.waitForSelector('#pkQ');
    await p.locator('#pkL [data-g]').first().click(); await p.locator('#pkL .gk-row').first().click(); await p.click('#pkOk'); await p.waitForSelector('.gk-c');
    const t = await p.locator('.gk-c').first().innerText(); ok(/استعجال/.test(t) && !/تأكيد التسليم/.test(t) && /بعد تأكيد خروجه/.test(t), `${w}: لا تسليم قبل الخروج`);
    await p.click('[data-a=recall]'); await p.waitForTimeout(300); await p.click('[data-a=recall]'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => APP.__pickDemo.calls[0].recalls === 1), `${w}: مهلة بين استعجالين`);
    await p.click('[data-a=release]'); await p.waitForTimeout(600); ok(/تأكيد التسليم/.test(await p.locator('.gk-c').first().innerText()), `${w}: يظهر التسليم بعد الخروج`);
    // إيقاف المرحلة والاستعجال
    await p.click('[data-pt=gset]'); await p.waitForSelector('#gsFlow'); await p.uncheck('#fwRel'); await p.uncheck('#fwUrge'); ok(await p.isDisabled('#fwNeed') && !/خرج/.test(await p.innerText('#fwPath')), `${w}: إيقاف مرحلة الخروج`);
    await p.click('#gsSave2'); await p.waitForTimeout(500); await p.evaluate(() => { APP.__pickDemo.calls.length = 0; });
    await p.click('[data-pt=today]'); await p.waitForSelector('#gkFind'); await p.click('#gkFind'); await p.waitForSelector('#pkQ'); await p.locator('#pkL [data-g]').first().click(); await p.locator('#pkL .gk-row').first().click(); await p.click('#pkOk'); await p.waitForSelector('.gk-c');
    const t2 = await p.locator('.gk-c').first().innerText(); ok(/تأكيد التسليم/.test(t2) && !/استعجال|خرج من الفصل/.test(t2), `${w}: البطاقة بلا استعجال ولا خروج`);
    await p.close();
  }
  // شاشة الفصل حين لا تُستخدم مرحلة الخروج
  { const p = await br.newPage({ viewport: { width: 1440, height: 800 } }); p.on('pageerror', e => errs.push(e.message));
    await p.route('**/rest/v1/rpc/**', r => r.fulfill({ json: r.request().url().includes('pickup_screen') && !r.request().url().includes('ack') ? { locked: true, school: 'x', voice: false, rel: false, flow: { who: false }, classes: [{ id: 'c', name: 'ف' }], calls: [{ id: '1', status: 'called', name: 'سعد', at: new Date().toISOString(), trail: [] }] } : { error: 'x' } }));
    await p.goto('http://localhost:8766/call.html?t=abc'); await p.click('#go'); await p.waitForSelector('#pop');
    ok(/تم الاطلاع/.test(await p.innerText('#pop')) && !(await p.$('[data-r]')), 'الشاشة: بلا زر خروج'); await p.click('#pop button'); await p.waitForTimeout(6500); ok(!(await p.$('#pop')), 'الشاشة: «تم الاطلاع» يغلق ولا يعود'); await p.close(); }
  console.log(errs.length ? 'أخطاء: ' + [...new Set(errs)].join(' | ') : 'بلا أخطاء'); await br.close(); process.exit(fail || errs.length ? 1 : 0);
})();
