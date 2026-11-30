// استوديو الجداول: حذف تبويب «إكمال الفصل الثاني»، العرض بحسب الفصل المختار، و«استيراد من فصل آخر» بلا تداخل
// الاستخدام: node t270.js   (يعمل من الملفات مباشرة file:// بلا خادم)
const { chromium } = require('playwright');
const BASE = 'file:///home/claude/almenasa/index.html?demo=1';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const R = {}; const ok = (k, v) => { R[k] = v; };
  await p.goto(BASE); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2500);
  // فصلان دراسيان + توزيع للفصل الأول
  const seed = await p.evaluate(async () => {
    const S = APP.S; S.terms = [{ id: 'T1', ord: 1, name: 'الفصل الدراسي الأول', status: 'active' }, { id: 'T2', ord: 2, name: 'الفصل الدراسي الثاني', status: 'prep' }]; S.termView = 'T1';
    const C = S.classes.filter(c => c.active).slice(0, 2), Sb = S.subjects.slice(0, 3), T = S.staff.filter(x => x.active).slice(0, 2);
    const P = { term: 1, groups: [{ id: 'g1', name: 'أساسية', subs: Sb.map(x => x.id) }], hours: {}, teachers: {}, maxDay: 3, noDouble: true, blocks: {} };
    C.forEach((c, i) => { P.hours[c.id] = {}; P.teachers[c.id] = {}; Sb.forEach((s, j) => { P.hours[c.id][s.id] = 3 + j; P.teachers[c.id][s.id] = T[(i + j) % T.length].id; }); });
    await APP.api.ups('section_plans', [{ section_id: S.sectionId, data: P }], 'section_id'); APP._planReload && APP._planReload();
    return { cls: C.map(c => c.id), subs: Sb.map(x => x.id), hours: P.hours, teachers: P.teachers };
  });
  const row = () => p.evaluate(async () => ((await APP.api.list('section_plans', { section_id: APP.S.sectionId }))[0] || {}).data);
  const go = async ord => { await p.evaluate(o => { APP.S.termView = 'T' + o; APP.LS.set('studio_t', 'plan'); location.hash = '#/home'; }, ord); await p.waitForTimeout(150); await p.evaluate(() => { location.hash = '#/studio'; }); await p.waitForTimeout(1500); };

  // ١) الفصل الأول: لا تبويب «إكمال الفصل الثاني»، شارة الفصل، زر الاستيراد
  await go(1);
  ok('tabs', await p.$$eval('.st-steps [data-t]', L => L.map(x => x.dataset.t)));
  ok('noTerm2Tab', !(await p.$('.st-steps [data-t="term2"]')));
  ok('tag', await p.$eval('.st-head .tb-tag', x => x.textContent));
  ok('importBtnOnPlan', !!(await p.$('#tbImp')));
  await p.click('.st-steps [data-t="nisab"]'); await p.waitForTimeout(1500);
  ok('importBtnOnNisabBridge', !!(await p.$('#stImport')));
  ok('bridgeLabel', await p.$eval('#stApprove', x => x.textContent));
  await p.evaluate(() => APP.LS.set('studio_t', 'plan'));

  // ٢) الفصل الثاني: لا يظهر توزيع الأول؛ بوابة الخيارات فيها «استيراد انتقائي»
  await go(2);
  ok('gateShown', !!(await p.$('.pl-gate')));
  ok('gateHasImport', !!(await p.$('#pgImp')));
  ok('noHoursTableLeak', !(await p.$('#plTabs')));
  await p.screenshot({ path: '../p0/t270_gate.png' });

  // ٣) الاستيراد (الحصص + المعلمون + القيود، إكمال الفارغ)
  await p.click('#pgImp'); await p.waitForTimeout(600);
  ok('srcOptions', await p.$$eval('#tiSrc option', L => L.map(x => x.textContent)));
  ok('preview', await p.$eval('#tiPv', x => x.textContent));
  await p.screenshot({ path: '../p0/t270_modal.png' });
  await p.click('#tiGo'); await p.waitForTimeout(1800);
  let d = await row();
  ok('afterImport_term', d.term); ok('afterImport_hoursEq', JSON.stringify(d.hours) === JSON.stringify(seed.hours)); ok('afterImport_teachersEq', JSON.stringify(d.teachers) === JSON.stringify(seed.teachers));
  ok('afterImport_rules', [d.maxDay, d.noDouble]); ok('imp', d.imp && [d.imp.from, d.imp.mode, d.imp.parts.join('+')]);
  ok('term1KeptInAlt', !!(d.alt && d.alt[1] && JSON.stringify(d.alt[1].hours) === JSON.stringify(seed.hours)));
  ok('studioShowsTerm2Plan', !!(await p.$('#plTabs')));
  ok('planTag', await p.$eval('.tb-tag', x => x.textContent).catch(() => null));
  await p.screenshot({ path: '../p0/t270_after.png' });

  // ٤) تعديل الفصل الثاني لا يمس الأول
  await p.evaluate(async (s) => { const r = ((await APP.api.list('section_plans', { section_id: APP.S.sectionId }))[0] || {}).data; r.hours[s.cls[0]][s.subs[0]] = 7; await APP.api.ups('section_plans', [{ section_id: APP.S.sectionId, data: r }], 'section_id'); APP._planReload(); }, seed);
  await go(1);
  d = await row();
  ok('back_to_term1_term', d.term); ok('term1_hours_untouched', JSON.stringify(d.hours) === JSON.stringify(seed.hours));
  ok('term2_kept_in_alt', d.alt && d.alt[2] && d.alt[2].hours[seed.cls[0]][seed.subs[0]]);
  ok('term1View_hasTable', !!(await p.$('#plTabs')));

  // ٥) استيراد بالاستبدال من الأول إلى الثاني مع حفظ نسخة قبله؛ والأول يبقى كما هو
  await go(2);
  ok('term2View_hasTable', !!(await p.$('#plTabs')));
  await p.click('#tbImp'); await p.waitForTimeout(600);
  await p.check('[name="tiM"][value="replace"]'); await p.waitForTimeout(200);
  ok('previewReplace', await p.$eval('#tiPv', x => x.textContent));
  const nSnap0 = await p.evaluate(async () => (await APP.api.list('tool_snapshots', { tool: 'plan' })).length);
  await p.click('#tiGo'); await p.waitForTimeout(1800);
  d = await row();
  ok('replace_hoursEq', JSON.stringify(d.hours) === JSON.stringify(seed.hours)); ok('replace_term', d.term);
  ok('replace_alt1_intact', !!(d.alt && d.alt[1] && JSON.stringify(d.alt[1].hours) === JSON.stringify(seed.hours)));
  const snaps = await p.evaluate(async () => (await APP.api.list('tool_snapshots', { tool: 'plan' })).map(s => s.name));
  ok('snapshotAdded', snaps.length - nSnap0); ok('snapName', snaps.find(n => /قبل الاستيراد/.test(n)) || null);

  // ٦) بلا فصول دراسية متعددة: السلوك القديم (منتقي الفصل في معالج النصاب) ولا زر استيراد
  await p.evaluate(() => { APP.S.terms = APP.S.terms.slice(0, 1); });
  await p.evaluate(() => { location.hash = '#/home'; }); await p.waitForTimeout(150); await p.evaluate(() => { APP.LS.set('studio_t', 'nisab'); location.hash = '#/studio'; }); await p.waitForTimeout(1500);
  ok('single_noImport', !(await p.$('#stImport'))); ok('single_label', await p.$eval('#stApprove', x => x.textContent));

  // ٧) ثلاثة مقاسات بلا تمرير أفقي
  await p.evaluate(() => { APP.S.terms = [{ id: 'T1', ord: 1, name: 'الفصل الدراسي الأول', status: 'active' }, { id: 'T2', ord: 2, name: 'الفصل الدراسي الثاني', status: 'prep' }]; });
  await go(1); await p.click('#tbImp'); await p.waitForTimeout(500);
  for (const w of [375, 768, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(300); await p.screenshot({ path: `../p0/t270_modal_${w}.png` }); ok('hscroll_' + w, await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)); }
  // ٨) معالج نقل النصاب: مع الفصول المتعددة يتقيّد بالفصل المعروض (بلا منتقي)، وبفصل واحد يبقى المنتقي
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.evaluate(() => { localStorage.setItem('dina_nisab_state_v2', JSON.stringify({ primarySubjects: [{ name: 'اللغة العربية', group: 'لغة', hours: [5, 5, 5, 5, 5, 5] }], middleSubjects: [], secondarySubjects: [] })); });
  await p.evaluate(() => { APP.S.termView = 'T2'; APP.nisabTransfer({}); }); await p.waitForTimeout(1200);
  ok('wizard_multi_noPicker', !(await p.$('.tb-terms'))); ok('wizard_multi_tags', await p.$$eval('.tb-tag', L => L.map(x => x.textContent)));
  ok('wizard_multi_summary', await p.$eval('#tbSum', x => x.textContent));
  await p.screenshot({ path: '../p0/t270_wizard.png' }); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  console.log(JSON.stringify(R, null, 1)); console.log('errors:', errs.slice(0, 5)); await b.close();
})().catch(e => { console.log('ERR', e.message.slice(0, 600)); process.exit(1); });
