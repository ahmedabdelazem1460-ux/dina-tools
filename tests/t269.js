// القاعات الدائمة: صفحة المعلم «قاعتي الدائمة» + بطاقة المالك + ملء روابط الجداول الفارغة
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const errs = []; const W = process.argv[2] ? [+process.argv[2]] : [375, 768, 1440];
  for (const w of W) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 } }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(w + ': ' + e.message));
    const clean = () => p.evaluate(() => document.querySelectorAll('.nf-toastpush,.ovl').forEach(e => e.remove()));
    // —— المعلم ——
    await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="n.qahtani@dinaschool.com"]'); await p.waitForTimeout(1500);
    const hiddenBefore = await p.evaluate(() => !APP.NAV.find(n => n[0] === 'myroom')[2]());
    await p.evaluate(() => { const s = APP.S.school.settings = { ...(APP.S.school.settings || {}), tfeat: { ...((APP.S.school.settings || {}).tfeat || {}), rooms: true }, rooms: { on: true, mode: 'class', def: 'https://meet.google.com/aaa-bbbb-ccc', cls: {} } }; });
    const shown = await p.evaluate(() => !!APP.NAV.find(n => n[0] === 'myroom')[2]());
    await p.evaluate(() => location.hash = '#/myroom'); await p.waitForTimeout(800); await clean();
    const steps = await p.$$eval('.rm-steps li', x => x.length);
    await p.screenshot({ path: `p0/t269-teacher-${w}.png`, fullPage: true });
    await p.click('[data-t="zoom"]'); const zsteps = await p.$$eval('.rm-steps li', x => x.length);
    await p.fill('#rmUrl', 'http://bad'); await p.click('#rmSv'); await p.waitForTimeout(300); const rej = await p.evaluate(() => !!document.querySelector('#rmUrl.bad'));
    await p.fill('#rmUrl', 'https://zoom.us/j/1234567890'); await p.click('#rmSv'); await p.waitForTimeout(600);
    const cur = await p.$eval('.rm-cur', x => x.textContent.replace(/\s+/g, ' ').trim());
    const fill = await p.evaluate(() => { const me = APP.S.me.id; const h = APP.liveTable({ id: 'x', label: 'ت', tag: '', from: '2026-11-29', to: '2026-12-03', meta: { days: [0], periods: 1, times: [['08:00', '08:45']] }, cells: [{ c: 'C1', d: 0, p: 0, subject: 'م', teacher: 'ن' }, { c: 'C2', d: 0, p: 0, subject: 'م', link: 'https://x.test/own' }] }, { today: '2026-11-29', teacher: true }); return { hasTeacherLink: /zoom\.us\/j\/1234567890/.test(h) || /meet\.google/.test(h), keepsOwn: /x\.test\/own/.test(h), roomFor: APP.roomFor('C1', me) }; });
    const hs1 = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    // —— المالك ——
    const p2 = await (await b.newContext({ viewport: { width: w, height: 900 } })).newPage(); p2.on('pageerror', e => errs.push('owner ' + w + ': ' + e.message));
    await p2.goto('http://localhost:8766/index.html?demo=1'); await p2.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p2.waitForTimeout(1500);
    await p2.evaluate(() => location.hash = '#/tui'); await p2.waitForTimeout(1500);
    const card = await p2.evaluate(() => !!document.querySelector('#rmCard'));
    let bulk = '', saved = {};
    if (card) {
      await p2.evaluate(() => document.querySelectorAll('#rmCard details').forEach(d => d.open = true));
      await p2.fill('#rmDef', 'https://meet.google.com/zzz-yyyy-xxx'); await p2.click('#rmFill'); bulk = await p2.$eval('#rmBcR', x => x.textContent);
      await p2.screenshot({ path: `p0/t269-owner-${w}.png`, fullPage: true });
      await p2.check('#rmOn'); await p2.click('#rmSave'); await p2.waitForTimeout(800);
      saved = await p2.evaluate(() => { const r = (APP.S.school.settings || {}).rooms || {}; return { on: r.on, def: r.def, n: Object.keys(r.cls || {}).length }; });
    }
    const hs2 = await p2.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    console.log(w, JSON.stringify({ hiddenBefore, shown, steps, zsteps, rej, cur, fill, card, bulk, saved, hs1, hs2 }));
  }
  console.log('ERRS', errs); await b.close(); })();
