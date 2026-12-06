// قراءة الباركود (رقم الهوية) من مسح ضعيف: تمويه ودقة منخفضة وإزاحة — node t337.js
const { chromium } = require('playwright'); const path = require('path'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/';
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + 'index.html?demo=1'); await p.waitForTimeout(1500);
  const r = await p.evaluate(async () => { if (!window.html2canvas) await new Promise(r => { const s = document.createElement('script'); s.src = 'vendor/html2canvas.min.js'; s.onload = r; document.head.appendChild(s); });
    const spec = { lang: 'ar', sep: 'line', parts: [{ type: 'mcq', count: 20, options: 4, perCol: 10 }] }, L = DinaOMR.layout(spec), host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-4000px;top:0'; document.body.appendChild(host); const out = {};
    const NIDS = ['1168024774', '1170489015', '2644121663'];
    for (const nid of NIDS) { host.innerHTML = `<style>${DinaOMR.PAGE_CSS}</style>` + DinaOMR.sheetHTML({ spec, idx: 5, model: 0, modelName: 'A', name: 'ط', cls: 'ف', fill: L.qs.map((Q, q) => q % Q.n), title: 'ت', sub: '', nid, noLogo: true });
      const cv = await html2canvas(host.querySelector('.omr-page'), { scale: 2, backgroundColor: '#fff' });
      for (const [k, sc, bl, dx] of [['clean', 1, 0, 0], ['half', 0.55, 0, 0], ['blur', 0.8, 0.6, 0], ['shift', 0.7, 0.4, 9]]) { const c2 = document.createElement('canvas'); c2.width = Math.round(cv.width * sc); c2.height = Math.round(cv.height * sc); const x = c2.getContext('2d'); x.fillStyle = '#eee'; x.fillRect(0, 0, c2.width, c2.height); x.filter = bl ? `blur(${bl}px)` : 'none'; x.drawImage(cv, dx, dx / 3, c2.width, c2.height);
        const o = DinaOMR.readCanvas(c2, { spec }); if (o.ok) o.read(spec); out[nid + '|' + k] = o.ok ? o.barcode : 'FAIL'; } }
    return out; });
  for (const k in r) ok(r[k] === k.split('|')[0], 'باركود ' + k + ' → ' + r[k]);
  ok(!errs.length, 'بلا أخطاء ' + errs.join('|')); await b.close(); console.log(fail ? 'FAILED ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0); })();
