const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await (await b.newContext()).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.setDefaultTimeout(280000);
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.waitForTimeout(800);
  const out = await p.evaluate(async () => { const ld = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    await ld('vendor/pdf.min.js'); pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; await ld('vendor/tess/tesseract.min.js');
    const base = new URL('vendor/tess/', location.href).href; const w = await Tesseract.createWorker(['ara'], 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base + 'lang', gzip: true });
    const doc = await pdfjsLib.getDocument({ data: await (await fetch('tests/p0/a.pdf')).arrayBuffer() }).promise; const res = [];
    const pg = await doc.getPage(1); const S = 4; const vp = pg.getViewport({ scale: S }); const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height; await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
    const tc = await pg.getTextContent(); const H = pg.getViewport({ scale: 1 }).height; const ys = tc.items.filter(i => /^\d{4}\/\d+\/\d+$/.test(i.str.trim()) && i.str.startsWith('1448')).map(i => H - i.transform[5]);
    for (const y of ys.slice(0, 5)) { for (const [nm, x0, x1] of [['content', 30, 256], ['subject', 256, 392]]) { const c = document.createElement('canvas'); const x = x0 * S, yy = (y - 6) * S - 22 * S / 2 * 1.6; const wd = (x1 - x0) * S, hh = 40 * S; c.width = wd; c.height = hh; c.getContext('2d').drawImage(cv, x, y * S - 20 * S, wd, hh, 0, 0, wd, hh);
        for (const m of ['6', '7']) { await w.setParameters({ tessedit_pageseg_mode: m }); const r = (await w.recognize(c)).data; res.push([Math.round(y), nm, m, Math.round(r.confidence), r.text.replace(/\s+/g, ' ')]); } } }
    return res; });
  out.forEach(r => console.log(r.join(' | '))); console.log(errs); await b.close(); })();
