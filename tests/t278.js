// شاشة الفصل call.html: رابط مقفل على فصل، تنبيه كامل الشاشة، توثيق ظهور، زر الإرسال
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = {}, errs = [];
  for (const [w, h, tag, style] of [[1440, 900, 'd', 'full'], [375, 800, 'm', 'bubble']]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => errs.push(tag + ':' + e.message));
    const calls = []; let released = false;
    await p.route('**/rest/v1/rpc/**', async r => { const fn = r.request().url().split('/rpc/')[1]; calls.push(fn);
      const now = new Date().toISOString();
      const body = fn === 'pickup_screen' ? { school: 'مدرسة', voice: false, locked: true, cls: { on: true, alert: style, repeat: 0 }, classes: [{ id: 'c1', name: 'رابع ابتدائي أ' }], calls: released ? [] : [{ id: 'k1', name: 'لمى البلوي', class: 'رابع ابتدائي أ', status: 'called', person: 'الأب', at: now, trail: [{ st: 'called', at: now }] }] } : { ok: true };
      if (fn === 'pickup_screen_release') released = true;
      await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }); });
    await p.goto('file:///home/claude/almenasa/call.html?t=abcdefghijklmnopqrstuvwx'); await p.waitForTimeout(500);
    await p.click('#go'); await p.waitForTimeout(1500);
    R[tag + 'pop'] = await p.evaluate(() => !!document.querySelector('#pop .nm'));
    R[tag + 'popClass'] = await p.evaluate(() => document.querySelector('#pop').className);
    R[tag + 'selHidden'] = await p.evaluate(() => document.getElementById('cls').hidden);
    R[tag + 'ack'] = calls.includes('pickup_screen_ack');
    R[tag + 'since'] = await p.evaluate(() => /منذ/.test(document.querySelector('[data-since]').textContent));
    await p.screenshot({ path: `p0/t278_${tag}.png` });
    await p.click('#pop [data-pr]'); await p.waitForTimeout(1500);
    R[tag + 'rel'] = calls.includes('pickup_screen_release'); R[tag + 'popGone'] = await p.evaluate(() => !document.getElementById('pop'));
    await p.close();
  }
  console.log(JSON.stringify(R, null, 1), errs.filter(e => !/ERR_TUNNEL|fonts/.test(e))); await b.close();
})();
