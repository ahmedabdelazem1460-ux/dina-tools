// اختبار متانة القراءة الآلية أمام مسوح متدهورة — node t330b.js
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/';
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2000); if (process.env.ONLY) await p.evaluate(o => { window.__only = o; window.__dbg = 1; }, process.env.ONLY);
  const res = await p.evaluate(async () => {
    if (!window.html2canvas) await new Promise(r => { const s = document.createElement('script'); s.src = 'vendor/html2canvas.min.js'; s.onload = r; document.head.appendChild(s); });
    const spec = { lang: 'ar', sep: 'line', parts: [{ type: 'mcq', count: 40, options: 4, perCol: 10 }, { type: 'tf', count: 10 }], x: { hand: true, grader: true } };
    const L = DinaOMR.layout(spec), fill = L.qs.map((Q, q) => (q * 7 + 3) % Q.n);
    const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-4000px;top:0'; document.body.appendChild(host);
    host.innerHTML = `<style>${DinaOMR.PAGE_CSS}</style>` + DinaOMR.sheetHTML({ spec, idx: 5, model: 0, modelName: 'A', name: 'طالب', cls: 'ف', fill, title: 'اختبار', sub: 'مادة', nid: '1234567890', noLogo: true });
    const pg = host.querySelector('.omr-page'); const base = await html2canvas(pg, { scale: 2, backgroundColor: '#fff', logging: false });
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    // مولّد مسح: سكيل/دوران/إزاحة/تصفية بكسل
    const scan = (o) => { o = Object.assign({ dpi: 150, rot: 0, ox: 0, oy: 0, sx: 1, sy: 1, bg: 235, blur: 0, bw: 0, lite: 0, contrast: 1, noise: 0, jpeg: 0, crop: 0 }, o);
      const W = Math.round(8.27 * o.dpi), H = Math.round(11.69 * o.dpi), c = o.land ? mk(H, W) : mk(W, H), x = c.getContext('2d'); x.fillStyle = `rgb(${o.bg},${o.bg},${o.bg})`; x.fillRect(0, 0, c.width, c.height);
      x.save(); x.translate(c.width / 2 + o.ox, c.height / 2 + o.oy); x.rotate(o.rot * Math.PI / 180); x.scale(o.sx, o.sy); if (o.blur) x.filter = `blur(${o.blur}px)`; x.drawImage(base, -W / 2, -H / 2, W, H); x.restore(); x.filter = 'none';
      const im = x.getImageData(0, 0, c.width, c.height), d = im.data; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < d.length; i += 4) { let v = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114; if (o.lite) v = 255 - (255 - v) * (1 - o.lite); v = 128 + (v - 128) * o.contrast; if (o.noise) v += (rnd() - 0.5) * o.noise; if (o.bw) v = v < o.bw ? 0 : 255; v = Math.max(0, Math.min(255, v)); d[i] = d[i + 1] = d[i + 2] = v; }
      x.putImageData(im, 0, 0);
      if (o.crop) { const c2 = mk(c.width - 2 * o.crop, c.height - 2 * o.crop); c2.getContext('2d').drawImage(c, -o.crop, -o.crop); return c2; }
      if (o.jpeg) { const u = c.toDataURL('image/jpeg', o.jpeg); return u; } return c; };
    const ALL = { clean: {}, bw150: { bw: 140 }, bw100: { dpi: 100, bw: 140 }, bw200: { dpi: 200, bw: 120 }, bw75: { dpi: 75, bw: 140 }, gray_low: { contrast: 0.5, lite: 0.2 }, lite55: { lite: 0.55 }, lite55bw: { lite: 0.5, bw: 200 }, blur2: { blur: 2 }, blur3bw: { blur: 2.2, bw: 150 }, skew3: { rot: 3 }, skew5bw: { rot: 5, bw: 140 }, off: { ox: 18, oy: -22 }, scale95: { sx: 0.95, sy: 0.95 }, stretch: { sx: 1.03, sy: 0.97 }, crop15: { crop: 20 }, noise: { noise: 70, bw: 150 }, rot2off: { rot: -2.5, ox: 25, oy: 15, bw: 150, dpi: 120 }, rot180: { rot: 180 }, rot90: { rot: 90, land: 1 }, rot270: { rot: 270, land: 1 }, blur1: { blur: 1 }, blur3: { blur: 3 }, blur4bw: { blur: 3, bw: 150, dpi: 120 }, lowres_blur: { dpi: 80, blur: 1.2, bw: 150 }, nobottom: { oy: -120 }, nomarks_top: { oy: 120 }, jpeg_low: { jpeg: 0.25, blur: 1 }, lite70: { lite: 0.7, bw: 215 }, persp: { sx: 0.97, rot: 1.5, ox: 10 } };
    const ONLY = (window.__only||'').split(','); const V = ONLY[0] ? Object.fromEntries(Object.entries(ALL).filter(([k]) => ONLY.includes(k))) : ALL; const out = {};
    for (const k in V) { let cv = scan(V[k]); if (typeof cv === 'string') { const im = new Image(); im.src = cv; await im.decode(); cv = mk(im.width, im.height); cv.getContext('2d').drawImage(im, 0, 0); }
      let r; const t0 = performance.now(); try { r = DinaOMR.readCanvas(cv, { spec }); } catch (e) { out[k] = { err: e.message }; continue; }
      if (!r.ok) { out[k] = { ok: false, err: r.error.slice(0, 40), ms: Math.round(performance.now() - t0) }; continue; }
      const rd = r.read(spec), bad = fill.reduce((s, f, q) => s + (rd.ans[q] === f ? 0 : 1), 0);
      if (window.__dbg) { const rr = r.read(spec); out[k + '_wrong'] = fill.map((f, q) => rd.ans[q] === f ? null : q + ':' + f + '>' + rd.ans[q]).filter(Boolean).join(' ') + ' | ' + JSON.stringify({ id: r.id, fb: !!r.fallback, refined: r.refined, ev: rd.ev, bc: r.barcode }); }
      out[k] = { ok: true, mode: r.weak ? 'weak' : r.soft ? 'soft' : 'ok', ring: +rd.ring.toFixed(2), bad, idx: r.id && r.id.idx, ms: Math.round(performance.now() - t0) }; }
    return out; });
  for (const k in res) console.log(k.padEnd(10), JSON.stringify(res[k]));
  console.log('errs', errs.slice(0, 3)); await b.close();
})();
