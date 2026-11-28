// الدفعة ٣: نسخ توزيع فصل إلى فصل مع تبديل المعلم + اقتراح تطبيق التعديل على فصول الصف نفسه
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = []; const R = {};
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|fonts|ERR_/.test(m.text())) errs.push(m.text()); });
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { location.hash = '#/plan'; }); await p.waitForTimeout(1500);
  const seed = await p.evaluate(async () => { const A = APP, P = A._planState(); const cls = A.S.classes.filter(c => c.active); const subs = A.S.subjects.slice(0, 3).map(s => s.id), staff = A.S.staff.filter(s => s.active !== false).map(s => s.id);
    // اجعل أول فصلين من الصف نفسه
    cls[1].grade_word = cls[0].grade_word; cls[1].stage = cls[0].stage;
    P.groups = [{ id: 'g1', name: 'المواد', subs }]; P.hours = {}; P.teachers = {}; P.subj = {}; P.rooms = [];
    P.hours[cls[0].id] = { [subs[0]]: 5, [subs[1]]: 4, [subs[2]]: 3 }; P.teachers[cls[0].id] = { [subs[0]]: staff[0], [subs[1]]: staff[1], [subs[2]]: staff[2] };
    P.hours[cls[1].id] = { [subs[0]]: 5 }; await A._planSave(); return { a: cls[0].id, b: cls[1].id, subs, staff }; });
  R.seed = !!seed.a;
  await p.click('#plTabs [data-t="hours"]'); await p.waitForTimeout(500);
  R.hasBtn = await p.$('#plCc') !== null; R.hasSug = await p.$('#plSug') !== null;
  // اقتراح: عدّل حصص مادة في الفصل الأول
  await p.fill(`.pl-in[data-c="${seed.a}"][data-s="${seed.subs[0]}"]`, '6'); await p.press(`.pl-in[data-c="${seed.a}"][data-s="${seed.subs[0]}"]`, 'Tab'); await p.waitForTimeout(400);
  R.sugShown = await p.$('#plSugBar') !== null;
  await p.click('#sgY'); await p.waitForTimeout(500);
  R.sibApplied = await p.evaluate(([b, s]) => (APP._planState().hours[b] || {})[s], [seed.b, seed.subs[0]]);
  // إيقاف الاقتراح
  await p.uncheck('#plSug'); await p.fill(`.pl-in[data-c="${seed.a}"][data-s="${seed.subs[0]}"]`, '4'); await p.press(`.pl-in[data-c="${seed.a}"][data-s="${seed.subs[0]}"]`, 'Tab'); await p.waitForTimeout(300);
  R.sugOff = await p.$('#plSugBar') === null; await p.check('#plSug');
  // النسخ مع تبديل معلم
  await p.click('#plCc'); await p.waitForTimeout(300);
  await p.selectOption('#ccS', seed.a); await p.waitForTimeout(200);
  R.preSib = await p.$$eval('#ccT input:checked', L => L.map(x => x.value));
  await p.selectOption('#ccMode', 'map'); await p.waitForTimeout(200);
  R.mapRows = await p.$$eval('[data-mt]', L => L.length);
  await p.selectOption(`[data-mt="${seed.staff[0]}"]`, seed.staff[3]); await p.waitForTimeout(100);
  await p.screenshot({ path: '/tmp/t245_a.png' });
  await p.click('#ccGo'); await p.waitForTimeout(400);
  const conf = await p.$('.modal .btn.danger, .modal #cbOk, .modal button.btn.ok');
  // confirmBox: اضغط زر التأكيد
  await p.evaluate(() => { const bs = [...document.querySelectorAll('button')].filter(x => x.textContent.trim() === 'نسخ' && x.id !== 'ccGo'); bs.forEach(x => x.click()); }); await p.waitForTimeout(600);
  R.after = await p.evaluate(([a, b, subs]) => { const P = APP._planState(); return { hours: subs.map(s => (P.hours[b] || {})[s] || 0), t: subs.map(s => (P.teachers[b] || {})[s] || ''), srcT: subs.map(s => (P.teachers[a] || {})[s] || '') }; }, [seed.a, seed.b, seed.subs]);
  R.mapped = R.after.t[0] === seed.staff[3] && R.after.t[1] === seed.staff[1] && R.after.srcT[0] === seed.staff[0];
  for (const w of [375, 768, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(250); R['ov' + w] = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); }
  console.log(JSON.stringify(R)); console.log('ERRS', JSON.stringify(errs)); await b.close();
})();
