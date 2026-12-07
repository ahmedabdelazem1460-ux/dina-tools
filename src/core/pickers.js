/* منصة دينا — منتقيات الإدخال بدل «سطر لكل بند»
   - A.classBuilder(textarea, {intl, only, existing}) : صفوف وفصول من قوائم واختيارات
   - A.listEditor(textarea, cfg)                      : قائمة بنود (إضافة/اختيار/ترتيب/حذف)
   كلاهما يكتب النتيجة في الـtextarea الأصلي (المخفي) ويطلق input/change، فلا تتغير طريقة الحفظ. */
(function () {
  const A = window.APP; if (!A) return;
  const { esc, LS } = A;
  const AR = n => (A.AR ? A.AR(n) : n);

  const css = `
  .pk{border:1px solid var(--border);border-radius:14px;padding:10px;background:#fff;margin:6px 0;text-align:start}
  .pk-ta{display:none!important}
  .pk-row{display:flex;gap:6px;align-items:center;margin-bottom:6px}
  .pk-row .in{flex:1;min-width:0}
  .pk-n{min-width:22px;text-align:center;color:#5b6b82;font-size:12px}
  .pk-b{border:1px solid var(--border);background:#fff;color:#082B5A;border-radius:10px;min-width:36px;min-height:36px;cursor:pointer;font:inherit}
  .pk-b:disabled{opacity:.35;cursor:default}
  .pk-b:focus-visible,.pk-chip:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}
  .pk-add{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
  .pk-add .in{flex:1 1 150px;min-width:0;width:auto}
  .pk-empty{color:#5b6b82;font-size:13px;margin-bottom:6px}
  .pk-g{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px}
  .pk-g>b{min-width:74px;font-size:13px;color:#082B5A}
  .pk-chip{border:1px solid var(--border);background:#fff;color:#082B5A;border-radius:999px;padding:6px 12px;min-height:36px;cursor:pointer;font:inherit;font-size:13px}
  .pk-chip[aria-pressed="true"]{background:#005499;border-color:#005499;color:#fff}
  .pk-chip.all{border-style:dashed}
  .pk-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:4px 0 8px}
  .pk-opts label{font-size:12px;color:#082B5A;display:block}
  .pk-out{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;max-height:180px;overflow:auto}
  .pk-tag{display:inline-flex;align-items:center;gap:4px;background:#EAF4FB;border:1px solid #B9DCEF;border-radius:999px;padding:2px 4px 2px 4px;padding-inline-start:12px;font-size:13px;color:#082B5A}
  .pk-tag button{border:0;background:transparent;cursor:pointer;min-width:30px;min-height:30px;font-size:16px;color:#082B5A;border-radius:50%}
  .pk-sum{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:10px;font-size:13px;color:#082B5A}
  @media(max-width:520px){.pk-row{flex-wrap:wrap}.pk-row .in{flex:1 1 100%}.pk-g>b{min-width:100%}}`;
  if (!document.getElementById('pkcss')) { const s = document.createElement('style'); s.id = 'pkcss'; s.textContent = css; document.head.appendChild(s); }

  const clean = v => String(v || '').trim().replace(/\s+/g, ' ');
  const split = v => String(v || '').split(/\r?\n/).map(clean).filter(Boolean);

  // يكتب في الحقل الأصلي ويُعلم المنصة (فقط عند تغيّر فعلي)
  function writer(ta) {
    return (list, commit) => {
      const v = list.join('\n');
      if (ta.value !== v) { ta.value = v; ta.dataset.pkDirty = '1'; ta.dispatchEvent(new Event('input', { bubbles: true })); }
      if (commit && ta.dataset.pkDirty) { delete ta.dataset.pkDirty; ta.dispatchEvent(new Event('change', { bubbles: true })); }
    };
  }
  // يوضع المحرر خارج <label> حتى لا يفعّل النقرُ على الفراغ أحدَ أزراره
  function mount(ta) {
    const box = document.createElement('div'); box.className = 'pk';
    const lab = ta.closest('label');
    (lab || ta).after(box);
    ta.classList.add('pk-ta'); ta.dataset.pk = '1';
    return box;
  }

  /* ---------- قائمة البنود ---------- */
  function listEditor(ta, cfg = {}) {
    if (!ta || ta.dataset.pk || ta.disabled || ta.readOnly) return;
    const box = mount(ta), write = writer(ta);
    const cols = cfg.cols || null, sep = cfg.sep || '|';
    const parse = line => { if (!cols) return [line]; const i = line.search(cfg.split || /\|/); if (i < 0) return cfg.single === 1 ? ['', line] : [line, '']; return [line.slice(0, i).trim(), line.slice(i + 1).trim()]; };
    const join = r => { if (!cols) return clean(r[0]); const a = clean(r[0]), b = clean(r[1]); return a && b ? a + (sep === '|' ? ' | ' : sep + ' ') + b : (a || b); };
    let rows = String(ta.value || '').split(/\r?\n/).map(clean).filter(Boolean).map(parse);
    const memKey = cfg.key ? 'pk_' + cfg.key : '';
    const remembered = () => (memKey && LS.get(memKey)) || [];
    const remember = v => { if (!memKey || !v || (cfg.suggest || []).includes(v)) return; LS.set(memKey, [v, ...remembered().filter(x => x !== v)].slice(0, 30)); };
    const what = cfg.item || 'بند';
    const sync = commit => write(rows.map(join).filter(Boolean), commit);
    const options = () => [...new Set([...(cfg.suggest || []), ...remembered()])].filter(s => !rows.some(r => clean(r[0]) === s));

    function draw(focus) {
      const opts = options();
      box.innerHTML = (rows.length ? rows.map((r, i) => `<div class="pk-row"><span class="pk-n">${AR(i + 1)}</span>${(cols || [what]).map((c, j) => `<input class="in" dir="auto" data-pi="${i}" data-pj="${j}" value="${esc(r[j] || '')}" aria-label="${esc(c)} ${i + 1}" placeholder="${esc(c)}">`).join('')}
        <button type="button" class="pk-b" data-up="${i}" aria-label="تحريك لأعلى" ${i ? '' : 'disabled'}>▲</button><button type="button" class="pk-b" data-down="${i}" aria-label="تحريك لأسفل" ${i < rows.length - 1 ? '' : 'disabled'}>▼</button><button type="button" class="pk-b" data-del="${i}" aria-label="حذف">✕</button></div>`).join('') : '<div class="pk-empty">القائمة فارغة.</div>')
        + `<div class="pk-add">${opts.length ? `<select class="in" data-pick aria-label="اختيار ${esc(what)} من القائمة"><option value="">＋ اختر من القائمة…</option>${opts.map(o => `<option>${esc(o)}</option>`).join('')}</select>` : ''}<button type="button" class="btn ghost sm" data-new>＋ ${esc(what)} جديد</button></div>`;
      const q = s => box.querySelectorAll(s);
      q('[data-pi]').forEach(inp => {
        inp.oninput = e => { e.stopPropagation(); rows[+inp.dataset.pi][+inp.dataset.pj] = inp.value; sync(false); };
        inp.onchange = e => { e.stopPropagation(); if (+inp.dataset.pj === 0) remember(clean(inp.value)); sync(true); };
        inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); add(); } };
        // لصق عدة أسطر دفعة واحدة (من Excel أو واتساب)
        inp.onpaste = e => {
          const t = (e.clipboardData || window.clipboardData).getData('text'); if (!/\n/.test(t.trim())) return;
          e.preventDefault();
          const add_ = split(t.replace(/\t/g, cols ? ' | ' : ' ')).map(parse), i = +inp.dataset.pi;
          rows.splice(i, rows[i].some(clean) ? 0 : 1, ...add_); sync(true); draw();
        };
      });
      q('[data-up]').forEach(b => b.onclick = () => { const i = +b.dataset.up; [rows[i - 1], rows[i]] = [rows[i], rows[i - 1]]; sync(true); draw(); });
      q('[data-down]').forEach(b => b.onclick = () => { const i = +b.dataset.down; [rows[i + 1], rows[i]] = [rows[i], rows[i + 1]]; sync(true); draw(); });
      q('[data-del]').forEach(b => b.onclick = () => { rows.splice(+b.dataset.del, 1); sync(true); draw(); });
      const sel = box.querySelector('[data-pick]');
      if (sel) sel.onchange = e => { e.stopPropagation(); if (!sel.value) return; rows = rows.filter(r => r.some(clean)); rows.push(parse(sel.value)); sync(true); draw(); };
      box.querySelector('[data-new]').onclick = add;
      if (focus != null) { const f = box.querySelector(`[data-pi="${focus}"]`); f && f.focus(); }
    }
    function add() { const i = rows.findIndex(r => !r.some(clean)); if (i >= 0) return draw(i); rows.push(cols ? ['', ''] : ['']); draw(rows.length - 1); }
    draw();
  }

  /* ---------- الصفوف والفصول ---------- */
  const W = ['أول', 'ثاني', 'ثالث', 'رابع', 'خامس', 'سادس'];
  const SYS = {
    ar: [{ n: 'الابتدائية', g: W.map(w => [w, w + ' ابتدائي']) }, { n: 'المتوسطة', g: W.slice(0, 3).map(w => [w, w + ' متوسط']) }, { n: 'الثانوية', g: W.slice(0, 3).map(w => [w, w + ' ثانوي']) }],
    intl: [{ n: 'KG', g: [1, 2, 3].map(i => ['KG' + i, 'KG' + i]) }, { n: 'Primary', g: [1, 2, 3, 4, 5, 6].map(i => ['G' + i, 'Grade ' + i]) }, { n: 'Middle', g: [7, 8, 9].map(i => ['G' + i, 'Grade ' + i]) }, { n: 'High', g: [10, 11, 12].map(i => ['G' + i, 'Grade ' + i]) }]
  };
  const LETTERS = { ar: ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح'], en: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'], num: ['1', '2', '3', '4', '5', '6', '7', '8'] };

  function classBuilder(ta, cfg = {}) {
    if (!ta || ta.dataset.pk) return;
    const box = mount(ta), write = writer(ta);
    let sys = cfg.only || (cfg.intl ? 'intl' : 'ar'), count = 0, style = 'en', gender = '';
    const picked = new Set();
    let list = split(ta.value);
    const exists = n => (cfg.existing || []).some(x => clean(x) === n);
    const generated = () => {
      const out = [];
      SYS[sys].forEach(st => st.g.forEach(([, base]) => {
        if (!picked.has(base)) return;
        const L = count ? LETTERS[sys === 'ar' ? 'ar' : style].slice(0, count) : [''];
        L.forEach(l => out.push([base, l, sys === 'ar' ? gender : ''].filter(Boolean).join(' ')));
      }));
      return out;
    };
    const fresh = () => generated().filter(n => !list.includes(n) && !exists(n));
    const sync = () => write(list, true);
    const sel = (id, label, opts, val) => `<label>${label}<select class="in" data-o="${id}">${opts.map(([v, t]) => `<option value="${v}" ${String(v) === String(val) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;

    function draw() {
      const n = fresh().length;
      box.innerHTML = `${cfg.only ? '' : `<div class="pk-g" role="group" aria-label="نظام المسميات"><b>النظام</b>${[['ar', 'التعليم العام'], ['intl', 'العالمي']].map(([k, t]) => `<button type="button" class="pk-chip" data-sys="${k}" aria-pressed="${sys === k}">${t}</button>`).join('')}</div>`}
        ${SYS[sys].map((st, s) => `<div class="pk-g" role="group" aria-label="${st.n}"><b>${st.n}</b>${st.g.map(([short, base]) => `<button type="button" class="pk-chip" data-g="${base}" aria-pressed="${picked.has(base)}">${short}</button>`).join('')}<button type="button" class="pk-chip all" data-all="${s}">الكل</button></div>`).join('')}
        <div class="pk-opts">${sel('count', 'عدد الشعب لكل صف', [[0, 'بدون شعبة'], ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => [i, AR(i)])], count)}
          ${sys === 'intl' ? sel('style', 'ترميز الشعب', [['en', 'A · B · C'], ['num', '1 · 2 · 3'], ['ar', 'أ · ب · ج']], style) : sel('gender', 'بنين / بنات في الاسم', [['', 'بدون'], ['بنين', 'بنين'], ['بنات', 'بنات']], gender)}</div>
        <button type="button" class="btn sm" data-addsel ${n ? '' : 'disabled'}>＋ أضف المختار${n ? ` (${AR(n)})` : ''}</button>
        <div class="pk-add" style="margin-top:8px"><input class="in" dir="auto" data-custom placeholder="اسم آخر (اختياري)" aria-label="اسم فصل آخر"><button type="button" class="btn ghost sm" data-addc>إضافة</button></div>
        <div class="pk-sum" aria-live="polite"><span>${list.length ? `القائمة: <b>${AR(list.length)}</b>` : 'اختر الصفوف ثم اضغط «أضف المختار».'}</span>${list.length ? '<button type="button" class="btn ghost sm" data-clear>مسح الكل</button>' : ''}</div>
        <div class="pk-out">${list.map((x, i) => `<span class="pk-tag"><bdi>${esc(x)}</bdi><button type="button" data-rm="${i}" aria-label="حذف ${esc(x)}">×</button></span>`).join('')}</div>`;
      const q = s => box.querySelectorAll(s), one = s => box.querySelector(s);
      q('[data-sys]').forEach(b => b.onclick = () => { sys = b.dataset.sys; picked.clear(); draw(); });
      q('[data-g]').forEach(b => b.onclick = () => { const k = b.dataset.g; picked.has(k) ? picked.delete(k) : picked.add(k); draw(); one(`[data-g="${k}"]`).focus(); });
      q('[data-all]').forEach(b => b.onclick = () => { const g = SYS[sys][+b.dataset.all].g.map(x => x[1]), on = g.every(x => picked.has(x)); g.forEach(x => on ? picked.delete(x) : picked.add(x)); draw(); });
      q('[data-o]').forEach(s => s.onchange = e => { e.stopPropagation(); if (s.dataset.o === 'count') count = +s.value; else if (s.dataset.o === 'style') style = s.value; else gender = s.value; draw(); });
      one('[data-addsel]').onclick = () => { list.push(...fresh()); picked.clear(); sync(); draw(); };
      const custom = one('[data-custom]');
      const addC = () => { const v = clean(custom.value); if (!v) return; if (list.includes(v) || exists(v)) return A.toast('هذا الاسم موجود', 'err'); list.push(v); sync(); draw(); one('[data-custom]').focus(); };
      one('[data-addc]').onclick = addC;
      custom.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); addC(); } };
      custom.oninput = custom.onchange = e => e.stopPropagation();
      q('[data-rm]').forEach(b => b.onclick = () => { list.splice(+b.dataset.rm, 1); sync(); draw(); });
      const c = one('[data-clear]'); if (c) c.onclick = () => { list = []; sync(); draw(); };
    }
    draw();
  }

  /* ---------- أماكن التطبيق (أضف هنا أي حقل قوائم جديد) ---------- */
  const SIGNS = ['وكيل المدرسة', 'مدير المدرسة', 'وكيل الشؤون التعليمية', 'وكيل شؤون الطلاب', 'الموجه الطلابي', 'المشرف التربوي', 'معلم المادة', 'رائد الفصل'];
  const HDR = ['المملكة العربية السعودية', 'وزارة التعليم', 'الإدارة العامة للتعليم بمحافظة جدة'];
  const sg = { cols: ['المسمى', 'الاسم'], item: 'توقيع', suggest: SIGNS, key: 'signs' };
  const LISTS = [
    ['textarea#gsGates', { item: 'بوابة', suggest: ['البوابة الرئيسية', 'البوابة الشرقية', 'البوابة الغربية', 'البوابة الشمالية', 'البوابة الجنوبية', 'بوابة البنين', 'بوابة البنات'], key: 'gates' }],
    ['textarea#gsQk', { item: 'بطاقة', suggest: ['الأب', 'الأم', 'السائق', 'الأخ', 'الأخت', 'الجد', 'الجدة'], key: 'quick' }],
    ['textarea#gsRels', { item: 'صلة', suggest: ['عم', 'خال', 'أخ', 'أخت', 'جد', 'جدة', 'عمة', 'خالة', 'قريب', 'سائق خاص', 'نقل مدرسي'], key: 'rels' }],
    ['textarea#gsCats', { item: 'نوع', suggest: ['تأخر صباحي', 'الزي المدرسي', 'سلوك', 'بدون بطاقة', 'خروج دون إذن', 'ملاحظة صحية'], key: 'cats' }],
    ['textarea#ssR', { item: 'سبب', suggest: ['موعد طبي', 'ظرف عائلي', 'وعكة صحية', 'مراجعة جهة حكومية', 'سفر'], key: 'reasons' }],
    ['textarea#bdN', { item: 'خبر', key: 'news' }],
    ['textarea#exSg', { item: 'توقيع', suggest: SIGNS, key: 'signs' }],
    ['textarea#dH, textarea#eH', { item: 'سطر ترويسة', suggest: HDR, key: 'hdr' }],
    ['textarea#dSg, textarea#eSg', sg],
    ['textarea#xN', { item: 'ملاحظة', suggest: ['الحضور قبل بدء الاختبار بوقت كافٍ.', 'إحضار الأدوات المطلوبة.', 'يمنع إحضار الهاتف إلى لجنة الاختبار.'], key: 'xnotes' }],
    ['textarea[data-k$="|fields"]', { item: 'حقل', suggest: ['اسم المعلم', 'المادة', 'الصف', 'الفصل', 'الحصة', 'اليوم', 'التاريخ', 'عنوان الدرس'], key: 'fields' }],
    ['textarea[data-k$="|cols"]', { item: 'عمود', suggest: ['م', 'البند', 'متحقق', 'متحقق جزئياً', 'غير متحقق', 'الدرجة', 'ملاحظات', 'التوصية'], key: 'cols' }],
    ['textarea[data-k$="|prefill"], textarea[data-k$="|items"]', { item: 'بند', key: 'items' }],
    ['textarea[data-k$="|roles"]', { item: 'موقّع', suggest: SIGNS, key: 'signs' }],
    ['textarea#bl', { cols: ['اسم المعلم', 'البريد (اختياري)'], sep: '،', split: /[،,;|]/, item: 'معلم' }]
  ];
  const SUBJ = ['القرآن الكريم', 'الدراسات الإسلامية', 'لغتي', 'اللغة العربية', 'الرياضيات', 'العلوم', 'اللغة الإنجليزية', 'الدراسات الاجتماعية', 'المهارات الرقمية', 'التربية الفنية', 'التربية البدنية', 'المهارات الحياتية', 'التفكير الناقد', 'الفيزياء', 'الكيمياء', 'الأحياء', 'English', 'Math', 'Science', 'ICT', 'Social Studies', 'French', 'Art', 'PE'];

  function scan(root) {
    LISTS.forEach(([q, cfg]) => root.querySelectorAll(q).forEach(ta => {
      if (ta.dataset.pk) return;   // مرة واحدة فقط (تعديل الصفحة يعيد استدعاء الفحص)
      listEditor(ta, cfg);
      if (!ta.dataset.pk) return;
      // النص التوضيحي القديم «سطر لكل…» لم يعد صحيحاً
      const lab = ta.closest('label') || (ta.id && root.querySelector(`label[for="${ta.id}"]`));
      if (lab) lab.childNodes.forEach(n => { if (n.nodeType === 3) n.textContent = n.textContent.replace(/\s*\(سطر لكل [^)]*\)/, ''); });
    }));
    root.querySelectorAll('textarea#iwC:not([data-pk])').forEach(ta => {
      classBuilder(ta, { intl: true });
      const lab = root.querySelector('label[for="iwC"]'); if (lab) lab.textContent = 'الفصول (يمكن تركها وإضافتها لاحقاً)';
    });
    root.querySelectorAll('input#ns:not([list])').forEach(inp => {
      const have = new Set(((A.S && A.S.subjects) || []).map(s => s.name));
      const dl = document.createElement('datalist'); dl.id = 'pkSubj'; dl.innerHTML = SUBJ.filter(s => !have.has(s)).map(s => `<option value="${esc(s)}">`).join('');
      inp.setAttribute('list', 'pkSubj'); inp.after(dl); inp.placeholder = 'اختر أو اكتب اسم المادة';
    });
  }
  let queued = false;
  const later = () => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; scan(document.body); }); };
  const start = () => { new MutationObserver(later).observe(document.body, { childList: true, subtree: true }); later(); };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);

  A.listEditor = listEditor; A.classBuilder = classBuilder;
})();
