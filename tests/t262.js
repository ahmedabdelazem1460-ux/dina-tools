const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await (await b.newContext()).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.setDefaultTimeout(240000);
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.waitForTimeout(800);
  const out = await p.evaluate(async () => { const ld = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    await ld('vendor/pdf.min.js'); pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; await ld('vendor/tess/tesseract.min.js');
    const base = new URL('vendor/tess/', location.href).href; const w = await Tesseract.createWorker(['ara', 'eng'], 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base + 'lang', gzip: true });
    const doc = await pdfjsLib.getDocument({ data: await (await fetch('tests/p0/a.pdf')).arrayBuffer() }).promise; const res = {};
    for (const pgn of [1, 2]) { const pg = await doc.getPage(pgn); const vp = pg.getViewport({ scale: 3 }); const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height; await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      for (const m of ['4', '6']) { await w.setParameters({ tessedit_pageseg_mode: m }); res[pgn + '_' + m] = (await w.recognize(cv)).data.text; } }
    return res; });
  for (const k in out) { console.log('=====', k); console.log(out[k]); } console.log(errs); await b.close(); })();
