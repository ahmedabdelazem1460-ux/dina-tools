// المتواجدون وآخر ظهور: للمالك ومن يمنحه فقط
const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch(), errs = []; let fail = 0;
  const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fail++; };
  for (const w of [1440, 768, 375]) {
    const p = await br.newPage({ viewport: { width: w, height: 900 } });
    p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8766/index.html?demo=1');
    await p.click('[data-demo="a.abdelazim@dinaschool.com"]');
    await p.waitForSelector('#onlineBtn', { timeout: 15000 });
    await p.click('#onlineBtn'); await p.waitForSelector('.who-row');
    const on = await p.locator('.who-row').count();
    await p.screenshot({ path: `/tmp/t340_on_${w}.png` });
    await p.click('#whoT [data-t=all]');
    const all = await p.locator('.who-row').count(), txt = await p.locator('#whoL').innerText();
    ok(all > on && /آخر ظهور/.test(txt) && /لم يظهر بعد/.test(txt), `${w}: المتواجدون ${on} / الكل ${all} مع آخر ظهور`);
    await p.screenshot({ path: `/tmp/t340_all_${w}.png` });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${w}: بلا تمرير أفقي`);
    if (w === 1440) {
      await p.click('#whoG'); await p.waitForSelector('.who-grant input');
      await p.screenshot({ path: `/tmp/t340_grant.png` });
      const id = await p.locator('.who-grant input').first().getAttribute('value');
      await p.click('#pvS'); await p.waitForTimeout(300);
      // معلم غير ممنوح
      const as = async (id) => p.evaluate(async id => { const A = APP; A.S.realMe = null; const t = A.S.staff.find(x => x.id === id); A.S.me = t; document.querySelector('#onlineBtn')?.remove(); window.APP_AFTER_SHELL(); await new Promise(r => setTimeout(r, 400)); return { can: A.canPresence(), btn: !!document.querySelector('#onlineBtn'), nav: A.NAV.filter(A.navOK).some(n => n[0] === 'activity') }; }, id);
      let r = await as(id); ok(!r.can && !r.btn && !r.nav, 'غير الممنوح: لا زر ولا تقرير ' + JSON.stringify(r));
      // منح من المالك ثم الدخول بحسابه
      await p.evaluate(async () => { const A = APP; A.S.me = A.S.staff.find(x => x.is_owner); window.APP_AFTER_SHELL(); });
      await p.waitForSelector('#onlineBtn'); await p.click('#onlineBtn'); await p.click('#whoG'); await p.waitForSelector('.who-grant input');
      await p.check(`.who-grant input[value="${id}"]`); await p.click('#pvS'); await p.waitForTimeout(300);
      r = await as(id); ok(r.can && r.btn && r.nav, 'الممنوح: يرى ' + JSON.stringify(r));
      await p.click('#onlineBtn'); await p.waitForSelector('.who-row');
      ok(await p.locator('#whoG').count() === 0, 'الممنوح لا يرى زر المنح');
      await p.keyboard.press('Escape');
      await p.evaluate(() => { const A = APP; A.S.me = A.S.staff.find(x => x.is_owner); });
      await p.evaluate(() => location.hash = '#/activity'); await p.waitForTimeout(800);
      ok(await p.locator('#acOut').count() === 1, 'تقرير النشاط يعمل للمالك');
    }
    await p.close();
  }
  ok(!errs.length, 'بلا أخطاء ' + errs.slice(0, 3).join(' | '));
  await br.close(); process.exit(fail ? 1 : 0);
})();
