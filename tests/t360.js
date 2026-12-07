// اسم معلم الحصة المستأذن منها على بطاقة النداء وفي «السجل» وصفحة الحارس
const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch(), errs = []; let fail = 0;
  const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fail++; };
  for (const w of [1440, 375]) {
    const p = await br.newPage({ viewport: { width: w, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForSelector('#onlineBtn', { timeout: 15000 });
    await p.evaluate(() => location.hash = '#/pcall'); await p.waitForSelector('[data-pt=gset]'); await p.click('[data-pt=gset]'); await p.click('#gsQuick'); await p.click('#qsGo'); await p.waitForSelector('.pill.st-approved');
    const want = await p.evaluate(async () => { const A = APP, S = A.S; const st = (await A.api.list('students', {}))[0]; let q, k, day, it;
      S.sections.forEach(s => s.bell = { schedules: [{ id: 'b1', name: 'أساسي', start: '07:00', dur: 45, np: 7, pass: 0, breaks: [], days: [0, 1, 2, 3, 4] }], def: 'b1' });
      const dow = new Date(Date.now() + 3 * 36e5).getUTCDay(); S.sections.forEach(s => s.bell.schedules[0].days = [0, 1, 2, 3, 4, 5, 6]); for (const x of S.tt.slots.filter(x => x.teacher_id)) { x.day = dow; k = S.classes.find(c => c.id === x.class_id); if (!k) continue; const se = S.sections.find(s => s.id === k.section_id); day = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
        const pl = DinaBell.dayPlan({ bell: se.bell, periods: se.periods, days: se.days }, day, [], k.id); it = pl.items.filter(i => i.k === 'p').find(i => i.i === x.period); if (it) { q = x; break; } }
      if (!q) throw new Error('no slot ' + S.tt.slots.length);
      st.class_id = q.class_id;
      const at = new Date(Date.parse(day + 'T00:00:00Z') + (it.from + 5 - 180) * 6e4).toISOString();
      A.__pickDemo.calls.push({ id: 'ls1', school_id: S.school.id, student_id: st.id, kind: 'leave', reason: 'موعد', status: 'called', day, at, created_at: at, called_at: at, recalls: 0, trail: [{ st: 'called', at, name: 'x' }] });
      return (await A.gateCall('lessons', { day })).classes[q.class_id].slots[q.period].t; });
    await p.click('[data-pt=today]'); await p.waitForSelector('.gk-ls', { timeout: 15000 });
    ok((await p.innerText('.gk-ls')).includes(want), `${w}: اسم معلم الحصة على البطاقة (${want})`);
    await p.locator('.gk-c').first().screenshot({ path: `/tmp/t360_${w}.png` });
    await p.click('[data-a=info]'); ok(!!(await p.$('.gk-sh .gk-ls')), `${w}: وفي السجل`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${w}: بلا تمرير أفقي`);
    await p.close();
  }
  const g = await br.newPage(); g.on('pageerror', e => errs.push(e.message)); await g.goto('http://localhost:8766/gate.html'); await g.waitForTimeout(800); ok(await g.evaluate(() => !!(window.DinaBell && window.GateKit)), 'صفحة الحارس تحمّل حساب التوقيت');
  console.log(errs.length ? 'أخطاء: ' + [...new Set(errs)].join(' | ') : 'بلا أخطاء'); await br.close(); process.exit(fail || errs.length ? 1 : 0);
})();
