// t374: سرعة فتح المنصة — المكتبات الثقيلة تُحمَّل بعد الفتح، والقاموس الإنجليزي لمن اختاره فقط،
// ومع ذلك Excel/PDF/ZIP/صورة تعمل فوراً عند أول استخدام (قبل اكتمال التحميل في الخلفية) وبعده.
// التشغيل: node tests/t374.js (يقدّم الملفات بنفسه)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'); const TYPES = { js: 'application/javascript', html: 'text/html', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', json: 'application/json', webmanifest: 'application/json', woff2: 'font/woff2', otf: 'font/otf', ttf: 'font/ttf' };
// يقدّم ملفات المشروع مباشرة من القرص (بلا خادم)
const serve = async ctx => ctx.route('http://localhost:8766/**', r => { const f = path.join(ROOT, decodeURIComponent(new URL(r.request().url()).pathname)); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' }); return r.fulfill({ status: 200, contentType: TYPES[f.split('.').pop()] || 'application/octet-stream', body: fs.readFileSync(f) }); });
(async () => {
  const b = await chromium.launch(); const errs = []; let ok = true; const chk = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) ok = false; };
  const c1 = await b.newContext({ viewport: { width: 1440, height: 900 } }); await serve(c1); const p = await c1.newPage(); p.on('pageerror', e => errs.push(e.message));
  const reqs = []; p.on('request', r => reqs.push(r.url()));
  const t0 = Date.now(); await p.goto('http://localhost:8766/index.html?demo=1'); await p.waitForSelector('[data-demo]'); const tLogin = Date.now() - t0;
  chk(!reqs.some(u => /xlsx\.full|html2canvas|jspdf|jszip/.test(u)), 'لا تُحمَّل المكتبات الثقيلة قبل ظهور المنصة');
  chk(!reqs.some(u => /i18n_en/.test(u)), 'القاموس الإنجليزي لا يُحمَّل للعربية');
  await p.click('[data-demo] >> nth=0'); await p.waitForSelector('#ub', { timeout: 20000 });
  console.log('زمن ظهور الدخول', tLogin, 'مللي ث');
  // استخدام فوري قبل التحميل في الخلفية
  const r1 = await p.evaluate(() => { const ws = XLSX.utils.aoa_to_sheet([['أ', 1]]); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 's'); return [typeof XLSX.writeFile, typeof window.jspdf.jsPDF, typeof JSZip, typeof html2canvas]; });
  chk(r1.join() === 'function,function,function,function', 'المكتبات تعمل عند أول استخدام: ' + r1.join());
  const pdf = await p.evaluate(() => { const d = new window.jspdf.jsPDF(); d.text('x', 10, 10); return d.output('arraybuffer').byteLength; }); chk(pdf > 500, 'إنشاء PDF');
  const zip = await p.evaluate(async () => { const z = new JSZip(); z.file('a.txt', 'نص'); return (await z.generateAsync({ type: 'uint8array' })).length; }); chk(zip > 50, 'إنشاء ZIP');
  const img = await p.evaluate(async () => (await html2canvas(document.querySelector('#ub'))).width); chk(img > 0, 'لقطة html2canvas');
  // بعد التحميل في الخلفية لا تتعطل
  await p.waitForTimeout(6000); chk(await p.evaluate(() => !!(window.XLSX && XLSX.utils && window.jspdf && window.JSZip && window.html2canvas)), 'بعد التحميل في الخلفية تبقى سليمة');
  // English
  const c2 = await b.newContext(); await serve(c2); const q = await c2.newPage(); const rq = []; q.on('request', r => rq.push(r.url())); q.on('pageerror', e => errs.push('en: ' + e.message));
  await q.goto('http://localhost:8766/index.html?demo=1&lang=en'); await q.waitForSelector('[data-demo]');
  chk(rq.some(u => /i18n_en/.test(u)) && await q.evaluate(() => !!window.DINA_EN && document.documentElement.lang === 'en'), 'الإنجليزية تُحمَّل لمن اختارها');
  console.log('ERRS', errs); chk(!errs.length, 'بلا أخطاء'); await b.close(); process.exit(ok ? 0 : 1);
})();
