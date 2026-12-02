// المهارة العامة: استيراد جداول الاختبارات والموسوعة من مصادر متعددة + مكتبة الأيقونات + طباعة الموسوعة (يُختبر بملف بيانات دينا محلياً)
const { chromium } = require('playwright');
const BASE = 'file:///home/claude/almenasa/index.html?demo=1';
(async () => {
  const b = await chromium.launch(); const R = {}; const ok = (k, v) => { R[k] = v; }; const errs = [];
  for (const w of [1440, 768, 375]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
    await p.goto(BASE); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2500);
    await p.evaluate(() => { const S = APP.S; ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس'].forEach((gw, i) => S.classes.push({ id: 'tc' + i, grade_word: gw, stage: 'الابتدائية', active: true, name: 'ت' + i, section_id: S.sectionId })); });
    // ---- جداول الاختبارات ----
    await p.evaluate(() => { location.hash = '#/xsch'; }); await p.waitForTimeout(1200);
    await p.click('#xImp'); await p.waitForTimeout(1500);
    if (w === 1440) {
      ok('setsOptions', await p.$$eval('#isS option', L => L.map(o => o.textContent)));
      ok('rows', await p.$$eval('#isL [data-n]', L => L.length));
      ok('variantSel', await p.$$eval('#isL [data-v]', L => L.length));
    }
    await p.screenshot({ path: `/home/claude/p0/t280_imp_${w}.png` });
    await p.click('#isOk'); await p.waitForTimeout(1500);
    const xs = await p.evaluate(async () => (await APP.api.list('parent_items', { school_id: APP.S.school.id, cat: 'xs' })).map(i => [i.opts.xk, i.opts.xs.rows.length, (i.opts.xs.pr || {}).signs && i.opts.xs.pr.signs[0][1]]));
    if (w === 1440) { ok('xsItems', xs); }
    await p.evaluate(() => localStorage.setItem('xs_g', 'x')); 
    await p.evaluate(() => { APP.LS.set('xs_g', 'الثاني الابتدائي'); location.hash = '#/home'; }); await p.waitForTimeout(300);
    await p.evaluate(() => { location.hash = '#/xsch'; }); await p.waitForTimeout(1200);
    if (w === 1440) {
      ok('g2Rows', await p.$$eval('.xs-r', L => L.length));
      ok('g2Eng', await p.$$eval('.xs-r .sj', L => L.map(x => x.textContent.trim()).join('|')));
      ok('printSigner', await p.evaluate(() => { const it = null; return DinaItems.xsDoc({ title: 'x — الثاني', opts: { xs: { rows: [], pr: { signs: [['مديرة المدرسة', 'أماني عصام مساوى']] } } } }).html.includes('أماني'); }));
    }
    await p.screenshot({ path: `/home/claude/p0/t280_xs_${w}.png`, fullPage: false });
    // ---- الموسوعة ----
    await p.evaluate(() => { APP.LS.set('enc_g', 'الأول الابتدائي'); location.hash = '#/enc'; }); await p.waitForTimeout(1200);
    await p.click('#eImp'); await p.waitForTimeout(1200);
    await p.click('#isOk'); await p.waitForTimeout(1800);
    const enc = await p.evaluate(async () => (await APP.api.list('parent_items', { school_id: APP.S.school.id, cat: 'enc' })).map(i => i.opts.enc));
    if (w === 1440) { ok('encCount', enc.length); ok('encG1', enc.filter(k => k.startsWith('الأول الابتدائي')).length); ok('encG6', enc.filter(k => k.startsWith('السادس الابتدائي')).length); }
    await p.evaluate(() => { location.hash = '#/home'; }); await p.waitForTimeout(300); await p.evaluate(() => { location.hash = '#/enc'; }); await p.waitForTimeout(1200);
    if (w === 1440) { ok('encCards', await p.$$eval('.enc-c', L => L.length)); }
    await p.screenshot({ path: `/home/claude/p0/t280_enc_${w}.png` });
    // أيقونات
    await p.click('[data-ed]'); await p.waitForTimeout(500); await p.click('#fIp'); await p.waitForTimeout(500);
    if (w === 1440) { ok('emojiCats', await p.$$eval('#emT button', L => L.length)); }
    await p.fill('#emQ', 'رياض'); await p.waitForTimeout(200);
    if (w === 1440) ok('emojiSearch', await p.$$eval('#emG button', L => L.map(x => x.textContent)));
    await p.screenshot({ path: `/home/claude/p0/t280_emoji_${w}.png` });
    await p.click('#emG button'); await p.waitForTimeout(300);
    if (w === 1440) ok('emojiPicked', await p.inputValue('#fI'));
    await p.click('#fN'); await p.waitForTimeout(300);
    // تصميم الطباعة
    await p.click('#eDs'); await p.waitForTimeout(1200);
    if (w === 1440) { ok('qrCount', await p.evaluate(() => { const d = document.getElementById('eI').srcdoc; return (d.match(/class="qr"/g) || []).length; })); }
    await p.screenshot({ path: `/home/claude/p0/t280_design_${w}.png` });
    await p.click('#eOk'); await p.waitForTimeout(800);
    p.close();
  }
  console.log(JSON.stringify(R, null, 1)); console.log('errors:', [...new Set(errs)]); await b.close();
})();
