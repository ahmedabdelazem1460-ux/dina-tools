// المساءلات الفورية: إرسال فوري، نافذة مباشرة للمعلم، الإفادة، البند الموحّد للمتابعين واختيارهم (sql/157)
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const errs = [];
  for (const w of [1440, 768, 375]) {
    const c = await b.newContext({ viewport: { width: w, height: 860 } }); const p = await c.newPage(); p.on('pageerror', e => errs.push(w + ' ' + e.message));
    await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForSelector('#main .card');
    await p.evaluate(() => location.hash = '#/accountability'); await p.waitForTimeout(700);
    console.log(w, 'title', await p.textContent('#main h2'));
    if (w === 1440) {
      await p.click('#acBase'); await p.waitForTimeout(300);
      console.log('leads list', await p.evaluate(() => document.querySelectorAll('#bdL input').length), 'checked', await p.evaluate(() => [...document.querySelectorAll('#bdL input:checked')].map(i => i.parentNode.textContent.trim()).join(',')));
      await p.screenshot({ path: 'p0/t380_base.png' });
      // اختر معلماً كمتابع ثم احفظ
      const tid = await p.evaluate(() => APP.S.staff.find(s => !s.is_owner).id);
      await p.evaluate(id => { const i = document.querySelector(`#bdL input[value="${id}"]`); i.checked = true; }, tid);
      await p.click('#bdGo'); await p.waitForTimeout(500);
      console.log('saved leads', await p.evaluate(() => (APP.S.school.settings.acct || {}).leads.length));
    }
    await p.click('#acN2'); await p.waitForTimeout(300);
    const teacher = await p.evaluate(() => { const t = APP.S.staff.filter(s => !s.is_owner && s.active !== false)[1]; document.querySelector('#acT').value = t.id; return t; });
    await p.fill('#acI input', 'التأخر عن حصة الانتظار');
    if (w === 1440) await p.screenshot({ path: 'p0/t380_new.png' });
    await p.click('#acSend'); await p.waitForTimeout(700);
    console.log(w, 'after send list', await p.evaluate(() => document.querySelectorAll('#acList .ac-card').length), (await p.textContent('#acList')).includes('بانتظار إفادة'));
    // الآن كأنه المعلم
    await p.evaluate(t => { APP.S.me = Object.assign({}, t, { is_owner: false }); }, teacher);
    await p.evaluate(() => APP.acctPopup(true)); await p.waitForTimeout(600);
    console.log(w, 'popup', await p.evaluate(() => !!document.querySelector('.ac-pop')), await p.evaluate(() => (document.querySelector('#acPh') || {}).textContent));
    await p.screenshot({ path: `p0/t380_pop${w}.png` });
    await p.click('#acPgo'); await p.waitForTimeout(400);
    await p.fill('#acSt', 'كنت في اجتماع مع ولي أمر'); await p.check('#acOk');
    await p.evaluate(() => { const s = document.createElement('canvas'); }); // التوقيع: نحاكي توقيعاً محفوظاً
    await p.evaluate(async t => { await APP.api.ins('staff_signatures', [{ staff_id: t.id, img: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==' }]); }, teacher);
    await p.click('#acGo'); await p.waitForTimeout(800);
    const st = await p.evaluate(async t => (await APP.api.list('accountability', { staff_id: t.id }))[0].status, teacher);
    console.log(w, 'status after answer', st, 'popup again', await p.evaluate(() => !!document.querySelector('.ac-pop')));
    // المعلم بلا صلاحية لا يرى البند
    console.log(w, 'teacher nav has acct', await p.evaluate(() => APP.NAV.filter(n => APP.navOK(n)).some(n => n[0] === 'accountability')));
    await c.close();
  }
  console.log('errors', errs); await b.close(); })();
