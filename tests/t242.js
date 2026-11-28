// زحف على كل صفحات المنصة على مدارسيرا (db=core) بحثاً عن بقايا دينا — node t242.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?db=core&demo=1'); await p.waitForTimeout(800);
  const dm = await p.$('[data-demo]'); if (dm) await dm.click(); await p.waitForTimeout(2500);
  await p.evaluate(() => { APP.S.school.name = 'مدارس النور الأهلية'; DinaBrand.set({ short: 'النور', name: 'مدارس النور الأهلية', nameEn: 'Alnoor Schools', colors: { navy: '#14365A', blue: '#1F6FB5', sky: '#4BB3E0', green: '#2E8B57' } }, false); }); await p.waitForTimeout(500);
  const views = await p.evaluate(() => (APP.NAV || []).map(n => n[0]));
  const bad = {};
  for (const v of views) {
    await p.evaluate(v2 => { location.hash = '#/' + v2; }, v); await p.waitForTimeout(700);
    const r = await p.evaluate(() => { const t = document.body.innerText.replace(/ديناميك\S*/g, ""); const m = t.match(/.{0,30}(دينا|Dina|920035881).{0,30}/g) || []; const logos = [...document.images].map(i => i.src).filter(s => /\/assets\/(logo|mark|logo_white)\.svg/.test(s)); return { m: m.slice(0, 3), logos: logos.length }; });
    if (r.m.length || r.logos) bad[v] = r;
  }
  console.log('views', views.length, 'leftovers', JSON.stringify(bad, null, 1), 'errors', errs.slice(0, 3)); await b.close();
})();
