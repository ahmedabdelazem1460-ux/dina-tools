// فصل التوزيع: يتبع الفصل المختار في الشريط العلوي ولا يختلط توزيع فصل بآخر (وضع التجربة)
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const errs = []; let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK ' : 'FAIL', m); if (!c) bad++; };
  for (const w of [1440, 768, 375]) {
    const p = await (await b.newContext({ viewport: { width: w, height: 900 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(1500);
    // تهيئة: فصل ثانٍ قيد التجهيز + توزيع محفوظ موسوم بالفصل الثاني
    const info = await p.evaluate(async () => {
      const A = APP, S = A.S;
      await A.api.ins('terms', [{ school_id: S.school.id, ord: 2, name: 'الفصل الدراسي الثاني', status: 'prep' }]);
      const cls = S.classes.filter(c => c.active).slice(0, 3), sub = S.subjects.slice(0, 3);
      const hours = {}, teachers = {}; cls.forEach(c => { hours[c.id] = {}; sub.forEach((s, i) => { hours[c.id][s.id] = 3 + i; }); });
      await A.api.ups('section_plans', [{ section_id: S.sectionId, data: { groups: [{ id: 'g1', name: 'أساسية', subs: sub.map(s => s.id) }], hours, teachers, maxDay: 2, blocks: {}, term: 2, nisab: { term: 2, at: new Date().toISOString() } } }], 'section_id');
      A._planReload && A._planReload(); A.LS.set('studio_t', 'plan');
      await A.loadSection(); A.shell();
      return { terms: S.terms.map(t => [t.ord, t.status]), view: S.termView, tot: cls.length * (3 + 4 + 5) };
    });
    console.log(w, JSON.stringify(info));
    ok(info.terms.length === 2, 'الفصلان موجودان');
    await p.evaluate(() => { location.hash = '#/studio'; }); await p.waitForTimeout(1500);
    const gate = await p.$('.pl-gate');
    ok(!!gate, w + ' بوابة: لا يُعرض توزيع الفصل الثاني والفصل المعروض الأول');
    ok(!(await p.$('.pl-wrap')), w + ' لا جدول حصص ظاهر في البوابة');
    if (w === 1440) { await p.screenshot({ path: 'p0/t215_gate.png' }); }
    // ابدأ فارغاً
    await p.click('#pgBlank'); await p.waitForTimeout(500); await p.click('[data-yes]'); await p.waitForTimeout(1200);
    const st1 = await p.evaluate(async () => { const r = (await APP.api.list('section_plans', { section_id: APP.S.sectionId }))[0].data; return { term: r.term, hasAlt2: !!(r.alt && r.alt[2]), altHours: r.alt && r.alt[2] ? Object.keys(r.alt[2].hours || {}).length : 0, cur: Object.keys(r.hours || {}).length, tag: (document.querySelector('.tb-tag') || {}).innerText }; });
    console.log(w, JSON.stringify(st1));
    ok(st1.term === 1 && st1.hasAlt2 && st1.altHours === 3 && st1.cur === 0, w + ' الفصل الأول فارغ والثاني محفوظ سليماً في alt');
    ok(/الأول/.test(st1.tag || ''), w + ' الوسم يعرض الفصل الأول');
    // تبديل إلى الفصل الثاني من الشريط
    await p.evaluate(async () => { const t2 = APP.S.terms.find(t => t.ord === 2); await APP.termSwitch(t2.id); }); await p.waitForTimeout(1800);
    const st2 = await p.evaluate(() => ({ tag: (document.querySelector('.tb-tag') || {}).innerText, inputs: document.querySelectorAll('.pl-in').length, vals: [...document.querySelectorAll('.pl-in')].map(i => +i.value || 0).reduce((a, x) => a + x, 0), gate: !!document.querySelector('.pl-gate') }));
    console.log(w, JSON.stringify(st2));
    ok(/الثاني/.test(st2.tag || '') && !st2.gate && st2.vals === info.tot, w + ' الفصل الثاني يُفتح تلقائياً بحصصه كما هي (' + st2.vals + ')');
    // الرجوع للأول
    await p.evaluate(async () => { const t1 = APP.S.terms.find(t => t.ord === 1); await APP.termSwitch(t1.id); }); await p.waitForTimeout(1800);
    const st3 = await p.evaluate(() => ({ tag: (document.querySelector('.tb-tag') || {}).innerText, vals: [...document.querySelectorAll('.pl-in')].map(i => +i.value || 0).reduce((a, x) => a + x, 0), gate: !!document.querySelector('.pl-gate'), bar: (() => { const e = document.querySelector('.pl-bar'); return e ? Math.round(e.getBoundingClientRect().height) : -1; })() }));
    console.log(w, JSON.stringify(st3));
    ok(/الأول/.test(st3.tag || '') && st3.vals === 0, w + ' الرجوع للفصل الأول يعرض توزيعه (فارغاً) لا توزيع الثاني');
    ok(st3.bar > 24, w + ' شريط أدوات التوزيع ظاهر كاملاً (ارتفاع ' + st3.bar + ')');
    if (w === 1440) await p.screenshot({ path: 'p0/t215_plan.png' });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), w + ' بلا تمرير أفقي');
    await p.context().close();
  }
  console.log('ERRS', errs); if (errs.length) bad++; await b.close(); process.exit(bad ? 1 : 0); })();
