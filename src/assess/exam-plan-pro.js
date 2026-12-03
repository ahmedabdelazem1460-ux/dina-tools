/* منصة دينا — جدول الاختبارات النهائية والملاحظون والاستلام والتسليم (يخدم V.lijan في committees-pro.js)
   - جدول الاختبارات: المادة من مواد المدرسة، الصفوف بمنتقٍ متعدد حسب المرحلة، استثناء مواد «التقويم التكويني»
     (تبقى محفوظة في قائمة احتياطية ويمكن إظهارها)، ربط اختيارياً باختبار ورقي (التصحيح الآلي)، طباعة لكل مرحلة أو مجمّعة.
   - الملاحظون: توزيع تلقائي عادل (أقل حِملاً أولاً، تعاقب بلا تكرار اللجنة، يُستبعد معلم المادة ويدخل الاحتياط) مع تعديل يدوي كامل.
   - كشوف: توزيع الملاحظين لكل جلسة، جدول كل ملاحظ، استلام وتسليم أوراق الاختبار.
   كل شيء يُحفظ داخل settings للتوزيع (exam_committees.settings) — بلا ترحيل ولا مساس ببيانات أخرى. */
(function () {
  const A = window.APP; if (!A) return;
  const { S, api, $, $$, esc } = A;
  const AR = A.AR || (n => String(n));
  const uid = () => Math.random().toString(36).slice(2, 9);
  const NK = s => (A.normKey ? A.normKey(s || '') : String(s || '').trim());

  if (!document.getElementById('ex-css')) {
    const s = document.createElement('style'); s.id = 'ex-css'; s.textContent = `
    .ex-fm{border:1px dashed var(--border);border-radius:14px;padding:10px 12px;margin:10px 0;background:#FBFDFF}
    .ex-fm summary{cursor:pointer;font-weight:800;color:var(--navy)}
    .ex-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
    .ex-chip{display:inline-flex;align-items:center;gap:6px;border:1.5px solid var(--border);border-radius:20px;padding:5px 12px;background:#fff;font-size:13px;font-weight:700;cursor:pointer}
    .ex-chip:has(input:checked){background:#E8F4FB;border-color:var(--sky);color:var(--navy)}
    .ex-chip:has(input:focus-visible){outline:3px solid var(--sky);outline-offset:2px}
    .ex-chip.fm:has(input:checked){background:#FFF4DC;border-color:#E0A73A;color:#8A5A12}
    .ex-gp{position:relative;min-width:150px}
    .ex-gp>summary{list-style:none;cursor:pointer;border:1.5px solid var(--border);border-radius:10px;padding:8px 10px;background:#fff;font-size:13px;font-weight:700;min-height:38px;display:flex;align-items:center}
    .ex-gp>summary::-webkit-details-marker{display:none}
    .ex-gp>summary:focus-visible{outline:3px solid var(--sky);outline-offset:2px}
    .ex-gp[open]>summary{border-color:var(--sky)}
    .ex-gp .pop{position:absolute;inset-inline-start:0;top:calc(100% + 4px);z-index:30;background:#fff;border:1px solid var(--border);border-radius:14px;box-shadow:0 12px 32px rgba(8,43,90,.18);padding:10px;min-width:240px;max-height:320px;overflow:auto;overscroll-behavior:contain}
    .ex-gp .pop h5{margin:8px 0 4px;font-size:13px;color:var(--navy)}
    .ex-sess{background:#fff;border:1px solid var(--border);border-radius:16px;padding:12px;margin:10px 0;box-shadow:var(--sh1)}
    .ex-sess h4{margin:0 0 8px;font-size:15px;color:var(--navy);display:flex;gap:8px;flex-wrap:wrap;align-items:center}
    .ex-sess select{min-height:36px;padding:5px 8px;max-width:210px}
    .ex-res{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;font-size:12.5px}
    .ex-res span{background:#FFF4DC;color:#8A5A12;border-radius:20px;padding:3px 10px;font-weight:700}
    .ex-res span.sub{background:#EEF2F8;color:#33507A}
    .ex-warn{color:#B3261E;font-weight:800;font-size:12px}
    .ex-ld{height:8px;border-radius:6px;background:#EEF2F8;overflow:hidden;min-width:90px}.ex-ld i{display:block;height:100%;background:linear-gradient(90deg,#3AB1DB,#005499)}
    @media (max-width:600px){.ex-gp .pop{min-width:min(280px,86vw)}.ex-sess select{max-width:100%;width:100%}}
    @media (prefers-reduced-motion:reduce){.ex-gp *{transition:none!important}}`;
    document.head.appendChild(s);
  }

  // ---------- مساعدات مشتركة ----------
  const sessList = c => { const st = c.ST(); st.sched = st.sched || []; st.sched.forEach(x => { if (!x.id) x.id = uid(); }); return st.sched; };
  const subjOf = id => (S.subjects || []).find(s => s.id === id);
  const isFm = (c, id, gks) => { const st = c.ST(); if ((st.fm || []).includes(id)) return true; return !!(gks && gks.length) && gks.every(k => ((st.fmg || {})[k] || []).includes(id)); };
  const rowSubjName = x => (x.subj_id && (subjOf(x.subj_id) || {}).name) || x.subj || '';
  function gradeList(c) { // الصفوف المشمولة في التوزيع (أو كل الصفوف إن لم تُحدَّد فصول)
    const ids = c.E().row.class_ids || [];
    const cl = (S.classes || []).filter(x => x.active !== false && (!ids.length || ids.includes(x.id))).sort(c.cmpC);
    const out = []; cl.forEach(x => { const k = c.gKey(x); if (!out.some(g => g.k === k)) out.push({ k, name: c.gName(x), stage: c.stageName(x) }); });
    return out;
  }
  const stagesOf = gl => [...new Set(gl.map(g => g.stage))];
  const gradesText = (c, x) => { const gl = gradeList(c); if (!(x.gk && x.gk.length)) return ''; if (x.gk.length === gl.length) return ''; return gl.filter(g => x.gk.includes(g.k)).map(g => g.name).join('، '); };
  const inStage = (x, stage, gl) => !stage || !(x.gk && x.gk.length) || x.gk.some(k => (gl.find(g => g.k === k) || {}).stage === stage);
  const sessClasses = (c, x) => (c.E().row.class_ids || []).filter(id => !(x.gk && x.gk.length) || x.gk.includes(c.gKey(c.clsOf(id))));
  const sessTitle = (c, x) => `${c.dayOf(x.d)} ${c.fmtD(x.d)} — ${rowSubjName(x)}${x.from ? ' (' + x.from + (x.to ? '–' + x.to : '') + ')' : ''}`;
  const secStaff = p => !S.sectionId || (S.memberships || []).some(m => m.staff_id === p.id && m.section_id === S.sectionId), staffList = () => (S.staff || []).filter(p => p.active !== false && secStaff(p)).sort((a, b) => String(a.full_name).localeCompare(String(b.full_name), 'ar'));
  const nameOf = id => ((S.staff || []).find(p => p.id === id) || {}).full_name || '';
  const validSess = c => sessList(c).filter(x => x.d && rowSubjName(x));
  const roomsOfSess = (c, x) => { const E = c.E(), set = new Set(sessClasses(c, x)); const out = []; c.R().forEach((r, i) => { if (E.row.seating.some(s => s.room === i && set.has(s.class_id))) out.push(i); }); return out; };
  const studentsIn = (c, x, ri) => { const set = new Set(sessClasses(c, x)); return c.E().row.seating.filter(s => s.room === ri && set.has(s.class_id)).length; };

  // حصص اليوم من التوقيت المعتمد للقسم (DinaBell.dayPlan) — لأول فصل من الصفوف المختارة
  const periodsOf = (c, x) => { try { const B = window.DinaBell; if (!B || !x.d) return []; const sec = (S.sections || []).find(z => z.id === S.sectionId) || S.section; const cl = sessClasses(c, x)[0]; const pl = B.dayPlan(sec, x.d, [], cl); return (pl.items || []).filter(i => i.k === 'p').map((i, n) => ({ n: n + 1, from: B.hhmm(i.from), to: B.hhmm(i.to) })); } catch (_) { return []; } };
  const perOpts = (c, x) => { const P = periodsOf(c, x); return P.length ? `<select class="in" data-i="@" data-per aria-label="الحصة حسب الجدول المعتمد" style="max-width:150px;margin-top:4px"><option value="">بلا حصة (وقت حر)</option>${P.map(p => `<option value="${p.n}" ${(x.per || '') == p.n ? 'selected' : ''}>الحصة ${AR(p.n)} (${p.from}–${p.to})</option>`).join('')}${P.length > 1 ? `<option value="all" ${x.per === 'all' ? 'selected' : ''}>كل الحصص (${P[0].from}–${P[P.length - 1].to})</option>` : ''}</select>` : ''; };
  const exName = c => (c.ST().exName || '').trim() || 'الاختبارات النهائية';
  const perOn = c => { const st = c.ST(); return st.perOn == null ? sessList(c).some(x => x.per) : !!st.perOn; };

  // إنشاء الجدول تلقائياً: صف لكل مادة ختامية (غير تكوينية في أي من الصفوف المختارة)، يوماً بعد يوم، بتوقيت الحصة الأولى المعتمدة
  function genSched(c, redraw) {
    const st = c.ST(), L = sessList(c), gl = gradeList(c);
    const m = A.modal(`<h3>إنشاء جدول الاختبارات</h3><p class="small muted">تُضاف المواد الختامية فقط (تُستثنى التكوينية) التي ليست في الجدول بعد، يوماً لكل مادة وتُتخطى الجمعة والسبت.</p>
      <div class="grid g2"><div class="field"><label for="gD">أول يوم اختبار</label><input class="in" type="date" id="gD"></div><div class="field"><label for="gP">الحصة</label><select class="in" id="gP"><option value="0" ${perOn(c) ? '' : 'selected'}>بلا ربط بالحصص (اختبار داخل اليوم الدراسي)</option><option value="1" ${perOn(c) ? 'selected' : ''}>الحصة ١</option><option value="2">الحصة ٢</option><option value="all">كل الحصص</option></select></div>
      <div class="field"><label for="gG">الصفوف</label><select class="in" id="gG"><option value="">كل الصفوف</option>${gl.map(g => `<option value="${esc(g.k)}">${esc(g.name)}</option>`).join('')}</select></div></div>
      <div class="row" style="gap:8px;margin-top:10px;justify-content:flex-end"><button class="btn ghost" id="gNo">إلغاء</button><button class="btn" id="gGo">إنشاء</button></div>`);
    $('#gNo').onclick = () => m.close();
    $('#gGo').onclick = () => {
      const d0 = $('#gD').value; if (!d0) return A.toast('اختر أول يوم اختبار', 'warn'); const gk = $('#gG').value, gks = gk ? [gk] : [], per = $('#gP').value;
      const used = new Set(L.filter(x => (x.gk || []).join() === gks.join()).map(x => x.subj_id)), subs = (S.subjects || []).filter(s => !isFm(c, s.id, gks) && !used.has(s.id)).sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar'));
      if (!subs.length) { m.close(); return A.toast('كل المواد الختامية موجودة في الجدول', 'warn'); }
      const d = new Date(d0 + 'T12:00:00'); let n = 0;
      subs.forEach(sb => { while ([5, 6].includes(d.getDay())) d.setDate(d.getDate() + 1); const x = { id: uid(), d: d.toISOString().slice(0, 10), from: '', to: '', subj_id: sb.id, subj: sb.name, gk: gks.slice(), grades: gks.length ? (gl.find(g => g.k === gk) || {}).name : '', note: '', paper: '' };
        if (per !== '0') { st.perOn = true; const P = periodsOf(c, x); const a = per === 'all' ? P[0] : P[+per - 1], z = per === 'all' ? P[P.length - 1] : a; if (a) { x.from = a.from; x.to = z.to; x.per = per; } }
        L.push(x); n++; d.setDate(d.getDate() + 1); });
      c.dirty(); m.close(); redraw(); A.toast(`أُنشئ ${AR(n)} يوماً من المواد الختامية`, 'ok');
    };
  }

  // ---------- جدول الاختبارات ----------
  if (!window.__exGpClose) { window.__exGpClose = 1;
    document.addEventListener('click', e => { document.querySelectorAll('.ex-gp[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.ex-gp[open]').forEach(d => { d.open = false; }); });
    document.addEventListener('scroll', e => { document.querySelectorAll('.ex-gp[open]').forEach(d => { if (d.contains(e.target)) return; if (d.__pos) d.__pos(); else d.open = false; }); }, true);
    window.addEventListener('resize', () => document.querySelectorAll('.ex-gp[open]').forEach(d => d.__pos && d.__pos()));
    window.addEventListener('resize', () => document.querySelectorAll('.ex-gp[open]').forEach(d => { d.open = false; })); }
  function sched(box, c) {
    const st = c.ST(), L = sessList(c), gl = gradeList(c), subs = (S.subjects || []).slice().sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar'));
    st.fm = st.fm || []; let showFm = !!c.E().showFm; let papers = c.E().papers;
    const dis = ''; // الجدول والمواد التكوينية قابلة للتعديل دائماً (اعتماد المقاعد لا يقفلها)
    const loadPapers = async () => { if (papers) return; try { papers = (await api.list('paper_exams', { school_id: S.school.id }, { order: 'created_at', desc: true })).filter(e => !e.section_id || e.section_id === S.sectionId); } catch (_) { papers = []; } c.E().papers = papers; draw(); };
    const subjOpts = x => { const cur = x.subj_id || '', pool = subs.filter(s => showFm || !isFm(c, s.id, x.gk) || s.id === cur);
      return `<option value="">— اختر المادة —</option>${pool.map(s => `<option value="${s.id}" ${s.id === cur ? 'selected' : ''}>${esc(s.name)}${isFm(c, s.id, x.gk) ? ' (تكويني)' : ''}</option>`).join('')}<option value="__o" ${!cur && x.subj ? 'selected' : ''}>مادة أخرى (نص حر)</option>`; };
    const gp = (x, i) => { const n = (x.gk || []).length, txt = !n || n === gl.length ? 'كل الصفوف' : n <= 2 ? gradesText(c, x) : `${AR(n)} صفوف`;
      return `<details class="ex-gp" data-gp="${i}"><summary aria-label="الصفوف المشمولة">${esc(txt)} ▾</summary><div class="pop">
        ${stagesOf(gl).map(sg => `<h5><label class="chk"><input type="checkbox" data-sg="${i}|${esc(sg)}" ${dis}> ${esc(sg)}</label></h5>${gl.filter(g => g.stage === sg).map(g => `<label class="chk small" style="display:flex;margin:3px 0"><input type="checkbox" data-gk="${i}" value="${esc(g.k)}" ${(x.gk || []).includes(g.k) ? 'checked' : ''} ${dis}> ${esc(g.name)}</label>`).join('')}`).join('')}
        <div class="small muted" style="margin-top:6px">دون تحديد = كل الصفوف</div></div></details>`; };
    function draw() {
      const stg = stagesOf(gl), fmN = st.fm.length + Object.values(st.fmg || {}).reduce((a, l) => a + l.length, 0), sc = c.E().fmScope || '', own = sc ? ((st.fmg || {})[sc] || []) : st.fm;
      box.innerHTML = `<div class="card" style="margin-top:0"><div class="row" style="gap:8px;flex-wrap:wrap"><b>جدول</b><input class="in" id="exName" list="exNames" value="${esc(st.exName || '')}" placeholder="الاختبارات النهائية" aria-label="مسمى الاختبار" style="max-width:240px;min-height:38px;font-weight:800"><datalist id="exNames"><option value="الاختبارات النهائية"><option value="اختبارات منتصف الفصل"><option value="اختبارات الفترة الأولى"><option value="اختبارات الفترة الثانية"><option value="الاختبارات القصيرة"><option value="اختبارات التعويض"><option value="الاختبارات التجريبية"></datalist><span class="small muted">يظهر في رابط أولياء الأمور وبطاقات الطلاب والكشوف. مواد التقويم التكويني لا تدخل الجدول.</span><div class="grow"></div><label class="chk small"><input type="checkbox" id="perShow" ${perOn(c) ? 'checked' : ''}> ربط الأوقات بحصص الجدول الدراسي</label><label class="chk small"><input type="checkbox" id="enShow" ${st.enOn ? 'checked' : ''}> مسمى مستقل لكل يوم</label><button class="btn ghost sm" id="hAdd" ${dis}>+ يوم/مادة</button><button class="btn ghost sm" id="hSort" ${dis}>ترتيب بالتاريخ</button></div>
        <details class="ex-fm" ${fmN ? '' : ''}><summary>مواد التقويم التكويني (${AR(fmN)}) — لا تدخل جدول الاختبارات</summary>
          <p class="small muted" style="margin:6px 0 0">علّم المواد التي تُقوَّم تكوينياً فتُخفى من قائمة مواد الاختبار، وتبقى محفوظة هنا لتُظهرها متى احتجت (مثلاً لإدراج مادة استثنائية بعد اعتماد الجدول).</p>
          <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px"><label class="small" for="fmScope"><b>تحديد المواد لـ</b></label><select class="in" id="fmScope" style="max-width:220px;min-height:36px"><option value="">كل الصفوف</option>${gl.map(g => `<option value="${esc(g.k)}" ${sc === g.k ? 'selected' : ''}>${esc(g.name)} فقط</option>`).join('')}</select><span class="small muted">${sc ? 'المواد المعلَّمة هنا تكوينية لهذا الصف فقط (المعلَّمة لكل الصفوف تظهر مقفلة).' : 'المعلَّمة تكوينية في كل الصفوف.'}</span><div class="grow"></div><button class="btn sm" id="gen">⚡ إنشاء الجدول من المواد الختامية</button></div>
          <div class="ex-chips">${subs.map(s => { const g = sc && st.fm.includes(s.id); return `<label class="ex-chip fm"><input type="checkbox" data-fm="${s.id}" ${own.includes(s.id) || g ? 'checked' : ''} ${g ? 'disabled' : ''}> ${esc(s.name)}</label>`; }).join('') || '<span class="small muted">لا توجد مواد مسجلة.</span>'}</div>
          <label class="chk small" style="margin-top:8px"><input type="checkbox" id="fmShow" ${showFm ? 'checked' : ''}> إظهار المواد التكوينية في قائمة المادة</label></details>
        <div class="scroll"><table class="tbl lj-sched"><thead><tr><th>التاريخ</th><th>اليوم</th><th>من</th><th>إلى</th>${st.enOn ? '<th>مسمى الاختبار</th>' : ''}<th>المادة</th><th>الصفوف</th><th>ملاحظة</th><th>اختبار ورقي (تصحيح آلي)</th><th></th></tr></thead><tbody>${L.map((x, i) => `<tr>
          <td><input class="in" type="date" data-i="${i}" data-k="d" value="${esc(x.d || '')}" aria-label="التاريخ" ${dis}></td><td class="small">${esc(c.dayOf(x.d))}</td>
          <td><input class="in" type="time" data-i="${i}" data-k="from" value="${esc(x.from || '')}" aria-label="من" style="width:110px" ${dis}>${perOn(c) ? perOpts(c, x).replace('data-i="@"', 'data-i="' + i + '"') : ''}</td><td><input class="in" type="time" data-i="${i}" data-k="to" value="${esc(x.to || '')}" aria-label="إلى" style="width:110px" ${dis}></td>
          ${st.enOn ? `<td><input class="in" data-i="${i}" data-k="en" list="exNames" value="${esc(x.en || '')}" placeholder="${esc(exName(c))}" aria-label="مسمى الاختبار" style="min-width:140px" ${dis}></td>` : ''}
          <td><select class="in" data-i="${i}" data-sub aria-label="المادة" ${dis}>${subjOpts(x)}</select>${!x.subj_id && x.subj ? `<input class="in" data-i="${i}" data-k="subj" value="${esc(x.subj)}" aria-label="اسم المادة" style="margin-top:4px" ${dis}>` : ''}</td>
          <td>${gp(x, i)}</td>
          <td><input class="in" data-i="${i}" data-k="note" value="${esc(x.note || '')}" aria-label="ملاحظة" ${dis}></td>
          <td><select class="in" data-i="${i}" data-paper aria-label="اختبار ورقي" ${dis} style="max-width:170px" ${papers ? '' : 'data-lazy'}><option value="">— بلا ربط —</option>${(papers || []).map(p => `<option value="${p.id}" ${p.id === x.paper ? 'selected' : ''}>${esc(p.title)}</option>`).join('')}${x.paper && !(papers || []).some(p => p.id === x.paper) ? `<option value="${x.paper}" selected>مرتبط</option>` : ''}</select></td>
          <td class="row" style="gap:4px;flex-wrap:nowrap"><button class="btn ghost sm" data-mk="${i}" aria-label="إنشاء اختبار ورقي لهذا اليوم" title="إنشاء اختبار ورقي بورقة تظليل" ${dis}>📝</button><button class="btn ghost sm" data-dup="${i}" aria-label="تكرار" ${dis}>⧉</button><button class="btn bad sm" data-del="${i}" aria-label="حذف" ${dis}>×</button></td></tr>`).join('') || `<tr><td colspan="10">${A.emptyBox('لا يوجد جدول بعد', 'أضف أيام الاختبار ومواده.')}</td></tr>`}</tbody></table></div>
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:12px;align-items:center"><b class="small">الطباعة:</b>
          <select class="in" id="hSt" aria-label="المرحلة" style="max-width:200px"><option value="">كل المراحل</option>${stg.map(s => `<option>${esc(s)}</option>`).join('')}</select>
          <button class="btn ghost sm" id="hPr">🖨 جدول الاختبارات</button><button class="btn ghost sm" id="hMx">🖨 جدول مجمّع (صفوف × أيام)</button></div></div>`;
      const sync = x => { x.grades = gradesText(c, x); x.subj = rowSubjName(x); };
      const nmI = $('#exName', box); if (nmI) nmI.oninput = () => { st.exName = nmI.value; c.dirty(); };
      const psw = $('#perShow', box); if (psw) psw.onchange = () => { st.perOn = psw.checked; c.dirty(); draw(); };
      const esw = $('#enShow', box); if (esw) esw.onchange = () => { st.enOn = esw.checked; c.dirty(); draw(); };
      // قائمة الصفوف: تُعرض فوق كل شيء بموضع ثابت فلا يقصّها إطار الجدول الصغير
      $$('.ex-gp', box).forEach(d => d.addEventListener('toggle', () => { const p = d.querySelector('.pop'); if (!d.open || !p) return; $$('.ex-gp[open]', box).forEach(o => { if (o !== d) o.open = false; });
        d.__pos = () => { const r = d.querySelector('summary').getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight, w = Math.min(340, vw - 16);
        Object.assign(p.style, { position: 'fixed', width: w + 'px', minWidth: '0', maxHeight: Math.max(200, Math.min(440, vh - 24)) + 'px', insetInlineStart: 'auto', insetInlineEnd: 'auto', zIndex: '2000' });
        const left = Math.min(Math.max(8, r.right - w), vw - w - 8); let top = r.bottom + 4; const h = p.offsetHeight;
        if (top + h > vh - 8) top = r.top - 4 - h >= 8 ? r.top - 4 - h : Math.max(8, vh - 8 - h);
        p.style.left = left + 'px'; p.style.top = top + 'px'; }; d.__pos(); }));
      $$('[data-k]', box).forEach(i => i.onchange = () => { const x = L[+i.dataset.i]; x[i.dataset.k] = i.value; if (i.dataset.k === 'subj') x.subj = i.value; c.dirty(); if (i.dataset.k === 'd') draw(); });
      $$('[data-mk]', box).forEach(b => b.onclick = () => A.run(b, async () => {
        const x = L[+b.dataset.mk]; if (!x.subj_id) throw new Error('اختر المادة أولاً');
        if (x.paper && !(await A.confirmBox('هذا اليوم مرتبط باختبار ورقي. إنشاء اختبار جديد وربطه بدلاً منه؟', 'إنشاء'))) return;
        const ids = sessClasses(c, x); if (!ids.length) throw new Error('لا فصول لهذا اليوم — حدّد الصفوف');
        const n = 20, row = { school_id: S.school.id, section_id: S.sectionId, teacher_id: S.me.id, title: `${rowSubjName(x)} — ${gradesText(c, x) || 'كل الصفوف'}`, subject_id: x.subj_id, kind: 'final', exam_date: x.d || null, n_questions: n, n_options: 4, spec: { lang: 'ar', parts: [{ type: 'mcq', count: n, options: 4 }] }, class_ids: ids, models: [{ name: 'A', answers: Array(n).fill(-1) }], weights: Array(n).fill(1), skills: Array(n).fill(null), teachers: [] };
        const ex = (await api.ins('paper_exams', row))[0]; if (!ex) throw new Error('تعذّر إنشاء الاختبار'); x.paper = ex.id; c.E().papers = null; papers = null; c.dirty(); draw(); A.toast('أُنشئ الاختبار الورقي وربط بهذا اليوم — أكمل مفتاح الإجابة من صفحة «الاختبار الورقي»', 'ok');
      }));
      $$('[data-per]', box).forEach(s => s.onchange = () => { const x = L[+s.dataset.i], P = periodsOf(c, x); if (!s.value) { x.per = ''; c.dirty(); return; } const a = s.value === 'all' ? P[0] : P.find(z => z.n == s.value), z = s.value === 'all' ? P[P.length - 1] : a; if (a) { x.from = a.from; x.to = z.to; x.per = s.value; c.dirty(); draw(); } });
      $$('[data-sub]', box).forEach(s => s.onchange = () => { const x = L[+s.dataset.i]; if (s.value === '__o') { x.subj_id = ''; x.subj = x.subj || ' '; } else { x.subj_id = s.value; x.subj = rowSubjName(x); } c.dirty(); draw(); });
      $$('[data-paper]', box).forEach(s => { s.onchange = () => { L[+s.dataset.i].paper = s.value; c.dirty(); }; s.onfocus = () => { if (!papers) loadPapers(); }; });
      $$('[data-gk]', box).forEach(i => i.onchange = () => { const x = L[+i.dataset.gk]; x.gk = $$(`[data-gk="${i.dataset.gk}"]:checked`, box).map(z => z.value); sync(x); c.dirty(); const sm = i.closest('details').querySelector('summary'); const n = x.gk.length; sm.textContent = (!n || n === gl.length ? 'كل الصفوف' : n <= 2 ? gradesText(c, x) : AR(n) + ' صفوف') + ' ▾'; });
      $$('[data-sg]', box).forEach(i => i.onchange = () => { const [ix, sg] = i.dataset.sg.split('|'); gl.filter(g => g.stage === sg).forEach(g => { const cb = $$(`[data-gk="${ix}"]`, box).find(z => z.value === g.k); if (cb) cb.checked = i.checked; }); const x = L[+ix]; x.gk = $$(`[data-gk="${ix}"]:checked`, box).map(z => z.value); sync(x); c.dirty(); draw(); const d = $(`[data-gp="${ix}"]`, box); if (d) d.open = true; });
      const scE = $('#fmScope', box); if (scE) scE.onchange = () => { c.E().fmScope = scE.value; draw(); const d = $('.ex-fm', box); if (d) d.open = true; };
      const gen = $('#gen', box); if (gen) gen.onclick = () => genSched(c, draw);
      $$('[data-fm]', box).forEach(i => i.onchange = () => { const sc2 = c.E().fmScope || ''; const lst = sc2 ? ((st.fmg = st.fmg || {})[sc2] = (st.fmg[sc2] || []).slice()) : st.fm; const s = new Set(lst); i.checked ? s.add(i.dataset.fm) : s.delete(i.dataset.fm); if (sc2) st.fmg[sc2] = [...s]; else st.fm = [...s]; const bad = L.filter(x => isFm(c, x.subj_id, x.gk)); c.dirty(); draw(); if (bad.length) A.toast(`تنبيه: ${AR(bad.length)} من أيام الجدول مادتها تكوينية — راجعها`, 'err'); const d = $('.ex-fm', box); if (d) d.open = true; });
      const fs = $('#fmShow', box); if (fs) fs.onchange = () => { c.E().showFm = showFm = fs.checked; draw(); const d = $('.ex-fm', box); if (d) d.open = true; };
      $$('[data-dup]', box).forEach(b => b.onclick = () => { const x = Object.assign({}, L[+b.dataset.dup], { id: uid(), paper: '' }); if (x.d) { const d = new Date(x.d + 'T12:00:00'); do d.setDate(d.getDate() + 1); while ([5, 6].includes(d.getDay())); x.d = d.toISOString().slice(0, 10); } x.subj_id = ''; x.subj = ''; L.splice(+b.dataset.dup + 1, 0, x); c.dirty(); draw(); });
      $$('[data-del]', box).forEach(b => b.onclick = async () => { if (!(await A.confirmBox('حذف هذا اليوم من الجدول؟ (توزيع الملاحظين المرتبط به يُحذف أيضاً)', 'حذف', true))) return; const x = L[+b.dataset.del]; const o = st.obs; if (o) { Object.keys(o.assign || {}).forEach(k => { if (k.startsWith(x.id + '|')) delete o.assign[k]; }); if (o.reserve) delete o.reserve[x.id]; } L.splice(+b.dataset.del, 1); c.dirty(); draw(); });
      $('#hAdd', box).onclick = () => { const last = L[L.length - 1] || {}; L.push({ id: uid(), d: '', from: last.from || '07:30', to: last.to || '09:00', subj_id: '', subj: '', gk: (last.gk || []).slice(), grades: last.grades || '', note: '', paper: '' }); c.dirty(); draw(); };
      $('#hSort', box).onclick = () => { L.sort((a, b) => String(a.d).localeCompare(String(b.d)) || String(a.from).localeCompare(String(b.from))); c.dirty(); draw(); };
      $('#hPr', box).onclick = () => A.printDoc(c.E().row.title, 'جدول ' + exName(c) + ($('#hSt', box).value ? ' — ' + $('#hSt', box).value : ''), schedHtml(c, { stage: $('#hSt', box).value }));
      $('#hMx', box).onclick = () => A.printDoc(c.E().row.title, 'جدول ' + exName(c) + ' المجمّع' + ($('#hSt', box).value ? ' — ' + $('#hSt', box).value : ''), matrixHtml(c, { stage: $('#hSt', box).value }), true);
    }
    draw();
  }

  function schedHtml(c, o) {
    o = o || {}; const gl = gradeList(c), s = validSess(c).filter(x => inStage(x, o.stage, gl));
    if (!s.length) return '<p>لم يُدخل جدول الاختبارات بعد.</p>';
    const en = s.some(x => x.en);
    return `<table><tr><th>م</th><th>اليوم</th><th>التاريخ</th>${en ? '<th>الاختبار</th>' : ''}<th>المادة</th><th>الصفوف</th><th>الوقت</th><th>ملاحظة</th></tr>${s.map((x, i) => `<tr><td>${AR(i + 1)}</td><td>${esc(c.dayOf(x.d))}</td><td>${esc(c.fmtD(x.d))}</td>${en ? `<td>${esc(x.en || exName(c))}</td>` : ''}<td><b>${esc(rowSubjName(x))}</b></td><td>${esc(gradesText(c, x) || 'الجميع')}</td><td dir="ltr">${esc([x.from, x.to].filter(Boolean).join(' – '))}</td><td>${esc(x.note || '')}</td></tr>`).join('')}</table>`;
  }
  function matrixHtml(c, o) {
    o = o || {}; const gl = gradeList(c).filter(g => !o.stage || g.stage === o.stage), s = validSess(c).filter(x => inStage(x, o.stage, gradeList(c)));
    if (!s.length) return '<p>لم يُدخل جدول الاختبارات بعد.</p>';
    const days = [...new Set(s.map(x => x.d))].sort();
    return `<table><tr><th>اليوم</th><th>التاريخ</th>${gl.map(g => `<th>${esc(g.name)}</th>`).join('')}</tr>${days.map(d => `<tr><td><b>${esc(c.dayOf(d))}</b></td><td>${esc(c.fmtD(d))}</td>${gl.map(g => { const m = s.filter(x => x.d === d && (!(x.gk && x.gk.length) || x.gk.includes(g.k))); return `<td>${m.map(x => `<b>${esc(rowSubjName(x))}</b>${x.from ? `<div class="small" dir="ltr">${esc(x.from)}${x.to ? '–' + esc(x.to) : ''}</div>` : ''}`).join('<hr style="margin:2px 0">') || '—'}</td>`; }).join('')}</tr>`).join('')}</table>`;
  }

  // ---------- الملاحظون ----------
  const OB = c => { const st = c.ST(); const o = st.obs = st.obs || {}; if (o.per == null) o.per = 2; if (o.res == null) o.res = 2; o.never = o.never || []; o.assign = o.assign || {}; o.reserve = o.reserve || {}; return o; };

  async function teacherMap(c) { // معلمو المادة لكل جلسة + من يدرّس أصلاً
    const E = c.E(); if (!E.slots) { try { E.slots = await api.approvedSlots(S.sectionId); } catch (_) { E.slots = []; } } return E.slots;
  }
  function subjTeachers(c, x, slots) {
    const cls = new Set(sessClasses(c, x)); let sid = x.subj_id;
    if (!sid) { const k = NK(rowSubjName(x)); const m = (S.subjects || []).find(s => NK(s.name) === k); sid = m && m.id; }
    return [...new Set(slots.filter(z => z.teacher_id && sid && z.subject_id === sid && cls.has(z.class_id)).map(z => z.teacher_id))];
  }
  async function autoAssign(c) {
    const o = OB(c), slots = await teacherMap(c), sess = validSess(c).slice().sort((a, b) => String(a.d).localeCompare(String(b.d)) || String(a.from).localeCompare(String(b.from)));
    const teaching = new Set(slots.map(z => z.teacher_id).filter(Boolean));
    const everyone = staffList().filter(p => !o.never.includes(p.id));
    let pool = everyone.filter(p => !teaching.size || teaching.has(p.id)); if (!pool.length) pool = everyone;
    let widened = false;
    const need = validSess(c).reduce((m, x) => Math.max(m, roomsOfSess(c, x).length * (+o.per || 1)), 0);
    if (pool.length < need && everyone.length > pool.length) { pool = everyone; widened = true; }
    const load = {}, lastRoom = {}, lastSess = {}; pool.forEach(p => { load[p.id] = 0; lastSess[p.id] = -1; });
    o.assign = {}; o.reserve = {}; let missing = 0;
    sess.forEach((x, si) => {
      const ex = new Set(subjTeachers(c, x, slots)), used = new Set(), rooms = roomsOfSess(c, x);
      rooms.forEach(ri => { const got = [];
        for (let k = 0; k < (+o.per || 1); k++) {
          const cand = pool.filter(p => !ex.has(p.id) && !used.has(p.id)).sort((a, b) => load[a.id] - load[b.id] || ((lastRoom[a.id] === ri) - (lastRoom[b.id] === ri)) || lastSess[a.id] - lastSess[b.id] || String(a.full_name).localeCompare(String(b.full_name), 'ar'))[0];
          if (!cand) { missing++; break; } got.push(cand.id); used.add(cand.id); load[cand.id]++; lastRoom[cand.id] = ri; lastSess[cand.id] = si; }
        o.assign[`${x.id}|${ri}`] = got; });
      const extra = pool.filter(p => !ex.has(p.id) && !used.has(p.id)).sort((a, b) => load[a.id] - load[b.id] || String(a.full_name).localeCompare(String(b.full_name), 'ar')).slice(0, +o.res || 0).map(p => p.id);
      o.reserve[x.id] = [...ex, ...extra];
    });
    return { sessions: sess.length, missing, widened };
  }
  const loadOf = (c) => { const o = OB(c), L = {}; Object.values(o.assign).forEach(a => (a || []).forEach(id => { if (id) L[id] = (L[id] || 0) + 1; })); return L; };

  async function obs(box, c) {
    const o = OB(c), dis = '', staff = staffList(), slots = await teacherMap(c);
    const draw = () => {
      const sess = validSess(c).slice().sort((a, b) => String(a.d).localeCompare(String(b.d)) || String(a.from).localeCompare(String(b.from))), load = loadOf(c), mx = Math.max(1, ...Object.values(load));
      if (!sess.length) { box.innerHTML = `<div class="card" style="margin-top:0">${A.emptyBox('أدخل جدول الاختبارات أولاً', 'أضف أيام الاختبار ومواده في التبويب «٥ جدول الاختبارات» ثم وزّع الملاحظين هنا.')}</div>`; return; }
      if (!c.E().row.seating.length) { box.innerHTML = `<div class="card" style="margin-top:0">${A.emptyBox('وزّع الطلاب على اللجان أولاً', 'توزيع الملاحظين يعتمد على اللجان وطلابها (التبويب ٣).')}</div>`; return; }
      box.innerHTML = `<div class="card" style="margin-top:0"><div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end"><b>توزيع الملاحظين</b>
        <div class="field"><label for="obP">ملاحظون لكل لجنة</label><select class="in" id="obP" ${dis}>${[1, 2, 3].map(n => `<option value="${n}" ${+o.per === n ? 'selected' : ''}>${AR(n)}</option>`).join('')}</select></div>
        <div class="field"><label for="obR">احتياط إضافي لكل جلسة</label><select class="in" id="obR" ${dis}>${[0, 1, 2, 3, 4, 5].map(n => `<option value="${n}" ${+o.res === n ? 'selected' : ''}>${AR(n)}</option>`).join('')}</select></div>
        <div class="grow"></div><button class="btn sm" id="obGen" ${dis}>⚙ توزيع تلقائي عادل</button><button class="btn ghost sm" id="obClr" ${dis}>مسح التوزيع</button></div>
        <p class="small muted" style="margin:8px 0">يُوزَّع بالتناوب (الأقل حِملاً أولاً) دون تكرار الشخص في اللجنة نفسها في جلستين متتاليتين، ولا يُرشَّح معلم المادة لجلسة مادته بل يدخل الاحتياط. التعديل اليدوي مفتوح بالكامل.</p>
        <details class="ex-fm"><summary>مستبعدون من الملاحظة دائماً (${AR(o.never.length)})</summary><div class="ex-chips">${staff.map(p => `<label class="ex-chip"><input type="checkbox" data-nv="${p.id}" ${o.never.includes(p.id) ? 'checked' : ''} ${dis}> ${esc(p.full_name)}</label>`).join('')}</div></details></div>
        ${sess.map(x => { const rooms = roomsOfSess(c, x), ex = subjTeachers(c, x, slots), res = o.reserve[x.id] || [];
          return `<div class="ex-sess"><h4>${esc(sessTitle(c, x))} <span class="small muted">${esc(gradesText(c, x) || 'كل الصفوف')}</span></h4>
          <div class="scroll"><table class="tbl"><thead><tr><th>اللجنة</th><th>الطلاب</th>${Array.from({ length: +o.per || 1 }, (_, k) => `<th>الملاحظ ${AR(k + 1)}</th>`).join('')}</tr></thead><tbody>${rooms.map(ri => { const a = o.assign[`${x.id}|${ri}`] || []; return `<tr><td><b>${esc(c.R()[ri].name)}</b></td><td>${AR(studentsIn(c, x, ri))}</td>${Array.from({ length: +o.per || 1 }, (_, k) => `<td><select class="in" data-as="${x.id}|${ri}|${k}" aria-label="ملاحظ ${AR(k + 1)} — ${esc(c.R()[ri].name)}" ${dis}><option value="">—</option>${staff.map(p => `<option value="${p.id}" ${a[k] === p.id ? 'selected' : ''}>${esc(p.full_name)}</option>`).join('')}</select>${a[k] && ex.includes(a[k]) ? '<div class="ex-warn">معلم المادة</div>' : ''}${a[k] && a.filter(z => z === a[k]).length > 1 ? '<div class="ex-warn">مكرر</div>' : ''}</td>`).join('')}</tr>`; }).join('') || `<tr><td colspan="${2 + (+o.per || 1)}" class="small muted">لا لجان فيها طلاب هذه الصفوف.</td></tr>`}</tbody></table></div>
          <div class="ex-res"><b>الاحتياط:</b>${res.length ? res.map(id => `<span class="${ex.includes(id) ? 'sub' : ''}">${esc(nameOf(id))}${ex.includes(id) ? ' · معلم المادة' : ''}</span>`).join('') : '<span class="sub">لا أحد</span>'}</div></div>`; }).join('')}
        <div class="card"><b>الأحمال</b><div class="scroll"><table class="tbl" style="margin-top:6px"><thead><tr><th>الاسم</th><th>عدد المرات</th><th>التوزيع</th></tr></thead><tbody>${Object.keys(load).sort((a, b) => load[b] - load[a] || String(nameOf(a)).localeCompare(String(nameOf(b)), 'ar')).map(id => `<tr><td>${esc(nameOf(id))}</td><td>${AR(load[id])}</td><td><div class="ex-ld"><i style="width:${Math.round(load[id] / mx * 100)}%"></i></div></td></tr>`).join('') || '<tr><td colspan="3" class="small muted">لم يوزَّع أحد بعد — اضغط «توزيع تلقائي عادل».</td></tr>'}</tbody></table></div></div>
        <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn ghost sm" data-ob="obsRoster">🖨 كشف الملاحظين لكل جلسة</button><button class="btn ghost sm" data-ob="obsPerson">🖨 جدول كل ملاحظ</button><button class="btn ghost sm" data-ob="handover">🖨 استلام وتسليم الأوراق</button></div>`;
      $('#obP', box).onchange = e => { o.per = +e.target.value; c.dirty(); draw(); };
      $('#obR', box).onchange = e => { o.res = +e.target.value; c.dirty(); };
      $$('[data-nv]', box).forEach(i => i.onchange = () => { const s = new Set(o.never); i.checked ? s.add(i.dataset.nv) : s.delete(i.dataset.nv); o.never = [...s]; c.dirty(); const d = $('.ex-fm', box); const op = d && d.open; draw(); const d2 = $('.ex-fm', box); if (d2 && op) d2.open = true; });
      $('#obGen', box).onclick = ev => A.run(ev.currentTarget, async () => {
        if (Object.keys(o.assign).length && !(await A.confirmBox('سيُستبدل التوزيع الحالي (بما فيه التعديلات اليدوية). المتابعة؟', 'توزيع'))) return;
        const r = await autoAssign(c); c.dirty(); draw(); A.toast(r.missing ? `وُزّع مع نقص في ${AR(r.missing)} خانة (لا يكفي الملاحظون)` : `وُزّع الملاحظون على ${AR(r.sessions)} جلسة بتناوب عادل${r.widened ? ' (استُكمل من بقية الموظفين لقلة المعلمين)' : ''}`, r.missing ? 'err' : 'ok'); });
      $('#obClr', box).onclick = async () => { if (!(await A.confirmBox('مسح توزيع الملاحظين كله؟', 'مسح', true))) return; o.assign = {}; o.reserve = {}; c.dirty(); draw(); };
      $$('[data-as]', box).forEach(s => s.onchange = () => { const [sid, ri, k] = s.dataset.as.split('|'), key = sid + '|' + ri, a = (o.assign[key] || []).slice(); while (a.length < (+o.per || 1)) a.push(''); a[+k] = s.value; o.assign[key] = a; c.dirty(); draw(); });
      $$('[data-ob]', box).forEach(b => b.onclick = () => { const x = html(b.dataset.ob, c, {}); A.printDoc(c.E().row.title, x.sub, x.html, x.land); });
    };
    draw();
  }

  // ---------- تقارير ----------
  const KEYS = ['obsRoster', 'obsPerson', 'handover', 'schedStage', 'schedMatrix'];
  function html(k, c, o) {
    o = o || {}; const E = c.E(), ob = OB(c), sess = validSess(c).slice().sort((a, b) => String(a.d).localeCompare(String(b.d)) || String(a.from).localeCompare(String(b.from))), slots = E.slots || [];
    const pg = (n) => `style="page-break-before:${n ? 'always' : 'auto'}"`;
    const head = x => `<h3>${esc(sessTitle(c, x))} <small>— ${esc(gradesText(c, x) || 'كل الصفوف')}</small></h3>`;
    if (!sess.length) return { sub: 'تقرير', html: '<p>لم يُدخل جدول الاختبارات بعد.</p>' };
    if (k === 'obsRoster') return { sub: 'توزيع الملاحظين على اللجان', html: sess.map((x, n) => { const rooms = roomsOfSess(c, x), res = ob.reserve[x.id] || [], ex = subjTeachers(c, x, slots);
      return `<div ${pg(n)}>${head(x)}<table><tr><th>م</th><th>اللجنة</th><th>الموقع</th><th>الطلاب</th>${Array.from({ length: +ob.per || 1 }, (_, i) => `<th>الملاحظ ${AR(i + 1)}</th><th>التوقيع</th>`).join('')}</tr>${rooms.map((ri, j) => { const a = ob.assign[`${x.id}|${ri}`] || [], r = c.R()[ri]; return `<tr><td>${AR(j + 1)}</td><td><b>${esc(r.name)}</b></td><td class="small">${esc(r.loc || '')}</td><td>${AR(studentsIn(c, x, ri))}</td>${Array.from({ length: +ob.per || 1 }, (_, i) => `<td>${esc(nameOf(a[i]))}</td><td style="width:11%"></td>`).join('')}</tr>`; }).join('')}</table>
      <p style="margin-top:8px"><b>الاحتياط:</b> ${res.map(id => esc(nameOf(id)) + (ex.includes(id) ? ' (معلم المادة)' : '')).join('، ') || '—'}</p></div>`; }).join('') };
    if (k === 'obsPerson') { const by = {}; sess.forEach(x => roomsOfSess(c, x).forEach(ri => (ob.assign[`${x.id}|${ri}`] || []).forEach(id => { if (id) (by[id] = by[id] || []).push({ x, ri }); })));
      return { sub: 'جدول الملاحظة لكل معلم', html: Object.keys(by).sort((a, b) => nameOf(a).localeCompare(nameOf(b), 'ar')).map((id, n) => `<div style="break-inside:avoid;margin-bottom:8mm"><h3>${esc(nameOf(id))} <small>— ${AR(by[id].length)} ${by[id].length > 10 ? 'مرة' : 'مرات'}</small></h3><table><tr><th>اليوم</th><th>التاريخ</th><th>المادة</th><th>الوقت</th><th>اللجنة</th><th>الموقع</th></tr>${by[id].map(({ x, ri }) => `<tr><td>${esc(c.dayOf(x.d))}</td><td>${esc(c.fmtD(x.d))}</td><td>${esc(rowSubjName(x))}</td><td dir="ltr">${esc([x.from, x.to].filter(Boolean).join(' – '))}</td><td><b>${esc(c.R()[ri].name)}</b></td><td class="small">${esc(c.R()[ri].loc || '')}</td></tr>`).join('')}</table></div>`).join('') || '<p>لم يوزَّع الملاحظون بعد.</p>' }; }
    if (k === 'handover') return { sub: 'كشف استلام وتسليم أوراق الاختبار', land: true, html: sess.map((x, n) => { const rooms = roomsOfSess(c, x), pp = (E.papers || []).find(p => p.id === x.paper);
      return `<div ${pg(n)}>${head(x)}${pp ? `<p class="small">الاختبار الورقي المرتبط: <b>${esc(pp.title)}</b></p>` : ''}<table><tr><th rowspan="2">م</th><th rowspan="2">اللجنة</th><th rowspan="2">الملاحظون</th><th rowspan="2">عدد الطلاب</th><th colspan="2">الاستلام من الكنترول</th><th colspan="3">بعد الاختبار</th><th colspan="2">التسليم للكنترول</th></tr><tr><th>أوراق الأسئلة</th><th>أوراق الإجابة</th><th>الحاضرون</th><th>الغائبون</th><th>ملاحظات</th><th>أوراق الإجابة المسلَّمة</th><th>توقيع المستلم / الوقت</th></tr>${rooms.map((ri, j) => { const a = (ob.assign[`${x.id}|${ri}`] || []).map(nameOf).filter(Boolean); return `<tr style="height:15mm"><td>${AR(j + 1)}</td><td><b>${esc(c.R()[ri].name)}</b></td><td>${esc(a.join(' و ')) || ''}</td><td>${AR(studentsIn(c, x, ri))}</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`; }).join('')}
      <tr><th colspan="3">المجموع</th><th>${AR(rooms.reduce((s, ri) => s + studentsIn(c, x, ri), 0))}</th><th></th><th></th><th></th><th></th><th></th><th></th><th></th></tr></table></div>`; }).join('') };
    if (k === 'schedStage') return { sub: 'جدول الاختبارات حسب المرحلة', html: stagesOf(gradeList(c)).map((sg, n) => `<div ${pg(n)}><h3>${esc(sg)}</h3>${schedHtml(c, { stage: sg })}</div>`).join('') };
    if (k === 'schedMatrix') return { sub: 'جدول الاختبارات المجمّع', land: true, html: stagesOf(gradeList(c)).map((sg, n) => `<div ${pg(n)}><h3>${esc(sg)}</h3>${matrixHtml(c, { stage: sg })}</div>`).join('') };
    return { sub: '', html: '' };
  }

  window.DinaExamPlan = { sched, obs, schedHtml, matrixHtml, html, KEYS, REPORTS: [
    ['obsRoster', 'توزيع الملاحظين (لكل جلسة)', 'لكل يوم اختبار: اللجان وملاحظوها بتوقيع، والاحتياط'],
    ['obsPerson', 'جدول كل ملاحظ', 'أيام ولجان كل معلم ليسلَّم له'],
    ['handover', 'استلام وتسليم أوراق الاختبار', 'لكل جلسة: استلام الأوراق من الكنترول وتسليمها بعد الاختبار بالأعداد والتوقيعات'],
    ['schedStage', 'جدول الاختبارات لكل مرحلة', 'صفحة لكل مرحلة (ابتدائي/متوسط/ثانوي)'],
    ['schedMatrix', 'جدول الاختبارات المجمّع', 'الصفوف أعمدة والأيام صفوف لكل مرحلة']] };
})();
