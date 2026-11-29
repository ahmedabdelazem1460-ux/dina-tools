// قراءة آلية كاملة للملفات الثلاثة ومقارنتها بالجداول المعروفة — node t266.js
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await (await b.newContext()).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.setDefaultTimeout(590000);
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2000);
  const out = await p.evaluate(async () => { const I = APP.ingest, GT = APP.xsData(), res = { grades: 0, rows: 0, subj: 0, date: 0, hij: 0, lines: 0, linesOk: 0, flagged: 0, detail: [] };
    for (const f of ['a', 'b', 'c']) { const blob = await (await fetch('tests/p0/' + f + '.pdf')).blob(); const ds = await I.run('exam-tables', [new File([blob], f + '.pdf', { type: 'application/pdf' })]);
      for (const d of ds) { const gt = GT.find(x => x.g === d.grade); res.detail.push([f, d.page, d.grade || 'غير معروف', d.rows.length, d.err || '', d.gtxt]); if (!gt) continue; res.grades++;
        d.rows.forEach((r, i) => { const t = gt.X.rows[i]; if (!t) return; res.rows++; if (r.s === t.s) res.subj++; else res.detail.push(['SUBJ', gt.g, i, r.s, t.s]); if (r.g === t.g) res.date++; if (r.h === t.h) res.hij++; else res.detail.push(['HIJ', gt.g, i, r.h, t.h]);
          if (r.flags.length) res.flagged++; t.p.forEach((tp, k) => { res.lines++; const rp = r.p[k] || ['', '']; const ok = rp[0] === tp[0] && rp[1].replace(/\s+/g, ' ') === tp[1]; if (ok) res.linesOk++; else res.detail.push(['LINE', gt.g, i, JSON.stringify(rp), JSON.stringify(tp), r.flags.join(',')]); }); }); } }
    return res; });
  console.log(JSON.stringify({ ...out, detail: undefined })); out.detail.forEach(d => console.log(d.join(' | '))); console.log(errs); await b.close(); })();
