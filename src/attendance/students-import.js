/* منصة دينا — استيراد الطلاب من Excel إلى القسم المختار فقط (بلا تداخل بين الأقسام):
   - الفصول تُطابق من فصول القسم المختار أعلى الصفحة وحده؛ الصف المكتوب لفصل في قسم آخر يُترك ويُذكر سببه.
   - الطالب المسجّل برقم هويته في قسم آخر لا يُضاف مرة ثانية.
   - معاينة تفاعلية قبل الاعتماد: جديد / تحديث (بكل تعديل: القديم ← الجديد) / بلا تغيير / متروك / تنبيهات، مع تصفية بالفصل وتقرير Excel.
   - لا يُحذف أي طالب، ولا تُمسح بيانات موجودة بخانة فارغة في الملف. */
(function () {
  const A = window.APP; if (!A) return;
  const { S, api, esc, AR } = A;
  const $$ = (q, r) => [...r.querySelectorAll(q)];
  const digits = v => String(v == null ? '' : v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/\D/g, '');
  const norm = x => (A.normKey ? A.normKey(String(x || '')) : String(x || '')).replace(/\s+/g, ' ').trim();
  const short = x => norm(x).replace(/ ?(ابتدائي|متوسط|ثانوي|بنين|بنات)(?=\s|$)/g, '').replace(/\s+/g, ' ').trim();
  const secName = id => ((S.sections || []).find(x => x.id === id) || {}).name || '';
  const pickVal = (r, keys) => { for (const k of keys) { const v = r[k]; if (v != null && String(v).trim() !== '') return String(v).trim(); } return ''; };
  const K = { name: ['الاسم', 'اسم الطالب', 'الاسم الكامل', 'Name', 'name'], cls: ['الفصل', 'الشعبة', 'Class', 'class'], nid: ['رقم الهوية', 'الهوية', 'السجل المدني', 'رقم الإقامة', 'رقم الهوية الوطنية', 'national_id'], no: ['رقم الطالب', 'الرقم الأكاديمي', 'student_no'], gname: ['اسم ولي الأمر', 'ولي الأمر'], phone: ['جوال ولي الأمر', 'الجوال', 'رقم الجوال'] };
  const FL = { class_id: 'الفصل', national_id: 'رقم الهوية', student_no: 'رقم الطالب', guardian_name: 'ولي الأمر', guardian_phone: 'جوال ولي الأمر' };
  const ST = { new: ['جديد', 'st-approved'], upd: ['تحديث', 'st-submitted'], same: ['بلا تغيير', ''], skip: ['متروك', 'st-returned'] };
  const css = `.si-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin:10px 0}
  .si-k button{border:1.5px solid #DCE7F3;background:#fff;border-radius:14px;padding:8px 10px;font:inherit;text-align:start;cursor:pointer;color:#082B5A}
  .si-k button b{display:block;font-size:22px;line-height:1.2}.si-k button span{font-size:12px;color:#5B7090}
  .si-k button.on{border-color:#005499;background:#EEF6FC;box-shadow:0 0 0 3px rgba(58,177,219,.18)}.si-k button:focus-visible{outline:2px solid #3AB1DB;outline-offset:2px}
  .si-k .si-w b{color:#a85d00}.si-k .si-x b{color:#b42318}.si-k .si-n b{color:#2E8B57}
  .si-to{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 12px;border-radius:14px;background:linear-gradient(90deg,#082B5A,#005499);color:#fff;font-size:14px}
  .si-ch{font-size:12px;line-height:1.7}.si-ch s{color:#9aa7b8}.si-ch i{font-style:normal;color:#005499;font-weight:700}
  .si-bar{display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap;margin:6px 0}`;
  if (!document.getElementById('stimpcss')) { const s = document.createElement('style'); s.id = 'stimpcss'; s.textContent = css; document.head.appendChild(s); }

  // ===== ملف نور PDF (نصي): جدول من مواضع الكلمات ← مطابقة الأعمدة بمراجعة قبل المعاينة =====
  const isPdf = f => /\.pdf$/i.test(f.name || '') || f.type === 'application/pdf';
  const AR_RUN = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/;
  // بعض ملفات PDF تُخرج الحروف العربية بترتيب العرض (معكوسة): نعكس الكلمات العربية فقط ونترك الأرقام كما هي
  const flip = t => String(t).split(/(\s+)/).reverse().map(w => AR_RUN.test(w) ? [...w].reverse().join('').replace(/[0-9٠-٩]+/g, d => [...d].reverse().join('')) : w).join('');
  const looksFlipped = strs => { let a = 0, b = 0; strs.forEach(t => String(t).split(/\s+/).forEach(w => { if (/^ال/.test(w)) a++; if (/لا$/.test(w) && w.length > 3) b++; })); return b > a; };
  const ROLES = [['', 'تجاهل'], ['name', 'اسم الطالب'], ['nid', 'رقم الهوية'], ['no', 'رقم الطالب'], ['cls', 'الفصل'], ['grade', 'الصف'], ['gname', 'ولي الأمر'], ['phone', 'جوال ولي الأمر']];
  const guessRole = h => { const n = norm(h); if (!n) return ''; const has = (...w) => w.some(x => n.includes(norm(x)));
    if (has('ولي')) return has('جوال', 'هاتف', 'رقم') ? 'phone' : 'gname'; if (has('جوال', 'هاتف')) return 'phone';
    if (has('اسم')) return 'name'; if (has('هوية', 'سجل', 'اقامة', 'إقامة')) return 'nid'; if (has('فصل', 'شعبة')) return 'cls'; if (has('صف')) return 'grade'; if (has('رقم الطالب', 'اكاديمي', 'أكاديمي')) return 'no'; return ''; };
  // مطابقة ذكية لاسم الفصل من نور («الأول المتوسط 1») بفصول القسم («أول متوسط أ»): بلا «ال»، والأرقام تُقرأ حروف الشعب
  const SEC_L = ['أ', 'ب', 'ج', 'د', 'ه', 'و', 'ز', 'ح', 'ط', 'ي'];
  const toks = t => norm(String(t || '').replace(/[0-9٠-٩]+/g, d => { const n = +String(d).replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)); return ' ' + (SEC_L[n - 1] || n) + ' '; }).replace(/[:：\-–—/()]/g, ' ')).split(' ').map(w => w.replace(/^ال(?=..)/, '').replace(/ة$/, 'ه')).filter(Boolean);
  const bestClass = (txt, list) => { const T = toks(txt); if (!T.length) return null; let best = null, sc = 0;
    list.forEach(c => { const C = toks(c.name); if (!C.length) return; const hit = C.filter(w => T.includes(w)).length; if (hit === C.length && hit > sc) { sc = hit; best = c; } }); return best; };
  A.stuBestClass = bestClass;
  A.stuPdfTable = async function (file) {
    if (!A.ingest || !A.ingest.load) throw new Error('قارئ الملفات غير متاح في هذه الصفحة');
    const doc = await A.ingest.load(file, 1);
    const pages = doc.pages || []; if (!pages.some(p => p.items.length)) throw new Error('الملف مصوّر (صور بلا نص). صدّر القائمة من نور بصيغة Excel أو PDF نصي ثم أعد المحاولة.');
    let cols = null, head = []; const out = [];
    pages.forEach(pg => {
      const it = pg.items.slice().sort((a, b) => a.y - b.y), lines = [];
      it.forEach(x => { const L = lines[lines.length - 1]; if (L && Math.abs(L.y - x.y) <= 4) { L.items.push(x); L.y = (L.y + x.y) / 2; } else lines.push({ y: x.y, items: [x] }); });
      lines.forEach(L => L.items.sort((a, b) => b.x - a.x));
      const hi = lines.findIndex(L => L.items.some(x => /اسم/.test(x.str) || /اسم/.test(flip(x.str))));
      let ctx = '';
      if (hi >= 0) {
        ctx = lines.slice(0, hi).map(L => L.items.map(x => x.str).join(' ')).join(' ');
        const H = []; lines[hi].items.forEach(x => { const last = H[H.length - 1]; if (last && last.x0 - x.x < 14) { last.str = last.str + ' ' + x.str; last.x0 = x.x; } else H.push({ x: x.x, x0: x.x, str: x.str }); });
        cols = H.map(h => (h.x + h.x0) / 2); head = H.map(h => h.str.trim());
      }
      if (!cols) return;
      lines.slice(hi >= 0 ? hi + 1 : 0).forEach(L => { const cells = cols.map(() => []);
        L.items.forEach(x => { let k = 0, d = Infinity; cols.forEach((c, i) => { const dd = Math.abs(c - x.x); if (dd < d) { d = dd; k = i; } }); cells[k].push(x.str); });
        const vals = cells.map(c => c.join(' ').replace(/\s+/g, ' ').trim()); if (vals.filter(Boolean).length >= 2) out.push({ vals, page: pg.n, ctx }); });
    });
    if (!cols || !out.length) throw new Error('لم أجد في الملف جدولاً فيه عمود «اسم الطالب». تأكد أنه قائمة طلاب من نور.');
    return { head, rows: out, pages: pages.length };
  };
  A.stuPdfTable.flip = flip; A.stuPdfTable.looksFlipped = looksFlipped;
  async function pdfRows(file, here) {
    const T = await A.stuPdfTable(file);
    let rev = looksFlipped(T.rows.slice(0, 40).map(r => r.vals.join(' ')).concat(T.head));
    const tx = t => rev ? flip(t) : t;
    const roles = T.head.map(h => guessRole(tx(h))); let defCls = '';
    const ctxCls = ctx => { const c = tx(ctx); const g = (c.match(/الصف\s*[:：]?\s*(.+?)(?=\s+(?:الفصل|الشعبة)|$)/) || [])[1], f = (c.match(/(?:الفصل|الشعبة)\s*[:：]?\s*(\S+)/) || [])[1]; return [g, f].filter(Boolean).join(' ').trim(); };
    const build = () => T.rows.map((r, i) => { const o = {}; roles.forEach((k, j) => { if (k) o[k] = ((o[k] ? o[k] + ' ' : '') + tx(r.vals[j] || '')).trim(); });
      const raw = [o.grade, o.cls].filter(Boolean).join(' ').trim(), hd = ctxCls(r.ctx), bc = !defCls && (bestClass(raw, here) || bestClass(hd + ' ' + raw, here) || (!raw && bestClass(hd, here)));
      const cls = defCls ? (here.find(c => c.id === defCls) || {}).name : (bc ? bc.name : raw);
      return { r: { 'الاسم': (o.name || '').replace(/\s+/g, ' '), 'الفصل': cls, 'رقم الهوية': o.nid || '', 'رقم الطالب': o.no || '', 'اسم ولي الأمر': o.gname || '', 'جوال ولي الأمر': o.phone || '' }, sheet: defCls || bc ? '' : (hd || ('PDF ص ' + r.page)), line: i + 1 }; })
      .filter(x => x.r['الاسم'] && !/^[\d\s٠-٩]+$/.test(x.r['الاسم']));
    return await new Promise(res => {
      let done = false; const fin = v => { if (done) return; done = true; res(v); };
      const m = A.modal('<div id="pdB"></div>', { cls: 'wide', sticky: true, onClose: () => fin(null) }), B = m.el.querySelector('#pdB');
      const draw = () => { const L = build();
        B.innerHTML = `<h3>استيراد من ملف PDF (نور)</h3>
          <p class="small muted" style="margin:0 0 8px">وجدتُ ${A.cnt(T.rows.length, 'صفاً', 'صفوف')} في ${A.cnt(T.pages, 'صفحة', 'صفحات')}. حدّد معنى كل عمود، ثم تابع إلى المعاينة. لا يُحفظ شيء قبل الاعتماد.</p>
          <div class="si-bar"><label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="pdRev" ${rev ? 'checked' : ''}> عكس اتجاه الحروف (إذا ظهرت الأسماء مقلوبة)</label><span style="flex:1"></span>
            <div class="field" style="margin:0;min-width:240px"><label for="pdC" class="small">الفصل</label><select class="in" id="pdC"><option value="">من الملف (عمود الصف/الفصل أو رأس الصفحة)</option>${here.map(c => `<option value="${c.id}" ${defCls === c.id ? 'selected' : ''}>كل الطلاب إلى: ${esc(c.name)}</option>`).join('')}</select></div></div>
          <div class="scroll" style="max-height:46vh"><table class="tbl"><thead><tr>${T.head.map((h, j) => `<th style="min-width:120px"><div class="small faint">${esc(tx(h))}</div><select class="in" data-rl="${j}" aria-label="معنى العمود ${esc(tx(h))}">${ROLES.map(([k, l]) => `<option value="${k}" ${roles[j] === k ? 'selected' : ''}>${l}</option>`).join('')}</select></th>`).join('')}</tr></thead>
            <tbody>${T.rows.slice(0, 8).map(r => `<tr>${r.vals.map(v => `<td class="small">${esc(tx(v))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
          <p class="small" style="margin:8px 0 0">${roles.includes('name') ? `الطلاب المقروءون: <b>${AR(L.length)}</b>${L[0] ? ` · أولهم: ${esc(L[0].r['الاسم'])}${L[0].r['الفصل'] ? ' — ' + esc(L[0].r['الفصل']) : (L[0].sheet ? ' — ' + esc(L[0].sheet) : '')}` : ''}` : '<span style="color:#b42318">اختر عمود «اسم الطالب» أولاً</span>'}</p>
          <div class="acts"><button class="btn ghost" id="pdNo">إلغاء</button><button class="btn" id="pdGo" ${roles.includes('name') && L.length ? '' : 'disabled'}>متابعة إلى المعاينة</button></div>`;
        B.querySelector('#pdRev').onchange = e => { rev = e.target.checked; draw(); };
        B.querySelector('#pdC').onchange = e => { defCls = e.target.value; draw(); };
        $$('[data-rl]', B).forEach(sel => sel.onchange = () => { roles[+sel.dataset.rl] = sel.value; draw(); });
        B.querySelector('#pdNo').onclick = () => { m.close(); fin(null); };
        B.querySelector('#pdGo').onclick = () => { const rows = build(); fin({ rows, pages: T.pages }); m.close(); };
      };
      draw();
    });
  }

  // o: { STU: كل طلاب المدرسة النشطين، allCls: كل فصول المدرسة، done: بعد الاعتماد }
  A.stuImport = async function (file, o) {
    const sec = S.sectionId, allCls = o.allCls || [], STU = o.STU || [];
    const here = allCls.filter(c => c.section_id === sec && c.active !== false), other = allCls.filter(c => c.section_id !== sec && c.active !== false);
    let rows = [], srcN = '';
    if (isPdf(file)) { const got = await pdfRows(file, here); if (!got) return; rows = got.rows; srcN = A.cnt(got.pages, 'صفحة', 'صفحات'); }
    else { const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      wb.SheetNames.forEach(sn => XLSX.utils.sheet_to_json(wb.Sheets[sn], { defval: '' }).forEach((r, i) => rows.push({ r, sheet: sn, line: i + 2 }))); srcN = A.cnt(wb.SheetNames.length, 'ورقة', 'أوراق'); }
    const match = (list, name, sheet) => { for (const f of [norm, short]) for (const v of [name, sheet]) { if (!String(v || '').trim()) continue; const L = list.filter(c => f(c.name) === f(v)); if (L.length) return L[0]; } return null; };
    const cName = id => (allCls.find(c => c.id === id) || {}).name || '—';
    const seen = new Set(), items = [];
    rows.forEach(({ r, sheet, line }) => {
      const name = pickVal(r, K.name).replace(/\s+/g, ' '); if (!name) return;
      const it = { line, sheet, name, nid: digits(pickVal(r, K.nid)), no: pickVal(r, K.no), gname: pickVal(r, K.gname), phone: pickVal(r, K.phone), clsTxt: pickVal(r, K.cls) || sheet, notes: [], changes: [] };
      items.push(it);
      if (name.length < 5) { it.st = 'skip'; it.why = 'الاسم قصير — اكتبه كاملاً'; return; }
      const c = match(here, pickVal(r, K.cls), sheet);
      if (!c) { const oc = match(other, pickVal(r, K.cls), sheet); it.st = 'skip'; it.why = oc ? `الفصل «${oc.name}» تابع لـ«${secName(oc.section_id)}» — اختر ذلك القسم أعلى الصفحة لاستيراده` : `الفصل «${it.clsTxt || 'غير مكتوب'}» غير موجود في «${secName(sec)}»`; return; }
      it.c = c;
      // الطالب نفسه في قسم آخر (برقم الهوية) — لا يُضاف مرتين
      const elsewhere = it.nid && STU.find(s => s.national_id === it.nid && s.section_id && s.section_id !== sec);
      if (elsewhere) { it.st = 'skip'; it.why = `مسجّل برقم هويته في «${secName(elsewhere.section_id)}» (${elsewhere.full_name} — ${cName(elsewhere.class_id)})`; return; }
      const key = it.nid || norm(name) + '|' + c.id; if (seen.has(key)) { it.st = 'skip'; it.why = 'مكرر في الملف نفسه'; return; } seen.add(key);
      const mine = STU.filter(s => (s.section_id || (allCls.find(x => x.id === s.class_id) || {}).section_id) === sec);
      const ex = (it.nid && mine.find(s => s.national_id === it.nid)) || mine.find(s => norm(s.full_name) === norm(name) && s.class_id === c.id);
      if (ex) {
        it.ex = ex; const want = { class_id: c.id, national_id: it.nid, student_no: it.no, guardian_name: it.gname, guardian_phone: it.phone };
        Object.entries(want).forEach(([f, v]) => { if (!v) return; const old = ex[f] == null ? '' : String(ex[f]); const same = f === 'guardian_phone' || f === 'national_id' ? digits(old) === digits(v) : old.trim() === String(v).trim(); if (!same) it.changes.push([f, old, v]); });
        if (norm(ex.full_name) !== norm(name)) it.notes.push(`الاسم في المنصة: ${ex.full_name}`);
        it.st = it.changes.length ? 'upd' : 'same';
      } else {
        it.st = 'new';
        const twin = STU.find(s => s.section_id && s.section_id !== sec && norm(s.full_name) === norm(name));
        if (twin) it.notes.push(`يوجد اسم مطابق في «${secName(twin.section_id)}» — ${cName(twin.class_id)} (تأكد أنه طالب آخر)`);
        if (!it.nid) it.notes.push('بلا رقم هوية');
      }
    });
    if (!items.length) throw new Error('لم أجد صفوفاً فيها عمود «الاسم» في أي ورقة من الملف');

    let tab = items.some(x => x.st === 'skip') ? 'skip' : 'new', fc = '', applied = false;
    const m = A.modal('<div id="siB"></div>', { cls: 'wide', sticky: true });
    const B = m.el.querySelector('#siB');
    const cnt = k => items.filter(x => k === 'warn' ? x.notes.length && x.st !== 'skip' : k === 'all' ? true : x.st === k).length;
    const chText = it => it.changes.map(([f, a, b]) => `${FL[f]}: ${a ? `<s>${esc(f === 'class_id' ? cName(a) : a)}</s> ← ` : ''}<i>${esc(f === 'class_id' ? cName(b) : b)}</i>`).join('<br>');
    const draw = () => {
      const L = items.filter(x => (tab === 'all' || (tab === 'warn' ? x.notes.length && x.st !== 'skip' : x.st === tab)) && (!fc || (x.c && x.c.id === fc)));
      const byC = new Map(); items.filter(x => x.c).forEach(x => byC.set(x.c.id, (byC.get(x.c.id) || 0) + 1));
      const nNew = cnt('new'), nUpd = cnt('upd');
      B.innerHTML = `<h3>${applied ? 'نتيجة الاستيراد' : 'معاينة الاستيراد'}</h3>
        <div class="si-to">⬇ الاستيراد إلى: <b>${esc(secName(sec))}</b> فقط <span style="opacity:.85">· ${esc(file.name)} · ${srcN} · ${A.cnt(items.length, 'صف', 'صفوف')}</span></div>
        <div class="si-k" role="tablist" aria-label="حالة الصفوف">
          ${[['new', 'جديد', 'si-n'], ['upd', 'تحديث بيانات', ''], ['same', 'بلا تغيير', ''], ['skip', 'متروك (لن يُستورد)', 'si-x'], ['warn', 'تنبيهات', 'si-w'], ['all', 'كل الصفوف', '']].map(([k, l, c]) => `<button type="button" role="tab" aria-selected="${tab === k}" data-t="${k}" class="${c} ${tab === k ? 'on' : ''}"><b>${AR(cnt(k))}</b><span>${l}</span></button>`).join('')}</div>
        <div class="si-bar"><div class="field" style="margin:0;min-width:200px"><label for="siC" class="small">الفصل</label><select class="in" id="siC"><option value="">كل فصول «${esc(secName(sec))}»</option>${[...byC.entries()].map(([id, n]) => `<option value="${id}" ${fc === id ? 'selected' : ''}>${esc(cName(id))} — ${AR(n)}</option>`).join('')}</select></div><span style="flex:1"></span><button class="btn ghost sm" id="siX">${(A.I && A.I.down) || ''} تقرير Excel</button></div>
        <div class="scroll" style="max-height:48vh"><table class="tbl"><thead><tr><th>#</th><th>الطالب</th><th>الفصل</th><th>الحالة</th><th>التفاصيل والملاحظات</th></tr></thead><tbody>
          ${L.slice(0, 600).map(x => `<tr><td class="small faint">${esc(x.sheet)} ${AR(x.line)}</td><td><b>${esc(x.name)}</b>${x.nid ? `<div class="small faint" dir="ltr">${esc(x.nid)}</div>` : ''}</td><td class="small">${esc(x.c ? x.c.name : x.clsTxt)}</td><td><span class="pill ${ST[x.st][1]}">${ST[x.st][0]}</span></td><td class="si-ch">${x.st === 'skip' ? `<span style="color:#b42318">${esc(x.why)}</span>` : chText(x)}${x.notes.length ? `<div style="color:#a85d00">⚠ ${x.notes.map(esc).join(' · ')}</div>` : ''}</td></tr>`).join('') || `<tr><td colspan="5">${A.emptyBox('لا صفوف في هذا الاختيار')}</td></tr>`}</tbody></table>${L.length > 600 ? '<p class="small muted">يُعرض أول ٦٠٠ — نزّل تقرير Excel للكل.</p>' : ''}</div>
        <p class="small muted" style="margin:6px 0 0">لا يُحذف أي طالب، والخانة الفارغة في الملف لا تمسح بيانات موجودة. الأقسام الأخرى لا تتأثر.</p>
        <div class="acts">${applied ? '<button class="btn" id="siOk">إغلاق</button>' : `<button class="btn ghost" id="siNo">إلغاء</button><button class="btn" id="siGo" ${nNew + nUpd ? '' : 'disabled'}>اعتماد: ${A.cnt(nNew, 'جديد', 'جدد')} + ${A.cnt(nUpd, 'تحديث', 'تحديثات')}</button>`}</div>`;
      $$('[data-t]', B).forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); const n = B.querySelector(`[data-t="${tab}"]`); if (n) n.focus(); });
      B.querySelector('#siC').onchange = e => { fc = e.target.value; draw(); };
      B.querySelector('#siX').onclick = () => { const ws = XLSX.utils.json_to_sheet(items.map(x => ({ الورقة: x.sheet, السطر: x.line, الاسم: x.name, الفصل: x.c ? x.c.name : x.clsTxt, القسم: secName(sec), 'رقم الهوية': x.nid, الحالة: ST[x.st][0], السبب: x.why || '', التعديلات: x.changes.map(([f, a, b]) => `${FL[f]}: ${f === 'class_id' ? cName(a) : a} ← ${f === 'class_id' ? cName(b) : b}`).join(' | '), ملاحظات: x.notes.join(' | ') }))); ws['!views'] = [{ RTL: true }]; const w = XLSX.utils.book_new(); w.Workbook = { Views: [{ RTL: true }] }; XLSX.utils.book_append_sheet(w, ws, 'تقرير الاستيراد'); XLSX.writeFile(w, `تقرير استيراد الطلاب - ${secName(sec)}.xlsx`.replace(/[\\/:*?"<>|]/g, '-')); };
      const no = B.querySelector('#siNo'); if (no) no.onclick = m.close;
      const okb = B.querySelector('#siOk'); if (okb) okb.onclick = m.close;
      const go = B.querySelector('#siGo'); if (go) go.onclick = ev => A.run(ev.currentTarget, async () => {
        const add = items.filter(x => x.st === 'new').map(x => ({ school_id: S.school.id, section_id: sec, class_id: x.c.id, full_name: x.name, national_id: x.nid || null, student_no: x.no || null, guardian_name: x.gname || null, guardian_phone: x.phone || null, active: true }));
        for (const x of items.filter(y => y.st === 'upd')) { const p = {}; x.changes.forEach(([f, , b]) => p[f] = f === 'national_id' ? digits(b) : b); if (p.class_id) p.section_id = sec; await api.upd('students', x.ex.id, p); }
        for (let i = 0; i < add.length; i += 400) await api.ins('students', add.slice(i, i + 400));
        applied = true; tab = nUpd && !nNew ? 'upd' : 'new'; draw();
        A.toast(`«${secName(sec)}»: استُورد ${A.cnt(nNew, 'طالب جديد', 'طلاب جدد')} وحُدِّث ${AR(nUpd)}`, 'ok');
        if (o.done) await o.done();
      });
    };
    draw();
  };
})();
