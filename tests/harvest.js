// أداة تطوير: يستخرج عينات الأرقام من ملفات الجداول المعروفة (الحقيقة من A.xsData) ويقيس الدقة بالتقاطع بين الملفات — node harvest.js [write]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await (await b.newContext()).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.setDefaultTimeout(590000);
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2000);
  const out = await p.evaluate(async () => { const I = APP.ingest, GT = APP.xsData(), order = { a: [3, 4, 5], b: [0, 1, 2], c: [6, 7, 8] }; const samples = [], lines = [];
    for (const f of ['a', 'b', 'c']) { const blob = await (await fetch('tests/p0/' + f + '.pdf')).blob(); const doc = await I.load(new File([blob], f + '.pdf', { type: 'application/pdf' }));
      for (const pg of doc.pages) { const gt = GT[order[f][pg.n - 1]], g = I.geom(pg.canvas); if (!g) { lines.push([gt.g, 'NOGEOM']); continue; } const bands = g.rows.slice(0, gt.X.rows.length);
        for (let ri = 0; ri < bands.length; ri++) { const r = gt.X.rows[ri]; if (r.ab) continue; const bd = bands[ri], cell = I.cell(pg.canvas, g.cols[0] + 6, bd[0] + 3, g.cols[1] - 6, bd[1] - 3); const spec = []; r.p.forEach(([hd, tx]) => { if (hd) spec.push(['h']); const m = String(tx).match(/(\d+)\D+(\d+)/); spec.push(['r', m[1], m[2]]); });
          for (let li = 0; li < cell.lines.length && li < spec.length; li++) { const l = cell.lines[li], sp = spec[li]; if (sp[0] !== 'r') continue; const lh = l[1] - l[0] + 1, gr = I.groups(cell, l, 6);
            if (gr.length !== 6) { lines.push([gt.g, ri, li, 'groups=' + gr.length]); continue; }
            [[2, sp[1]], [5, sp[2]]].forEach(([wi, lab]) => { const dc = gr[wi].cs.slice().sort((a, b) => a.x0 - b.x0);
              if (dc.length !== lab.length) { lines.push([gt.g, ri, li, 'digits ' + dc.length + '/' + lab.length, lab]); return; } dc.forEach((c, k) => samples.push({ d: lab[k], f, v: I.digits.bits(cell, c, lh) })); }); } } } }
    return { samples: samples.map(s => ({ d: s.d, f: s.f, h: I.digits.pack(s.v), v: s.v })), lines }; });
  console.log('samples', out.samples.length, 'problems', out.lines.length); out.lines.slice(0, 15).forEach(l => console.log(l.join(' | ')));
  const by = {}; out.samples.forEach(s => by[s.d] = (by[s.d] || 0) + 1); console.log(JSON.stringify(by));
  // تقاطع: درّب على ملفين واختبر على الثالث (دقة الخانة الواحدة)
  const dist = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) { const e = a[i] - b[i]; s += e * e; } return s; };
  for (const f of ['a', 'b', 'c']) { const tr = out.samples.filter(s => s.f !== f), te = out.samples.filter(s => s.f === f); let ok = 0; const bad = {}; te.forEach(s => { let bd = 1e9, bl = ''; tr.forEach(t => { const d = dist(s.v, t.v); if (d < bd) { bd = d; bl = t.d; } }); if (bl === s.d) ok++; else bad[s.d + '>' + bl] = (bad[s.d + '>' + bl] || 0) + 1; }); console.log('holdout', f, ok + '/' + te.length, (100 * ok / te.length).toFixed(1) + '%', JSON.stringify(bad)); }
  if (process.argv[2] === 'write') { fs.writeFileSync('../assets/digits-ar.json', JSON.stringify({ v: 1, n: out.samples.length, t: out.samples.map(s => [s.d, s.h]) })); console.log('written', out.samples.length); }
  console.log(errs); await b.close(); })();
