// إدارة الطلاب ضمن «شؤون الطلاب»: القائمة، الإضافة، زوال التبويب القديم، ومنع غير المالك
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const errs = []; require('fs').mkdirSync('p0', { recursive: true });
  for (const w of [1440, 768, 375]) {
    const p = await (await b.newContext({ viewport: { width: w, height: 900 } })).newPage(); p.on('pageerror', e => errs.push(w + ':' + e.message));
    await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
    await p.evaluate(() => { location.hash = '#/stumgmt'; }); await p.waitForTimeout(2200);
    const r = await p.evaluate(() => ({ h2: (document.querySelector('#main h2') || {}).textContent, add: !!document.querySelector('#stAdd'), imp: !!document.querySelector('#stF'), grp: [...document.querySelectorAll('#nav .ng-g')].filter(g => g.querySelector('a[href="#/stumgmt"]')).map(g => g.querySelector('.ng-l').textContent), overflow: document.documentElement.scrollWidth > innerWidth + 1 }));
    console.log(w, JSON.stringify(r)); await p.screenshot({ path: `p0/t361_${w}.png` });
    if (w === 1440) {
      const n0 = await p.textContent('#main .sub');
      await p.click('#stAdd'); await p.fill('#sn', 'طالب تجريبي للاختبار'); await p.click('#sgo'); await p.waitForTimeout(1500);
      await p.evaluate(() => { location.hash = '#/home'; }); await p.waitForTimeout(500); await p.evaluate(() => { location.hash = '#/stumgmt'; }); await p.waitForTimeout(1500);
      console.log('count', n0.slice(0, 20), '->', (await p.textContent('#main .sub')).slice(0, 20));
      await p.evaluate(() => { APP.LS.set('atttab', 'students'); location.hash = '#/attendance'; }); await p.waitForTimeout(2000);
      console.log('att tabs', await p.$$eval('#main .tabs button', a => a.map(x => x.textContent).join('|')));
      await p.evaluate(() => { APP.S.me = Object.assign({}, APP.S.me, { is_owner: false }); location.hash = '#/stumgmt'; }); await p.waitForTimeout(1200);
      console.log('non-owner', await p.evaluate(() => location.hash + ' add=' + !!document.querySelector('#stAdd')));
    }
  }
  console.log('ERRS', errs); await b.close(); })();
