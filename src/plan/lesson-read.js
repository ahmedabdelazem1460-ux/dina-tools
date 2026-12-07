/* منصة دينا — قارئ نص الدرس لمساعد المعلم: Word/PDF/نص/صور (حتى ١٥ صفحة)، داخل المتصفح بلا رفع.
   - يتعرف على لغة الصفحة (عربي/إنجليزي/مختلط) فلا تُقرأ الصفحة الإنجليزية بالقارئ العربي.
   - ينظّف إضاءة الصور (تصوير كتاب أو شاشة) ويحذف السطور المشوّهة منخفضة الثقة.
   A.readLesson(files, {lang:'auto'|'ar'|'en'|'mix', hint:'en'|'', prog}) => {text, lang, ocr, conf, pages} */
(function () {
  const A = window.APP; if (!A) return;
  const AR_RE = /[ء-ي]/g, EN_RE = /[A-Za-z]/g;
  const count = (s, re) => (String(s).match(re) || []).length;
  const textLang = t => { const a = count(t, AR_RE), e = count(t, EN_RE); return !a && !e ? '' : e > a * 4 ? 'en' : a > e * 4 ? 'ar' : 'mix'; };

  // سطر مقبول: أغلبه حروف، وفيه كلمة حقيقية على الأقل
  function goodLine(t) {
    const s = String(t || '').trim(); if (!s) return false;
    const letters = count(s, AR_RE) + count(s, EN_RE), solid = s.replace(/\s/g, '').length;
    if (letters < 2 || letters / solid < 0.55) return false;
    const tok = s.split(/\s+/);
    const words = tok.filter(w => /^[("'«“]*([A-Za-z]{2,}(['’-][A-Za-z]+)?|[ء-ْ]{2,}|[AaI])[)"'»”.,:;!?؟،]*$/.test(w));
    return words.length / tok.length >= 0.45;
  }
  // وصل السطور المكسورة في الفقرة الواحدة
  function paragraphs(lines) {
    const out = [];
    lines.forEach(l => {
      const t = l.replace(/\s+/g, ' ').trim(); if (!t) return;
      const p = out[out.length - 1];
      if (p && p.length > 35 && !/[.!?؟:؛]["”»)]?$/.test(p) && (/^[a-z(,]/.test(t) || (/[ء-ي،]$/.test(p) && /^[ء-ي]/.test(t)))) out[out.length - 1] = p + ' ' + t;
      else if (p && /[A-Za-z]-$/.test(p) && /^[a-z]/.test(t)) out[out.length - 1] = p.slice(0, -1) + t;
      else out.push(t);
    });
    return out;
  }

  async function bitmap(f) {
    if (window.createImageBitmap) { try { return await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch (_) { } }
    return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('تعذّر فتح الصورة (استخدم JPG أو PNG)')); im.src = URL.createObjectURL(f); });
  }
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
  // رمادي + تسوية الإضاءة (قسمة على خلفية مموّهة) — يحسّن تصوير الكتاب والشاشة
  function clean(src) {
    const W = src.width, H = src.height, k = Math.min(2.5, Math.max(0.3, 2200 / Math.max(W, H)));
    const c = canvas(W * k, H * k), g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height);
    const s = canvas(Math.max(8, c.width / 24), Math.max(8, c.height / 24)), sg = s.getContext('2d'); sg.imageSmoothingQuality = 'high'; sg.drawImage(c, 0, 0, s.width, s.height);
    const b = canvas(c.width, c.height), bg = b.getContext('2d', { willReadFrequently: true }); bg.imageSmoothingQuality = 'high'; bg.drawImage(s, 0, 0, b.width, b.height);
    const D = g.getImageData(0, 0, c.width, c.height), d = D.data, B = bg.getImageData(0, 0, c.width, c.height).data;
    let dark = 0; for (let i = 0; i < d.length; i += 400) if (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11 < 90) dark++;
    const inverted = dark / (d.length / 400) > 0.6; // خلفية داكنة: تُعكس
    for (let i = 0; i < d.length; i += 4) {
      let L = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11, M = B[i] * .3 + B[i + 1] * .59 + B[i + 2] * .11;
      if (inverted) { L = 255 - L; M = 255 - M; }
      const v = Math.max(0, Math.min(255, (L / Math.max(60, M) - 0.45) * 464)); d[i] = d[i + 1] = d[i + 2] = v;
    }
    g.putImageData(D, 0, 0); return c;
  }

  const W = {}; let report = () => { };
  async function worker(lang) {
    if (!window.Tesseract) await new Promise((ok, no) => { const x = document.createElement('script'); x.src = 'vendor/tess/tesseract.min.js'; x.onload = ok; x.onerror = () => no(new Error('تعذّر تحميل قارئ الصور')); document.head.appendChild(x); });
    if (!W[lang]) { const b = new URL('vendor/tess/', location.href).href; W[lang] = Tesseract.createWorker(lang.split('+'), 1, { workerPath: b + 'worker.min.js', corePath: b, langPath: b + 'lang', gzip: true, logger: m => { if (m.status === 'recognizing text') report(Math.round((m.progress || 0) * 100)); } }).catch(e => { delete W[lang]; throw e; }); }
    return W[lang];
  }
  async function recognize(c, lang) {
    const d = (await (await worker(lang)).recognize(c)).data || {};
    const lines = (d.lines || []).map(l => ({ t: String(l.text || '').replace(/[‎‏]/g, '').trim(), c: l.confidence || 0 }));
    if (!lines.length) String(d.text || '').split(/\r?\n/).forEach(t => lines.push({ t: t.trim(), c: d.confidence || 0 }));
    const kept = lines.filter(l => l.c >= 45 && goodLine(l.t));
    const n = kept.reduce((a, l) => a + l.t.length, 0);
    const conf = n ? kept.reduce((a, l) => a + l.c * l.t.length, 0) / n : 0;
    return { lines: kept.map(l => l.t), conf, score: n * Math.pow(conf / 100, 3) };
  }
  // التعرف على لغة الصفحة من نسخة مصغّرة بالقارئين
  async function detect(c) {
    const k = Math.min(1, 1300 / Math.max(c.width, c.height)), s = canvas(c.width * k, c.height * k); s.getContext('2d').drawImage(c, 0, 0, s.width, s.height);
    const e = await recognize(s, 'eng'), a = await recognize(s, 'ara');
    if (e.score >= a.score * 1.15) return 'en';
    if (a.score >= e.score * 1.6) return 'ar';
    return 'mix';
  }
  const CODE = { en: 'eng', ar: 'ara', mix: 'ara+eng' };

  A.readLesson = async function (files, o) {
    o = o || {}; const prog = o.prog || (() => { });
    let lang = o.lang && o.lang !== 'auto' ? o.lang : '';
    const parts = []; let ocr = false, confSum = 0, pages = 0, detected = '';
    const ocrPage = async (src, label) => {
      const c = clean(src); report = () => { };
      let l = lang || detected;
      if (!l) { prog(label + 'تحديد لغة الصفحة…'); l = await detect(c); if (l === 'mix' && o.hint === 'en') l = 'en'; detected = l; }
      report = p => prog(`${label}قراءة النص ${p}%`); prog(label + 'قراءة النص…');
      const r = await recognize(c, CODE[l]); ocr = true; confSum += r.conf; pages++;
      parts.push(...paragraphs(r.lines));
    };
    for (const f of [...files].slice(0, 15)) {
      const n = f.name.toLowerCase(), tag = files.length > 1 ? `«${f.name}» — ` : '';
      if ((f.type || '').startsWith('image/') || /\.(png|jpe?g|webp|bmp|gif|heic)$/.test(n)) await ocrPage(await bitmap(f), tag);
      else if (/\.pdf$/.test(n) || f.type === 'application/pdf') {
        if (!A._loadPdf) throw new Error('قارئ PDF غير متاح');
        const lib = await A._loadPdf(), doc = await lib.getDocument({ data: await f.arrayBuffer() }).promise, N = Math.min(doc.numPages, 15);
        let chars = 0; for (let i = 1; i <= N; i++) chars += (await (await doc.getPage(i)).getTextContent()).items.reduce((a, x) => a + x.str.trim().length, 0);
        if (chars / N > 40) parts.push(...paragraphs((await A._fileLines(f)).filter(Boolean)));
        else for (let i = 1; i <= N; i++) { const pg = await doc.getPage(i), vp = pg.getViewport({ scale: 2.2 }), c = canvas(vp.width, vp.height); await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; await ocrPage(c, `${tag}صفحة ${i} من ${N} — `); }
      } else {
        const L = A._fileLines ? await A._fileLines(f) : null; if (!L) throw new Error('صيغة غير مدعومة — استخدم Word أو PDF أو صورة');
        parts.push(...L.map(x => String(x).replace(/^§\s*/, '')).filter(Boolean));
      }
    }
    const text = parts.join('\n').trim();
    if (!text) throw new Error('لم يُستخرج نص واضح — صوّر الصفحة مباشرة بإضاءة جيدة، أو ارفع ملف PDF/Word، أو غيّر «لغة الملف»');
    return { text, lang: textLang(text), ocr, conf: pages ? Math.round(confSum / pages) : 100, pages };
  };
  A._lessonText = { lang: textLang, goodLine, paragraphs };
})();
