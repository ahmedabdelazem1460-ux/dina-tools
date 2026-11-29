const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await (await b.newContext()).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.setDefaultTimeout(280000);
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.waitForTimeout(800);
  const out = await p.evaluate(async () => { const ld = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    await ld('vendor/pdf.min.js'); pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; const res = {};
    for (const f of ['a', 'b', 'c']) { const doc = await pdfjsLib.getDocument({ data: await (await fetch('tests/p0/' + f + '.pdf')).arrayBuffer() }).promise;
      for (let n = 1; n <= doc.numPages; n++) { const pg = await doc.getPage(n), S = 3, vp = pg.getViewport({ scale: S }); const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height; const cx = cv.getContext('2d'); await pg.render({ canvasContext: cx, viewport: vp }).promise;
        const W = cv.width, H = cv.height, id = cx.getImageData(0, 0, W, H).data; const px = (x, y) => { const i = (y * W + x) * 4; return [id[i], id[i + 1], id[i + 2]]; };
        // أعمدة: اكتشاف رأس الجدول الكحلي: صف فيه نسبة كبيرة من البكسلات الداكنة
        const dark = (x, y) => { const [r, g, b] = px(x, y); return r < 40 && g < 80 && b < 130 && b > 50; };
        let hy0 = -1, hy1 = -1; for (let y = Math.round(H * .15); y < H * .5; y++) { let c = 0; for (let x = Math.round(W * .05); x < W * .95; x += 3) if (dark(x, y)) c++; const fr = c / (W * .9 / 3); if (fr > .6) { if (hy0 < 0) hy0 = y; hy1 = y; } else if (hy0 >= 0 && y - hy1 > 5) break; }
        const wh = (x, y) => { const [r, g, b] = px(x, y); return r > 215 && g > 215 && b > 215; };
        const sx = []; for (let x = Math.round(W * .04); x < W * .98; x++) { let c = 0, t = 0; for (let y = hy0 + 3; y < hy1 - 3; y += 2) { t++; if (wh(x, y)) c++; } sx.push(c / t >= .92 ? 1 : 0); }
        const x0 = Math.round(W * .04); const cols = []; let rs = -1; sx.forEach((v, i) => { if (v && rs < 0) rs = i; if (!v && rs >= 0) { cols.push(x0 + Math.round((rs + i - 1) / 2)); rs = -1; } });
        // صفوف: داخل عمود اليوم (آخر فاصلين)
        const dx0 = cols[cols.length - 2] + 8, dx1 = cols[cols.length - 1] - 8; const rowsY = []; let st = -1;
        for (let y = hy1 + 4; y < H * .95; y++) { let c = 0, t = 0; for (let x = dx0; x < dx1; x += 2) { t++; if (wh(x, y)) c++; } const w = c / t > .9; if (!w && st < 0) st = y; if (w && st >= 0) { if (y - st > 25) rowsY.push([st, y]); st = -1; } }
        const seps = cols; const rows = rowsY.length; res[f + n] = { hy: [hy0, hy1], cols, rows, rowsY: rowsY.map(r => r.join('-')).join(' ') }; } } return res; });
  for (const k in out) console.log(k, JSON.stringify(out[k])); console.log(errs); await b.close(); })();
