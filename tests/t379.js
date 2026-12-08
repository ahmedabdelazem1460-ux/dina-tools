// «خطط أبنائي»: تنبيه بسيط بالمهام السابقة، تفاصيل تفاعلية للمهمة، وواجبات الأسبوع في زر «المهام والواجبات» — node t379.js
const { chromium } = require('playwright');
const path = require('path'), ROOT = 'file://' + path.resolve(__dirname, '..') + '/';
const CLS = 'c1', SOC = '🏔️ مهمة أدائية – الدراسات الاجتماعية  الصف: الخامس الابتدائي الدرس: مظاهر السطح عنوان المهمة: تضاريس وطني 🇸🇦  المطلوب: صممي خريطة ذهنية ملونة لمظاهر السطح في المملكة العربية السعودية، مع رسم أو صورة ومثال لكل مظهر.  الدرجة: 10 درجات';
const T = (id, subject, text, week, ws, deadline, expired, extra) => Object.assign({ id, ids: [id], subject, text, type: 'concept', due: 'آخر الأسبوع يوم الخميس', deadline, week, week_start: ws, expired, lessons: 1, mine: 0 }, extra || {});
const RPC = (withCur) => ({
  parent_info: { school: { name: 'مدارس دينا' }, classes: [{ id: CLS, name: 'خامس ابتدائي أ', section: 's1' }], sections: [{ id: 's1', name: 'قسم البنات' }] },
  parent_plan: { class: { id: CLS, name: 'خامس ابتدائي أ', days: 5 }, today: '2026-12-08', weeks: [{ id: 'w14', word: 'الرابع عشر', start: '2026-12-06' }], week: { id: 'w14', word: 'الرابع عشر', start: '2026-12-06', holidays: [] }, notes: [],
    entries: [{ day: 2, period: 0, subject: 'الرياضيات', topic: 'القسمة', homework: '٤–١٠–١٢ صفحة ١٨٥', note: '' }, { day: 2, period: 1, subject: 'اللغة العربية', topic: 'التواصل الكتابي تصميم إعلان', homework: 'تصميم إعلان الكتاب ص 125', note: 'صياغة العبارات لتكون أكثر جاذبية' },
      { day: 3, period: 1, subject: 'اللغة العربية', topic: 'التواصل الشفهي', homework: '__________', note: '' }].concat(withCur ? [{ day: 0, period: 0, subject: 'العلوم', topic: 'الطاقة', homework: '', note: '', perf: { id: 'p14', text: 'مهمة أدائية: بحث عن مصادر الطاقة', due: '' } }] : []) },
  parent_posts_for: [], parent_live: { list: [] }, parent_quizzes: [], parent_resources: [], parent_items_for: null,
  perf_tasks_public: { enabled: true, images: true, today: '2026-12-08', class: { id: CLS, name: 'خامس ابتدائي أ' }, student: null, students: [{ id: 'st1', name: 'سارة' }],
    tasks: (withCur ? [T('p14', 'العلوم', 'مهمة أدائية: بحث عن مصادر الطاقة', 'الرابع عشر', '2026-12-06', '2026-12-12', false, { type: 'research', due: '' })] : []).concat([
      T('p13', 'الاجتماعيات', SOC, 'الثالث عشر', '2026-11-29', '2026-12-05', true), T('p12', 'المهارات الحياتية', 'ارجع إلى الموقع الرسمي لمنصة إحسان واكتب فرص التبرع', 'الثاني عشر', '2026-11-15', '2026-11-21', true, { type: 'explore', due: '' }),
      T('p11', 'العلوم', 'الكتاب المدرسي ص145', 'الحادي عشر', '2026-11-08', '2026-11-22', true, { type: 'inquiry', due: '22/11/2026' })]) },
});
(async () => {
  const b = await chromium.launch(), errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fail++; };
  for (const withCur of [false, true]) for (const w of [375, 768, 1440]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } }); p.on('pageerror', e => errs.push(w + ':' + e.message));
    const R = RPC(withCur);
    await p.route('**/rest/v1/rpc/**', r => { const fn = r.request().url().split('/rpc/')[1].split('?')[0]; r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fn in R ? R[fn] : null) }); });
    await p.route(/fonts\.googleapis|gstatic/, r => r.abort());
    await p.goto(ROOT + `parents.html?t=tok&c=${CLS}`); await p.waitForTimeout(1500);
    const tag = `${withCur ? 'مع مهام الأسبوع' : 'بلا مهام الأسبوع'} @${w}`;
    // (١) تنبيه بسيط واحد منسّق بدل القائمة الطويلة
    const n = await p.evaluate(() => { const el = document.querySelector('.pfn'); if (!el) return null; const cs = getComputedStyle(el); return { txt: el.innerText, disp: cs.display, olds: document.querySelectorAll('.pfw.past, .pfw-i.old').length, wide: document.documentElement.scrollWidth - innerWidth }; });
    ok(n && n.disp === 'flex', `تنبيه المهام السابقة منسّق (${tag})`);
    ok(n && /٣ مهام أدائية من أسابيع سابقة/.test(n.txt) && /الثالث عشر، الثاني عشر، الحادي عشر/.test(n.txt) && n.olds === 0, `التنبيه مختصر: العدد والأسابيع فقط بلا سرد المهام (${tag})`);
    ok(n && n.wide <= 1, `لا تمرير أفقي في الصفحة (${tag})`);
    if (w === 375) await p.screenshot({ path: `/tmp/t379_note_${withCur ? 1 : 0}.png`, fullPage: false });
    // (٢) «عرض» يفتح المهام السابقة، والضغط على المهمة يعرض التفاصيل مرتبة
    await p.click('.pfn-b'); await p.waitForTimeout(200);
    const l = await p.evaluate(() => ({ tab: (document.querySelector('.pftabs [aria-selected=true]') || {}).innerText, cards: document.querySelectorAll('.pfc').length, wk: [...document.querySelectorAll('.pfwk')].map(x => x.innerText) }));
    ok(/مهام سابقة/.test(l.tab) && l.cards === 3 && l.wk.length === 3, `النافذة تفتح على المهام السابقة مجمّعة بالأسبوع (${tag})`);
    await p.click('.pfc[data-t="p13"]'); await p.waitForTimeout(200);
    const d = await p.evaluate(() => ({ h: document.querySelector('#pfh').innerText, rows: [...document.querySelectorAll('.pd-rows dt')].map(x => x.innerText), info: document.querySelector('.pd-info').innerText, sub: (document.querySelector('[data-sub]') || {}).innerText }));
    ok(d.h.includes('الدراسات الاجتماعية') && ['الصف', 'الدرس', 'عنوان المهمة', 'المطلوب', 'الدرجة'].every(k => d.rows.includes(k)), `تفاصيل المهمة مرتبة في بنود (${d.rows.join('، ')})`);
    ok(/آخر موعد/.test(d.info) && /انتهى موعدها/.test(d.info) && d.sub === 'سلّم المهمة متأخراً', 'معلومات التسليم وزر التسليم المتأخر');
    if (w === 375) await p.screenshot({ path: `/tmp/t379_detail_${withCur ? 1 : 0}.png` });
    await p.click('[data-sub]'); await p.waitForTimeout(150);
    ok(await p.$('#pfst') !== null, 'زر التسليم يفتح نموذج التسليم');
    await p.click('[data-back]'); await p.waitForTimeout(100); ok(await p.$('.pfd') !== null, 'الرجوع من النموذج إلى التفاصيل');
    await p.keyboard.press('Escape'); await p.waitForTimeout(100);
    // (٣) زر «المهام والواجبات» أسفل الصفحة: واجب العربي يظهر في «واجبات الأسبوع»
    await p.click('.pfb'); await p.waitForTimeout(150);
    await p.click('.pftabs [data-tab="hw"]'); await p.waitForTimeout(150);
    const hw = await p.evaluate(() => [...document.querySelectorAll('.pfc.hw')].map(x => x.innerText));
    ok(hw.some(t => t.includes('اللغة العربية') && t.includes('تصميم إعلان')) && hw.length === 2, `واجب اللغة العربية يظهر في الزر السفلي (والفارغ «____» لا يظهر) — ${hw.length}`);
    await p.click('.pfc.hw >> nth=1'); await p.waitForTimeout(100);
    ok(/تصميم إعلان/.test(await p.innerText('#pfh')) && /الثلاثاء/.test(await p.innerText('.pd-info')), 'تفاصيل الواجب باليوم والدرس');
    if (w === 375) await p.screenshot({ path: `/tmp/t379_hw_${withCur ? 1 : 0}.png` });
    await p.keyboard.press('Escape');
    if (withCur) {
      // (٤) بطاقة الأسبوع: النص بلا تكرار «مهمة أدائية:» والضغط يفتح التفاصيل
      const c = await p.evaluate(() => { const i = document.querySelector('.pfw-i'); return i && i.innerText; });
      ok(c && !/مهمة أدائية:/.test(c) && /بحث عن مصادر الطاقة/.test(c), 'لا تكرار «مهمة أدائية:» في البطاقة');
      await p.click('.pfw-i[data-pf]'); await p.waitForTimeout(150);
      ok(/بحث عن مصادر الطاقة/.test(await p.innerText('.pfs')) && await p.$('.pfd:not(.ex)') !== null, 'الضغط على مهمة الأسبوع يفتح تفاصيلها');
      if (w === 1440) await p.screenshot({ path: '/tmp/t379_cur_1440.png' });
      await p.keyboard.press('Escape');
    }
    await p.close();
  }
  ok(!errs.length, 'لا أخطاء جافاسكربت' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); console.log(fail ? `فشل ${fail}` : 'نجحت كل الفحوص'); process.exit(fail ? 1 : 0);
})();
