const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const errs = []; const R = {};
  for (const w of [1440, 375]) {
    const p = await (await b.newContext({ viewport: { width: w, height: 900 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file:///home/claude/almenasa/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2500);
    await p.evaluate(() => { location.hash = '#/board'; }); await p.waitForTimeout(1500);
    // فرض حصة حالية
    await p.evaluate(() => { APP.curPeriod = () => 1; });
    await p.evaluate(() => { const t = [...document.querySelectorAll('button,.tab,[role=tab]')].find(x => /المتابعة اللحظية/.test(x.textContent)); t && t.click(); }); await p.waitForTimeout(1500);
    R['has' + w] = await p.evaluate(() => !!document.querySelector('#lvFree'));
    if (R['has' + w]) { await p.click('#lvFree summary'); await p.waitForTimeout(300); R['open' + w] = await p.evaluate(() => document.querySelector('#lvFree').open); R['txt' + w] = await p.evaluate(() => document.querySelector('#lvFree').innerText.slice(0, 200)); }
    await p.screenshot({ path: `p0/t273_${w}.png` }); await p.close();
  }
  console.log(JSON.stringify(R, null, 1), errs.filter(e => !/ERR_TUNNEL|fonts/.test(e))); await b.close(); })();
