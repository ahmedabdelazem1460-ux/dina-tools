const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext(); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2000);
  const docs = await p.evaluate(() => APP.xsData().flatMap(d => ['p', 'l'].map(o => { const it = { title: d.title, opts: { xs: d.X } }; const r = DinaItems.xsDoc(it, { orient: o }); return [d.g + ' ' + o, r.css, r.html, o]; })));
  const q = await ctx.newPage(); let bad = 0;
  for (const [t, css, html, o] of docs) { await q.setViewportSize({ width: o === 'l' ? 1123 : 794, height: o === 'l' ? 794 : 1123 }); await q.setContent(`<!doctype html><html dir="rtl"><head><meta charset="utf-8"><base href="http://localhost:8766/"><style>${css}</style></head><body>${html}</body></html>`); await q.waitForTimeout(450);
    const r = await q.evaluate(() => { const p = document.querySelector('.pg'), n = p.querySelector('.in'), s = n.style.transform; const nb = n.getBoundingClientRect(), pb = p.getBoundingClientRect(); return { scale: s, fit: nb.bottom <= pb.bottom - 1, sg: !!p.querySelector('.sg') }; });
    if (!r.fit) bad++; console.log(t, r.scale || '-', r.fit); if (t.startsWith('الثاني المتوسط') || t.startsWith('الثالث الثانوي p')) await q.screenshot({ path: `p0/t260_${t.replace(/ /g, '_')}.png` }); }
  console.log('overflow', bad, 'errs', errs); await b.close(); })();
