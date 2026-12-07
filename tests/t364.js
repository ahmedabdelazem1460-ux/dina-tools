// توقيت يوم خاص (فسح مخصصة لصفوف) في الملصق والجداول وأيقونة اليوم + «أين المعلم الآن» والحصص الخالية + إزالة «لم يُحضَّر»
const { chromium } = require('playwright');
let bad = 0; const ok = (c, t, x) => { console.log((c ? '✓ ' : '✗ ') + t + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) bad++; };
(async () => {
  const b = await chromium.launch();
  for (const w of [1440, 768, 375]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 }, timezoneId: 'Asia/Riyadh' }), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(new Date('2026-12-07T09:00:00+03:00'));
    await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(1500);
    const info = await p.evaluate(async () => {
      const A = APP, sec = A.section(), b = A.bell.bellOf(sec), s = A.bell.baseSched(b);
      const cls = A.S.classes.filter(c => c.section_id === sec.id);
      s.show = true; s.start = '06:45'; s.dur = 45;
      s.breaks = [{ id: 'br1', after: 2, dur: 20, label: 'الفسحة', classes: [cls[0].id] }, { id: 'br2', after: 3, dur: 20, label: 'الفسحة', classes: cls.slice(1).map(c => c.id) }, { id: 'pr', after: A.bell.schedP(s, sec), dur: 15, label: 'صلاة الظهر', classes: [] }];
      s.dayTimes = { 4: { start: '07:30', dur: 40, pass: 0, np: A.bell.schedP(s, sec), perDur: {} } };
      await A.api.updateSection(sec.id, { bell: b }); sec.bell = b;
      const x = A.bell.daySpan(4);
      return { P: x.P, from: x.from, to: x.to, groups: x.groups.length, pr: A.bell.pRanges(0, null).length, cls: cls.length };
    });
    ok(info.from === 450 && info.to === 450 + info.P * 40 + 35, w + ': اليوم الخاص بفسحه وصلاته', info);
    ok(info.pr === 1, w + ': رؤوس الجداول بالتوقيت العام فقط', info.pr);
    // المحرر والملصق
    await p.evaluate(() => { APP.LS.set('studio_t', 'bell'); location.hash = '#/studio'; }); await p.waitForTimeout(2000);
    const ed = await p.evaluate(() => ({ sd: (document.querySelector('.bp-sd') || {}).innerText || '', tb: document.querySelectorAll('.bl-drtb .spd-t tr.brk').length, bm: (document.querySelector('[data-dbm]') || {}).value, chips: [...document.querySelectorAll('#blPvD button')].map(x => x.textContent) }));
    ok(/الخميس/.test(ed.sd) && /الفسحة/.test(ed.sd), w + ': الملصق يذكر فسح الخميس', ed.sd);
    ok(ed.tb >= 2 && ed.bm === 'same', w + ': جدول اليوم داخل المحرر وفسحه تتبع باقي الأيام', ed);
    ok(ed.chips.length === 2, w + ': زرا معاينة (العادية/الخميس)', ed.chips);
    await p.click('#blPvD button.sp'); await p.waitForTimeout(300);
    ok(/يوم الخميس/.test(await p.locator('#blPv').innerText()), w + ': ملصق مستقل ليوم الخميس');
    await p.locator('#blPv').screenshot({ path: `/tmp/s364/poster_${w}.png` });
    await p.locator('.bl-day').screenshot({ path: `/tmp/s364/editor_${w}.png` });
    // أوضاع الفسح
    await p.selectOption('[data-dbm]', 'none'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => document.querySelectorAll('.bl-drtb .spd-t tr.brk').length) === 0, w + ': «بلا فسحة» يزيلها');
    await p.selectOption('[data-dbm]', 'own'); await p.waitForTimeout(200);
    ok(await p.locator('[data-bdc]').count() >= 3, w + ': فسح خاصة مع اختيار الصفوف');
    await p.selectOption('[data-dbm]', 'same'); await p.waitForTimeout(1800);
    // أيقونة اليوم في عرض الجداول
    await p.evaluate(() => { location.hash = '#/ttviews'; }); await p.waitForTimeout(2500);
    await p.click('.tv-tabs [data-v="class"]'); await p.waitForTimeout(800);
    const n = await p.locator('.spd').count(); ok(n > 0, w + ': أيقونة ⏱ بجانب الخميس في الجداول', n);
    if (n) { await p.screenshot({ path: `/tmp/s364/ttviews_${w}.png` }); await p.locator('.spd').first().click(); await p.waitForTimeout(500);
      const t = await p.locator('.modal').last().innerText(); ok(/جدول يوم الخميس/.test(t) && /الفسحة/.test(t), w + ': الضغط يفتح جدول اليوم'); await p.screenshot({ path: `/tmp/s364/daymodal_${w}.png` }); await p.evaluate(() => document.querySelectorAll('.ovl').forEach(e => e.remove())); }
    // اللوحة
    await p.evaluate(() => { document.querySelectorAll('.ovl').forEach(e => e.remove()); APP.LS.set('bd_t', 'live'); location.hash = '#/board'; }); await p.waitForTimeout(2500);
    const bt = await p.locator('#bdB').innerText();
    ok(!/لم يُحضَّر|لم تُرصد|رصد الحضور للحصص الماضية/.test(bt), w + ': اللوحة بلا «لم يُحضَّر»');
    ok(await p.locator('#bdFree').count() === 1 && await p.locator('#bdTch').count() === 1, w + ': أيقونتا الحصص الخالية والمعلمين');
    await p.screenshot({ path: `/tmp/s364/board_${w}.png` });
    await p.click('#bdFree'); await p.waitForTimeout(1200);
    const ft = await p.locator('.modal').last().innerText(); ok(/المعلمون المتاحون/.test(ft), w + ': نافذة الحصص الخالية', ft.slice(0, 200));
    await p.screenshot({ path: `/tmp/s364/free_${w}.png` });
    await p.evaluate(() => { location.hash = '#/tnow'; document.querySelectorAll('.ovl').forEach(e => e.remove()); }); await p.waitForTimeout(2000);
    const cards = await p.locator('.tnw-t').count(); ok(cards > 0, w + ': قائمة المعلمين', cards);
    const states = await p.evaluate(() => [...document.querySelectorAll('.tnw-t .tnw-s')].map(e => e.textContent)); ok(states.some(s => /في حصة|فارغ|منتظر/.test(s)), w + ': حالة كل معلم', states.slice(0, 5));
    await p.screenshot({ path: `/tmp/s364/tnow_${w}.png` });
    if (cards) { await p.locator('.tnw-t').first().click(); await p.waitForTimeout(800); ok(await p.locator('.modal .tnw-row').count() > 3, w + ': يوم المعلم كاملاً'); await p.screenshot({ path: `/tmp/s364/teacher_${w}.png` }); }
    const sw = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(sw <= 1, w + ': بلا تمرير أفقي', sw);
    // غير المالك بلا تفعيل
    const hid = await p.evaluate(() => { const o = APP.S.me; APP.S.me = Object.assign({}, o, { is_owner: false }); const r = APP.tnow.can(); APP.S.me = o; return r; });
    ok(hid === false, w + ': مخفية عن غير المالك حتى تُفعَّل');
    ok(!errs.length, w + ': بلا أخطاء', errs); await p.close();
  }
  await b.close(); console.log(bad ? bad + ' فشل' : 'كل الفحوص نجحت'); process.exit(bad ? 1 : 0);
})();
