/* منصة دينا — «قارئ الملفات» A.ingest: مهارة مدمجة لتحويل ملف مرفوع (PDF نصي/مصوّر، صورة، Excel) إلى بيانات منظّمة بمراجعة قبل الاعتماد.
   الطبقات: (1) تحميل الملف وتحويل صفحاته إلى لوحات؛ (2) اكتشاف هندسة الجدول (الأعمدة/الصفوف) من الخطوط البيضاء؛ (3) تقطيع الخلايا إلى أسطر ومكوّنات؛
   (4) قراءة الكلمات بـ Tesseract العربي محلياً (vendor/tess)؛ (5) قارئ أرقام خاص (أقرب جار) يتعلم من قوالب المدرسة assets/digits-ar.json لأن OCR العادي يخطئ في الأرقام الهندية المزخرفة؛
   (6) سجل المحلّلات A.ingest.register(key,{label,accept,parse,review,commit}) ليُبنى عليه أي استيراد آخر.
   كل المعالجة داخل المتصفح: لا رفع إلى خادم ولا استهلاك من الحد المجاني. */
(function () {
  const A = window.APP; if (!A) return; const I = A.ingest = A.ingest || {};
  const jsCache = {}; const ld = u => jsCache[u] || (jsCache[u] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => no(new Error('تعذّر تحميل ' + u)); document.head.appendChild(s); }));
  const reg = I.reg = I.reg || {};
  I.register = (key, def) => { reg[key] = def; return def; };
  const toWest = s => String(s || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));

  // ===== ١) تحميل الملفات =====
  I.pdfjs = async () => { if (!window.pdfjsLib) { await ld('vendor/pdf.min.js'); } pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; return pdfjsLib; };
  // يعيد {kind, pages:[{n, canvas, items:[{x,y,str}] (y من الأعلى بالبكسل)}], name}
  I.load = async (file, S) => {
    S = S || 3; const name = file.name || ''; const ext = (name.split('.').pop() || '').toLowerCase(); const buf = await file.arrayBuffer();
    if (ext === 'pdf' || file.type === 'application/pdf') { const lib = await I.pdfjs(), doc = await lib.getDocument({ data: buf }).promise, pages = [];
      for (let n = 1; n <= doc.numPages; n++) { const pg = await doc.getPage(n), vp = pg.getViewport({ scale: S }), cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height); await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
        const tc = await pg.getTextContent(); pages.push({ n, canvas: cv, items: tc.items.filter(i => i.str && i.str.trim()).map(i => ({ x: i.transform[4] * S, y: cv.height - i.transform[5] * S, str: i.str })) }); }
      return { kind: 'pdf', name, pages }; }
    if (/^(png|jpe?g|webp|bmp)$/.test(ext) || /^image\//.test(file.type)) { const url = URL.createObjectURL(new Blob([buf], { type: file.type || 'image/png' })); const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('تعذّر فتح الصورة')); i.src = url; });
      const k = Math.min(1, 2600 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url); return { kind: 'image', name, pages: [{ n: 1, canvas: cv, items: [] }] }; }
    if (/^(xlsx|xls|csv)$/.test(ext)) { if (!window.XLSX) await ld('vendor/xlsx.full.min.js'); const wb = XLSX.read(buf, { type: 'array' }); return { kind: 'sheet', name, sheets: wb.SheetNames.map(n => ({ name: n, rows: XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '', raw: false }) })), pages: [] }; }
    throw new Error('نوع الملف غير مدعوم (المتاح: PDF أو صورة أو Excel)');
  };

  // ===== ٢) هندسة الجدول: أعمدة وصفوف من الخطوط البيضاء =====
  // يفترض جدولاً برأس داكن (كحلي) وخلايا ملوّنة تفصلها خطوط بيضاء — يُرجع {hy:[y0,y1], cols:[x…], rows:[[y0,y1]…]} أو null
  I.geom = cv => {
    const W = cv.width, H = cv.height, cx = cv.getContext('2d'), id = cx.getImageData(0, 0, W, H).data, px = (x, y) => (y * W + x) * 4;
    const dark = (x, y) => { const i = px(x, y), r = id[i], g = id[i + 1], b = id[i + 2]; return r < 60 && g < 100 && b < 150 && b > 40 && b > r + 15; }, wh = (x, y) => { const i = px(x, y); return id[i] > 215 && id[i + 1] > 215 && id[i + 2] > 215; };
    let hy0 = -1, hy1 = -1; for (let y = Math.round(H * .08); y < H * .6; y++) { let c = 0, t = 0; for (let x = Math.round(W * .05); x < W * .95; x += 3) { t++; if (dark(x, y)) c++; } if (c / t > .6) { if (hy0 < 0) hy0 = y; hy1 = y; } else if (hy0 >= 0 && y - hy1 > 5) break; }
    if (hy0 < 0 || hy1 - hy0 < 12) return null;
    const x0 = Math.round(W * .03), sx = []; for (let x = x0; x < W * .99; x++) { let c = 0, t = 0; for (let y = hy0 + 3; y < hy1 - 3; y += 2) { t++; if (wh(x, y)) c++; } sx.push(c / t >= .92 ? 1 : 0); }
    const cols = []; let rs = -1; sx.forEach((v, i) => { if (v && rs < 0) rs = i; if (!v && rs >= 0) { cols.push(x0 + Math.round((rs + i - 1) / 2)); rs = -1; } });
    if (cols.length < 3) return null; const dx0 = cols[cols.length - 2] + 8, dx1 = cols[cols.length - 1] - 8, rows = []; let st = -1;
    for (let y = hy1 + 4; y < H * .97; y++) { let c = 0, t = 0; for (let x = dx0; x < dx1; x += 2) { t++; if (wh(x, y)) c++; } const w = t && c / t > .9; if (!w && st < 0) st = y; if (w && st >= 0) { if (y - st > 25) rows.push([st, y]); st = -1; } }
    return { hy: [hy0, hy1], cols, rows };
  };
  // هل الصف مدمج (لا فاصل عمودي مرئي عند x)؟
  I.mergedAt = (cv, x, y0, y1) => { const cx = cv.getContext('2d'); let c = 0, t = 0; const d = cx.getImageData(x - 1, y0 + 6, 3, Math.max(4, y1 - y0 - 12)).data; for (let i = 0; i < d.length; i += 12) { t++; if (d[i] > 215 && d[i + 1] > 215 && d[i + 2] > 215) c++; } return t ? c / t < .5 : false; };

  // يقسّم مكوّنات سطر إلى k مجموعات (كلمات) بأكبر k-1 فجوة أفقية. يُرجع المجموعات من اليمين إلى اليسار
  I.groups = (cell, l, k) => { const cs = cell.comps.filter(c => { const cy = (c.y0 + c.y1) / 2; return cy >= l[0] - 2 && cy <= l[1] + 2 && c.a >= 4 && !((c.x1 - c.x0 + 1) >= 1.6 * (c.y1 - c.y0 + 1) && (c.y1 - c.y0 + 1) <= .28 * (l[1] - l[0] + 1)); }).sort((a, b) => a.x0 - b.x0); if (!cs.length) return []; const cl = [{ x0: cs[0].x0, x1: cs[0].x1, cs: [cs[0]] }];
    for (let i = 1; i < cs.length; i++) { const c = cs[i], t = cl[cl.length - 1]; if (c.x0 <= t.x1 + 1) { t.x1 = Math.max(t.x1, c.x1); t.cs.push(c); } else cl.push({ x0: c.x0, x1: c.x1, cs: [c] }); }
    const gaps = cl.slice(1).map((c, i) => ({ i, g: c.x0 - cl[i].x1 })).sort((a, b) => b.g - a.g).slice(0, Math.max(0, k - 1)).map(x => x.i).sort((a, b) => a - b); const out = []; let st = 0; gaps.concat([cl.length - 1]).forEach(e => { const part = cl.slice(st, e + 1); out.push({ x0: part[0].x0, x1: part[part.length - 1].x1, cs: part.flatMap(p => p.cs) }); st = e + 1; }); return out.reverse(); };

  // ===== ٣) خلية → حبر → مكوّنات → أسطر =====
  I.cell = (cv, x0, y0, x1, y1, thr) => {
    x0 = Math.max(0, Math.round(x0)); y0 = Math.max(0, Math.round(y0)); const w = Math.min(cv.width, Math.round(x1)) - x0, h = Math.min(cv.height, Math.round(y1)) - y0; if (w < 4 || h < 4) return { w: 0, h: 0, comps: [], lines: [], ink: new Uint8Array(0) };
    const d = cv.getContext('2d').getImageData(x0, y0, w, h).data, ink = new Uint8Array(w * h); thr = thr || 105; for (let i = 0; i < w * h; i++) ink[i] = (.299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]) < thr ? 1 : 0;
    const lab = new Int32Array(w * h), comps = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!ink[y * w + x] || lab[y * w + x]) continue; const id2 = comps.length + 1, st = [x, y]; lab[y * w + x] = id2; let a = 0, bx0 = x, bx1 = x, by0 = y, by1 = y;
      while (st.length) { const cy = st.pop(), cx2 = st.pop(); a++; if (cx2 < bx0) bx0 = cx2; if (cx2 > bx1) bx1 = cx2; if (cy < by0) by0 = cy; if (cy > by1) by1 = cy;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = cx2 + dx, ny = cy + dy; if (nx >= 0 && ny >= 0 && nx < w && ny < h && ink[ny * w + nx] && !lab[ny * w + nx]) { lab[ny * w + nx] = id2; st.push(nx, ny); } } }
      comps.push({ x0: bx0, x1: bx1, y0: by0, y1: by1, a, id: id2 }); }
    const prof = new Int32Array(h); comps.forEach(c => { for (let y = c.y0; y <= c.y1; y++) prof[y]++; }); const lines = []; let ls = -1, gap = 0;
    for (let y = 0; y <= h; y++) { const on = y < h && prof[y] > 0; if (on) { if (ls < 0) ls = y; gap = 0; } else if (ls >= 0) { gap++; if (gap > Math.max(5, Math.round(h / 40)) || y === h) { lines.push([ls, y - gap]); ls = -1; gap = 0; } } }
    return { w, h, ink, comps, lines: lines.filter(l => l[1] - l[0] >= 8), x0, y0 };
  };
  // صورة (canvas) لسطر من خلية، حبر أسود على أبيض مع هامش
  I.lineCanvas = (cell, l, pad) => { pad = pad || 8; const c = document.createElement('canvas'); c.width = cell.w + 2 * pad; c.height = l[1] - l[0] + 1 + 2 * pad; const cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height); const id = cx.createImageData(cell.w, l[1] - l[0] + 1);
    for (let y = 0; y < id.height; y++) for (let x = 0; x < cell.w; x++) { const v = cell.ink[(l[0] + y) * cell.w + x] ? 0 : 255, i = (y * cell.w + x) * 4; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } cx.putImageData(id, pad, pad); return c; };

  // ===== ٤) OCR =====
  const W = {}; I.ocr = async (lang, psm) => { const k = lang; if (!W[k]) { if (!window.Tesseract) await ld('vendor/tess/tesseract.min.js'); const b = new URL('vendor/tess/', location.href).href; W[k] = Tesseract.createWorker(lang.split('+'), 1, { workerPath: b + 'worker.min.js', corePath: b, langPath: b + 'lang', gzip: true }).then(async w => { w._psm = null; return w; }); } const w = await W[k]; if (psm && w._psm !== psm) { await w.setParameters({ tessedit_pageseg_mode: String(psm) }); w._psm = psm; } return w; };
  I.read = async (cv, lang, psm) => { const w = await I.ocr(lang || 'ara', psm || 7); const r = (await w.recognize(cv)).data || {}; return { text: (r.text || '').replace(/[‎‏]/g, '').replace(/\s+/g, ' ').trim(), conf: r.confidence || 0, words: (r.words || []).map(x => ({ t: x.text, b: x.bbox, c: x.confidence })).sort((a, b) => b.b.x0 - a.b.x0) }; };
  I.terminate = async () => { for (const k in W) { try { (await W[k]).terminate(); } catch (_) { } delete W[k]; } };

  // ===== ٥) أقرب نص من قاموس (مسافة تحرير) =====
  const norm = s => String(s || '').replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^ء-يa-zA-Z0-9]/g, '');
  const lev = (a, b) => { const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let p = Array.from({ length: n + 1 }, (_, j) => j); for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; };
  I.norm = norm;
  I.nearest = (text, dict) => { const t = norm(text); if (!t) return { v: '', s: 0 }; let best = null, bs = 0; dict.forEach(d => { const n = norm(d), s = 1 - lev(t, n) / Math.max(t.length, n.length, 1); if (s > bs) { bs = s; best = d; } }); return { v: best || '', s: bs }; };

  // ===== ٦) قارئ الأرقام الهندية: أقرب جار على قوالب مدرّبة =====
  const D = I.digits = { tpl: [], loaded: false, N: 12, M: 16 };
  D.bits = (cell, c, lineH) => { const N = D.N, M = D.M, cw = c.x1 - c.x0 + 1, ch = c.y1 - c.y0 + 1, out = []; for (let yy = 0; yy < M; yy++) for (let xx = 0; xx < N; xx++) { const sx0 = c.x0 + Math.floor(xx * cw / N), sx1 = c.x0 + Math.max(Math.floor((xx + 1) * cw / N), Math.floor(xx * cw / N) + 1), sy0 = c.y0 + Math.floor(yy * ch / M), sy1 = c.y0 + Math.max(Math.floor((yy + 1) * ch / M), Math.floor(yy * ch / M) + 1); let a = 0, t = 0; for (let y = sy0; y < sy1; y++) for (let x = sx0; x < sx1; x++) { t++; a += cell.ink[y * cell.w + x]; } out.push(a / t); }
    lineH = lineH || ch; out.push(Math.min(1.5, cw / lineH) * 4, Math.min(1.5, ch / lineH) * 4); return out; };
  D.load = async () => { if (D.loaded) return D.tpl.length; D.loaded = true; try { const r = await fetch('assets/digits-ar.json'); if (r.ok) { const j = await r.json(); D.tpl = (j.t || []).map(([d, hex]) => ({ d, v: D.unpack(hex) })); } } catch (_) { } return D.tpl.length; };
  D.pack = v => v.map(x => Math.max(0, Math.min(15, Math.round(x * 15))).toString(16)).join(''); D.unpack = h => h.split('').map(c => parseInt(c, 16) / 15);
  D.classify = bits => { let b1 = 1e9, d1 = '', b2 = 1e9; const bd = {}; D.tpl.forEach(t => { let s = 0; for (let i = 0; i < bits.length; i++) { const e = bits[i] - (t.v[i] || 0); s += e * e; if (s > b1 * 4 && s > 1e8) break; } if (s < (bd[t.d] ?? 1e9)) bd[t.d] = s; }); const arr = Object.entries(bd).sort((a, b) => a[1] - b[1]); if (!arr.length) return { d: '?', c: 0 }; b1 = arr[0][1]; b2 = arr[1] ? arr[1][1] : b1 * 3; return { d: arr[0][0], c: Math.max(0, Math.min(1, (b2 - b1) / (b2 + 1e-6))), dist: b1 }; };
  // يقرأ رقماً من مكوّنات داخل صندوق كلمة: يُرجع {text, conf, n}
  D.readNumber = (cell, comps, lineH) => { const cs = comps.slice().sort((a, b) => a.x0 - b.x0); if (!cs.length) return { text: '', conf: 0, n: 0 }; let conf = 1, txt = ''; cs.forEach(c => { const r = D.classify(D.bits(cell, c, lineH)); txt += r.d; conf = Math.min(conf, r.c); }); return { text: txt, conf, n: cs.length }; };

  // ===== واجهة الاستيراد العامة: اختيار ملف → المحلّل المسجّل =====
  I.pick = (accept, multiple) => new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept || '.pdf,image/*,.xlsx,.xls,.csv'; i.multiple = !!multiple; i.style.display = 'none'; document.body.appendChild(i); i.onchange = () => { const f = [...i.files]; i.remove(); ok(f); }; i.addEventListener('cancel', () => { i.remove(); ok([]); }); i.click(); });
  I.run = async (key, files, ui) => { const d = reg[key]; if (!d) throw new Error('المحلّل غير مسجّل: ' + key); const prog = (ui && ui.prog) || (() => { }); const out = []; for (const f of files) { prog('قراءة الملف: ' + f.name); const doc = await I.load(f); out.push(...(await d.parse(doc, prog) || [])); } return out; };
})();
