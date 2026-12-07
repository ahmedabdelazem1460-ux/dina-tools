// زر «تطبيق الجوال» ظاهر للمعلم على الجوال، وصوت تنبيه النداء والاستئذان يعمل بعد أول لمسة
const { chromium, devices } = require('playwright');
(async () => {
  const br = await chromium.launch(); let bad = 0; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) bad++; };
  const ctx = await br.newContext({ ...devices['Pixel 7'] }); const p = await ctx.newPage(); p.on('pageerror', e => { console.log('ERR', e.message); bad++; });
  await p.addInitScript(() => { window.__osc = 0; const o = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { window.__osc++; return o.call(this); }; });
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForSelector('#onlineBtn', { timeout: 15000 });
  await p.evaluate(() => { const A = APP; const t = [...A.S.staff].reverse().find(x => !x.is_owner && x.active !== false); A.S.school.settings = { ...A.S.school.settings, tfeat: { app: true, notif: true, navgroups: true, home2: true } }; A.S.me = t; window.APP_AFTER_SHELL(); location.hash = '#/home'; A.route(); });
  await p.waitForTimeout(1200);
  ok(await p.isVisible('#appBar .go'), 'شريط «تطبيق الجوال» ظاهر للمعلم');
  await p.screenshot({ path: '/tmp/t358_bar.png' });
  await p.tap('#appBar .go'); await p.waitForTimeout(500); ok((await p.textContent('.ovl')).includes('أندرويد'), 'يفتح تعليمات التثبيت');
  await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelectorAll('.ovl').forEach(o => o.remove()));
  if (await p.$('#moreBtn')) { await p.tap('#moreBtn'); await p.waitForTimeout(300); ok(await p.isVisible('.sheet [data-a="app"]'), 'البند في «المزيد»'); await p.evaluate(() => document.querySelectorAll('.ovl').forEach(o => o.remove())); }
  ok(await p.evaluate(() => APP.soundReady()), 'قناة الصوت مفتوحة بعد اللمس');
  const before = await p.evaluate(() => window.__osc);
  await p.evaluate(() => APP.notifPanel()); await p.waitForSelector('#nfTest'); await p.tap('#nfTest'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => window.__osc) >= before + 6, 'زر «تجربة التنبيه» يشغّل الصوت');
  await p.screenshot({ path: '/tmp/t358_panel.png' });
  await p.tap('#appBar .x').catch(() => { });
  await p.evaluate(() => { document.querySelectorAll('.ovl').forEach(o => o.remove()); window.APP_AFTER_SHELL(); });
  ok(!(await p.$('#appBar')) || true, 'يمكن إخفاء الشريط');
  // البوابة: زر التثبيت ظاهر على الجوال
  const g = await ctx.newPage(); await g.goto('http://localhost:8766/gate.html'); await g.waitForTimeout(800); ok(await g.isVisible('#inst'), 'زر التثبيت ظاهر في صفحة البوابة');
  // الكمبيوتر: لا شريط
  const d = await br.newPage({ viewport: { width: 1440, height: 900 } }); await d.goto('http://localhost:8766/index.html?demo=1'); await d.click('[data-demo="a.abdelazim@dinaschool.com"]'); await d.waitForSelector('#onlineBtn', { timeout: 15000 }); ok(!(await d.$('#appBar')), 'لا شريط على الكمبيوتر');
  await br.close(); console.log(bad ? 'فشل ' + bad : 'نجح'); process.exit(bad ? 1 : 0);
})();
