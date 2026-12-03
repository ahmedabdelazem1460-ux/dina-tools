// اللجان: ألوان الصفوف + إجماليات + قاعدة عدم التجاور؛ جدول الاختبارات: مسمى مرن، حصص اختيارية، قائمة الصفوف — node t281.js
const { chromium } = require('playwright'); const fs = require('fs'); fs.mkdirSync('p281', { recursive: true });
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { APP.LS.set('lj_open', ''); location.hash = '#/lijan'; }); await p.waitForTimeout(1000);
  await p.click('#ljNew'); await p.click('#ljAll'); await p.waitForTimeout(400);
  // ٦ لجان كبيرة تكفي الجميع
  await p.click('[data-tb="rooms"]'); await p.waitForTimeout(300); await p.click('#ljBulk'); await p.fill('#bN', '2'); await p.fill('#bC', '30'); await p.click('#bGo'); await p.waitForTimeout(300);
  await p.click('[data-tb="seat"]'); await p.waitForTimeout(300);
  ok(await p.$eval('#qpAuto', e => e.checked), 'القاعدة التلقائية مفعّلة افتراضياً للتوزيع الجديد');
  await p.click('#sGo'); await p.waitForTimeout(800);
  const lg = await p.$$eval('#sV svg g.lj-lg text', t => t.map(x => x.textContent)); ok(lg.length === 3 && lg.every(x => /الإجمالي|:/.test(x)), 'مفتاح الألوان داخل الصورة الثلاثية: ' + lg.join(' | '));
  const fills = await p.$$eval('#sV g.lj-seat', gs => (() => { const lc = [...document.querySelectorAll('#sV g.lj-lg rect')].map(r => r.getAttribute('fill')); return lc.filter(c => gs.some(g => [...g.querySelectorAll('polygon')].some(q => q.getAttribute('fill') === c))); })()); ok(fills.length >= 3, 'ألوان مقاعد مختلفة (' + fills.length + ')');
  ok(await p.$('.lj-mx tfoot') !== null, 'صف الإجماليات تحت جدول التوزيع');
  ok((await p.$$('.lj-lgi em')).length >= 3, 'أعداد كل صف بجانب لونه');
  // القاعدة في تبويب الكروكي
  await p.click('[data-tb="map"]'); await p.waitForTimeout(500);
  const seqOf = async () => p.$$eval('.lj-plan tbody tr', trs => trs.map(tr => [...tr.querySelectorAll('input[data-pg]:checked')].map(i => i.value).join('+')));
  let seq = await seqOf(); console.log('seq', seq.map(s => s.slice(-6)));
  const used = seq.filter(Boolean); const adj = used.filter((s, i) => i && s === used[i - 1]).length;
  ok(new Set(used).size === 3, 'ثلاثة صفوف دراسية في الخطة'); ok(used[0] === used[used.length - 1], 'الأول والأخير لصف واحد عند ثلاثة صفوف');
  ok(adj === 0, 'لا يتجاور سطران لصف واحد');
  await p.screenshot({ path: 'p281/map_1440.png', fullPage: true });
  // اختيار صفّين فقط → تبادل
  await p.selectOption('#prEdge', 'none'); await p.waitForTimeout(300); seq = (await seqOf()).filter(Boolean); ok(seq.filter((s, i) => i && s === seq[i - 1]).length === 0, 'بلا حافة: ما زال بلا تجاور');
  // الترقيم بالأعمدة + زر التوزيع
  await p.click('[data-nm="col"]'); await p.waitForTimeout(500);
  const cf = await p.$('[data-yes]'); if (cf) await cf.click(); await p.waitForTimeout(400);
  ok(/على الأعمدة/.test(await p.$eval('#pgQuick', e => e.textContent)), 'زر التوزيع يتبع اختيار الأعمدة');
  await p.click('#pgQuick'); await p.waitForTimeout(400); seq = (await seqOf()).filter(Boolean); ok(seq.length > 3 && seq.filter((s, i) => i && s === seq[i - 1]).length === 0, 'بالأعمدة: بلا تجاور (' + seq.length + ' أعمدة)');
  await p.click('#pgAutoAll'); await p.waitForTimeout(400);
  // جدول الاختبارات
  await p.click('[data-tb="sched"]'); await p.waitForTimeout(500); await p.click('#hAdd'); await p.waitForTimeout(300);
  ok(await p.$('#exName') !== null, 'خانة مسمى الاختبار'); await p.fill('#exName', 'اختبارات الفترة الأولى');
  ok(await p.$('[data-per]') === null, 'قائمة الحصص مخفية افتراضياً'); await p.check('#enShow'); await p.waitForTimeout(300); ok(await p.$('[data-k="en"]') !== null, 'مسمى مستقل لكل يوم');
  await p.check('#perShow'); await p.waitForTimeout(200); await p.uncheck('#perShow');
  for (const [w, h] of [[1440, 900], [375, 700]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(300);
    await p.click('.ex-gp > summary'); await p.waitForTimeout(400);
    const r = await p.$eval('.ex-gp .pop', e => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, vw: innerWidth, vh: innerHeight, sh: e.scrollHeight, ch: e.clientHeight }; });
    ok(r.l >= 0 && r.r <= r.vw && r.t >= 0 && r.b <= r.vh, `قائمة الصفوف داخل الشاشة ${w}px`); console.log(JSON.stringify(r));
    await p.screenshot({ path: `p281/sched_${w}.png` }); await p.keyboard.press('Escape'); }
  console.log('errs', errs); ok(errs.length === 0, 'بلا أخطاء JS');
  await b.close(); process.exit(fail ? 1 : 0);
})();
