// متابعة روابط التعليم عن بعد: الأيقونات المتوسعة + تقرير الإنجاز + إخفاء الروابط الموحدة قبل الاعتماد
const { chromium } = require('playwright');
const BASE = 'file:///home/claude/dina-tools/index.html?demo=1';
(async () => {
  const b = await chromium.launch(); const R = {}; const ok = (k, v) => { R[k] = v; }; const errs = [];
  for (const w of [1440, 768, 375]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
    await p.goto(BASE); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2500);
    const seed = await p.evaluate(async () => {
      const S = APP.S, t = APP._live.today(), dw = APP.parseDate(t).getDay();
      const C = S.classes.filter(c => c.active).slice(0, 2), T = S.staff.filter(x => x.active).slice(0, 2), Sb = S.subjects.slice(0, 2);
      const slots = []; C.forEach((c, i) => [0, 1].forEach(p => slots.push({ c: c.id, d: dw, p, t: T[(i + p) % 2].id, s: Sb[p].id })));
      const end = APP._live.addD(t, 4);
      const row = await APP.api.ins('display_schedules', [{ section_id: S.sectionId, school_id: S.school.id, label: 'اختبار عن بعد', date_from: t, date_to: end, published: true, published_at: new Date().toISOString(), slots, links: { cls: {}, cell: {}, tch: { [T[0].id]: 'https://meet.google.com/aaa-bbbb-ccc' } }, meta: { days: [0, 1, 2, 3, 4, 5, 6], times: [{ f: '08:00', t: '08:40' }, { f: '08:45', t: '09:25' }] } }]);
      S.school.settings = Object.assign({}, S.school.settings, { rooms: { on: true, mode: 'general', def: 'https://meet.google.com/gen-eral-room', cls: {}, pub: false } });
      return { dw, n: slots.length, id: (Array.isArray(row) ? row[0] : row).id };
    });
    // الصندوق (قبل اعتماد الموحد): الروابط العامة لا تُحتسب
    await p.evaluate(() => { const d = document.createElement('div'); d.id = 'rlT'; d.style.cssText = 'position:fixed;inset:0;overflow:auto;background:#fff;z-index:99999;padding:8px'; document.body.appendChild(d); return APP.rlBox(d); });
    await p.waitForTimeout(800);
    if (w === 1440) {
      ok('boxShown', !!(await p.$('#rlT .rl-box')));
      ok('periods', await p.$$eval('#rlT .rl-p', L => L.length));
      ok('joinBtnsBeforePub', await p.$$eval('#rlT a[data-rlj]', L => L.length));   // المتوقع: ٢ (رابط معلم واحد × حصتين) أو ما يخص المعلم الأول فقط
      ok('noGeneralBeforePub', await p.$$eval('#rlT a[data-rlj]', L => L.every(a => !/gen-eral/.test(a.href))));
      await p.evaluate(() => { APP.S.school.settings.rooms.pub = true; const d = document.getElementById('rlT'); return APP.rlBox(d); }); await p.waitForTimeout(600);
      ok('joinBtnsAfterPub', await p.$$eval('#rlT a[data-rlj]', L => L.length));   // المتوقع: ٤
      ok('expand', await p.evaluate(() => { const d = document.querySelector('#rlT .rl-p'); d.open = false; d.querySelector('summary').click(); return d.open; }));
      await p.evaluate(() => { APP.S.school.settings.rooms.pub = false; return APP.rlBox(document.getElementById('rlT')); }); await p.waitForTimeout(500);
    }
    await p.screenshot({ path: `/home/claude/p0/t279_box_${w}.png` });
    // التقرير
    await p.evaluate(() => { const d = document.getElementById('rlT'); d.innerHTML = ''; return APP.rlReport(d, {}); }); await p.waitForTimeout(800);
    if (w === 1440) {
      ok('repRows', await p.$$eval('#rlT table tbody tr', L => L.length));
      ok('repKpis', await p.$$eval('#rlT .rl-sum .k b', L => L.map(x => x.textContent)));
      await p.click('#rlSc [data-s="all"]'); await p.waitForTimeout(200);
      ok('repAllRows', await p.$$eval('#rlT table tbody tr', L => L.length));
      await p.click('#rlSc [data-s="week"]'); await p.waitForTimeout(200); ok('weekOk', !!(await p.$('#rlD')));
      await p.click('#rlSc [data-s="range"]'); await p.waitForTimeout(200); ok('rangeOk', !!(await p.$('#rlF')));
    }
    await p.screenshot({ path: `/home/claude/p0/t279_rep_${w}.png` });
    // غير المالك بلا المفتاح: لا يظهر شيء
    if (w === 1440) {
      const hid = await p.evaluate(async () => { APP.S.me = Object.assign({}, APP.S.me, { is_owner: false }); const d = document.getElementById('rlT'); d.innerHTML = 'x'; await APP.rlBox(d); return d.innerHTML; });
      ok('hiddenForNonOwner', hid === '');
    }
    await p.close();
  }
  console.log(JSON.stringify(R, null, 1)); console.log('errors:', errs.filter(e => !/ERR_|fonts/.test(e)));
  await b.close();
})();
