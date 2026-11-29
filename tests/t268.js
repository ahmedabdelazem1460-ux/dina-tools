// واجهة الرفع والمراجعة والاعتماد — node t268.js
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.setDefaultTimeout(590000);
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2000);
  await p.evaluate(() => { location.hash = '#/xsch'; }); await p.waitForTimeout(1500);
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('#xAuto')]);
  await fc.setFiles(['p0/a.pdf']);
  await p.waitForSelector('#xrB', { timeout: 590000 });
  await p.screenshot({ path: 'p0/t268-review-1440.png' });
  const info = await p.evaluate(() => ({ tabs: document.querySelectorAll('[data-k]').length, rows: document.querySelectorAll('#xrB .xr-row').length, red: document.querySelectorAll('#xrB [style*="C0392B"]').length }));
  console.log(JSON.stringify(info));
  await p.setViewportSize({ width: 375, height: 800 }); await p.waitForTimeout(400); await p.screenshot({ path: 'p0/t268-review-375.png' });
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.click('#xrOk'); await p.waitForTimeout(600); await p.locator('.ovl').last().locator('.btn:not(.ghost)').click(); await p.waitForTimeout(2000);
  console.log(await p.evaluate(() => document.querySelector('.toast, #toast, [role=status]') ? document.body.innerText.slice(0, 0) : ''), errs);
  await p.screenshot({ path: 'p0/t268-after-1440.png' }); await b.close(); })();
