// زمن الطلب ← الاستلام في البطاقة والإحصاءات، وتقرير الأسرع تجاوباً — ثلاثة مقاسات
const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch(), errs = []; let fail = 0;
  const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fail++; };
  for (const w of [1440, 768, 375]) {
    const p = await br.newPage({ viewport: { width: w, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForSelector('#onlineBtn', { timeout: 15000 });
    await p.evaluate(() => location.hash = '#/pcall'); await p.waitForSelector('[data-pt=gset]'); await p.click('[data-pt=gset]'); await p.click('#gsQuick'); await p.click('#qsGo'); await p.waitForSelector('.pill.st-approved');
    await p.evaluate(async () => { const st = (await APP.api.list('students', {})).slice(0, 2), T = m => new Date(Date.now() - m * 6e4).toISOString();
      const mk = (i, s, a, c, r, d, who) => ({ id: 'tm' + i, school_id: APP.S.school.id, student_id: s.id, kind: 'leave', reason: 'موعد', gate: 'بوابة ١', status: 'done', day: new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10), at: T(a), created_at: T(a), called_at: T(c), released_at: T(r), done_at: T(d), recalls: 0,
        trail: [{ st: 'requested', at: T(a), name: 'ولي الأمر' }, { st: 'called', at: T(c), name: 'وكيل المدرسة' }, { st: 'released', at: T(r), name: who }, { st: 'done', at: T(d), name: 'الحارس فتحي' }] });
      APP.__pickDemo.calls.push(mk(1, st[0], 30, 28, 26, 20, 'أ. طاهر'), mk(2, st[1], 25, 24, 18, 15, 'أ. منى')); });
    await p.click('[data-pt=today]'); await p.waitForSelector('[data-f=done]'); await p.waitForTimeout(600); await p.click('[data-f=done]'); await p.waitForSelector('.gk-tm');
    ok(/من الطلب حتى الاستلام: ١٠ د/.test(await p.innerText('.gk-grid, #gkB')), `${w}: البطاقة تعرض ١٠ دقائق`);
    await p.getByRole('tab', { name: /الإحصاءات/ }).click(); await p.waitForSelector('#stSpeed');
    const t = await p.innerText('#gkB');
    ok(/متوسط الطلب ← الاستلام/.test(t) && /أسرع استلام/.test(t), `${w}: مؤشرا الزمن`);
    ok(/🥇\s*أ\. طاهر/.test(await p.innerText('#stSpeed')), `${w}: الأسرع في إرسال الطالب أولاً`);
    await p.click('[data-sp=hand]'); ok(/الحارس فتحي/.test(await p.innerText('#stSpeed')), `${w}: ترتيب التسليم`);
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#spX')]); console.log('    file:', dl.suggestedFilename()); ok(require('fs').statSync(await dl.path()).size > 1000, `${w}: تصدير Excel`);
    await p.locator('#stSpeed').screenshot({ path: `/tmp/t359_${w}.png` });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${w}: بلا تمرير أفقي`);
    await p.click('[data-pt=log]'); await p.waitForSelector('#lgL table'); ok(/الطلب ← الاستلام/.test(await p.innerText('#lgL')), `${w}: السجل`);
    await p.close();
  }
  console.log(errs.length ? 'أخطاء: ' + [...new Set(errs)].join(' | ') : 'بلا أخطاء'); await br.close(); process.exit(fail || errs.length ? 1 : 0);
})();
