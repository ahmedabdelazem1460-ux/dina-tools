// ملف الطالب الشامل ٣٦٠ — node tests/t233.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = []; const out = {};
  for (const w of [1440, 768, 375]) {
    const p = await b.newPage({ viewport: { width: w, height: 1000 } });
    p.on('pageerror', e => errs.push(w + ': ' + e.message));
    await p.goto('http://localhost:8766/index.html?db=core&demo=1'); await p.waitForTimeout(1200);
    await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(3000);
    // بيانات تجريبية للطالب الأول
    const sid = await p.evaluate(async () => {
      const A = APP, api = A.api || window.api; const st = (await api.list('students', {}))[0];
      const d = n => { const x = new Date(); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 10); };
      await api.ins('attendance', [1, 3, 5, 8, 40].map((n, i) => ({ student_id: st.id, class_id: st.class_id, day: d(n), status: i < 3 ? 'absent' : i === 3 ? 'late' : 'excused', minutes: i === 3 ? 12 : null })));
      await api.ins('behaviors', [{ student_id: st.id, class_id: st.class_id, day: d(2), kind: 'negative', category: 'إزعاج', points: -2, note: 'كثرة الحديث' }, { student_id: st.id, class_id: st.class_id, day: d(4), kind: 'positive', category: 'مشاركة', points: 3 }]);
      return st.id;
    });
    await p.evaluate(() => { location.hash = '#/s360'; }); await p.waitForTimeout(1500);
    out[w] = { cards: await p.locator('.s3-pick button').count() };
    await p.locator(`.s3-pick button[data-sid="${sid}"]`).first().click().catch(() => p.locator('.s3-pick button').first().click());
    await p.waitForTimeout(1500);
    Object.assign(out[w], await p.evaluate(() => ({ name: (document.querySelector('.s3-hd h2') || {}).textContent, kpi: [...document.querySelectorAll('.s3-k b')].map(x => x.textContent), flag: (document.querySelector('.s3-flag') || {}).textContent, ev: document.querySelectorAll('.s3-ev').length, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })));
    await p.screenshot({ path: `/tmp/t233_${w}.png`, fullPage: true });
    if (w === 1440) {
      for (const t of ['att', 'eval', 'beh', 'fam', 'more']) { await p.click(`.s3-tabs [data-tab="${t}"]`); await p.waitForTimeout(200); }
      await p.click('.s3-tabs [data-tab="beh"]'); await p.screenshot({ path: '/tmp/t233_beh.png', fullPage: true });
      // من البحث الشامل كنافذة
      await p.evaluate(sid => APP.student360(sid), sid); await p.waitForTimeout(1200);
      out.modal = await p.evaluate(() => !!document.querySelector('.modal .s3-hd, [role=dialog] .s3-hd, #s3M .s3-hd'));
      await p.screenshot({ path: '/tmp/t233_modal.png' });
      // المعلم: مخفي بلا تفعيل
      out.teacherHidden = await p.evaluate(() => { const t = APP.S.staff.find(s => !s.is_owner); APP.S.me = { ...t, is_owner: false }; return !APP.s360OK(); });
      out.inF = await p.evaluate(() => document.documentElement.innerHTML.length > 0);
    }
    await p.close();
  }
  console.log(JSON.stringify(out, null, 1)); console.log('ERRS', errs); await b.close();
})();
