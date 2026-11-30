// الإشراف والمناوبة: الجدول بالتواريخ، الأسماء الخارجية والاستبدال، التعارض والاقتراح، الطباعة الموحّدة، التحكم في الظهور
// الاستخدام: node t272.js /مسار/seed_test.json
const { chromium } = require('playwright'); const fs = require('fs');
const BASE = 'file:///home/claude/almenasa/index.html?demo=1';
const seed = JSON.parse(fs.readFileSync(process.argv[2] || '/home/claude/patch/seed_test.json', 'utf8'));
(async () => {
  const b = await chromium.launch(); const R = {}, errs = []; const ok = (k, v) => { R[k] = v; };
  for (const [w, h, tag] of [[1440, 900, 'd'], [375, 800, 'm']]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => errs.push(tag + ':' + e.message));
    await p.goto(BASE); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2500);
    await p.evaluate(cfg => { const o = APP.api.rpc; APP.api.rpc = async (n, a) => n === 'save_duty' ? a.p_duty : n === 'duty_check' ? null : o.call(APP.api, n, a); APP.section().duty = JSON.parse(JSON.stringify(cfg)); window.__printed = []; APP.printDoc = (t, s, html) => window.__printed.push({ t, s, html }); }, seed);
    const open = async tab => { await p.evaluate(t => { APP.LS.set('du_t', t); location.hash = '#/home'; }, tab); await p.waitForTimeout(150); await p.evaluate(() => { location.hash = '#/duty'; }); await p.waitForTimeout(1200); };
    const noHScroll = async k => ok(tag + k, await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2));
    await open('roster');
    const k0 = await p.evaluate(() => Object.keys(APP.section().duty.roster)[0]);
    const n0 = await p.evaluate(k => APP.section().duty.roster[k].length, k0);
    await p.click(`[data-ad="${k0}"]`); await p.waitForTimeout(500);
    ok(tag + 'added', await p.evaluate(k => APP.section().duty.roster[k].length, k0) - n0);
    const sel = await p.$(`[data-k="${k0}|${n0}"]`); ok(tag + 'extraSelect', !!sel);
    const t = await p.evaluate(() => APP.section().duty.guests[0].id);
    await p.selectOption(`[data-k="${k0}|${n0}"]`, t); await p.waitForTimeout(500);
    ok(tag + 'extraSet', await p.evaluate(([k, n]) => APP.section().duty.roster[k][n], [k0, n0]) === t);
    await p.click(`[data-rm="${k0}|${n0}|1"]`); await p.waitForTimeout(500);
    ok(tag + 'extraRemoved', await p.evaluate(k => APP.section().duty.roster[k].length, k0) === n0);
    await p.click(`[data-rm="${k0}|0|0"]`); await p.waitForTimeout(500);
    ok(tag + 'cleared', await p.evaluate(k => APP.section().duty.roster[k][0], k0) === null);
    ok(tag + 'colors', await p.$$eval('.du-g tr[class*="du-c"]', l => [...new Set(l.map(x => (x.className.match(/du-c\d/) || [])[0]))]));
    await p.evaluate(() => document.querySelector(".du-g").scrollIntoView()); await p.screenshot({ path: `p0/t274_${tag}.png` });
    await p.close();
  }
  console.log(JSON.stringify(R, null, 1), errs.filter(e => !/ERR_TUNNEL|fonts/.test(e))); await b.close();
})();
