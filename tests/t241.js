// الهوية في الأدوات المستقلة: على مدارسيرا لا شعار دينا ولا بيانات تواصلها، وعلى دينا لا تغيير — node t241.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const out = {};
  for (const mode of ['core', 'dina']) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(`http://localhost:8766/index.html?db=${mode}`); await p.waitForTimeout(500);
    await p.evaluate(() => localStorage.setItem('sb-test-auth-token', '{}'));
    for (const t of ['nisab', 'timetable', 'analysis', 'records', 'supervision']) {
      await p.goto(`http://localhost:8766/tools/${t}.html`); await p.waitForTimeout(1500);
      const r = await p.evaluate(() => {
        const txt = document.body.innerText;
        const imgs = [...document.images].map(i => (i.currentSrc || i.src).replace(/^.*\/\/[^/]+/, '').slice(0, 60));
        const vals = [...document.querySelectorAll('input')].map(i => i.value).filter(v => /دينا|Dina/.test(v));
        return { dinaText: (txt.match(/دينا|Dina|920035881/g) || []).length, logos: [...new Set(imgs.filter(s => /logo|mark/.test(s)))], inputsWithDina: vals.length, broken: [...document.images].filter(i => i.complete && !i.naturalWidth && i.src).map(i => i.src.slice(-50)) };
      });
      out[mode + ':' + t] = r;
      if (mode === 'core') await p.screenshot({ path: `p0/t241_${t}.png` });
    }
    out[mode + ':errors'] = errs.slice(0, 4); await ctx.close();
  }
  console.log(JSON.stringify(out, null, 1)); await b.close();
})();
