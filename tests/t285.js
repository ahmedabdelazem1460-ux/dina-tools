// خطة أعمدة/صفوف المقاعد: عدد مرن لكل صف دراسي في كل عمود — node t285.js
const { chromium } = require('playwright'); const fs = require('fs'); fs.mkdirSync('p285', { recursive: true });
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { APP.LS.set('lj_open', ''); location.hash = '#/lijan'; }); await p.waitForTimeout(1000);
  await p.click('#ljNew'); await p.click('#ljAll'); await p.waitForTimeout(400);
  await p.click('[data-tb="rooms"]'); await p.waitForTimeout(300); await p.click('#ljBulk'); await p.fill('#bN', '2'); await p.fill('#bC', '30'); await p.click('#bGo'); await p.waitForTimeout(300);
  await p.click('[data-tb="seat"]'); await p.waitForTimeout(300); await p.click('#sGo'); await p.waitForTimeout(800);
  await p.click('[data-tb="map"]'); await p.waitForTimeout(500);
  await p.click('#pgClr'); await p.waitForTimeout(300);
  const info = async () => p.$$eval('.lj-plan tbody tr', trs => trs.map(tr => ({ g: [...tr.querySelectorAll('input[data-pg]:checked')].map(i => i.value), n: [...tr.querySelectorAll('input[data-pn]')].map(i => i.value), cap: tr.querySelector('td div.small').textContent })));
  const G = await p.$$eval('.lj-plan tbody tr:first-child input[data-pg]', is => is.map(i => i.value)); console.log('grades', G.length);
  // العمود ١: الصف الأول بعدد ٥، العمود ٢: نفس الصف بعدد ١
  const K = G[0];
  await p.check(`.lj-plan tbody tr:nth-child(1) input[data-pg][value="${K}"]`); await p.waitForTimeout(250);
  await p.fill('.lj-plan tbody tr:nth-child(1) input[data-pn]', '3'); await p.dispatchEvent('.lj-plan tbody tr:nth-child(1) input[data-pn]', 'change'); await p.waitForTimeout(300);
  await p.check(`.lj-plan tbody tr:nth-child(2) input[data-pg][value="${K}"]`); await p.waitForTimeout(250);
  await p.fill('.lj-plan tbody tr:nth-child(2) input[data-pn]', '1'); await p.dispatchEvent('.lj-plan tbody tr:nth-child(2) input[data-pn]', 'change'); await p.waitForTimeout(300);
  const st = await p.evaluate(K => { const rm = JSON.parse(JSON.stringify(window.__rm || {})); return null; }, K);
  const r = await info(); ok(r[0].n[0] === '3' && r[1].n[0] === '1', 'العددان محفوظان بعد إعادة الرسم: ' + r[0].n + ' / ' + r[1].n);
  // الأماكن الفعلية: مقاعد الصف الأول بالخط ١ = ٥ فقط
  const nm = await p.$eval(`.lj-plan tbody tr:nth-child(1) input[data-pg][value="${K}"]`, i => i.parentElement.childNodes[1].textContent.trim().split('(')[0].trim());
  const act = await p.$$eval('.lj-plan tbody tr', (trs, nm) => trs.map(tr => { const e = [...tr.querySelectorAll('td:last-child .lj-lgi')].find(x => x.textContent.includes(nm)); return e ? e.querySelector('em').textContent.trim() : '-'; }), nm);
  console.log('actual', nm, JSON.stringify(act)); ok(act[0] === '٣' && act[1] !== '-', 'التوزيع الفعلي للصف ' + nm + ': ٣ في العمود ١ و١ في العمود ٢ والباقي حيث يتبقى مكان');
  ok(/بقي/.test(await p.$eval('.lj-plan', e => e.closest('.card').textContent)), 'ملخص المتبقي لكل صف دراسي');
  // تجاوز السعة يُقيَّد
  await p.fill('.lj-plan tbody tr:nth-child(1) input[data-pn]', '99'); await p.dispatchEvent('.lj-plan tbody tr:nth-child(1) input[data-pn]', 'change'); await p.waitForTimeout(300);
  ok((await info())[0].n[0] === '4', 'العدد يُقيَّد بسعة الخط');
  await p.screenshot({ path: 'p285/map_1440.png', fullPage: true });
  for (const w of [768, 375]) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(300); await (await p.$('.lj-plan')).screenshot({ path: `p285/plan_${w}.png` }); }
  console.log('errs', errs); ok(errs.length === 0, 'بلا أخطاء JS');
  await b.close(); process.exit(fail ? 1 : 0);
})();
