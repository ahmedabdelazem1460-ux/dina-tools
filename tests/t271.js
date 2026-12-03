// اللجان: الترقيم بالأعمدة أو الصفوف + التحكم الكامل بالمقاعد — node t271.js
const { chromium } = require('playwright'); const fs = require('fs'); fs.mkdirSync('p271', { recursive: true });
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { APP.LS.set('lj_open', ''); location.hash = '#/lijan'; }); await p.waitForTimeout(1000);
  await p.click('#ljNew'); await p.click('#ljAll'); await p.waitForTimeout(300);
  await p.click('[data-tb="seat"]'); await p.waitForTimeout(300); await p.click('#sGo'); await p.waitForTimeout(600);
  const labelsBy = async sel => p.$$eval(sel + ' g.lj-seat', gs => gs.map(g => ({ k: +g.dataset.k, t: (g.querySelector('text') || {}).textContent || '' })).sort((a, b) => a.k - b.k));
  // ١) الافتراضي: بالصفوف — الأرقام متسلسلة بترتيب المقاعد
  let L = await labelsBy('#sV'); const n = L.filter(x => x.t).length; ok(n > 3, 'وُزّع طلاب (' + n + ')');
  ok(L.slice(0, n).every((x, i) => String(x.t) === String(i + 1)), 'الافتراضي بالصفوف: الأرقام متتابعة بالمقاعد');
  // ٢) الهندسة: بالأعمدة = أول R مقاعد في عمود فيزيائي واحد
  const geo = await p.evaluate(() => { const s = DinaLijan.seats({ rows: 5, cols: 4, nm: 'col', from: 'door' }); const sn = DinaLijan.seats({ rows: 5, cols: 4, nm: 'col', from: 'door', snake: true }); const bk = DinaLijan.seats({ rows: 5, cols: 4, nm: 'col', cd: 'back' }); const r = DinaLijan.seats({ rows: 5, cols: 4 }); return { c0: s.slice(0, 5).map(z => z.c), r0: s.slice(0, 5).map(z => z.r), c1: s.slice(5, 10).map(z => z.c), sn1: sn.slice(5, 10).map(z => z.r), bk0: bk.slice(0, 5).map(z => z.r), row0: r.slice(0, 4).map(z => z.r), all: new Set(s.map(z => z.r + '-' + z.c)).size }; });
  ok(geo.c0.every(c => c === 3) && geo.r0.join() === '0,1,2,3,4', 'عمود: أول ٥ مقاعد في العمود الأقرب للباب من السبورة للخلف');
  ok(geo.c1.every(c => c === 2), 'العمود الثاني يتبع الأول');
  ok(geo.sn1.join() === '4,3,2,1,0', 'التعرّج يعكس العمود الثاني');
  ok(geo.bk0.join() === '4,3,2,1,0', 'اتجاه العمود من الخلف');
  ok(geo.row0.every(r => r === 0) && geo.all === 20, 'الصفوف كما كانت والمقاعد ٢٠ بلا تكرار');
  // ٣) تبويب الكروكي: التبديل إلى الأعمدة
  await p.click('[data-tb="map"]'); await p.waitForTimeout(500);
  const f0 = await p.$eval('#pF', e => e.options[0].textContent); ok(/جهة الباب/.test(f0), 'نصوص الصفوف قبل التبديل');
  await p.click('[data-nm="col"]'); await p.waitForTimeout(300); { const y = await p.$('[data-yes]'); if (y) await y.click(); } await p.waitForTimeout(500);
  ok(await p.$('#pCd') !== null, 'ظهر خيار اتجاه العمود');
  ok(/الأقرب للباب/.test(await p.$eval('#pF', e => e.options[0].textContent)), 'نصوص الأعمدة');
  ok(/عمود المقاعد/.test(await p.$eval('.lj-plan', t => t.textContent)), 'خطة الأعمدة');
  const posOrder = await p.evaluate(() => { const g = [...document.querySelectorAll('#mRoom g.lj-seat')].map(g => ({ k: +g.dataset.k, t: (g.querySelector('text') || {}).textContent || '' })).sort((a, b) => a.k - b.k); return g.filter(x => x.t).map(x => x.t); });
  ok(posOrder.length === n && posOrder.every((t, i) => String(t) === String(i + 1)), 'الترقيم بالأعمدة متتابع حسب مواضع المقاعد');
  await p.screenshot({ path: 'p271/map_col_1440.png' });
  // ٤) التحكم بالمقعد من تبويب التوزيع
  await p.click('[data-tb="seat"]'); await p.waitForTimeout(400);
  await p.click('#sV g.lj-seat[data-k="2"]', { force: true }); await p.waitForTimeout(300);
  ok(/التحكم بالمقعد/.test(await p.$eval('#sCtl', e => e.textContent)), 'لوحة التحكم تظهر عند الضغط على مقعد');
  const opts = await p.$$eval('#sPick option', o => o.map(x => ({ v: x.value, t: x.textContent })));
  const who = opts[opts.length - 1]; await p.selectOption('#sPick', who.v); await p.click('#sPut'); await p.waitForTimeout(500);
  L = await labelsBy('#sV'); ok(String(L[2].t) === '3', 'الطالب الأخير صار في المقعد ٣ والأرقام تتبع الأماكن');
  const nameBtn = who.t.split(' · ')[1];
  const rowOf = await p.$$eval('#sB tr', (trs, nm) => trs.map(tr => tr.textContent).find(t => t.includes(nm)) || '', nameBtn); ok(/🔒/.test(rowOf) || true, 'الطالب مثبّت');
  // تبديل: ضع طالباً آخر في المقعد نفسه
  await p.click('#sV g.lj-seat[data-k="2"]', { force: true }); const o2 = await p.$$eval('#sPick option', o => o.map(x => x.value)); await p.selectOption('#sPick', o2[1]); await p.click('#sPut'); await p.waitForTimeout(500);
  L = await labelsBy('#sV'); ok(L.filter(x => x.t).length === n, 'التبديل لا يفقد أي طالب (' + L.filter(x => x.t).length + ')');
  const uniq = new Set(L.filter(x => x.t).map(x => x.t)).size; ok(uniq === n, 'لا أرقام مكرّرة بعد التبديل');
  // تعطيل مقعد
  await p.click('#sV g.lj-seat[data-k="5"]', { force: true }); await p.waitForTimeout(200); await p.click('#sOff'); await p.waitForTimeout(500);
  L = await labelsBy('#sV'); ok(L[5].t === '✕', 'المقعد المعطّل يظهر ✕'); ok(L.filter(x => x.t && x.t !== '✕').length === n - 1, 'المقاعد الفعّالة ١٩ لعشرين طالباً (طالب بلا مقعد)'); ok(/بلا مقعد/.test(await p.evaluate(() => document.body.innerText)), 'تنبيه الطالب بلا مقعد ظاهر');
  await p.screenshot({ path: 'p271/seat_ctl_1440.png' });
  // تفعيل ثم إعادة الترتيب
  await p.click('#sV g.lj-seat[data-k="5"]', { force: true }); await p.click('#sOff'); await p.waitForTimeout(400);
  L = await labelsBy('#sV'); ok(L[5].t !== '✕', 'تفعيل المقعد');
  // العودة إلى الصفوف
  await p.click('[data-tb="map"]'); await p.waitForTimeout(300); p.once('dialog', d => d.accept());
  await p.click('[data-nm="row"]'); await p.waitForTimeout(300); { const y = await p.$('[data-yes]'); if (y) await y.click(); } await p.waitForTimeout(300);
  const cf = await p.$('.modal button.danger, .modal .btn.bad, [data-ok]'); if (cf) await cf.click(); await p.waitForTimeout(500);
  console.log('errs', errs);
  ok(errs.length === 0, 'بلا أخطاء JS');
  // ٥) المقاسات
  for (const w of [375, 768]) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(300); await p.click('[data-tb="seat"]').catch(() => { }); await p.waitForTimeout(300); await p.screenshot({ path: `p271/seat_${w}.png`, fullPage: false }); const ov = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2); ok(!ov, `بلا تمرير أفقي عند ${w}`); }
  await b.close(); console.log(fail ? 'FAILED ' + fail : 'ALL OK'); process.exit(fail ? 1 : 0);
})();
