// مركز المتابعة الذكية + المهمة الأدائية مرة واحدة — node t376.js
const { chromium } = require('playwright');
const path = require('path'), ROOT = 'file://' + path.resolve(__dirname, '..') + '/';
(async () => { const b = await chromium.launch(), errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fail++; };
  for (const w of [1440, 768, 375]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 }, acceptDownloads: true }); p.on('pageerror', e => errs.push(w + ':' + e.message));
    await p.goto((process.env.BASE || ROOT) + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
    if (w === 1440) {
      // (١) المحرك: التقييم حسب الأسبوع المطلوب لا وقت الإدخال
      const r = await p.evaluate(() => { const A = APP, sub = A.S.subjects.find(s => !s.is_activity), cls = A.S.classes[0], T1 = 't-early', T2 = 't-late';
        const iso = d => new Date(d).toISOString(), day = 864e5, now = Date.now();
        const fut = { id: 'wF', start_date: new Date(now + 10 * day).toISOString().slice(0, 10), deadline: iso(now + 7 * day), holidays: [] };
        const past = { id: 'wP', start_date: new Date(now - 12 * day).toISOString().slice(0, 10), deadline: iso(now - 14 * day), holidays: [] };
        const e = (wk, t, d, pr, st, at, perf) => ({ id: Math.random() + '', week_id: wk, class_id: cls.id, subject_id: sub.id, teacher_id: t, day: d, period: pr, status: st, submitted_at: at, exec_status: 'pending', topic: st === 'empty' ? '' : 'x', homework: '', perf_task: perf ? { text: perf } : null });
        const E = [e('wF', T1, 0, 0, 'submitted', iso(now - 5 * day), 'مطوية الصلاة'), e('wF', T1, 1, 0, 'submitted', iso(now - 5 * day), '  مطوية   الصلاة '), e('wF', T2, 0, 1, 'empty', null),
          e('wP', T2, 0, 2, 'submitted', iso(now - 13 * day)), e('wP', T2, 1, 2, 'empty', null)];
        const c = Object.assign({}, { w: { plan: 4, exec: 3, perf: 2, tasks: 3, appr: 0, hw: 0, act: 0 }, earlyH: 24, graceH: 0, bonus: 5, perfPer: 'cs', perfN: 1, actN: 20, bands: [90, 80, 70] });
        E.push(Object.assign(e('wP', 't-draft', 0, 3, 'draft', null), { updated_at: iso(now - 15 * day) }), Object.assign(e('wP', 't-draft', 1, 3, 'draft', null), { updated_at: iso(now - 13 * day) }));
        const R = A.trackCompute([fut, past], E, [], null, c), g = (t, wk) => R.find(o => o.t === t && o.w.id === wk);
        const a = g(T1, 'wF'), bb = g(T2, 'wF'), cc = g(T2, 'wP');
        const dd = g('t-draft', 'wP'); return { dPlan: dd.s.plan, dMiss: dd.missing, dLate: dd.late, aPlan: a.s.plan, aEarly: a.early100, aPerf: a.perf.size, aScore: a.score, bPlan: bb.s.plan, bPend: bb.pending, bMiss: bb.missing, cPlan: cc.s.plan, cMiss: cc.missing, cLate: cc.late };
      });
      ok(r.dMiss === 0 && r.dLate === 1 && r.dPlan === 75, `الحصة المكتملة ولو بقيت مسودة تُحسب مُسلَّمة بوقت آخر تعديل (${r.dPlan}٪)`);
      ok(r.aPlan === 100 && r.aEarly, `المُدخل مبكراً لأسبوع قادم يُحسب له كاملاً (خطة ${r.aPlan}، سبّاق)`);
      ok(r.aPerf === 1, `المهمة الأدائية المكررة في حصتين = مهمة واحدة (${r.aPerf})`);
      ok(r.bPlan === null && r.bPend === 1 && r.bMiss === 0, 'من لم يسلّم قبل حلول الموعد لا يُحسب عليه (لا يُقاس بعد)');
      ok(r.cMiss === 1 && r.cLate === 1 && r.cPlan === 25, `بعد الموعد: الناقص والمتأخر يُحسبان (${r.cPlan}٪)`);
      // (٢) الواجهة المساعدة لأولياء الأمور والطالب
      const pf = await p.evaluate(async () => { await new Promise(res => { const s = document.createElement('script'); s.src = 'perfsub.js?t=' + Date.now(); s.onload = res; document.head.appendChild(s); });
        const E = [{ day: 0, period: 0, subject: 'العلوم', perf: { id: 'a', text: 'نموذج الخلية' } }, { day: 2, period: 1, subject: 'العلوم', perf: { id: 'b', text: 'نموذج  الخلية' } }, { day: 1, period: 0, subject: 'لغتي', perf: { id: 'c', text: 'قصة قصيرة' } }];
        const div = document.createElement('div'); div.innerHTML = DinaPerf.weekCard(E, { days: ['الأحد', 'الاثنين', 'الثلاثاء'], submit: true }); document.body.appendChild(div);
        const r = { items: div.querySelectorAll('.pfw-i').length, first: DinaPerf.perfFirst(E).size, days: div.textContent.includes('الأحد · الثلاثاء') }; div.remove(); return r; });
      ok(pf.items === 2 && pf.first === 2 && pf.days, `بطاقة مهام الأسبوع لولي الأمر والطالب: مهمتان لا ثلاث، وأيامها معاً (${JSON.stringify(pf)})`);
    }
    if (w === 1440) { // اختيار «من» أسبوع لاحق لا يرجع لأسبوع سابق
      const ids = await p.evaluate(() => { const w0 = APP.S.weeks[0]; const mk = (n, d) => Object.assign({}, w0, { id: 'wk' + n, number: n, word: 'أسبوع ' + n, start_date: d }); APP.S.weeks.push(mk(90, '2027-01-03'), mk(91, '2027-01-10')); APP.LS.set('tk_st', JSON.stringify({ tab: 'kpi', from: w0.id, to: w0.id })); location.hash = '#/home'; return [w0.id, 'wk90', 'wk91']; });
      await p.waitForTimeout(300); await p.evaluate(() => { location.hash = '#/track'; }); await p.waitForSelector('#tkW0');
      await p.selectOption('#tkW0', 'wk91'); await p.waitForTimeout(1200);
      const v = await p.evaluate(() => [document.querySelector('#tkW0').value, document.querySelector('#tkW1').value]);
      ok(v[0] === 'wk91' && v[1] === 'wk91', `اختيار «من» أسبوع لاحق يبقى عليه (${v})`);
      await p.selectOption('#tkW1', ids[0]); await p.waitForTimeout(1200);
      const v2 = await p.evaluate(() => [document.querySelector('#tkW0').value, document.querySelector('#tkW1').value]);
      ok(v2[0] === ids[0] && v2[1] === ids[0], 'اختيار «إلى» أسبوع سابق يبقى عليه');
      await p.evaluate(() => { APP.S.weeks = APP.S.weeks.filter(x => !/^wk9/.test(x.id)); APP.LS.set('tk_st', '{}'); });
    }
    // (٣) صفحة المركز
    await p.evaluate(() => { APP.LS.set('tk_st', JSON.stringify({ tab: 'kpi' })); location.hash = '#/track'; });
    await p.waitForSelector('.tk-ks', { timeout: 15000 }); ok(true, `${w}: مؤشر الالتزام الأسبوعي ظاهر للمالك`);
    { await p.evaluate(async () => { const st = APP.S.school.settings || {}; APP.S.school.settings = Object.assign({}, st, { track: Object.assign({}, st.track, { w: { plan: 4, exec: 3, perf: 2, tasks: 3, appr: 0, hw: 2, act: 0 }, radar: ['plan', 'tasks', 'exec'] }) }); location.hash = '#/home'; }); await p.waitForTimeout(300); await p.evaluate(() => { location.hash = '#/track'; }); await p.waitForSelector('#tkT table');
      const h = await p.evaluate(() => ({ th: [...document.querySelectorAll('#tkT thead th')].map(x => x.textContent).join('|'), cell: document.querySelector('#tkT tbody').innerText, radar: document.querySelector('.tk-radar').innerText }));
      ok(/الواجبات في الخطة/.test(h.th) && /حصة بواجب/.test(h.cell) && /مكتملة/.test(h.cell), `${w}: ما له وزن يظهر أمام المعلم بعدده (الواجبات)`);
      ok(/بلا واجب/.test(h.radar), `${w}: الرادار يرصد الواجبات لأن لها وزناً`); }
    ok(!!(await p.$('.tk-radar')), `${w}: الرادار الذكي ظاهر`);
    const rows = await p.$$('#tkT [data-tch]'); ok(rows.length > 0, `${w}: صفوف المعلمين (${rows.length})`);
    await p.screenshot({ path: `/tmp/t376_kpi_${w}.png`, fullPage: true });
    await rows[0].click(); await p.waitForSelector('.modal .tk-card'); ok(/تسليم الخطة في موعدها/.test(await p.innerText('.modal')), `${w}: تفاصيل المعلم بالمكونات`);
    await p.screenshot({ path: `/tmp/t376_drill_${w}.png` }); await p.click('.modal .x');
    ok((await p.$$('.tk-cs')).length === 7, `${w}: مؤشر خاص لكل مكوّن (٧)`);
    await p.$eval('[data-comp="perf"]', x => x.click()); await p.waitForSelector('#tkCm'); ok(/مهام أدائية \(فريدة\)/.test(await p.innerText('#tkCm')), `${w}: تقرير المهام الأدائية الخاص`);
    await p.screenshot({ path: `/tmp/t376_comp_${w}.png` }); await p.click('.modal .x');
    await p.$eval('[data-comp="plan"]', x => x.click()); await p.waitForSelector('#tkCm');
    const dl0 = await p.evaluate(() => { const d = document.querySelector('#tkCm details'); if (d) d.open = true; return d ? d.innerText : ''; });
    ok(/لم يُسلَّم|مسودة|متأخر|قبل الموعد/.test(dl0) && !/\t—\s*$/.test(dl0), `${w}: وقت التسليم مكتوب للمتأخرة والناقصة`);
    await p.screenshot({ path: `/tmp/t376_plan_${w}.png` }); await p.click('.modal .x');
    await p.click('[data-tab="rep"]'); await p.waitForSelector('#tkView');
    for (const v of ['week', 'subject', 'detail', 'c_perf', 'c_hw', 'c_exec', 'c_appr', 'c_tasks', 'c_act', 'teacher']) { await p.selectOption('#tkView', v); await p.waitForTimeout(250); }
    ok(!!(await p.$('#tkT table, #tkT p')), `${w}: التقارير المرنة بأربع طرق عرض`);
    if (w === 1440) { const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 10000 }).catch(() => null), p.click('#tkX')]); ok(!!dl, 'تصدير Excel'); }
    // (٤) التكليف: إنشاء ← المعلم يقرّ ويوقّع وينجز ← الاعتماد
    await p.click('[data-tab="tasks"]'); await p.waitForSelector('#tkNew'); await p.click('#tkNew'); await p.waitForSelector('#tkTt');
    const tid = await p.evaluate(() => APP.S.staff.find(s => !s.is_owner && s.id !== APP.S.me.id).id);
    await p.fill('#tkTt', 'رفع خطة الأسبوع القادم ' + w); await p.fill('#tkBd', 'يرجى رفع الخطة كاملة'); await p.click('#tkPr2 [data-v="urgent"]'); await p.click('[data-dd="3"]');
    await p.check(`#tkPk input[value="${tid}"]`); await p.screenshot({ path: `/tmp/t376_new_${w}.png` });
    await p.click('#tkGo'); await p.waitForSelector('.tk-card', { timeout: 8000 }); ok(/رفع خطة الأسبوع القادم/.test(await p.innerText('#tkL')), `${w}: أُنشئ التكليف وظهر في القائمة`);
    const tf = await p.evaluate(t => (APP.S.school.settings.tfeatTo || {}).track || [], tid); ok(tf.includes(tid), `${w}: فُعّلت «مهامي وتكاليفي» للمُكلَّف تلقائياً`);
    await p.screenshot({ path: `/tmp/t376_tasks_${w}.png`, fullPage: true });
    // المعلم
    await p.evaluate(async t => { await APP.api.ups('staff_signatures', [{ staff_id: t, img: 'data:image/png;base64,iVBORw0KGgo=' }], 'staff_id'); APP.S.realMe = APP.S.me; APP.S.me = Object.assign({}, APP.S.staff.find(s => s.id === t), { is_owner: false }); location.hash = '#/mytasks'; }, tid);
    await p.waitForSelector('[data-my]', { timeout: 8000 }); ok(true, `${w}: التكليف ظاهر في «مهامي وتكاليفي»`);
    await p.click('[data-my]'); await p.waitForSelector('#myAck'); await p.click('#myAck'); await p.waitForTimeout(800);
    await p.click('[data-my]'); await p.waitForSelector('#myDone'); await p.fill('#myRp', 'تم رفع الخطة'); await p.screenshot({ path: `/tmp/t376_my_${w}.png` }); await p.click('#myDone'); await p.waitForTimeout(800);
    const pr = await p.evaluate(async t => (await APP.api.list('staff_task_people', { staff_id: t })).slice(-1)[0], tid);
    ok(!!pr.ack_at && !!pr.ack_sig && pr.status === 'done' && pr.progress === 100, `${w}: أقرّ بالتوقيع وأنجز (${pr.status})`);
    // الاعتماد والخطاب
    await p.evaluate(() => { APP.S.me = APP.S.realMe; APP.S.realMe = null; location.hash = '#/home'; }); await p.waitForTimeout(400);
    await p.evaluate(() => { APP.LS.set('tk_tf', JSON.stringify({ f: 'review' })); location.hash = '#/track'; }); await p.waitForSelector('[data-open]', { timeout: 8000 });
    await p.click('[data-open]'); await p.waitForSelector('[data-pa="approve"]'); await p.screenshot({ path: `/tmp/t376_detail_${w}.png` }); await p.click('[data-pa="approve"]'); await p.waitForTimeout(800);
    const pr2 = await p.evaluate(async t => (await APP.api.list('staff_task_people', { staff_id: t })).slice(-1)[0].status, tid); ok(pr2 === 'approved', `${w}: اعتُمد الإنجاز`);
    ok(/اعتُمد/.test(await p.innerText('.modal .tk-log')), `${w}: السجل الزمني يوثّق الإجراءات`);
    await p.click('#tkLet'); await p.waitForTimeout(800); ok(/خطاب تكليف/.test(await p.evaluate(() => document.body.innerText)), `${w}: خطاب التكليف الرسمي`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${w}: بلا تمرير أفقي`);
    await p.close();
  }
  // (٥) غير المالك بلا تفعيل: لا يرى شيئاً
  { const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); await p.goto((process.env.BASE || ROOT) + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2000);
    const v = await p.evaluate(() => { const t = APP.S.staff.find(s => !s.is_owner); APP.S.realMe = APP.S.me; APP.S.me = Object.assign({}, t, { is_owner: false }); return APP.NAV.filter(n => ['track', 'mytasks'].includes(n[0]) && n[2]()).length; });
    ok(v === 0, 'غير المالك بلا تفعيل لا يرى المركز ولا «مهامي»'); await p.close(); }
  console.log(errs.length ? '✗ أخطاء: ' + errs.slice(0, 5).join(' | ') : '✓ بلا أخطاء صفحة'); if (errs.length) fail++;
  await b.close(); console.log(fail ? `فشل ${fail}` : 'نجحت كل الفحوص'); process.exit(fail ? 1 : 0);
})();
