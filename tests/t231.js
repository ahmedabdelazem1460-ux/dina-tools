// القائمة المنظَّمة بالأقسام + «إدارة النظام» — node tests/t231.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = []; const out = {};
  for (const w of [1440, 768, 375]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } });
    p.on('pageerror', e => errs.push(w + ': ' + e.message));
    await p.goto('http://localhost:8766/index.html?db=core&demo=1'); await p.waitForTimeout(1200);
    await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(3000);
    const r = await p.evaluate(() => {
      const nav = document.querySelector('#nav');
      const groups = [...nav.querySelectorAll('.ng-g')].map(g => [g.querySelector('.ng-l').textContent, g.querySelectorAll('.ng-in>a').length, g.classList.contains('open')]);
      const top = [...nav.children].filter(e => e.tagName === 'A').map(a => a.textContent.trim());
      const allLinks = [...nav.querySelectorAll('a[href^="#/"]')].map(a => a.getAttribute('href').slice(2));
      const dup = allLinks.filter((k, i) => allLinks.indexOf(k) !== i);
      const hub = ['admin','roles','tui','setup','activity','archive','trash','dev','testt','support'].filter(k => allLinks.includes(k));
      return { groups, top, n: allLinks.length, dup, hubInSide: hub };
    });
    out[w] = r;
    await p.screenshot({ path: `/tmp/t231_${w}_home.png` });
    if (w === 1440) {
      // فتح قسم وطيّه
      await p.click('#nav .ng-g[data-g="assess"] .ng-h'); await p.waitForTimeout(400);
      out.assessOpen = await p.evaluate(() => document.querySelector('#nav .ng-g[data-g="assess"]').classList.contains('open'));
      await p.screenshot({ path: `/tmp/t231_${w}_open.png` });
      // إدارة النظام
      await p.click('#nav a[href="#/sysadmin"]'); await p.waitForTimeout(900);
      out.cards = await p.evaluate(() => [...document.querySelectorAll('.sa-card b')].map(b => b.textContent));
      await p.screenshot({ path: `/tmp/t231_${w}_sys.png` });
      await p.click('.sa-card[href="#/roles"]'); await p.waitForTimeout(1200);
      out.crumb = await p.evaluate(() => { const c = document.querySelector('#main > .ng-crumb'); return c && [c.querySelector('.ng-back').textContent, c.querySelector('a.on') && c.querySelector('a.on').textContent, document.querySelector('#nav a[href="#/sysadmin"]').classList.contains('on')]; });
      await p.screenshot({ path: `/tmp/t231_${w}_roles.png` });
      // كل الروابط القديمة تعمل
      out.oldLinks = await p.evaluate(async () => { const r = {}; for (const k of ['tui','trash','studio','qbank','counsel','pmsg']) { location.hash = '#/' + k; await new Promise(z => setTimeout(z, 500)); r[k] = APP.S.view === k; } return r; });
      // المحرر
      await p.evaluate(() => { location.hash = '#/sysadmin'; }); await p.waitForTimeout(700);
      await p.click('#ngEdit'); await p.waitForTimeout(500);
      await p.screenshot({ path: `/tmp/t231_${w}_editor.png` });
      await p.evaluate(() => { const i = document.querySelector('.ng-er[data-k="today"] input.in'); i.value = 'يومي'; i.dispatchEvent(new Event('input', { bubbles: true })); });
      await p.click('#ngS'); await p.waitForTimeout(800);
      out.renamed = await p.evaluate(() => document.querySelector('#nav .ng-g[data-g="today"] .ng-l').textContent);
      // معلم
      await p.evaluate(() => { const t = APP.S.staff.find(s => !s.is_owner && s.user_id !== undefined) || APP.S.staff.find(s => !s.is_owner); APP.S.me = { ...t, is_owner: false }; APP.shell(); APP.route(); });
      await p.waitForTimeout(1200);
      out.teacher = await p.evaluate(() => ({ groups: [...document.querySelectorAll('#nav .ng-g .ng-l')].map(e => e.textContent), top: [...document.querySelectorAll('#nav > a')].map(a => a.textContent.trim()), sys: !!document.querySelector('#nav a[href="#/sysadmin"]') }));
      await p.screenshot({ path: `/tmp/t231_teacher.png` });
    }
    if (w === 375) {
      const mb = await p.$('#moreBtn'); if (mb) { await mb.click(); await p.waitForTimeout(500); out.sheet = await p.evaluate(() => [...document.querySelectorAll('.sheet .ng-sh')].map(e => e.textContent)); await p.screenshot({ path: `/tmp/t231_375_more.png` }); }
    }
    await p.close();
  }
  console.log(JSON.stringify(out, null, 1)); console.log('ERRS', errs);
  await b.close();
})();
