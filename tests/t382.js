// الإشراف والمناوبة: نطاق المعلمين بالأقسام (لا يدخل قسم البنات)، الإسناد لقسمين، قواعد النصاب، النسخ، المسودة والاعتماد
const { chromium } = require('playwright');
const BASE = 'file:///home/claude/almenasa/index.html?demo=1';
(async () => {
  const b = await chromium.launch(); const R = {}, errs = []; const ok = (k, v) => { R[k] = v; };
  for (const [w, h, tag] of [[1440, 900, 'd'], [768, 1000, 't'], [375, 800, 'm']]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => errs.push(tag + ':' + e.message));
    await p.goto(BASE); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2500);
    // الانتقال لقسم البنين
    await p.evaluate(() => { const S = APP.S; S.sectionId = S.sections.find(s => /بنين/.test(s.name)).id; APP.LS.set('du_t', 'smart'); location.hash = '#/duty'; });
    await p.waitForTimeout(1500);
    const girls = await p.evaluate(() => { const S = APP.S, g = S.sections.find(s => /بنات/.test(s.name)).id; return S.memberships.filter(m => m.section_id === g).map(m => m.staff_id); });
    const rows = await p.evaluate(() => [...document.querySelectorAll('[data-as]')].map(x => x.dataset.as.split('|')[0]));
    ok(tag + 'poolUI', !!(await p.$('[name=duPM]')) || 'own');
    ok(tag + 'noGirlsInAssign', rows.length > 0 && !rows.some(t => girls.includes(t)));
    ok(tag + 'girlsNeverChecked', await p.evaluate(() => { const g = APP.S.sections.find(s => /بنات/.test(s.name)).id, c = document.querySelector(`[data-nv="${g}"]`); return !!(c && c.checked); }));
    // قاعدة نصاب جاهزة + حفظ
    await p.click('[data-rp^="0|12|prio2"]'); await p.waitForTimeout(300);
    ok(tag + 'rule', await p.evaluate(() => document.querySelectorAll('.du-rl').length >= 1));
    await p.screenshot({ path: `tests/p0/t382_${tag}_smart.png`, fullPage: false });
    ok(tag + 'noHScroll', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2));
    if (tag === 'd') {
      // فترات + توزيع ⇒ مسودة لا تظهر
      await p.evaluate(() => { APP.LS.set('du_t', 'setup'); VIEWS.duty(document.querySelector('#view') || document.querySelector('main')); }); await p.waitForTimeout(1200);
      const hasDef = await p.$('#duDef'); if (hasDef) { await p.click('#duDef'); await p.waitForTimeout(300); await p.click('#duSv'); await p.waitForTimeout(800); }
      ok('setupDraftBar', await p.evaluate(() => !!document.querySelector('.du-ap.dr')));
      await p.evaluate(() => { APP.LS.set('du_t', 'roster'); location.hash = '#/home'; }); await p.waitForTimeout(400);
      await p.evaluate(() => { location.hash = '#/duty'; }); await p.waitForTimeout(1500);
      p.once('dialog', d => d.accept()); await p.click('#duGen'); await p.waitForTimeout(600);
      const cb = await p.$('[data-yes]'); if (cb) { await cb.click(); await p.waitForTimeout(800); }
      const st = await p.evaluate(() => { const sec = APP.section(), d = sec.duty, girls = APP.S.memberships.filter(m => m.section_id === APP.S.sections.find(s => /بنات/.test(s.name)).id).map(m => m.staff_id); const used = Object.values(d.roster || {}).flat().filter(Boolean);
        const wk = [0, 1, 2, 3, 4].flatMap(k => { const t = new Date(); t.setDate(t.getDate() + (k - t.getDay())); return APP.dutyDay(sec, APP.isoDate(t)); });
        return { used: used.length, girlsUsed: used.some(t => girls.includes(t)), liveBefore: wk.length, draft: !!document.querySelector('.du-ap.dr') }; });
      ok('rosterUsed', st.used > 0); ok('noGirlsInRoster', !st.girlsUsed); ok('draftHidden', st.liveBefore === 0 && st.draft);
      await p.screenshot({ path: 'tests/p0/t382_d_draft.png' });
      await p.click('[data-ap=go]'); await p.waitForTimeout(400); const cb2 = await p.$('[data-yes]'); if (cb2) { await cb2.click(); await p.waitForTimeout(1000); }
      const after = await p.evaluate(() => { const sec = APP.section(); return [0, 1, 2, 3, 4].flatMap(k => { const t = new Date(); t.setDate(t.getDate() + (k - t.getDay())); return APP.dutyDay(sec, APP.isoDate(t)); }).length; });
      ok('liveAfterApprove', after > 0); ok('approvedBar', await p.evaluate(() => !!document.querySelector('.du-ap.ok')));
      await p.screenshot({ path: 'tests/p0/t382_d_approved.png' });
      // تعديل يدوي ⇒ يبقى المعتمد ظاهراً
      await p.evaluate(() => { const s = document.querySelector('[data-k]'); s.value = ''; s.dispatchEvent(new Event('change')); }); await p.waitForTimeout(900);
      const keep = await p.evaluate(() => { const sec = APP.section(); return [0, 1, 2, 3, 4].flatMap(k => { const t = new Date(); t.setDate(t.getDate() + (k - t.getDay())); return APP.dutyDay(sec, APP.isoDate(t)); }).length; });
      ok('editKeepsApproved', keep === after && await p.evaluate(() => !!document.querySelector('.du-ap.dr')));
      // نافذة النسخ من قسم آخر (من البنات إلى البنين: لا ينسخ الأسماء)
      await p.evaluate(() => { APP.LS.set('du_t', 'ctrl'); location.hash = '#/home'; }); await p.waitForTimeout(300); await p.evaluate(() => { location.hash = '#/duty'; }); await p.waitForTimeout(1200);
      ok('ctrlAppr', await p.evaluate(() => !!document.querySelector('#apOn') && document.querySelector('#apOn').checked));
      await p.screenshot({ path: 'tests/p0/t382_d_ctrl.png' });
    }
    await p.close();
  }
  console.log(JSON.stringify(R, null, 1), errs.filter(e => !/ERR_TUNNEL|fonts/.test(e))); await b.close();
})();
