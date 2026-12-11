/* منصة دينا — تمييز الفصول (مشترك: المنصة + call.html + gate.html):
   لون للبنين وآخر للبنات، واختصار ذكي لاسم الفصل (١ب-أ، ٢م، G4…) يختلف بين الفصول المتشابهة، واقتراح تصحيح لاسم فصل مكتوب بخطأ.
   الإعدادات في schools.settings.clsmeta = {class_id: {g:'b'|'g', s:'اختصار'}} — بلا إعداد يُستنتج من اسم الفصل ثم من اسم القسم. */
(function () {
  const W = window;
  const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nk = s => String(s || '').replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim().toLowerCase();
  const GR = ['اول', 'ثاني', 'ثالث', 'رابع', 'خامس', 'سادس', 'سابع', 'ثامن', 'تاسع', 'عاشر'];
  const GRW = ['أول', 'ثاني', 'ثالث', 'رابع', 'خامس', 'سادس', 'سابع', 'ثامن', 'تاسع', 'عاشر'];
  const STG = [['ابتدائي', 'ب'], ['متوسط', 'م'], ['ثانوي', 'ث'], ['روضه', 'ر'], ['تمهيدي', 'ت']];
  const STW = { 'ابتدائي': 'ابتدائي', 'متوسط': 'متوسط', 'ثانوي': 'ثانوي', 'روضه': 'روضة', 'تمهيدي': 'تمهيدي' };
  const LBL = 'أبجدهوزحطيكلمنسعفصقرشت'.split('');
  const isBoy = s => /بنين|طلاب\b|boys?\b/i.test(s || ''), isGirl = s => /بنات|طالبات|girls?\b/i.test(s || '');

  /** جنس الفصل: إعداد صريح ← اسم الفصل ← اسم القسم */
  function gender(c, meta, secName) {
    if (!c) return '';
    const m = (meta || {})[c.id] || {};
    if (m.g === 'b' || m.g === 'g') return m.g;
    const n = (c.name || '') + ' ' + (c.class_label || '');
    if (isGirl(n)) return 'g'; if (isBoy(n)) return 'b';
    const s = secName || '';
    return isGirl(s) ? 'g' : s ? 'b' : '';
  }
  function gradeNo(c) {
    const src = nk((c.grade_word || '') + ' ' + (c.name || ''));
    const m = src.match(/(?:grade|g|year|kg)\s*-?\s*(\d{1,2})/i) || src.match(/^(\d{1,2})\b/); if (m) return +m[1];
    const t = src.split(/[\s\-/]+/);
    if (/ثاني عشر/.test(src)) return 12; if (/حادي عشر/.test(src)) return 11;
    for (const w of t) { const i = GR.indexOf(w.replace(/^ال/, '')); if (i >= 0) return i + 1; }
    return 0;
  }
  function stageOf(c) {
    const src = nk((c.stage || '') + ' ' + (c.name || ''));
    if (/^kg|\bkg/i.test(src)) return 'KG'; if (/grade|year|\bg\d/i.test(src)) return 'G';
    for (const [w, a] of STG) if (src.includes(w.slice(0, 5))) return a;
    if (/ابتدا/.test(src)) return 'ب'; if (/متوس/.test(src)) return 'م'; if (/ثانو/.test(src)) return 'ث';
    return '';
  }
  function labelOf(c) {
    const n = String(c.name || '').replace(/بنين|بنات|طلاب|طالبات/g, ' ');
    const t = n.split(/[\s\-/()]+/).filter(Boolean);
    for (let i = t.length - 1; i >= 0; i--) { const w = t[i]; if (w.length === 1 && (LBL.includes(w) || /[A-Za-z]/.test(w))) return w.toUpperCase(); if (/^\d{1,2}$/.test(w) && i > 0 && gradeNo(c) !== +w) return w; }
    return '';
  }
  /** الاختصار التلقائي (بلا تمييز التكرار) */
  function autoShort(c) {
    const g = gradeNo(c), st = stageOf(c), lb = labelOf(c);
    if (st === 'G' || st === 'KG') return (st === 'KG' ? 'KG' : 'G') + (g || '') + (lb ? '-' + lb : '');
    if (!g && !st) { const w = String(c.name || '').trim().split(/\s+/); return w.slice(0, 2).map(x => x.slice(0, 3)).join(' ') || '—'; }
    return AR(g || '') + st + (lb ? '-' + lb : '');
  }
  /** اختصار الفصل: إعداد صريح ← تلقائي، ويُميَّز المتكرر داخل القائمة بحرف الجنس ثم برقم */
  function short(c, meta, all, secOf) {
    if (!c) return '';
    const m = (meta || {})[c.id] || {}; if (m.s) return String(m.s);
    let s = autoShort(c);
    const L = (all || []).filter(x => x && x.id !== c.id && !((meta || {})[x.id] || {}).s && autoShort(x) === s);
    if (L.length) {
      const gs = gender(c, meta, secOf && secOf(c)), same = L.filter(x => gender(x, meta, secOf && secOf(x)) === gs);
      if (gs && same.length < L.length) s += gs === 'g' ? ' بنات' : ' بنين';
      if (same.length) { const sorted = [c, ...same].sort((a, b) => (a.sort || 0) - (b.sort || 0) || String(a.name).localeCompare(String(b.name), 'ar')); s += ' ' + AR(sorted.indexOf(c) + 1); }
    }
    return s;
  }
  /** شارة الفصل: لون الجنس + الاختصار، والاسم الكامل للقارئ الآلي */
  function chip(c, o) {
    o = o || {};
    if (!c) return esc(o.fallback || '');
    const g = gender(c, o.meta, o.secName), s = short(c, o.meta, o.all, o.secOf);
    const full = (c.name || '') + (g ? ' — ' + (g === 'g' ? 'بنات' : 'بنين') : '');
    return `<span class="ctag ${g === 'g' ? 'ctag-g' : g === 'b' ? 'ctag-b' : ''}" title="${esc(full)}" aria-label="${esc(full)}"><i aria-hidden="true">${g === 'g' ? '♀' : g === 'b' ? '♂' : '•'}</i>${esc(s)}</span>${o.withName ? ` <span class="ctag-n">${esc(c.name || '')}</span>` : ''}`;
  }
  /* ---------- اقتراح تصحيح اسم الفصل ---------- */
  function lev(a, b) {
    if (a === b) return 0; const m = a.length, n = b.length; if (!m || !n) return m || n;
    let p = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) { const q = [i]; for (let j = 1; j <= n; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; }
    return p[n];
  }
  const near = (w, list) => { let best = null, d = 99; for (const x of list) { const k = lev(w, x); if (k < d) { d = k; best = x; } } return d <= (w.length >= 6 ? 2 : 1) ? best : null; };
  /** يعيد اسماً مقترحاً بالتسمية المعتمدة «الصف المرحلة الشعبة [بنين|بنات]» أو null إن كان الاسم سليماً أو غير مفهوم */
  function suggest(name) {
    const raw = String(name || '').trim().replace(/\s+/g, ' '); if (!raw || /[A-Za-z]/.test(raw)) return null;
    const toks = raw.replace(/[-/]/g, ' ').split(' ').filter(Boolean);
    let gr = '', st = '', lb = '', gn = '', extra = [];
    for (const t0 of toks) {
      const t = nk(t0).replace(/^ال(?=..)/, '');
      if (t0.length === 1 && LBL.includes(t0.replace(/[اإآ]/, 'أ'))) { lb = t0.replace(/[اإآ]/, 'أ'); continue; }
      if (t === 'ه' || t === 'هـ') { lb = 'هـ'; continue; }
      const g = near(t, GR); if (g && !gr) { gr = GRW[GR.indexOf(g)]; continue; }
      const s = near(t.replace(/يه$/, 'ي').replace(/ه$/, ''), Object.keys(STW).map(k => k.replace(/ه$/, ''))); if (s && !st) { st = STW[Object.keys(STW).find(k => k.replace(/ه$/, '') === s)]; continue; }
      const b = near(t, ['بنين', 'بنات']); if (b && !gn) { gn = b; continue; }
      extra.push(t0);
    }
    if (!gr || !st || extra.length > 1) return null;
    const out = [gr, st, lb, ...extra, gn].filter(Boolean).join(' ');
    return nk(out) === nk(raw) && out === raw ? null : out;
  }
  const CSS = `.ctag{display:inline-flex;align-items:center;gap:3px;border-radius:999px;padding:1px 9px 1px 8px;font-weight:800;font-size:.86em;line-height:1.7;border:1.5px solid #9DB4CF;background:#F1F5FA;color:#082B5A;white-space:nowrap;vertical-align:middle}
.ctag i{font-style:normal;font-size:.9em;opacity:.85}.ctag-b{background:#E3F0FB;border-color:#5B9BD5;color:#08427A}.ctag-g{background:#FCE7F1;border-color:#D46A9A;color:#8A1C4E}
.ctag-n{font-weight:600}`;
  function css(doc) { doc = doc || document; if (doc.getElementById('ctagcss')) return; const s = doc.createElement('style'); s.id = 'ctagcss'; s.textContent = CSS; (doc.head || doc.documentElement).appendChild(s); }
  W.DinaClsTag = { gender, short, autoShort, chip, suggest, css, gradeNo, stageOf, labelOf };
  try { css(); } catch (_) { }
})();
