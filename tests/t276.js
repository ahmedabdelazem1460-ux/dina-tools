// المساءلة والتتبع: صفحة النماذج، المحرر، الطباعة، بطاقة المعلم، إعدادات التتبع
const { chromium } = require('playwright'); const fs = require('fs');
const BASE = 'file:///home/claude/almenasa/index.html?demo=1';
(async () => {
  const b = await chromium.launch(); const R = {}, errs = []; const ok = (k, v) => { R[k] = v; };
  for (const [w, h, tag] of [[1440, 900, 'd'], [375, 800, 'm']]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => errs.push(tag + ':' + e.message));
    await p.goto(BASE); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2500);
    ok(tag + 'fn', await p.evaluate(() => [typeof APP.acctNew, typeof APP.myAcct, typeof APP.dutySyncDue, typeof APP.acctPrint, typeof VIEWS.accountability].join()));
    ok(tag + 'nav', await p.evaluate(() => APP.NAV.some(n => n[0] === 'accountability' && n[2]())));
    await p.evaluate(() => { location.hash = '#/accountability'; }); await p.waitForTimeout(800);
    ok(tag + 'page', await p.evaluate(() => !!document.querySelector('#acN2')));
    await p.click('#acN2'); await p.waitForTimeout(400);
    ok(tag + 'modal', await p.evaluate(() => !!document.querySelector('#acT')));
    await p.evaluate(() => { const s = document.querySelector('#acT'); s.value = s.options[1].value; document.querySelector('#acI input').value = 'عدم الانتهاء من تعبئة الخطة الأسبوعية'; document.querySelector('#acP').value = 'مدير المدرسة'; });
    await p.screenshot({ path: `tests/p0/t276_${tag}_editor.png` });
    const hs = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2); ok(tag + 'noHScroll', hs);
    ok(tag + 'printFn', await p.evaluate(() => { let called = null; const o = APP.printDoc; APP.printDoc = (t, s, h) => { called = h; }; APP.acctPrint({ staff_id: APP.S.staff[0].id, items: ['أ', 'ب'], action: { kinds: ['written'], other: '' }, incident_date: '2026-10-14', status: 'draft' }); APP.printDoc = o; return !!called && called.includes('مساءلة') && called.includes('الإجراء الإداري المقترح') && called.includes('✓'); }));
    await p.close();
  }
  console.log(JSON.stringify(R, null, 1), errs.filter(e => !/ERR_TUNNEL|fonts/.test(e))); await b.close();
})();
