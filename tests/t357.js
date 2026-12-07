// صلاحيات الظهور والإشعارات لكل شخص + الإخوة (البوابة وبوابة ولي الأمر)
const { chromium } = require('playwright');
const U = 'http://localhost:8766/';
(async () => {
  const br = await chromium.launch(), errs = []; let fail = 0;
  const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fail++; };
  for (const w of [1440, 768, 375]) {
    const p = await br.newPage({ viewport: { width: w, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
    await p.goto(U + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForSelector('#onlineBtn', { timeout: 15000 });
    await p.evaluate(() => location.hash = '#/pcall'); await p.waitForSelector('[data-pt=gset]'); await p.click('[data-pt=gset]'); await p.click('#gsQuick'); await p.click('#qsGo'); await p.waitForSelector('.pill.st-approved');
    await p.click('[data-pt=gset]'); await p.waitForSelector('#ppAdd');
    const sid = await p.evaluate(() => { const o = [...document.querySelectorAll('#ppAdd option')].map(x => x.value).filter(Boolean); return o.find(id => id !== APP.S.me.id && !APP.S.staff.find(s => s.id === id).is_owner); });
    await p.selectOption('#ppAdd', sid); await p.waitForSelector('#ppOk');
    ok(await p.isHidden('#ppC') && await p.isHidden('#ppNC'), `${w}: الافتراضي بلا شجرة فصول`);
    await p.check('input[name=ppS][value=some]'); await p.locator('#ppC [data-tg]').first().check();
    const n = await p.locator('#ppC .pp-g').first().locator('[data-tc]:checked').count(); ok(n >= 1, `${w}: اختيار المجموعة كاملة (${n})`);
    for (const c of await p.locator('[data-ev]').all()) await c.uncheck(); await p.check('[data-ev=called]'); await p.check('[data-ev=cancelled]');
    await p.locator('.modal, [role=dialog]').first().screenshot({ path: `/tmp/t357_modal_${w}.png` });
    await p.click('#ppOk'); await p.waitForSelector('#ppOk', { state: 'detached' });
    ok(await p.evaluate(([id, n]) => { const e = APP.S.school.settings.pickup.scope[id]; return e.classes.length === n && e.events.join() === 'called,cancelled' && e.popup && e.nclasses === null; }, [sid, n]), `${w}: حُفظ الإعداد`);
    ok(/النداء، الإلغاء/.test(await p.innerText('#ppList')), `${w}: يظهر ملخصه`);
    await p.locator('#gsPeople').screenshot({ path: `/tmp/t357_list_${w}.png` });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${w}: بلا تمرير أفقي`);
    await p.click(`[data-pp="${sid}"]`); await p.click('#ppReset'); await p.waitForSelector('#ppReset', { state: 'detached' });
    ok(await p.evaluate(id => !APP.S.school.settings.pickup.scope[id], sid), `${w}: العودة للافتراضي`);
    await p.selectOption('#fwSib', 'auto'); await p.click('#gsSave2'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => APP.S.school.settings.pickup.flow.sib === 'auto'), `${w}: حُفظ خيار الإخوة`);
    await p.close();
  }
  // الإخوة معاً في لوحة البوابة (قائمة طلاب فيها أسرة واحدة)
  { const p = await br.newPage({ viewport: { width: 375, height: 812 } }); p.on('pageerror', e => errs.push(e.message));
    await p.goto(U + 'index.html?demo=1'); await p.waitForFunction(() => window.GateKit);
    await p.evaluate(async () => { document.body.innerHTML = '<div id="x"></div>';
      const boot = { me: { name: 'ت', perms: { view: null, call: null, leave: null } }, school: 'x', on: true, gates: [], reasons: ['موعد'], late: 5, flow: { sib: 'auto' }, sections: [{ id: 's', name: 'قسم' }], classes: [{ id: 'c', name: 'أول', section: 's' }] };
      const roster = [{ id: '1', n: 'أحمد علي', c: 'c', f: 'F' }, { id: '2', n: 'سارة علي', c: 'c', f: 'F' }, { id: '3', n: 'خالد سعد', c: 'c', f: 'G' }];
      GateKit.mount(document.getElementById('x'), { key: 't357', call: async op => op === 'boot' ? boot : op === 'roster' ? roster : op === 'list' ? { rows: [], now: new Date().toISOString() } : { error: 'OP' } }); });
    await p.waitForSelector('#gkFind'); await p.waitForTimeout(500); await p.click('#gkFind'); await p.waitForSelector('#pkQ'); await p.fill('#pkQ', 'أحمد'); await p.locator('.gk-row').first().click();
    ok(/٢|2/.test(await p.innerText('#pkOk')), 'البوابة: اختيار أحد الإخوة يضم أخاه');
    await p.close(); }
  // بوابة ولي الأمر: طلب واحد للأبناء معاً
  { const p = await br.newPage({ viewport: { width: 375, height: 812 } }); p.on('pageerror', e => errs.push(e.message));
    const KIDS = [{ id: 'k1', name: 'إياد علي', class: 'ثاني ثانوي' }, { id: 'k2', name: 'عمار علي', class: 'أول متوسط' }], sent = [];
    await p.route('**/rest/v1/rpc/*', r => { const fn = r.request().url().split('/').pop(), a = JSON.parse(r.request().postData() || '{}'); if (fn === 'fam_pickup_req') sent.push(a.p_student);
      r.fulfill({ json: fn === 'fam_home' ? { school: 'x', parent: 'علي', unread: 0, pickup: true, requests: [], cfg: {}, kids: KIDS } : fn === 'fam_pickup_list' ? { cfg: { approve: true }, calls: [] } : fn === 'fam_pickup_req' ? { id: a.p_student, status: 'requested' } : fn === 'fam_child' ? { student: KIDS[0], plan: [], quizzes: [], results: [], resources: [], weeks: [], att: { days: [], periods: [] }, excuses: [], reports: [] } : {} }); });
    await p.goto(U + 'family.html'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('dina_fam_t', 'T1'); }); await p.goto(U + 'family.html');
    await p.click('.bnav [data-go="pick"]'); await p.waitForSelector('#pkAllK'); await p.click('#pkAllK'); await p.locator('#pf2').screenshot({ path: '/tmp/t357_fam.png' }); await p.click('#ps2'); await p.waitForTimeout(900);
    ok(sent.join() === 'k1,k2', 'ولي الأمر: أُرسل الطلب للابنين معاً'); await p.close(); }
  console.log(errs.length ? 'أخطاء: ' + [...new Set(errs)].join(' | ') : 'بلا أخطاء'); await br.close(); process.exit(fail || errs.length ? 1 : 0);
})();
