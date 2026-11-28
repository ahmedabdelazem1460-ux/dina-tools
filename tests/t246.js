// دقة التصحيح الآلي OMR على أوراق اصطناعية واقعية — تقرير دقة + أخطاء صامتة (خطأ غير مُعلَّم للمراجعة)
// يرسم ورقة بـ ١٠٠ سؤال، يرسم تظليلات «قلم رصاص» متفاوتة، ثم يطبّق ميلاً ومنظوراً وظلالاً وضجيجاً وضغط JPEG كصورة جوال.
const { chromium } = require('playwright');
const SHEETS = +process.env.SHEETS || 24;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1000, height: 1200 } }); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.waitForTimeout(1200);
  await p.addScriptTag({ url: 'omr.js' }).catch(() => { }); await p.addScriptTag({ url: 'vendor/html2canvas.min.js' });
  const out = await p.evaluate(async (SHEETS) => {
    // مولد عشوائي ثابت للتكرار
    let seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296; const rr = (a, b) => a + (b - a) * rnd();
    const spec = { lang: 'ar', parts: [{ type: 'mcq', count: 60, options: 4 }, { type: 'mcq', count: 30, options: 5 }, { type: 'tf', count: 10 }] };
    const O = window.DinaOMR, L = O.layout(O.expand ? O.expand(spec) : spec), E = O.expand(spec), nq = E.qs.length;
    // نبني الورقة الفارغة مرة واحدة
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-9999px;top:0;width:210mm;height:297mm;background:#fff';
    const st = document.createElement('style'); st.textContent = O.PAGE_CSS; document.head.appendChild(st);
    host.innerHTML = O.sheetHTML({ spec, title: 'اختبار تجريبي', subj: 'مادة', nid: '1234567890', idx: 77, model: 1, name: 'طالب تجريبي', cls: '٥/أ' }); document.body.appendChild(host);
    const base = await html2canvas(host.firstElementChild, { scale: 3, backgroundColor: '#fff' });
    const pxmm = base.width / 210;
    const SC = []; // سيناريوهات الإجابة المقصودة
    const stat = { total: 0, correct: 0, silent: 0, flagged: 0, byKind: {}, sheets: 0, idOk: 0, rotMax: 0 };
    const kinds = ['good', 'good', 'good', 'good', 'good', 'light', 'blank', 'double', 'ghost', 'offset'];
    const mark = (ctx, x, y, dark, cover, jit) => { // تظليل قلم رصاص: بقع شبه شفافة داخل الدائرة
      const R = 2.25 * pxmm * cover; ctx.save(); ctx.beginPath(); ctx.arc(x + jit[0] * pxmm, y + jit[1] * pxmm, R, 0, 7); ctx.clip();
      ctx.fillStyle = `rgba(${40 + (1 - dark) * 90},${40 + (1 - dark) * 90},${50 + (1 - dark) * 90},${0.55 + 0.45 * dark})`; ctx.fillRect(x - R * 1.5, y - R * 1.5, R * 3.2, R * 3.2);
      for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(255,255,255,${0.15 * (1 - dark)})`; ctx.fillRect(x + rr(-R, R), y + rr(-R, R), rr(1, 4), 1); } ctx.restore(); };
    for (let s = 0; s < SHEETS; s++) {
      const cv = document.createElement('canvas'); cv.width = base.width; cv.height = base.height; const c = cv.getContext('2d'); c.drawImage(base, 0, 0);
      const truth = []; // لكل سؤال: {kind, ans}
      for (let q = 0; q < nq; q++) {
        const n = E.qs[q].n, kind = kinds[Math.floor(rnd() * kinds.length)], a = Math.floor(rnd() * n); let exp = a;
        const pos = k => { const [x, y] = L.pos(q, k); return [x * pxmm, y * pxmm]; };
        if (kind === 'good') mark(c, ...pos(a), rr(0.62, 1), rr(0.75, 1), [rr(-0.35, 0.35), rr(-0.35, 0.35)]);
        else if (kind === 'light') mark(c, ...pos(a), rr(0.38, 0.5), rr(0.6, 0.9), [rr(-0.3, 0.3), rr(-0.3, 0.3)]);
        else if (kind === 'offset') mark(c, ...pos(a), rr(0.7, 1), rr(0.7, 0.95), [rr(-0.7, 0.7), rr(-0.7, 0.7)]);
        else if (kind === 'double') { let b2 = (a + 1 + Math.floor(rnd() * (n - 1))) % n; mark(c, ...pos(a), rr(0.7, 1), 0.9, [0, 0]); mark(c, ...pos(b2), rr(0.7, 1), 0.9, [0, 0]); exp = -2; }
        else if (kind === 'ghost') { mark(c, ...pos(a), 0.12, 0.8, [0, 0]); exp = -1; }
        else exp = -1;
        truth.push({ kind, exp });
      }
      // تشويه كالتصوير بالجوال
      const ang = rr(-4.5, 4.5) * Math.PI / 180, sc = rr(0.38, 0.55), W2 = Math.round(base.width * sc), H2 = Math.round(base.height * sc);
      const pad = 90, out = document.createElement('canvas'); out.width = W2 + pad * 2; out.height = H2 + pad * 2; const o = out.getContext('2d');
      o.fillStyle = `rgb(${Math.round(rr(70, 150))},${Math.round(rr(70, 140))},${Math.round(rr(60, 130))})`; o.fillRect(0, 0, out.width, out.height); // خلفية طاولة
      o.translate(out.width / 2, out.height / 2); o.rotate(ang); o.drawImage(cv, -W2 / 2, -H2 / 2, W2, H2); o.setTransform(1, 0, 0, 1, 0, 0);
      // ظل متدرج + سطوع
      const g = o.createLinearGradient(rr(0, out.width), 0, rr(0, out.width), out.height); const sh = rr(0.05, 0.3);
      g.addColorStop(0, `rgba(0,0,0,${sh})`); g.addColorStop(1, `rgba(0,0,0,0)`); o.fillStyle = g; o.fillRect(0, 0, out.width, out.height);
      if (rnd() < 0.5) { o.fillStyle = `rgba(0,0,0,${rr(0.1, 0.22)})`; o.fillRect(rr(0, out.width * 0.4), 0, out.width * 0.25, out.height); } // ظل شريطي
      // ضجيج
      const id = o.getImageData(0, 0, out.width, out.height), d = id.data, nz = rr(4, 16); for (let i = 0; i < d.length; i += 4) { const v = (rnd() - 0.5) * nz * 2; d[i] += v; d[i + 1] += v; d[i + 2] += v; } o.putImageData(id, 0, 0);
      // ضغط JPEG كالجوال
      const jpg = await new Promise(r => { const im = new Image(); im.onload = () => { const c2 = document.createElement('canvas'); c2.width = out.width; c2.height = out.height; c2.getContext('2d').drawImage(im, 0, 0); r(c2); }; im.src = out.toDataURL('image/jpeg', rr(0.55, 0.85)); });
      const R0 = O.readCanvas(jpg); stat.sheets++;
      if (!R0.ok) { stat.fail = (stat.fail || 0) + 1; stat.failMsg = R0.error; continue; }
      if (R0.id && R0.id.idx === 77 && R0.id.model === 1) stat.idOk++;
      if (R0.barcode === '1234567890') stat.bc = (stat.bc || 0) + 1;
      const rd = R0.read(spec);
      truth.forEach((t, q) => {
        const got = rd.ans[q], k = (stat.byKind[t.kind] = stat.byKind[t.kind] || { n: 0, ok: 0, flag: 0, silent: 0 }); k.n++; stat.total++;
        const fl = rd.unsure[q] || got === -2; /* كما تفعل الواجهة: تُعلَّم للمراجعة */ const ok = got === t.exp;
        if (ok) { stat.correct++; k.ok++; if (fl) { k.flag++; } } else if (fl) { stat.flagged++; k.flag++; } else { stat.silent++; k.silent++; }
      });
    }
    return stat;
  }, SHEETS);
  console.log(JSON.stringify(out, null, 1));
  const acc = out.total ? (100 * out.correct / out.total).toFixed(2) : 0, sil = out.total ? (100 * out.silent / out.total).toFixed(3) : 0;
  console.log(`SUMMARY sheets=${out.sheets} fail=${out.fail || 0} idOk=${out.idOk} barcodeOk=${out.bc || 0} accuracy=${acc}% silentErrors=${out.silent} (${sil}%) flaggedWrong=${out.flagged}`);
  console.log('ERRS', JSON.stringify(errs)); await b.close();
})();
