const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await (await b.newContext()).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.waitForTimeout(800);
  const out = await p.evaluate(async () => { await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/pdf.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
    const buf = await (await fetch('tests/p0/a.pdf')).arrayBuffer(); const doc = await pdfjsLib.getDocument({ data: buf }).promise; const pg = await doc.getPage(1); const tc = await pg.getTextContent();
    return tc.items.map(i => [Math.round(i.transform[4]), Math.round(i.transform[5]), i.str]).filter(x => x[2].trim()).slice(0, 120); });
  console.log(out.length); out.forEach(r => console.log(r.join(' | '))); console.log(errs); await b.close(); })();
