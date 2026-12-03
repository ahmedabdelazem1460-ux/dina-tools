// ورقة التظليل المرنة: أعمدة متكررة، اتجاه عمودي، جوار الأقسام، كثافة الصفوف + قراءة آلية مطابقة — node t283.js
const { chromium } = require('playwright'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  const SPECS = {
    a: { lang: 'ar', rh: 5.4, parts: [{ type: 'mcq', count: 60, options: 4, perCol: 20 }, { type: 'match', count: 10, options: 10, perCol: 10 }, { type: 'tf', count: 10, options: 2, perCol: 5, join: true }, { type: 'essay', count: 6, max: 7, perCol: 3, label: 'الأسئلة المقالية' }, { type: 'essay', count: 1, max: 9, label: 'العملي' }] },
    b: { lang: 'ar', parts: [{ type: 'mcq', count: 40, options: 4, perCol: 10 }, { type: 'match', count: 10, options: 11, perCol: 10 }, { type: 'tf', count: 12, options: 2, perCol: 6, join: true }, { type: 'essay', count: 4, max: 5, perCol: 2 }] },
    v: { lang: 'ar', parts: [{ type: 'mcq', count: 20, options: 4, perCol: 10 }, { type: 'match', count: 10, options: 11, orient: 'v', perCol: 10 }, { type: 'essay', count: 7, max: 5, orient: 'v', perCol: 7 }] },
    e: { lang: 'en', parts: [{ type: 'mcq', count: 20, options: 4, perCol: 10 }, { type: 'match', count: 8, options: 9, perCol: 8 }, { type: 'tf', count: 8, perCol: 4, join: true }] } };
  const res = await p.evaluate(async (SPECS) => {
    if (!window.html2canvas) await new Promise(r => { const s = document.createElement('script'); s.src = 'vendor/html2canvas.min.js'; s.onload = r; document.head.appendChild(s); });
    const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-4000px;top:0'; document.body.appendChild(host); const out = {};
    for (const k in SPECS) { const spec = SPECS[k], L = DinaOMR.layout(spec), qs = L.qs; const fill = qs.map((Q, q) => Q.teacher ? (q % Q.n) : (q * 7 + 3) % Q.n);
      host.innerHTML = `<style>${DinaOMR.PAGE_CSS}</style>` + DinaOMR.sheetHTML({ spec, idx: 5, model: 0, modelName: 'A', name: 'طالب', cls: 'ف', fill, title: 'اختبار', sub: 'مادة', nid: '1234567890' });
      const cv = await html2canvas(host.querySelector('.omr-page'), { scale: 2, backgroundColor: '#fff', logging: false });
      const r = DinaOMR.readCanvas(cv); let rd = null, bad = -1; if (r.ok) { rd = r.read(spec); bad = fill.reduce((a, f, q) => a + (rd.ans[q] === f ? 0 : 1), 0); }
      out[k] = { overflow: L.overflow, used: L.used, ok: r.ok, bad, n: fill.length, png: cv.toDataURL('image/png'), joinFail: L.heads.some(h => h.joinFail) }; }
    return out; }, SPECS);
  const fs = require('fs');
  for (const k in res) { const r = res[k]; fs.writeFileSync(`p283/sheet_${k}.png`, Buffer.from(r.png.split(',')[1], 'base64'));
    ok(!r.overflow, `${k}: داخل الورقة (${r.used.toFixed(0)}مم)`); ok(!r.joinFail, `${k}: كل الأقسام المجاورة اتسعت`); ok(r.ok && r.bad === 0, `${k}: القراءة الآلية مطابقة لـ${r.n} سؤالاً (أخطاء ${r.bad})`); }
  ok(errs.length === 0, 'بلا أخطاء JS ' + errs.join('|'));
  // نافذة الإعداد
  await p.evaluate(() => { APP.LS.set('as_t', 'paper'); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
  for (const w of [1440, 768, 375]) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(300);
    const nb = await p.$('#ppNew, [data-new], #peNew'); if (w === 1440 && !nb) console.log('زر الجديد غير موجود بالمحدد'); }
  await b.close(); process.exit(fail ? 1 : 0);
})();
