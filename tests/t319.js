// ملف الأسئلة كما هو (صورة/PDF) داخل ورقة التظليل — node t319.js
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/';
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
(async () => { const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  if (!fs.existsSync('p317/q.pdf')) { console.log('شغّل t317 أولاً'); process.exit(1); }
  await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  await p.evaluate(() => { APP.LS.set('as_t', 'paper'); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
  await p.click('#ppNew'); await p.waitForTimeout(600); await p.click('[data-pre="b"]'); await p.waitForTimeout(600);
  await p.check('#peXt [data-xk="grader"]');
  await p.setInputFiles('#xtImgF', ['p317/q.pdf']); await p.waitForTimeout(3000);
  const n = await p.$$eval('#xtImgs img', x => x.length); ok(n >= 1, 'صور الملف مضافة: ' + n);
  const sz = await p.$$eval('#peVi img[data-omr-x]', x => x.map(i => Math.round(i.getBoundingClientRect().width) + 'x' + Math.round(i.getBoundingClientRect().height))); console.log('preview imgs', sz); ok(sz.length === n, 'تظهر في المعاينة');
  console.log('warn:', await p.$eval('#xtWarn', e => e.textContent));
  await p.check('#peXt [data-xk="notes"]'); await p.waitForTimeout(400); console.log('warn+notes:', await p.$eval('#xtWarn', e => e.textContent)); await p.screenshot({ path: 'p317/img_editor.png' });
  for (const wd of [768, 375]) { await p.setViewportSize({ width: wd, height: 900 }); await p.waitForTimeout(300); ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)), 'بلا تمرير أفقي ' + wd); }
  await p.setViewportSize({ width: 1440, height: 900 });
  // قراءة آلية بوجود الصور
  const bad = await p.evaluate(async () => { const sp = JSON.parse(JSON.stringify(window.__lastSp || {})); return null; });
  await p.fill('#peT', 'ملف كما هو'); await p.evaluate(() => document.querySelector('#peC input').click()); await p.evaluate(() => document.getElementById('peGo').click()); await p.waitForTimeout(1500);
  const r = await p.evaluate(async () => { if (!window.html2canvas) await new Promise(r => { const s = document.createElement('script'); s.src = 'vendor/html2canvas.min.js'; s.onload = r; document.head.appendChild(s); });
    const l = await (window.api || APP.api).list('paper_exams', {}, {}), e = l[l.length - 1], spec = e.spec, L = DinaOMR.layout(spec), fill = L.qs.map((Q, q) => (q * 7 + 3) % Q.n);
    const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-4000px'; document.body.appendChild(host); host.innerHTML = `<style>${DinaOMR.PAGE_CSS}</style>` + DinaOMR.sheetHTML({ spec, idx: 5, model: 0, modelName: 'A', name: 'ط', cls: 'ف', fill, title: 'اختبار', sub: 'م', nid: '1234567890', noLogo: true });
    await new Promise(r => setTimeout(r, 400)); const cv = await html2canvas(host.querySelector('.omr-page'), { scale: 2, backgroundColor: '#fff', logging: false }); const rd = DinaOMR.readCanvas(cv); const a = rd.ok ? rd.read(spec).ans : null;
    return { ok: rd.ok, bad: a ? fill.reduce((s, f, q) => s + (a[q] === f ? 0 : 1), 0) : -1, imgs: host.querySelectorAll('img[data-omr-x]').length, png: cv.toDataURL('image/png') }; });
  fs.writeFileSync('p317/img_sheet.png', Buffer.from(r.png.split(',')[1], 'base64')); ok(r.ok && r.bad === 0 && r.imgs >= 1, `قراءة آلية سليمة مع الصور (أخطاء ${r.bad}، صور ${r.imgs})`);
  ok(errs.length === 0, 'بلا أخطاء JS ' + errs.join('|')); await b.close(); process.exit(fail ? 1 : 0); })();
