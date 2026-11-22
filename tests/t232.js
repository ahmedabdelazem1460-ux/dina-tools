// الرئيسية بأقسام القائمة نفسها + «الأكثر استخداماً» — node tests/t232.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = []; const out = {};
  for (const w of [1440, 768, 375]) {
    const p = await b.newPage({ viewport: { width: w, height: 1000 } });
    p.on('pageerror', e => errs.push(w + ': ' + e.message));
    await p.goto('http://localhost:8766/index.html?db=core&demo=1'); await p.waitForTimeout(1200);
    await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(3000);
    if (w === 1440) for (const k of ['qbank', 'qbank', 'studio', 'studio', 'studio', 'counsel', 'counsel']) { await p.evaluate(k => { location.hash = '#/' + k; }, k); await p.waitForTimeout(250); await p.evaluate(() => { location.hash = '#/dash'; }); await p.waitForTimeout(250); }
    await p.evaluate(() => { location.hash = '#/home'; }); await p.waitForTimeout(1200);
    out[w] = await p.evaluate(() => ({ groups: [...document.querySelectorAll('.hm-grp h2')].map(h => h.childNodes[1] && h.childNodes[1].textContent), fav: [...document.querySelectorAll('.hm-chip')].map(a => a.textContent.trim()), sysCard: !!document.querySelector('.hm-card[data-k="sysadmin"]'), cards: document.querySelectorAll('.hm-card').length, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    await p.screenshot({ path: `/tmp/t232_${w}.png`, fullPage: w !== 1440 ? false : false });
    if (w === 1440) {
      await p.evaluate(() => { const t = APP.S.staff.find(s => !s.is_owner); APP.S.me = { ...t, is_owner: false }; APP.shell(); location.hash = '#/home'; APP.route(); }); await p.waitForTimeout(1200);
      out.teacher = await p.evaluate(() => [...document.querySelectorAll('.hm-grp h2')].map(h => h.textContent.replace(/[٠-٩]+$/, '')));
      await p.screenshot({ path: `/tmp/t232_teacher.png` });
    }
    await p.close();
  }
  console.log(JSON.stringify(out, null, 1)); console.log('ERRS', errs); await b.close();
})();
