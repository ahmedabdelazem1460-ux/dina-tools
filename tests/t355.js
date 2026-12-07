// النافذة العائمة (الحصة/المعلم/الاحتياطي)، أسماء من أرسل، الإعلان، مفاجأة اليوم، حسابات الإحصاءات
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const br = await chromium.launch(), errs = []; let fail = 0;
  const ok = (c, m, x) => { console.log((c ? '✓ ' : '✗ ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) fail++; };
  const riy = () => new Date(Date.now() + 3 * 3600e3), hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  for (const w of [1440, 768, 375]) {
    const n = riy(), dow = n.getUTCDay(), start = Math.max(0, n.getUTCHours() * 60 + n.getUTCMinutes() - 60);
    const day = { day: n.toISOString().slice(0, 10), now: new Date().toISOString(), class: { id: 'c1', name: 'ثالث ثانوي أ' }, section: 'قسم البنين', periods: 7, days: 7, disp: [],
      bell: { def: 's', schedules: [{ id: 's', name: 'الأساسي', start: hhmm(start), dur: 45, pass: 0, breaks: [] }] },
      slots: [0, 1, 2, 3, 4, 5, 6].map(i => ({ d: dow, p: i, s: ['المهارات الإدارية', 'الرياضيات', 'الفيزياء', 'اللغة الإنجليزية', 'قدرات كمي', 'فنية', 'بدنية'][i], t: 'محمود ابراهيم المجاهد' })), cover: [{ p: 1, t: 'أسامة إبراهيم السفري' }] };
    let extra = {}, calls = [], sent = [];
    const p = await br.newPage({ viewport: { width: w, height: 850 } }); p.on('pageerror', e => errs.push(e.message));
    await p.route('**/rest/v1/rpc/**', r => { const fn = r.request().url().split('/rpc/')[1]; const body = r.request().postDataJSON() || {};
      if (fn === 'pickup_screen') return r.fulfill({ json: { locked: true, school: 'مدارس دينا العالمية', voice: false, classes: [{ id: 'c1', name: 'ثالث ثانوي أ' }], calls, ...extra } });
      if (fn === 'screen_day') return r.fulfill({ json: day });
      if (fn === 'pickup_screen_release_by') { sent.push(body.p_name); calls = []; }
      return r.fulfill({ json: { ok: true } }); });
    const shot = async name => { const u = await p.evaluate(() => { const v = document.querySelector('video.flv'), c = document.createElement('canvas'); c.width = 640; c.height = 360; c.getContext('2d').drawImage(v, 0, 0); return c.toDataURL(); }); fs.writeFileSync(`/tmp/t355_${name}_${w}.png`, Buffer.from(u.split(',')[1], 'base64')); };
    await p.goto('http://localhost:8766/call.html?t=abc'); await p.click('#go'); await p.waitForTimeout(2500); await shot('lesson');
    ok(/أسامة/.test(await p.innerText('#lsn')), `${w}: معلم الاحتياط ظاهر`);
    extra = { ann: { text: 'تسليم الكتب بعد الحصة الرابعة', until: new Date(Date.now() + 6e5).toISOString() } }; await p.waitForSelector('#annB', { timeout: 9000 }); await p.waitForTimeout(1200); await shot('ann');
    ok(/تسليم الكتب/.test(await p.innerText('#annB')), `${w}: الإعلان على الشاشة`);
    calls = [{ id: 'k1', status: 'called', name: 'سعد القحطاني', at: new Date().toISOString(), trail: [] }]; await p.waitForSelector('[data-pr]', { timeout: 9000 }); await p.click('[data-pr]'); await p.waitForTimeout(600);
    ok(sent[0] === 'أسامة إبراهيم السفري', `${w}: الإرسال يُوثّق باسم معلم الحصة`, sent);
    extra = { show: { id: 'x' + w, title: 'مفاجأة اليوم', winners: ['ريان أحمد — ثالث ثانوي أ'], pool: ['سعد', 'فهد', 'ريان', 'عمر'], until: new Date(Date.now() + 6e5).toISOString() } };
    await p.waitForSelector('#showO .sw.won', { timeout: 15000 }); await p.waitForTimeout(1200); await shot('show'); await p.screenshot({ path: `/tmp/t355_showpage_${w}.png` });
    ok(/ريان/.test(await p.innerText('#showO')) && !(await p.$('#annB')), `${w}: الفائز يظهر`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${w}: بلا تمرير أفقي`);
    await p.click('#showO button'); await p.waitForTimeout(6000); ok(!(await p.$('#showO')), `${w}: الإغلاق لا يعيده`);
    await p.close();
    // لوحة المالك
    const q = await br.newPage({ viewport: { width: w, height: 900 } }); q.on('pageerror', e => errs.push(e.message));
    await q.goto('http://localhost:8766/index.html?demo=1'); await q.click('[data-demo="a.abdelazim@dinaschool.com"]'); await q.waitForSelector('#onlineBtn', { timeout: 15000 });
    await q.evaluate(() => location.hash = '#/pcall'); await q.waitForSelector('[data-pt=gset]'); await q.click('[data-pt=gset]'); await q.click('#gsQuick'); await q.click('#qsGo'); await q.waitForSelector('.pill.st-approved');
    await q.click('[data-pt=gset]'); await q.waitForSelector('#gsStats'); await q.click('#gsStats'); await q.waitForSelector('#chOk'); await q.locator('.ovl .pc-pick label:visible input').first().check(); await q.click('#chOk'); await q.waitForTimeout(600);
    ok(await q.evaluate(() => APP.S.school.settings.pickup.roles.some(r => r.name === 'متابعة الإحصاءات' && r.perms.includes('stats') && r.staff.length === 1)), `${w}: حسابات الإحصاءات`);
    await q.click('[data-pt=scr]'); await q.waitForSelector('#anT'); await q.fill('#anT', 'اجتماع قصير'); await q.click('#anGo'); await q.waitForTimeout(500);
    await q.fill('#shK', '2'); await q.click('#shGo'); await q.waitForTimeout(600);
    ok(await q.evaluate(() => { const c = APP.S.school.settings.pickup; return c.ann.text === 'اجتماع قصير' && new Date(c.ann.until) > new Date() && c.show.winners.length === 2 && c.show.winners[0] !== c.show.winners[1] && c.show.hist.length === 2 && c.gate_on && c.roles.length >= 1; }), `${w}: نشر الإعلان والسحب`);
    await q.screenshot({ path: `/tmp/t355_owner_${w}.png`, fullPage: true });
    ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${w}: لوحة التحكم بلا تمرير أفقي`);
    await q.click('#shStop'); await q.waitForTimeout(400); ok(await q.evaluate(() => new Date(APP.S.school.settings.pickup.show.until) <= new Date()), `${w}: إيقاف العرض`);
    await q.close();
  }
  console.log(errs.length ? 'أخطاء: ' + [...new Set(errs)].join(' | ') : 'بلا أخطاء'); await br.close(); process.exit(fail || errs.length ? 1 : 0);
})();
