// الحصص الطارئة في تأمين الحصص — node t371.js (يحتاج python3 -m http.server 8766 من جذر المستودع)
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(), errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fail++; };
  for (const w of [1440, 768, 375]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } }); p.on('pageerror', e => errs.push(w + ':' + e.message));
    await p.goto((process.env.BASE || 'file://' + require('path').resolve(__dirname, '..') + '/') + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
    const day = await p.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7)); return APP.isoDate(d); });
    await p.evaluate(dd => { APP.LS.set('sb_day', dd); APP.LS.set('sb_abs_' + dd, ''); APP.LS.set('sb_t', 'cover'); APP.LS.set('sb_emm', 'cls'); APP.LS.set('studio_t', 'standby'); location.hash = '#/studio'; }, day);
    await p.waitForSelector('#cvEm', { timeout: 15000 }); ok(true, `${w}: زر الحصة الطارئة ظاهر للمالك`);
    const info = await p.evaluate(async () => { const vers = await APP.api.list('timetable_versions', { status: 'approved' }); const cur = vers.find(v => v.section_id === APP.S.sectionId); const sl = (await APP.api.list('timetable_slots', { version_id: cur.id })).filter(x => x.day === 0 && x.teacher_id && x.subject_id); const a = sl[0], t2 = sl.find(x => x.teacher_id !== a.teacher_id && x.period !== a.period); return { c: a.class_id, p: a.period, t: a.teacher_id, t2: t2.teacher_id, p2: t2.period }; });
    // (١) حصة لفصل محدد
    await p.click('#cvEm'); await p.waitForSelector('#emP'); await p.selectOption('#emC', info.c); await p.click(`#emP [data-p="${info.p}"]`);
    ok(/المعلم الأساسي/.test(await p.innerText('#emPv')) && /المقترح/.test(await p.innerText('#emPv')), `${w}: يظهر المعلم الأساسي والمقترح`);
    const cands = await p.$$eval('#emPv .sb-cn input[value]:not([value=""])', L => L.map(i => i.value));
    ok(cands.length >= 2 && !cands.includes(info.t), `${w}: قائمة المتاحين مرتبة (${cands.length}) بلا المعلم الأساسي`);
    ok(await p.isChecked(`#emPv input[value="${cands[0]}"]`), `${w}: الأول (المقترح) محدد افتراضياً`);
    await p.click(`#emPv input[value="${cands[1]}"]`);
    await p.selectOption('#emW', 'اجتماع أو استدعاء'); await p.fill('#emN', 'استدعاء ولي أمر');
    await p.screenshot({ path: `/tmp/t371_dlg_${w}.png` });
    await p.click('[data-go="save"]'); await p.waitForSelector('.sb-emb', { timeout: 8000 }); await p.waitForTimeout(800);
    const row = await p.evaluate(() => { const r = [...document.querySelectorAll('tbody tr')].find(tr => tr.querySelector('.sb-emb')); const s = r && r.querySelector('[data-sub]'); return { sub: s && s.value, why: r && (r.querySelector('.sb-why') || {}).textContent }; });
    ok(row.sub === cands[1], `${w}: عُيِّن المعلم المختار من القائمة (${row.why})`);
    const saved = await p.evaluate(async (a) => { const d = (await APP.api.list('standby_days', { section_id: APP.S.sectionId, day: a.day }))[0]; const s = await APP.api.list('substitutions', { section_id: APP.S.sectionId, day: a.day }); return { ex: d && d.extra && d.extra.length, st: d && d.status, note: (s.find(x => x.class_id === a.c && x.period === a.p) || {}).note }; }, Object.assign({ day }, info));
    ok(saved.ex === 1 && /استدعاء ولي أمر/.test(saved.note || ''), `${w}: حُفظت الحصة الطارئة وسببها (${saved.st})`);
    // (٢) معلم خرج + اعتماد فوري
    await p.click('#cvEm'); await p.waitForSelector('#emP'); await p.click('#emM [data-m="tch"]'); await p.selectOption('#emT', info.t2); await p.click(`#emP [data-p="${info.p2}"]`); await p.waitForSelector('#emPv .sb-cn'); await p.screenshot({ path: `/tmp/t371_dlg2_${w}.png` }); await p.click('#emAp');
    await p.waitForTimeout(2500);
    const st = await p.evaluate(async dd => ((await APP.api.list('standby_days', { section_id: APP.S.sectionId, day: dd }))[0] || {}).status, day);
    const usedOut = await p.evaluate(async a => (await APP.api.list('substitutions', { section_id: APP.S.sectionId, day: a.day })).some(x => x.period === a.p2 && x.sub_teacher === a.t2), Object.assign({ day }, info));
    ok(st === 'approved', `${w}: اعتماد فوري (${st})`); ok(!usedOut, `${w}: المعلم الخارج لا يُكلَّف في حصته`);
    if (st === 'approved') { ok(!!(await p.$('#cvEm')), `${w}: الزر متاح في اليوم المعتمد`); await p.waitForTimeout(800); ok(/طارئة/.test(await p.innerText('#cvForm')), `${w}: السبب في النموذج المعتمد`);
      // (٣) إضافة على يوم معتمد: يُعاد فتحه ثم يُعتمد
      await p.click('#cvEm'); await p.waitForSelector('#emP'); await p.click('#emM [data-m="cls"]'); await p.selectOption('#emC', info.c); const p3 = (info.p + 1) % 6; await p.click(`#emP [data-p="${p3}"]`); await p.click('#emAp'); await p.waitForTimeout(2500);
      const d3 = await p.evaluate(async dd => (await APP.api.list('standby_days', { section_id: APP.S.sectionId, day: dd }))[0], day);
      ok(d3.extra.length === 3 && (d3.status === 'approved' || d3.status === 'pending'), `${w}: أُضيفت على يوم معتمد (${d3.status})`); }
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${w}: بلا تمرير أفقي`);
    await p.screenshot({ path: `/tmp/t371_${w}.png`, fullPage: true });
    await p.evaluate(async dd => { for (const t of ['standby_days', 'substitutions']) for (const r of await APP.api.list(t, { section_id: APP.S.sectionId, day: dd })) await APP.api.del(t, r.id); }, day);
    await p.close();
  }
  ok(!errs.length, 'بلا أخطاء صفحة ' + errs.join(' | ')); await b.close(); process.exit(fail ? 1 : 0); })();
