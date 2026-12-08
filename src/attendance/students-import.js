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

  // o: { STU: كل طلاب المدرسة النشطين، allCls: كل فصول المدرسة، done: بعد الاعتماد }
  A.stuImport = async function (file, o) {
    const sec = S.sectionId, allCls = o.allCls || [], STU = o.STU || [];
    const here = allCls.filter(c => c.section_id === sec && c.active !== false), other = allCls.filter(c => c.section_id !== sec && c.active !== false);
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
    const rows = []; wb.SheetNames.forEach(sn => XLSX.utils.sheet_to_json(wb.Sheets[sn], { defval: '' }).forEach((r, i) => rows.push({ r, sheet: sn, line: i + 2 })));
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
        <div class="si-to">⬇ الاستيراد إلى: <b>${esc(secName(sec))}</b> فقط <span style="opacity:.85">· ${esc(file.name)} · ${A.cnt(wb.SheetNames.length, 'ورقة', 'أوراق')} · ${A.cnt(items.length, 'صف', 'صفوف')}</span></div>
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
