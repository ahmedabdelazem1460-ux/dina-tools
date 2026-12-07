// شاشة الفصل call.html وصفحة الحارس gate.html بمحاكاة دوال القاعدة
const { chromium } = require('playwright');
const BASE = 'http://localhost:8766';
let bad = 0; const ok = (c, t, x) => { console.log((c ? '✓ ' : '✗ ') + t + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) bad++; };
const riy = () => new Date(Date.now() + 3 * 3600e3);
(async () => {
  const b = await chromium.launch();
  for (const w of [1440, 768, 375]) {
    const p = await b.newPage({ viewport: { width: w, height: w === 375 ? 812 : 900 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
    const n = riy(), nowMin = n.getUTCHours() * 60 + n.getUTCMinutes();
    const startMin = Math.max(0, nowMin - 60), hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    const dow = n.getUTCDay();
    const day = { day: n.toISOString().slice(0, 10), now: new Date().toISOString(), class: { id: 'c1', name: 'رابع ابتدائي أ' }, section: 'قسم البنين', periods: 7, days: 7,
      bell: { def: 's', schedules: [{ id: 's', name: 'الأساسي', start: hhmm(startMin), dur: 45, pass: 0, breaks: [{ after: 3, dur: 20, label: 'الفسحة' }] }] }, disp: [],
      slots: [0, 1, 2, 3, 4, 5, 6].map(i => ({ d: dow, p: i, s: ['لغتي', 'رياضيات', 'علوم', 'إنجليزي', 'قرآن', 'فنية', 'بدنية'][i], t: 'أ. معلم ' + (i + 1) })), cover: [{ p: 1, t: 'أ. بديل' }] };
    let calls = [], released = [];
    await p.route('**/rest/v1/rpc/**', async r => {
      const fn = r.request().url().split('/rpc/')[1].split('?')[0], body = r.request().postDataJSON() || {};
      let out = { ok: true };
      if (fn === 'pickup_screen') out = { school: 'مدارس دينا العالمية', voice: false, now: new Date().toISOString(), locked: true, cls: { on: true }, off: false, late: 5, sound: 'bells', classes: [{ id: 'c1', name: 'رابع ابتدائي أ' }], calls };
      if (fn === 'screen_day') out = day;
      if (fn.startsWith('pickup_screen_release')) { released.push(body.p_id); calls = calls.map(c => c.id === body.p_id ? Object.assign({}, c, { status: 'released' }) : c); }
      await r.fulfill({ contentType: 'application/json', body: JSON.stringify(out) });
    });
    // داخل تطبيق الشاشة الذكية: تشغيل تلقائي وإظهار ونطق عند النداء
    { const q = await p.context().browser().newPage(); await q.addInitScript(() => { window.NC = []; window.DinaApp = { alert: () => NC.push('alert'), calm: () => NC.push('calm'), speak: t => NC.push('speak'), permissions: () => NC.push('perm') }; });
      await q.route('**/rest/v1/rpc/**', r => r.fulfill({ json: r.request().url().includes('pickup_screen') && !r.request().url().includes('ack') ? { locked: true, school: 'x', classes: [{ id: 'c', name: 'ف' }], calls: [{ id: '1', status: 'called', name: 'سعد', at: new Date().toISOString(), trail: [] }] } : {} }));
      await q.goto(BASE + '/call.html?t=abc'); await q.waitForTimeout(1500); const nc = await q.evaluate(() => [NC.join(), !!document.getElementById('go'), typeof window.dinaPoll]); ok(/alert/.test(nc[0]) && /speak/.test(nc[0]) && !nc[1] && nc[2] === 'function', w + ': التطبيق يبدأ وحده وينبّه ' + nc.join('|')); await q.close(); }
    // النافذة العائمة: تُطلب من المتصفح وترسم النداء، وبديلها ملء الشاشة
    for (const pip of [true, false]) { const q = await p.context().browser().newPage({ viewport: { width: w, height: 800 } }); const qe = []; q.on('pageerror', e => qe.push(e.message));
      await q.addInitScript(ok => { window.PIP = 0; HTMLVideoElement.prototype.requestPictureInPicture = function () { PIP++; return ok ? Promise.resolve({}) : Promise.reject(new Error('no')); }; }, pip);
      await q.route('**/rest/v1/rpc/**', r => r.fulfill({ json: r.request().url().includes('pickup_screen') && !r.request().url().includes('ack') ? { locked: true, school: 'x', voice: false, classes: [{ id: 'c', name: 'رابع أ' }], calls: [{ id: '1', status: 'called', name: 'سعد بن عبدالله القحطاني', class: 'رابع أ', gate: 'البوابة الشرقية', at: new Date().toISOString(), trail: [] }] } : { error: 'no' } }));
      await q.goto(BASE + '/call.html?t=abc'); await q.click('#gof'); await q.waitForTimeout(2200);
      const st = await q.evaluate(() => { const v = document.querySelector('video.flv'); const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); return { n: PIP, w: v.videoWidth, red: c.getContext('2d').getImageData(5, 100, 1, 1).data[0], full: v.classList.contains('full'), btn: !document.getElementById('flt').hidden, img: c.toDataURL() }; });
      ok(st.n === 1 && st.w === 640 && st.red > 100 && st.btn && st.full === !pip, w + ': النافذة العائمة ' + (pip ? 'تعمل' : 'بديل ملء الشاشة'), [st.n, st.w, st.red, st.full, st.btn]);
      require('fs').writeFileSync(`/tmp/t351_float_${w}.png`, Buffer.from(st.img.split(',')[1], 'base64')); if (!pip) await q.screenshot({ path: `/tmp/t351_floatfull_${w}.png` }); ok(!qe.length, w + ': العائمة بلا أخطاء', qe); await q.close(); }
    await p.goto(BASE + '/call.html?t=abc'); await p.click('#go'); await p.waitForTimeout(2500);
    ok(await p.isVisible('#lsn'), w + ': نافذة الحصة ظاهرة');
    const t = await p.innerText('#lsn');
    ok(/الحصة/.test(t) && /المتبقي/.test(t) && /القادم/.test(t), w + ': الحصة والمتبقي والقادمة', t.slice(0, 200));
    ok(/رياضيات/.test(t) && /أ\. بديل|احتياط/.test(t), w + ': المادة ومعلم الاحتياط');
    await p.screenshot({ path: `/tmp/t351_lesson_${w}.png` });
    calls = [{ id: 'k1', name: 'عبدالله سالم الغامدي', class: 'رابع ابتدائي أ', status: 'called', person: 'الأب', gate: 'البوابة الشرقية', recalls: 0, at: new Date(Date.now() - 7 * 60000).toISOString(), trail: [{ st: 'called', at: new Date().toISOString() }] }];
    await p.waitForSelector('#pop', { timeout: 9000 });
    ok(/البوابة الشرقية/.test(await p.innerText('#pop')), w + ': نافذة النداء تعرض البوابة');
    await p.screenshot({ path: `/tmp/t351_pop_${w}.png` });
    await p.click('#pop [data-pr]'); await p.waitForTimeout(1500);
    ok(released.includes('k1') && !(await p.$('#pop')), w + ': تأكيد الإرسال يغلق النافذة');
    calls = [Object.assign({}, calls[0], { status: 'called', recalls: 1 })]; await p.waitForSelector('#pop', { timeout: 9000 });
    ok(/استعجال/.test(await p.innerText('#pop')), w + ': إعادة النداء تظهر');
    calls = []; await p.waitForTimeout(6000);
    // التنبيه عند عبور وقت التنبيه: نقدّم ساعة الصفحة إلى قبيل نهاية الحصة بدقيقتين ونضبط التنبيه
    await p.click('#set'); await p.selectOption('[data-o="warn"]', '5'); await p.screenshot({ path: `/tmp/t351_set_${w}.png` }); await p.click('.sheet [data-x]');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ': بلا تمرير أفقي');
    await p.screenshot({ path: `/tmp/t351_full_${w}.png`, fullPage: true });
    // الرابط محفوظ: فتح التطبيق بلا رمز
    await p.goto(BASE + '/call.html'); ok(!!(await p.$('#go')), w + ': التطبيق المثبّت يتذكر الرابط');
    await p.click('#go'); await p.waitForTimeout(300); await p.click('#inst'); const st = await p.textContent('.sheet .bx'); ok(/تجهيز هذه الشاشة/.test(st) && /الخلفية/.test(st), w + ': لوحة تجهيز الشاشة');
    if (w === 375) await p.screenshot({ path: '/tmp/t351_setup_375.png' });
    await p.click('.sheet [data-x]'); await p.evaluate(() => dispatchEvent(new Event('appinstalled'))); ok(/تم التثبيت/.test(await p.textContent('.sheet .bx')), w + ': رسالة أين تجد التطبيق'); await p.click('.sheet [data-x]');
    ok(!errs.length, w + ': بلا أخطاء', errs);
    await p.close();
  }
  // عبور لحظة التنبيه بساعة مزيفة
  { const p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    const base = new Date('2026-12-07T05:39:57Z'); // ٠٨:٣٩:٥٧ بالرياض — الحصة الأولى تنتهي ٠٨:٤٥
    await p.clock.install({ time: base });
    await p.route('**/rest/v1/rpc/**', r => { const fn = r.request().url().split('/rpc/')[1]; const out = fn.startsWith('screen_day') ? { day: '2026-12-07', now: base.toISOString(), class: { id: 'c1', name: 'أ' }, periods: 7, days: 5, bell: { def: 's', schedules: [{ id: 's', name: 'س', start: '08:00', dur: 45, breaks: [] }] }, disp: [], slots: [{ d: 1, p: 0, s: 'علوم', t: 'م' }], cover: [] } : { locked: true, cls: { on: true }, classes: [{ id: 'c1', name: 'أ' }], calls: [], voice: false }; r.fulfill({ contentType: 'application/json', body: JSON.stringify(out) }); });
    // بلا عامل خلفي مع الساعة المزيفة
    await p.addInitScript(() => { window.Worker = function () { throw new Error('no'); }; });
    await p.goto(BASE + '/call.html?t=abc'); await p.click('#go');
    for (let i = 0; i < 12; i++) { await p.clock.runFor(1000); await p.waitForTimeout(80); }
    const al = await p.$('.alarm'); ok(!!al && /بقي/.test(await al.innerText()), 'تنبيه قبل نهاية الحصة بخمس دقائق', al ? await al.innerText() : null);
    await p.screenshot({ path: '/tmp/t351_alarm.png' });
    ok(!errs.length, 'تنبيه: بلا أخطاء', errs); await p.close(); }
  // صفحة الحارس
  for (const w of [375, 1440]) {
    const p = await b.newPage({ viewport: { width: w, height: 812 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
    const ops = [];
    await p.route('**/rest/v1/rpc/**', async r => {
      const bd = r.request().postDataJSON() || {}; ops.push(bd.p_op);
      if (r.request().url().includes('/gate_report')) { const o = bd.p_op === 'cfg' ? { on: true, add: true, follow: false, cats: ['سلوك'] } : bd.p_op === 'list' ? { rows: [] } : { ok: true, items: [{ res: 'ok' }] }; return r.fulfill({ contentType: 'application/json', body: JSON.stringify(o) }); }
      let out = { ok: true };
      if (bd.p_op === 'boot') out = bd.p_pin === '1234' ? { me: { name: 'حارس البوابة', gate: 'البوابة الرئيسية', perms: { view: null, call: null, handover: null } }, school: 'مدارس دينا', on: true, gates: ['البوابة الرئيسية'], late: 5, reasons: ['ظرف'], confirm: true, offline: true, now: new Date().toISOString(), sections: [{ id: 's1', name: 'البنين' }], classes: [{ id: 'c1', name: 'رابع أ', section: 's1' }] } : { error: 'PIN' };
      if (bd.p_op === 'roster') out = [{ id: 'u1', n: 'عبدالله سالم', c: 'c1', f: 'f1', i: '1111111111' }];
      if (bd.p_op === 'list') out = { rows: [], now: new Date().toISOString() };
      await r.fulfill({ contentType: 'application/json', body: JSON.stringify(out) });
    });
    await p.goto(BASE + '/gate.html?t=guardtoken1234567890'); await p.waitForTimeout(800);
    await p.screenshot({ path: `/tmp/t351_pin_${w}.png` });
    await p.fill('input[type=password], input[inputmode=numeric]', '1234'); await p.keyboard.press('Enter'); await p.waitForTimeout(2000);
    ok(!!(await p.$('.gk-tabs')), w + ': الحارس دخل بالرقم السري', (await p.innerText('body')).slice(0, 200));
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ': حارس بلا تمرير أفقي');
    await p.click('#gkFind'); ok(await p.locator('#pkL .gk-row').count() === 1, w + ': الحارس يرى الطلاب مباشرة');
    await p.screenshot({ path: `/tmp/t351_gpick_${w}.png` }); await p.click('.gk-x');
    await p.screenshot({ path: `/tmp/t351_gate_${w}.png` });
    ok(!!(await p.$('#gkLate')) && !!(await p.$('#gkNote')), w + ': زرا التأخر والملاحظة عند الحارس');
    await p.screenshot({ path: `/tmp/t351_gate_${w}.png` });
    ok(!errs.length, w + ': حارس بلا أخطاء', errs); console.log('ops', [...new Set(ops)].join(',')); await p.close();
  }
  await b.close(); console.log(bad ? bad + ' فشل' : 'كل الفحوص نجحت'); process.exit(bad ? 1 : 0);
})();
