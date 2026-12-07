// توقيت خاص ليوم في الأسبوع: المحرر ← الحفظ ← محرك اليوم ← الملصق ← رؤوس الجداول
const { chromium } = require('playwright');
let bad = 0; const ok = (c, t, x) => { console.log((c ? '✓ ' : '✗ ') + t + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) bad++; };
(async () => {
  const b = await chromium.launch();
  for (const w of [1440, 768, 375]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(1500);
    await p.evaluate(() => { APP.LS.set('studio_t', 'bell'); location.hash = '#/studio'; }); await p.waitForTimeout(1800);
    await p.click('.bl-day > summary'); await p.selectOption('[data-dm="4"]', 'own'); await p.waitForTimeout(300);
    await p.fill('[data-dd="4"] [data-dk="start"]', '08:30'); await p.dispatchEvent('[data-dd="4"] [data-dk="start"]', 'change');
    await p.fill('[data-dd="4"] [data-dk="dur"]', '30'); await p.dispatchEvent('[data-dd="4"] [data-dk="dur"]', 'change');
    await p.waitForTimeout(2000);
    const r = await p.evaluate(() => {
      const sec = APP.section(), bb = APP.bell.bellOf(sec), s = APP.bell.baseSched(bb);
      const thu = DinaBell.dayPlan(sec, '2026-12-10', [], null), mon = DinaBell.dayPlan(sec, '2026-12-07', [], null);
      return { rule: !!(sec.bell.schedules.find(x => x.id === s.id).dayTimes || {})[4], thu: [thu.start, thu.items[0].dur, thu.name], mon: [mon.start, mon.items[0].dur], act: APP.bell.activeSched(bb, '2026-12-10').start, hdr: APP.bell.pRanges(0, null, sec).map(x => x.label + ' ' + x.txt), note: APP.bell.dayNote(s, sec), poster: APP.bell.posterHTML(sec, s, '').includes('أيام بتوقيت خاص') };
    });
    ok(r.rule, w + ': حُفظت القاعدة', r);
    ok(r.thu[0] === 510 && r.thu[1] === 30 && /الخميس/.test(r.thu[2]), w + ': الخميس بتوقيته', r.thu);
    ok(r.mon[0] !== 510 && r.mon[1] !== 30, w + ': باقي الأيام لم تتغير', r.mon);
    ok(r.act === '08:30', w + ': الجدول الساري الخميس بتوقيته', r.act);
    ok(r.hdr.length === 1 && !/الخميس/.test(r.hdr[0]), w + ': رؤوس الجداول بالتوقيت العام (اليوم المميز بأيقونته)', r.hdr);
    const bdg = await p.evaluate(() => APP.bell.dayBadge(4)); ok(/data-spd="4"/.test(bdg), w + ': أيقونة ⏱ ليوم الخميس', bdg);
    ok(r.poster && /الخميس/.test(r.note), w + ': الملصق يعرض اليوم الخاص');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ': بلا تمرير أفقي');
    await (await p.$('.bl-day')).screenshot({ path: `/tmp/t352_ed_${w}.png` });
    if (w === 1440) await (await p.$('#blPv')).screenshot({ path: '/tmp/t352_poster.png' });
    await p.selectOption('[data-dm="4"]', ''); await p.waitForTimeout(1800);
    ok(await p.evaluate(() => !APP.section().bell.schedules.some(s => s.dayTimes)), w + ': الإلغاء يعيد التوقيت العام');
    ok(!errs.length, w + ': بلا أخطاء', errs); await p.close();
  }
  await b.close(); console.log(bad ? bad + ' فشل' : 'كل الفحوص نجحت'); process.exit(bad ? 1 : 0);
})();
