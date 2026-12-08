// روابط شاشات الفصول تُعتمد فوراً عند «إنشاء رابط»/«تجديد»/«إنشاء روابط كل الفصول» دون الضغط على «حفظ الإعدادات»
const { chromium } = require('playwright');
const BASE = 'file://' + require('path').resolve(__dirname, '..') + '/index.html?demo=1';
(async () => {
  const b = await chromium.launch(); const R = {}, errs = []; const ok = (k, v) => { R[k] = v; };
  for (const [w, h, tag] of [[1440, 900, 'd'], [768, 1000, 't'], [375, 800, 'm']]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => errs.push(tag + ':' + e.message));
    await p.goto(BASE); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2500);
    await p.evaluate(() => { const s = APP.S.school; s.settings = Object.assign({}, s.settings, { pickup: { mode: 'all', lat: 21.5, lng: 39.1, gate_on: true, cls: { on: true } } }); });
    await p.evaluate(() => { location.hash = '#/pcall'; }); await p.waitForTimeout(1200);
    await p.click('[data-pt="set"]'); await p.waitForTimeout(1200);
    const n = () => p.evaluate(() => Object.keys((APP.S.school.settings.pickup || {}).ctokens || {}).length);
    await p.click('.cl-row [data-cg]'); await p.waitForTimeout(800);
    ok(tag + 'oneSaved', await n());
    const first = await p.evaluate(() => Object.values(APP.S.school.settings.pickup.ctokens)[0]);
    ok(tag + 'openShown', await p.evaluate(() => !!document.querySelector('.cl-row a.btn[href*="call.html?t="]')));
    await p.click('#clAll'); await p.waitForTimeout(900);
    ok(tag + 'allSaved', [await n(), await p.evaluate(() => document.querySelectorAll('.cl-row').length)].join('/'));
    ok(tag + 'firstKept', await p.evaluate(f => Object.values(APP.S.school.settings.pickup.ctokens).includes(f), first));
    // تجديد
    await p.click('.cl-row [data-cg]'); await p.waitForTimeout(500);
    await p.evaluate(() => { const bs = [...document.querySelectorAll('button')].filter(x => x.textContent.trim() === 'تجديد' && x.offsetParent && !x.closest('.cl-row')); bs.length && bs[bs.length - 1].click(); }); await p.waitForTimeout(900);
    ok(tag + 'renewed', await p.evaluate(f => !Object.values(APP.S.school.settings.pickup.ctokens).includes(f), first));
    await p.evaluate(() => document.querySelector('#clBox').scrollIntoView()); await p.screenshot({ path: `p0/t372_${tag}.png` });
    ok(tag + 'noHScroll', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2));
    await p.close();
  }
  console.log(JSON.stringify(R, null, 1), errs.filter(e => !/ERR_TUNNEL|fonts/.test(e))); await b.close();
})();
