// مدارسيرا: هوية المنصة الأم وتطبيق الجوال (لا شعار دينا على ?db=core)، ومنصة دينا بلا تغيير — node t224.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = {}; const errs = [];
  for (const [k, w] of [['m375', 375], ['t768', 768], ['d1440', 1440]]) {
    const p = await b.newPage({ viewport: { width: w, height: 860 } }); p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8766/index.html?db=core'); await p.waitForTimeout(900);
    R[k] = await p.evaluate(() => ({
      manifest: document.querySelector('link[rel=manifest]').getAttribute('href'),
      apple: document.querySelector('link[rel=apple-touch-icon]').getAttribute('href'),
      icon: document.querySelector('link[rel=icon]').getAttribute('href'),
      theme: document.querySelector('meta[name=theme-color]').content,
      title: document.title, badge: (document.getElementById('dbBadge') || {}).textContent,
      brand: DinaBrand.get().name, isDina: DinaBrand.isDina(),
      imgs: [...document.querySelectorAll('img')].filter(i => i.offsetParent).map(i => i.getAttribute('src')).slice(0, 4),
      dinaText: /دينا/.test(document.body.innerText)
    }));
    await p.screenshot({ path: `p0/t224_${k}.png` }); await p.close();
  }
  const p = await b.newPage({ viewport: { width: 1440, height: 860 } });
  const mf = await (await p.request.get('http://localhost:8766/manifest-madarisera.webmanifest')).json();
  R.manifestJson = { name: mf.name, icons: mf.icons.map(i => i.src) };
  for (const i of mf.icons) R['ok_' + i.src] = (await p.request.get('http://localhost:8766/' + i.src)).status();
  await p.goto('http://localhost:8766/index.html?db=dina'); await p.waitForTimeout(800);
  R.dina = await p.evaluate(() => ({ manifest: document.querySelector('link[rel=manifest]').getAttribute('href'), title: document.title, isDina: DinaBrand.isDina(), badge: !!document.getElementById('dbBadge') }));
  // مدرسة بلا هوية على مدارسيرا: لا ترث هوية دينا
  await p.goto('http://localhost:8766/index.html?db=core'); await p.waitForTimeout(600);
  R.noBrandSchool = await p.evaluate(() => { const MB = window.MADARISERA_BRAND; const b = Object.assign({}, MB, { name: 'مدرسة الاختبار', short: 'مدرسة الاختبار' }); DinaBrand.set(b, false); return { isDina: DinaBrand.isDina(), mark: DinaBrand.logoOf('mark'), navy: DinaBrand.get().colors.navy }; });
  R.errs = errs.filter(e => !/ERR_TUNNEL|fonts|Failed to fetch|supabase/i.test(e));
  console.log(JSON.stringify(R, null, 1)); await b.close();
})();
