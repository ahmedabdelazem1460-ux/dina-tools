// حارس الرابط: زر تفعيل الإشعارات والصوت، التسجيل، الإيقاف، وصوت النداء الجديد (RPC محاكاة)
const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch(), errs = []; let fail = 0;
  const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fail++; };
  for (const w of [375, 768, 1440]) {
    const ctx = await br.newContext({ viewport: { width: w, height: 860 }, serviceWorkers: 'block' }), log = []; let rows = [];
    await ctx.addInitScript(() => {
      localStorage.setItem('dina_gate_token', 'tok_1234567890abcdefgh'); sessionStorage.setItem('dina_gate_pin', '1234');
      window.__tones = 0; const C = window.AudioContext; window.AudioContext = class extends C { createOscillator() { window.__tones++; return super.createOscillator(); } };
      let sub = null; const reg = { showNotification: async t => { window.__shown = t; }, pushManager: { getSubscription: async () => sub, subscribe: async () => (sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', options: {}, toJSON() { return { endpoint: this.endpoint, keys: { p256dh: 'p', auth: 'a' } }; }, unsubscribe: async () => { sub = null; } }) } };
      Object.defineProperty(navigator, 'serviceWorker', { value: { ready: Promise.resolve(reg), register: async () => reg } });
      window.PushManager = function () { }; let perm = 'default'; window.Notification = { get permission() { return perm; }, requestPermission: async () => (perm = 'granted') };
    });
    await ctx.route('**/rest/v1/rpc/**', async r => {
      const b = JSON.parse(r.request().postData()), fn = r.request().url().split('/rpc/')[1]; let j = {};
      if (fn === 'gate_push') { log.push([b.p_op, b.p_args]); j = b.p_op === 'key' ? { key: 'BPtestkey_AAAA' } : { ok: true }; }
      else if (b.p_op === 'boot') j = { me: { name: 'حارس تجريبي', guard: 'g1', perms: { view: null, handover: null } }, school: 'مدرسة', now: new Date().toISOString(), on: true, gates: [], reasons: [], late: 5, sections: [], classes: [] };
      else if (b.p_op === 'list') j = { now: new Date().toISOString(), rows };
      await r.fulfill({ contentType: 'application/json', body: JSON.stringify(j) });
    });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8766/gate.html'); await p.waitForSelector('#nbar button', { timeout: 10000 });
    ok(await p.isVisible('#bell'), `${w}: أيقونة الجرس ظاهرة`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${w}: بلا تمرير أفقي`);
    await p.screenshot({ path: `/tmp/t361_${w}.png` });
    await p.click('#nbar button'); await p.waitForSelector('#nbar', { state: 'detached' });
    ok(log.some(x => x[0] === 'sub' && x[1].endpoint.includes('fcm') && x[1].p256dh === 'p'), `${w}: سُجّل الجهاز`);
    ok(await p.evaluate(() => window.__tones > 0 && !!window.__shown && document.getElementById('bell').classList.contains('on')), `${w}: صوت وإشعار تأكيد`);
    const before = await p.evaluate(() => window.__tones);
    rows = [{ id: 'c1', student_id: 's1', student: 'طالب تجريبي', status: 'called', at: new Date().toISOString(), called_at: new Date().toISOString(), trail: [{ st: 'called', name: 'ولي الأمر' }] }];
    await p.waitForFunction(n => window.__tones > n, before, { timeout: 12000 }).then(() => ok(true, `${w}: صوت عند نداء جديد`)).catch(() => ok(false, `${w}: صوت عند نداء جديد`));
    await p.click('#bell'); await p.click('#nOff'); await p.waitForSelector('#nbar');
    ok(log.some(x => x[0] === 'unsub'), `${w}: الإيقاف يلغي التسجيل`);
    await p.click('#out'); ok(await p.isHidden('#bell') && !(await p.$('#nbar')), `${w}: القفل يخفي الجرس`);
    await ctx.close();
  }
  console.log(errs.length ? 'أخطاء: ' + [...new Set(errs)].join(' | ') : 'بلا أخطاء'); await br.close(); process.exit(fail || errs.length ? 1 : 0);
})();
