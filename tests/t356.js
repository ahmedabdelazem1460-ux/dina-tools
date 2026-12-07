// إلغاء الاستئذان: زر التأكيد ظاهر، و«تراجع»، وتوثيق من طلب ومن ألغى — ثلاثة مقاسات
const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch(), errs = []; let fail = 0;
  const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fail++; };
  for (const w of [1440, 768, 375]) {
    const p = await br.newPage({ viewport: { width: w, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForSelector('#onlineBtn', { timeout: 15000 });
    await p.evaluate(() => location.hash = '#/pcall'); await p.waitForSelector('[data-pt=gset]'); await p.click('[data-pt=gset]'); await p.click('#gsQuick'); await p.click('#qsGo'); await p.waitForSelector('.pill.st-approved');
    await p.click('[data-pt=today]'); await p.waitForSelector('#gkFind'); await p.getByRole('tab', { name: /استئذان/ }).click(); await p.click('#lvPick'); await p.waitForSelector('#pkQ');
    await p.locator('#pkL [data-g]').first().click(); await p.locator('#pkL .gk-row').first().click();
    const solid = s => p.$eval(s, e => getComputedStyle(e).backgroundImage !== 'none' || getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)');
    ok(await solid('#pkOk'), `${w}: زر اختيار الطالب ملوّن`); await p.click('#pkOk');
    await p.locator('#lvP [data-p]').first().click(); await p.locator('[data-rs]').first().click(); await p.click('#lvGo'); await p.waitForSelector('.gk-c');
    ok(/طلب الاستئذان:/.test(await p.locator('.gk-c').first().innerText()), `${w}: يظهر من طلب`);
    await p.click('[data-a=cancel]'); await p.waitForSelector('#atok');
    ok(await solid('#atok') && /تأكيد الإلغاء/.test(await p.innerText('#atok')) && await p.isVisible('#atno'), `${w}: زرا التأكيد والتراجع ظاهران`);
    await p.locator('.gk-sh').screenshot({ path: `/tmp/t356_dlg_${w}.png` });
    await p.click('#atno'); ok(!(await p.$('#atok')) && !!(await p.$('[data-a=cancel]')), `${w}: التراجع لا يلغي`);
    await p.click('[data-a=cancel]'); await p.locator('.gk-sh [data-q]').first().click(); await p.click('#atok'); await p.waitForTimeout(700);
    await p.click('[data-f=closed]'); const t = await p.locator('.gk-c').first().innerText();
    ok(/طلب الاستئذان:/.test(t) && /ألغاه:/.test(t) && /أُرسل بالخطأ/.test(t), `${w}: من طلب ومن ألغى ولماذا`);
    await p.locator('.gk-c').first().screenshot({ path: `/tmp/t356_card_${w}.png` });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${w}: بلا تمرير أفقي`);
    await p.click('[data-pt=log]'); await p.waitForSelector('#lgL table'); ok(/ألغاه:/.test(await p.innerText('#lgL table')), `${w}: السجل يوثّق الإلغاء`);
    await p.close();
  }
  console.log(errs.length ? 'أخطاء: ' + [...new Set(errs)].join(' | ') : 'بلا أخطاء'); await br.close(); process.exit(fail || errs.length ? 1 : 0);
})();
