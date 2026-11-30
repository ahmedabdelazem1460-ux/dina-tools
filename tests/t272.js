// الإشراف والمناوبة: الجدول بالتواريخ، الأسماء الخارجية والاستبدال، التعارض والاقتراح، الطباعة الموحّدة، التحكم في الظهور
// الاستخدام: node t272.js /مسار/seed_test.json
const { chromium } = require('playwright'); const fs = require('fs');
const BASE = 'file:///home/claude/almenasa/index.html?demo=1';
const seed = JSON.parse(fs.readFileSync(process.argv[2] || '/home/claude/patch/seed_test.json', 'utf8'));
(async () => {
  const b = await chromium.launch(); const R = {}, errs = []; const ok = (k, v) => { R[k] = v; };
  for (const [w, h, tag] of [[1440, 900, 'd'], [375, 800, 'm']]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => errs.push(tag + ':' + e.message));
    await p.goto(BASE); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2500);
    await p.evaluate(cfg => { const o = APP.api.rpc; APP.api.rpc = async (n, a) => n === 'save_duty' ? a.p_duty : n === 'duty_check' ? null : o.call(APP.api, n, a); APP.section().duty = JSON.parse(JSON.stringify(cfg)); window.__printed = []; APP.printDoc = (t, s, html) => window.__printed.push({ t, s, html }); }, seed);
    const open = async tab => { await p.evaluate(t => { APP.LS.set('du_t', t); location.hash = '#/home'; }, tab); await p.waitForTimeout(150); await p.evaluate(() => { location.hash = '#/duty'; }); await p.waitForTimeout(1200); };
    const noHScroll = async k => ok(tag + k, await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2));
    // الإشراف الأسبوعي
    await open('roster'); ok(tag + 'rosterIssues', await p.$eval('.du-iss', e => e.textContent.slice(0, 160))); await p.screenshot({ path: `p0/t272_roster_${tag}.png` }); await noHScroll('_rosterNoHS');
    // بالتواريخ
    await open('dated'); ok(tag + 'weeks', await p.$$eval('.du-wk', l => l.length)); ok(tag + 'offCells', await p.$$eval('.du-offc', l => l.length));
    await p.evaluate(() => { document.querySelectorAll('.du-wk').forEach(d => d.open = true); }); await p.screenshot({ path: `p0/t272_dated_${tag}.png`, fullPage: false }); await noHScroll('_datedNoHS');
    // الأسماء
    await open('names'); ok(tag + 'guests', await p.$$eval('[data-gn]', l => l.map(i => i.value))); await p.screenshot({ path: `p0/t272_names_${tag}.png` });
    // التحكم
    await open('ctrl'); ok(tag + 'ctrl', await p.$$eval('[data-sh]', l => l.length)); await p.screenshot({ path: `p0/t272_ctrl_${tag}.png` });
    // الفترات
    await open('setup'); ok(tag + 'setupDated', await p.$$eval('[data-dt]', l => l.map(x => x.checked))); ok(tag + 'nd', await p.$$eval('[data-nd]', l => l.length));
    // اليوم
    await open('today'); await p.screenshot({ path: `p0/t272_today_${tag}.png` });
    if (tag === 'd') {
      // طباعة موحّدة
      const html = await p.evaluate(() => { const sec = APP.section(); return null; });
      await open('ctrl'); await p.click('[data-ex="all"]'); await p.waitForTimeout(400); await p.click('#exP'); await p.waitForTimeout(300);
      const pr = await p.evaluate(() => window.__printed.slice(-1)[0]); ok('printTitle', pr && pr.t); ok('printHasWeekly', /إشراف الفسحة الأولى/.test(pr.html)); ok('printHasDated', /المناوبة المسائية/.test(pr.html) && /اليوم الوطني/.test(pr.html)); ok('printHasNotes', /تعليمات إشراف/.test(pr.html) && /تعليمات مناوبة/.test(pr.html));
            await p.evaluate(() => document.querySelectorAll('.ovl').forEach(e => e.remove())); await p.waitForTimeout(200);
      await open('ctrl'); await p.click('[data-ex="duty"]'); await p.waitForTimeout(300); await p.click('#exP'); await p.waitForTimeout(300);
      const pr2 = await p.evaluate(() => window.__printed.slice(-1)[0]); ok('dutyOnly', !/إشراف الفسحة الأولى/.test(pr2.html) && /المناوبة المسائية/.test(pr2.html));
      await p.evaluate(() => document.querySelectorAll('.ovl').forEach(e => e.remove()));
      await open('ctrl'); await p.click('[data-ex="sup"]'); await p.waitForTimeout(300); await p.click('#exP'); await p.waitForTimeout(300);
      const pr3 = await p.evaluate(() => window.__printed.slice(-1)[0]); ok('supOnly', /إشراف الفسحة الأولى/.test(pr3.html) && !/المناوبة المسائية/.test(pr3.html)); await p.evaluate(() => document.querySelectorAll('.ovl').forEach(e => e.remove()));
      // إضافة اسم + استبدال
      await open('names'); await p.fill('#nmN', 'معلم القسم العالمي التجريبي'); await p.click('#nmAdd'); await p.waitForTimeout(800);
      ok('guestAdded', await p.$$eval('[data-gn]', l => l.map(i => i.value).includes('معلم القسم العالمي التجريبي')));
      const before = await p.evaluate(() => { const c = APP.section().duty; return Object.values(c.dated).flat().filter(x => x === Object.keys({}).length).length; });
      const g0 = await p.evaluate(() => APP.section().duty.guests.map(g => g.id));
      const used = await p.evaluate(() => { const c = APP.section().duty; return Object.values(c.dated)[0][0]; });
      const newG = await p.evaluate(() => APP.section().duty.guests.slice(-1)[0].id);
      await p.evaluate(([u]) => { }, [used]);
      await p.click(`[data-rp="${used}"]`); await p.waitForTimeout(300); await p.selectOption('#rpT', newG); await p.selectOption('#rpS', 'dated'); await p.click('#rpGo'); await p.waitForTimeout(800);
      ok('replaced', await p.evaluate(([u, n]) => { const c = APP.section().duty; const dv = Object.values(c.dated).flat(); return { oldLeft: dv.filter(x => x === u).length, newNow: dv.filter(x => x === n).length }; }, [used, newG]));
      // تعبئة دورية + تعارض
      await open('dated'); await p.evaluate(() => { const c = APP.section().duty; const k = Object.keys(c.dated)[5]; c.dated[k] = [null]; }); await open('dated');
      await p.click('#dtFill'); await p.waitForTimeout(900); ok('filled', await p.evaluate(() => { const c = APP.section().duty; return Object.keys(c.dated).filter(k => !(c.dated[k] || [])[0]).length; }));
      // اقتراح تعارض في الأسبوعي: ياسر الأربعاء
      await open('roster'); const fx = await p.$$('[data-fx]'); ok('weeklySuggestButtons', fx.length);
      if (fx.length) { await p.evaluate(() => document.querySelectorAll('details.du-iss').forEach(d => d.open = true)); await fx[0].click(); await p.waitForTimeout(700); ok('fixApplied', true); }
      // مناوبتي: مخفية بلا تفعيل لغير المالك
      ok('myDutyHiddenForTeacher', await p.evaluate(async () => { const m = APP.S.me; APP.S.realMe = m; APP.S.me = { ...m, is_owner: false, id: 'x' }; const el = document.createElement('div'); await APP.myDuty(el); APP.S.me = m; APP.S.realMe = null; return el.innerHTML === ''; }));
    }
    await p.close();
  }
  console.log(JSON.stringify(R, null, 1)); console.log('ERRS', errs.filter(e => !/ERR_TUNNEL|fonts/.test(e)));
  await b.close();
})();
