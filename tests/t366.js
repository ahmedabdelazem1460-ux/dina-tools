// مساعد المعلم: قراءة صفحة إنجليزية (صورة)، ناتج ثنائي/إنجليزي/عربي، وتدرّج حسب الصف — ثلاثة مقاسات
const { chromium } = require('playwright');
const EN = `Globalization of food means that people around the world can eat dishes from many different countries. Fast food restaurants are now found in almost every large city. Many families enjoy sushi, pizza and shawarma in the same week. Food travels long distances because ships and planes are faster than before. Local farmers sometimes find it difficult to compete with cheap imported products. Some people worry that traditional recipes will disappear. Others believe that sharing food helps cultures understand each other. A balanced diet is important for good health.`;
const AR = `دورة الماء في الطبيعة هي حركة الماء المستمرة بين الأرض والغلاف الجوي. تبدأ الدورة بتبخر الماء من البحار والمحيطات بفعل حرارة الشمس. ثم يتكاثف بخار الماء في طبقات الجو العليا مكوناً السحب. بعد ذلك يحدث الهطول على شكل أمطار أو ثلوج. يتجمع الماء في الأنهار والبحيرات والمياه الجوفية ثم يعود إلى البحار. تسهم دورة الماء في توزيع الحرارة على سطح الأرض وتوفير المياه العذبة للكائنات الحية.`;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
// صورة صفحة كتاب بإضاءة غير متساوية وميل بسيط
async function pageImg(b, text, rtl) {
  const p = await b.newPage({ viewport: { width: 900, height: 1100 } });
  await p.setContent(`<body style="margin:0;background:linear-gradient(120deg,#f7f5ee,#9d9a92);height:1100px"><div dir="${rtl ? 'rtl' : 'ltr'}" style="transform:rotate(.7deg);padding:60px;font:25px/1.9 serif;color:#222"><h1>${rtl ? 'دورة الماء' : 'Reading: Globalization of food'}</h1>${text.split('. ').join('.<br>')}</div></body>`);
  const buf = await p.screenshot({ type: 'jpeg', quality: 72 }); await p.close(); return buf;
}
(async () => { const b = await chromium.launch(); const errs = [];
  const enImg = await pageImg(b, EN, false), arImg = await pageImg(b, AR, true);
  for (const [w, h] of [[1440, 900], [768, 1024], [375, 812]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => errs.push(w + ': ' + e.message));
    await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
    await p.evaluate(() => { document.querySelectorAll('#nfSoft,.nf-toastpush').forEach(x => x.remove()); location.hash = '#/assistant'; }); await p.waitForTimeout(700);
    await p.selectOption('#asS', { label: 'اللغة الإنجليزية' }); await p.selectOption('#asG', 'm:2');
    ok(await p.isVisible('#asK'), 'skill visible for English');
    await p.fill('#asT', 'Globalization of food');
    if (w === 1440) {
      await p.setInputFiles('#asF', { name: 'page.jpg', mimeType: 'image/jpeg', buffer: enImg });
      await p.waitForFunction(() => /قُرئ/.test(document.querySelector('#asFs').textContent) || !document.querySelector('#asW').hidden, null, { timeout: 120000 });
      const t = await p.inputValue('#asX'); console.log('EN OCR:', await p.textContent('#asFs'), '|', t.slice(0, 220).replace(/\n/g, ' / '));
      ok(/Globali[sz]ation/.test(t) && /restaurants/.test(t) && !/[ء-ي]/.test(t), 'english OCR');
      await p.setInputFiles('#asF', { name: 'ar.jpg', mimeType: 'image/jpeg', buffer: arImg });
      await p.waitForFunction(() => /قُرئ/.test(document.querySelector('#asFs').textContent) || !document.querySelector('#asW').hidden, null, { timeout: 120000 });
      const a = await p.inputValue('#asX'); console.log('AR OCR:', await p.textContent('#asFs'), '|', a.slice(0, 160).replace(/\n/g, ' / '));
      ok(/الماء/.test(a), 'arabic OCR');
    }
    await p.fill('#asX', EN); await p.selectOption('#asK', 'reading'); await p.click('#asGo'); await p.waitForTimeout(700);
    const r = await p.evaluate(() => ({ secs: document.querySelectorAll('.as-sec').length, en: document.querySelectorAll('#aoD .as-en').length, ar: document.querySelectorAll('#aoD .as-ar').length, q: document.querySelectorAll('[data-s="qs"] li').length, over: document.documentElement.scrollWidth - innerWidth, txt: document.querySelector('#aoD').innerText }));
    ok(r.secs === 9 && r.en > 10 && r.ar > 10 && r.q >= 5 && /Pre-reading/.test(r.txt) && /قبل القراءة/.test(r.txt) && r.over <= 1, 'bilingual ' + JSON.stringify({ ...r, txt: 0 }));
    if (w === 1440) console.log(r.txt.slice(0, 3500));
    await p.evaluate(() => document.querySelector('#asO').scrollIntoView()); await p.waitForTimeout(500); await p.screenshot({ path: `p0/as366-both-${w}.png` });
    await p.evaluate(() => document.querySelector('[data-s="qs"]').scrollIntoView()); await p.waitForTimeout(500); await p.screenshot({ path: `p0/as366-qs-${w}.png` });
    // صف أول ابتدائي بالإنجليزية فقط
    await p.selectOption('#asG', 'p:1'); await p.selectOption('#asL', 'en'); await p.selectOption('#asK', ''); await p.click('#asGo'); await p.waitForTimeout(600);
    const y = await p.evaluate(() => ({ ar: document.querySelectorAll('#aoD .as-ar').length, obj: document.querySelectorAll('[data-s="obj"] li').length, q: document.querySelectorAll('[data-s="qs"] li').length, maxOpt: Math.max(0, ...[...document.querySelectorAll('[data-s="qs"] li .as-en.small')].map(x => x.textContent.split(' · ').length)), arabic: (document.querySelector('#aoD').innerText.match(/[ء-ي]+/g) || []).slice(0, 8) }));
    ok(!y.ar && y.obj === 3 && y.q <= 6 && y.maxOpt <= 3 && !y.arabic.length, 'p1 english ' + JSON.stringify(y));
    // مادة العلوم بالعربية
    await p.selectOption('#asL', 'auto'); await p.selectOption('#asS', { label: 'العلوم' }); await p.selectOption('#asG', 'p:5'); await p.fill('#asT', 'دورة الماء في الطبيعة'); await p.fill('#asX', AR); await p.click('#asGo'); await p.waitForTimeout(600);
    const z = await p.evaluate(() => ({ en: document.querySelectorAll('#aoD .as-en').length, obj: document.querySelectorAll('[data-s="obj"] li').length, q: document.querySelectorAll('[data-s="qs"] li').length, skill: document.querySelector('#asKw').hidden, over: document.documentElement.scrollWidth - innerWidth }));
    ok(!z.en && z.obj === 4 && z.q >= 3 && z.skill && z.over <= 1, 'arabic p5 ' + JSON.stringify(z));
    if (w === 1440) console.log((await p.innerText('#aoD')).slice(0, 1800));
    await p.screenshot({ path: `p0/as366-ar-${w}.png` });
    // أزرار: إخفاء الإجابات، ورقة العمل، الطباعة، العرض
    await p.uncheck('#aoK'); ok(await p.evaluate(() => [...document.querySelectorAll('#aoD .as-key')].every(x => x.offsetParent === null)), 'answers hidden');
    await p.click('#aoW'); await p.waitForTimeout(700); ok(await p.$('.rs-ov'), 'worksheet'); await p.screenshot({ path: `p0/as366-ws-${w}.png` }); await p.click('#rsX');
    await p.click('#aoPr'); await p.waitForTimeout(500); ok(await p.$('.rs-ov'), 'print'); await p.click('#rsX');
    if (await p.$('#aoS')) { await p.click('#aoS'); await p.waitForTimeout(800); ok(await p.evaluate(async () => (await APP.api.list('decks', {})).length) > 0, 'deck'); }
    // الإعدادات تُحفظ
    await p.evaluate(() => { location.hash = '#/home'; }); await p.waitForTimeout(400); await p.evaluate(() => { location.hash = '#/assistant'; }); await p.waitForTimeout(500);
    ok(await p.inputValue('#asG') === 'p:5', 'remembered grade');
    await p.close(); }
  console.log('ERRS', errs, 'FAILS', fails); await b.close(); })();
