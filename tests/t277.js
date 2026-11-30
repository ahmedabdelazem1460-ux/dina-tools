// النداء الذكي بالفصل: تنبيه المنصة للمعلم، إعدادات الروابط والإسناد، المسار الزمني
const { chromium } = require('playwright');
const BASE = 'file:///home/claude/almenasa/index.html?demo=1';
(async () => {
  const b = await chromium.launch(); const R = {}, errs = []; const ok = (k, v) => { R[k] = v; };
  for (const [w, h, tag] of [[1440, 900, 'd'], [375, 800, 'm']]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => errs.push(tag + ':' + e.message));
    await p.goto(BASE); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2500);
    ok(tag + 'fn', await p.evaluate(() => typeof APP.pickupAlertPoll));
    // إعداد
    await p.evaluate(() => { const s = APP.S.school; s.settings = Object.assign({}, s.settings, { pickup: { mode: 'all', lat: 21.5, lng: 39.1, cls: { on: true, teacher: true, alert: 'full' } } }); });
    // نداء تجريبي
    const cid = await p.evaluate(async () => { const st = (await APP.api.list('students', {}))[0]; const D = APP.__pickDemo; D.calls.push({ id: 'x1', student_id: st.id, reason: 't', person: 'الأب', day: '2026-11-30', status: 'called', called_at: new Date().toISOString(), trail: [{ st: 'requested', at: new Date(Date.now() - 240000).toISOString(), name: 'م' }, { st: 'called', at: new Date().toISOString(), name: 'م' }], at: new Date().toISOString() }); return st.id; });
    await p.evaluate(() => APP.pickupAlertPoll()); await p.waitForTimeout(900);
    ok(tag + 'alertShown', await p.evaluate(() => !!document.querySelector('#pcAlert .pa [data-rl]')));
    await p.screenshot({ path: `p0/t277_${tag}_alert.png` });
    await p.click('#pcAlert [data-rl]'); await p.waitForTimeout(900);
    ok(tag + 'released', await p.evaluate(() => APP.__pickDemo.calls[0].status));
    ok(tag + 'trailName', await p.evaluate(() => APP.__pickDemo.calls[0].trail.slice(-1)[0].note));
    // الصفحة والإعدادات
    await p.evaluate(() => { document.querySelectorAll('#pcAlert [data-lt]').forEach(b => b.click()); location.hash = '#/home'; }); await p.waitForTimeout(200);
    await p.evaluate(() => { location.hash = '#/pcall'; }); await p.waitForTimeout(1200);
    ok(tag + 'chips', await p.evaluate(() => document.querySelectorAll('.pc-trail span').length));
    ok(tag + 'plus', await p.evaluate(() => /\+/.test((document.querySelector('.pc-trail') || {}).textContent || '')));
    await p.click('[data-pt="set"]'); await p.waitForTimeout(1200);
    ok(tag + 'box', await p.evaluate(() => !!document.querySelector('#clBox')));
    await p.click('#clAll'); await p.waitForTimeout(500);
    ok(tag + 'rows', await p.evaluate(() => [document.querySelectorAll('.cl-row').length, document.querySelectorAll('.cl-row .qr svg').length].join('/')));
    await p.evaluate(() => document.querySelector('#clBox').scrollIntoView()); await p.screenshot({ path: `p0/t277_${tag}_set.png` });
    ok(tag + 'noHScroll', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2));
    await p.click('#clOn'); // يبدّل
    await p.evaluate(() => { document.querySelector('#clOn').checked = true; });
    await p.click('#ssSave'); await p.waitForTimeout(900);
    ok(tag + 'saved', await p.evaluate(() => { const c = APP.S.school.settings.pickup; return [!!(c.cls && c.cls.on), Object.keys(c.ctokens || {}).length > 0, c.cls && c.cls.esc1].join(); }));
    await p.close();
  }
  console.log(JSON.stringify(R, null, 1), errs.filter(e => !/ERR_TUNNEL|fonts/.test(e))); await b.close();
})();
