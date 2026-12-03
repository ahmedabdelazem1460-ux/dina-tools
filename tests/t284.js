const { chromium } = require('playwright'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { APP.LS.set('as_t', 'paper'); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
  const nb = await p.$('#ppNew'); ok(!!nb, 'زر اختبار جديد'); await nb.click(); await p.waitForTimeout(600);
  await p.click('[data-pre="b"]'); await p.waitForTimeout(400);
  ok((await p.$$('.pe-part')).length === 4, 'النموذج الجاهز أنشأ ٤ أقسام');
  ok(await p.$eval('#peTot', e => /٦٦|66/.test(e.textContent) && !/أكبر/.test(e.textContent)), 'الإجمالي ٦٦ بلا تحذير: ' + await p.$eval('#peTot', e => e.textContent));
  const k = await p.$('[data-pk="0"]'); await k.fill('20'); await k.dispatchEvent('change'); await p.waitForTimeout(300);
  ok(await p.$eval('[data-pk="0"]', e => e.value === '20'), 'عدد الأسئلة في العمود يُحفظ');
  await p.selectOption('[data-pv="1"]', 'v'); await p.waitForTimeout(300); ok(await p.$eval('[data-pk="1"]', e => e.closest('label').textContent.includes('في الصف')), 'تسمية الحقل تتبع الاتجاه');
  for (const w of [1440, 768, 375]) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(300); await p.screenshot({ path: `p283/editor_${w}.png` });
    const ov = await p.evaluate(() => { const m = document.querySelector('.modal'); return m ? m.scrollWidth > m.clientWidth + 2 : false; }); ok(!ov, `بلا تمرير أفقي ${w}`); }
  ok(errs.length === 0, 'بلا أخطاء JS ' + errs.join('|')); await b.close(); process.exit(fail ? 1 : 0); })();
