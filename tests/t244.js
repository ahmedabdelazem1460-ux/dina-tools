// الدفعة ٢: بوابة ولي الأمر (family.html) — طلباتي وتقييم المعلمين بمحاكاة الـ RPC
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 375, height: 800 } }); const p = await ctx.newPage(); const errs = []; const R = {}; const calls = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|fonts|ERR_|Failed to load/.test(m.text())) errs.push(m.text()); });
  const reqs = [{ id: 'r1', kind: 'inquiry', subject: 'موعد الاختبار', body: 'متى؟', status: 'replied', student: 'ليان', at: new Date().toISOString(), upd: new Date().toISOString(), notes: [{ mine: false, by: 'الوكيل', body: 'الأسبوع القادم', at: new Date().toISOString() }] }];
  const teachers = [{ id: 't1', name: 'أ. سلمان', subjects: 'الرياضيات', done: false }, { id: 't2', name: 'أ. هند', subjects: 'العلوم', done: true }];
  await p.route('**/rest/v1/rpc/**', async r => {
    const fn = r.request().url().split('/rpc/')[1].split('?')[0]; const body = r.request().postDataJSON() || {}; calls.push([fn, body]);
    const J = o => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
    if (fn === 'fam_home') return J({ school: 'مدرسة', parent: 'ولي', phone: '0500000000', unread: 0, pickup: false, cfg: { att: true, res: true, beh: 'none', msg: 'all', excuse: true, reports: true, auto: true, practice: false, reqs: true, rate: true, rateMin: 3 }, kids: [{ id: 'k1', name: 'ليان أحمد', class: 'الأول أ', class_id: 'c1', section: 'البنات' }] });
    if (fn === 'fam_child') return J({ student: { name: 'ليان أحمد', class: 'الأول أ' }, section: 'البنات', week: null, att: null, plan: [], quizzes: [], results: [], reports: null, excuses: [] });
    if (fn === 'fam_req_list') return J({ list: reqs });
    if (fn === 'fam_req_new') { reqs.unshift({ id: 'r2', kind: body.p_kind, subject: body.p_subject, body: body.p_body, status: 'new', student: 'ليان', at: new Date().toISOString(), upd: new Date().toISOString(), notes: [] }); return J({ id: 'r2' }); }
    if (fn === 'fam_req_add') return J({ ok: true });
    if (fn === 'fam_rate_targets') return J({ period: '2026-1', list: teachers });
    if (fn === 'fam_rate_send') { teachers[0].done = true; return J({ ok: true }); }
    return J({});
  });
  await p.goto('http://localhost:8766/family.html'); await p.evaluate(() => { for (const k of ['dina_fam_t']) localStorage.setItem(k, 'tok'); localStorage.setItem('dina_fam_v', 'req'); localStorage.setItem('dina_fam_kid', 'k1'); }); await p.reload(); await p.waitForTimeout(1500);
  R.navHas = await p.$$eval('nav.side button', L => L.map(x => x.textContent.trim()).filter(t => t.includes('طلباتي')));
  R.tabs = await p.$$eval('[data-rt]', L => L.map(x => x.textContent));
  R.cards = await p.$$eval('#rq .card', L => L.length);
  await p.screenshot({ path: '/tmp/t244_a.png' });
  await p.click('#rn'); await p.waitForTimeout(300); await p.click('[data-k="complaint"]'); await p.fill('#rsb', 'شكوى اختبار'); await p.fill('#rbd', 'تفاصيل الشكوى'); await p.click('#rsd'); await p.waitForTimeout(900);
  R.afterNew = await p.$$eval('#rq .card', L => L.length); R.sent = calls.filter(c => c[0] === 'fam_req_new').map(c => c[1].p_kind);
  await p.click('[data-rt="rate"]'); await p.waitForTimeout(700); R.rateRows = await p.$$eval('[data-rt2]', L => L.length);
  await p.click('[data-rt2="t1"]'); await p.waitForTimeout(300);
  await p.click('[data-st="score"] [data-v="4"]'); await p.click('[data-st="care"] [data-v="5"]'); await p.fill('#qn', 'ممتاز'); await p.screenshot({ path: '/tmp/t244_b.png' }); await p.click('#qs'); await p.waitForTimeout(900);
  R.rated = calls.filter(c => c[0] === 'fam_rate_send').map(c => [c[1].p_score, JSON.stringify(c[1].p_aspects), c[1].p_teacher]);
  R.overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  console.log(JSON.stringify(R)); console.log('ERRS', JSON.stringify(errs)); await b.close();
})();
