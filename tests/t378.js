// نموذج المساءلة: المعلم يكتب إفادته وتوقيعه فقط، توصية المدير الأكاديمي، القرار النهائي لمدير المدرسة بالتوقيعات — node t378.js
const { chromium } = require('playwright');
const path = require('path'), ROOT = 'file://' + path.resolve(__dirname, '..') + '/';
(async () => { const b = await chromium.launch(), errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fail++; };
  const SIG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
  for (const w of [1440, 768, 375]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } }); p.on('pageerror', e => errs.push(w + ':' + e.message));
    await p.goto((process.env.BASE || ROOT) + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
    const tid = await p.evaluate(async sig => { const t = APP.S.staff.find(s => !s.is_owner); await APP.api.ups('staff_signatures', [{ staff_id: APP.S.me.id, img: sig }, { staff_id: t.id, img: sig }], 'staff_id'); APP.S.school.settings = Object.assign({}, APP.S.school.settings, { tfeat: Object.assign({}, (APP.S.school.settings || {}).tfeat, { acct: true }) }); location.hash = '#/accountability'; return t.id; }, SIG);
    await p.waitForSelector('#acN2'); ok(!!(await p.$('#acBase')), `${w}: زر «النموذج الأساسي» للمالك`);
    await p.$eval('#acBase', x => x.click()); await p.waitForSelector('#bdPn'); await p.fill('#bdAn', 'أحمد عبد العظيم'); await p.fill('#bdPn', 'إبراهيم حسن الفيفي'); await p.$eval('#bdGo', x => x.click()); await p.waitForTimeout(600);
    await p.$eval('#acN2', x => x.click()); await p.waitForSelector('#acT');
    ok((await p.inputValue('#acP')) === 'إبراهيم حسن الفيفي' && (await p.inputValue('#acAn')) === 'أحمد عبد العظيم', `${w}: اسم مدير المدرسة والمدير الأكاديمي من النموذج الأساسي`);
    await p.selectOption('#acT', tid); await p.fill('#acI input', 'عدم رفع الخطة في موعدها'); await p.fill('#acAc', 'نوصي بلفت نظر'); await p.check('[data-k="notice"]');
    await p.$eval('#acAS', x => x.click()); await p.waitForTimeout(500); ok(!!(await p.$('#acASv img')), `${w}: توقيع المدير الأكاديمي`);
    await p.screenshot({ path: `/tmp/t378_ed_${w}.png` });
    await p.$eval('#acSave', x => x.click()); await p.waitForTimeout(800);
    await p.$eval('[data-o]', x => x.click()); await p.waitForSelector('#acSend'); await p.$eval('#acSend', x => x.click()); await p.waitForTimeout(800);
    // المعلم
    await p.evaluate(t => { APP.S.realMe = APP.S.me; APP.S.me = Object.assign({}, APP.S.staff.find(s => s.id === t), { is_owner: false }); const d = document.createElement('div'); d.id = 'tAc'; document.body.appendChild(d); return APP.myAcct(d); }, tid);
    await p.waitForSelector('#tAc [data-a]'); await p.$eval('#tAc [data-a]', x => x.click()); await p.waitForSelector('#acSt');
    const ed = await p.evaluate(() => { const m = document.querySelector('.modal'); return { inputs: [...m.querySelectorAll('input:not([type=checkbox]),textarea,select')].map(x => x.id), txt: m.innerText }; });
    ok(ed.inputs.length === 1 && ed.inputs[0] === 'acSt', `${w}: لا يُفتح للمعلم إلا خانة إفادته (${ed.inputs})`);
    ok(/توصية \/ رد المدير الأكاديمي/.test(ed.txt) && /القرار النهائي/.test(ed.txt) && /نوصي بلفت نظر/.test(ed.txt), `${w}: يرى المعلم النموذج كاملاً للقراءة`);
    await p.screenshot({ path: `/tmp/t378_t_${w}.png` });
    await p.fill('#acSt', 'كان ذلك لظرف طارئ'); await p.$eval('#acSg', x => x.click()); await p.waitForTimeout(400); await p.check('#acOk'); await p.$eval('#acGo', x => x.click()); await p.waitForTimeout(800);
    const r1 = await p.evaluate(async t => (await APP.api.list('accountability', { staff_id: t })).slice(-1)[0], tid);
    ok(r1.status === 'answered' && !!r1.t_sig && r1.statement === 'كان ذلك لظرف طارئ', `${w}: أُرسلت الإفادة بالتوقيع`);
    // القرار النهائي
    await p.evaluate(() => { APP.S.me = APP.S.realMe; APP.S.realMe = null; document.getElementById('tAc').remove(); location.hash = '#/home'; }); await p.waitForTimeout(300); await p.evaluate(() => { location.hash = '#/accountability'; });
    await p.waitForSelector('[data-o]'); await p.$eval('[data-o]', x => x.click()); await p.waitForSelector('#acPS'); await p.fill('#acOp', 'يُكتفى بلفت النظر'); await p.$eval('#acPS', x => x.click()); await p.waitForTimeout(500);
    await p.$eval('#acDec', x => x.click()); await p.waitForTimeout(800);
    const r2 = await p.evaluate(async t => (await APP.api.list('accountability', { staff_id: t })).slice(-1)[0], tid);
    ok(r2.status === 'decided' && r2.principal && !!r2.principal.sig && r2.academic && !!r2.academic.sig, `${w}: القرار النهائي بتوقيع مدير المدرسة والمدير الأكاديمي`);
    await p.evaluate(async t => { const a = (await APP.api.list('accountability', { staff_id: t })).slice(-1)[0]; APP.acctPrint(a); }, tid); await p.waitForTimeout(800);
    const pt = (await Promise.all(p.frames().map(f => f.evaluate(() => document.body ? document.body.innerText : '').catch(() => '')))).join('\n'); ok(/إفادة المعلم/.test(pt) && /القرار النهائي/.test(pt) && /إبراهيم حسن الفيفي/.test(pt), `${w}: النموذج المطبوع بالأقسام والتواقيع`);
    await p.screenshot({ path: `/tmp/t378_pr_${w}.png`, fullPage: true });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${w}: بلا تمرير أفقي`);
    await p.close();
  }
  console.log(errs.length ? '✗ أخطاء: ' + errs.slice(0, 5).join(' | ') : '✓ بلا أخطاء صفحة'); if (errs.length) fail++;
  await b.close(); console.log(fail ? `فشل ${fail}` : 'نجحت كل الفحوص'); process.exit(fail ? 1 : 0);
})();
