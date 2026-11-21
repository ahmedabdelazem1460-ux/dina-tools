/* ملف الطالب الشامل (٣٦٠) — A.student360(id) وصفحة V.s360
   يجمع في مكان واحد كل ما يخص الطالب من جداول المنصة (قراءة فقط، وفي حدود صلاحيات القاعدة RLS):
   البيانات وولي الأمر، الحضور اليومي وبالحصة، الاختبارات الورقية والإلكترونية ودرجات نور، السلوك والإحالات والحالات الإرشادية،
   أعذار ولي الأمر وتقاريره والاستئذان، المقاييس (البوصلة) وملف الموهبة — مع خط زمني موحّد ومؤشر «يحتاج متابعة» وطباعة.
   يظهر لغير المالك بتفعيله فقط (tfeat 's360'). لا يكتب أي بيانات. */
(function () {
  const A = window.APP, V = window.VIEWS;
  if (!A || !V) return;
  const { S, $, $$, esc, AR, api } = A;
  const own = () => !!(S.me && S.me.is_owner);
  const mod = k => !!(A.hasModule && A.hasModule(k));
  const teaches = () => (S.entries || []).some(e => e.teacher_id === (S.me || {}).id);
  const adminLike = () => own() || mod('attendance') || mod('counselor') || mod('supervision') || (A.anyPerm && A.anyPerm('review', 'users'));
  A.s360OK = () => !!(S.me && (own() || (A.tfeat && A.tfeat('s360') && (adminLike() || teaches()))));

  // بند القائمة (داخل «شؤون الطلاب»)
  A.I.s360 = A.I.s360 || '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/><path d="M19 4a9 9 0 0 1 0 8M5 4a9 9 0 0 0 0 8"/></svg>';
  if (A.NAV && !A.NAV.some(n => n[0] === 's360')) { const i = A.NAV.findIndex(n => n[0] === 'stucodes'); A.NAV.splice(i < 0 ? A.NAV.length : i, 0, ['s360', 'ملف الطالب الشامل', () => A.s360OK()]); }

  // ---------- أدوات ----------
  const N = v => +v || 0;
  const pct = (a, b) => b ? Math.round(a / b * 100) : null;
  const today = () => new Date().toISOString().slice(0, 10);
  const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
  const dt = d => d ? (A.arDate ? A.arDate(String(d).slice(0, 10)) : String(d).slice(0, 10)) : '—';
  const nm = id => { const p = (S.staff || []).find(x => x.id === id); return p ? p.full_name : ''; };
  const cName = id => ((A.cls && A.cls(id)) || (S.allClasses || []).find(c => c.id === id) || (S.classes || []).find(c => c.id === id) || {}).name || '';
  const subj = id => (id && A.subjName ? A.subjName(id) : '') || '';
  const ATT = { present: ['حاضر', 'ok'], absent: ['غائب', 'bad'], late: ['متأخر', 'warn'], excused: ['غياب بعذر', 'info'], left: ['استئذان', 'info'], early: ['خروج مبكر', 'info'] };
  const attL = s => (ATT[s] || [s || '—'])[0];
  const safe = p => p.catch(() => []);
  const initials = n => (String(n || '؟').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join(' ') || '؟');

  // ---------- تحميل كل البيانات لطالب واحد ----------
  async function load(sid) {
    let s = null;
    try { s = (await api.list('students', { id: sid }))[0] || null; } catch (_) { }
    if (!s) throw new Error('تعذّر العثور على الطالب أو لا تملك صلاحية عرضه');
    const q = (t, eq, o) => safe(api.list(t, eq, o));
    const [att, patt, bh, cases, paper, noor, exc, reps, pick, scales, gifted, attempts] = await Promise.all([
      q('attendance', { student_id: sid }, { order: 'day', desc: true }),
      q('period_attendance', { student_id: sid }, { order: 'day', desc: true }),
      q('behaviors', { student_id: sid }, { order: 'day', desc: true }),
      q('counsel_cases', { student_id: sid }),
      q('paper_results', { student_id: sid }),
      q('noor_scores', { student_id: sid }),
      q('parent_excuses', { student_id: sid }, { select: 'id,day_from,day_to,kind,note,status,reply,created_at,file_name' }),
      q('parent_reports', { student_id: sid }, { select: 'id,kind,title,status,created_at,approved_at,seen_at' }),
      q('pickup_calls', { student_id: sid }, { select: 'id,day,reason,status,person,created_at,done_at' }),
      q('scale_resp', { student_id: sid }, { select: 'id,run_id,scores,created_at' }),
      q('gifted_files', { student_id: sid }, { select: 'id,gate,level,source,updated_at' }),
      s.class_id ? q('quiz_attempts', { class_id: s.class_id }, { select: 'id,quiz_id,student_name,student_no,score,max_score,pending_manual,attempt_no,submitted_at' }) : Promise.resolve([])
    ]);
    // محاولات الاختبار الإلكتروني: بلا معرّف طالب ← المطابقة برقم الطالب أو الاسم في فصله
    const key = A.normKey || (x => String(x || '').trim());
    const mine = attempts.filter(a => (s.student_no && a.student_no && String(a.student_no) === String(s.student_no)) || (a.student_name && key(a.student_name) === key(s.full_name)));
    const [quizzes, exams, runs] = await Promise.all([
      mine.length ? q('quizzes', { id: [...new Set(mine.map(a => a.quiz_id))] }, { select: 'id,title,kind,subject_id' }) : [],
      paper.length ? q('paper_exams', { id: [...new Set(paper.map(r => r.exam_id))] }, { select: 'id,title,subject_id,exam_date,kind' }) : [],
      scales.length ? q('scale_runs', { id: [...new Set(scales.map(r => r.run_id))] }, { select: 'id,title,scale_key,created_at' }) : []
    ]);
    return { s, att, patt, bh, cases, paper, exams, noor, exc, reps, pick, scales, runs, gifted, quiz: mine, quizzes };
  }

  // ---------- الحساب ----------
  function calc(D, from) {
    const inR = d => !from || String(d || '').slice(0, 10) >= from;
    const att = D.att.filter(a => inR(a.day)), patt = D.patt.filter(a => inR(a.day)), bh = D.bh.filter(b => inR(b.day));
    const days = att.length, abs = att.filter(a => a.status === 'absent').length, exc = att.filter(a => a.status === 'excused').length, late = att.filter(a => a.status === 'late').length;
    const pabs = patt.filter(a => a.status === 'absent').length;
    const pos = bh.filter(b => b.kind === 'positive'), neg = bh.filter(b => b.kind !== 'positive');
    const pts = bh.reduce((t, b) => t + N(b.points), 0);
    const scores = [
      ...D.paper.filter(r => !r.absent && N(r.max_score)).map(r => ({ p: N(r.score) / N(r.max_score) * 100, d: (D.exams.find(e => e.id === r.exam_id) || {}).exam_date || r.updated_at })),
      ...D.quiz.filter(r => N(r.max_score) && !r.pending_manual).map(r => ({ p: N(r.score) / N(r.max_score) * 100, d: r.submitted_at }))
    ].filter(x => inR(x.d));
    const avg = scores.length ? Math.round(scores.reduce((t, x) => t + x.p, 0) / scores.length) : null;
    const open = D.cases.filter(c => c.status !== 'closed').length, refs = bh.filter(b => b.referred).length;
    const rate = days ? pct(days - abs, days) : null;
    // مؤشر المتابعة (قواعد بسيطة وواضحة — تُعرض أسبابها)
    const flags = [];
    const abs30 = D.att.filter(a => a.status === 'absent' && String(a.day) >= daysAgo(30)).length;
    if (abs30 >= 3) flags.push(`${AR(abs30)} أيام غياب بلا عذر خلال ٣٠ يوماً`);
    const neg30 = D.bh.filter(b => b.kind !== 'positive' && String(b.day) >= daysAgo(30)).length;
    if (neg30 >= 3) flags.push(`${AR(neg30)} ملاحظات سلوكية خلال ٣٠ يوماً`);
    if (avg != null && avg < 60) flags.push(`متوسط التقييمات ${AR(avg)}٪`);
    if (open) flags.push(`${AR(open)} حالة إرشادية مفتوحة`);
    return { days, abs, exc, late, pabs, pos, neg, pts, avg, nScores: scores.length, open, refs, rate, flags };
  }

  // الخط الزمني الموحّد
  function timeline(D, from) {
    const inR = d => !from || String(d || '').slice(0, 10) >= from, E = [];
    D.att.filter(a => a.status && a.status !== 'present' && inR(a.day)).forEach(a => E.push({ d: a.day, k: a.status === 'absent' ? 'bad' : 'warn', t: attL(a.status) + ' (اليوم الدراسي)', x: [a.minutes ? AR(a.minutes) + ' دقيقة' : '', a.note].filter(Boolean).join(' · ') }));
    D.patt.filter(a => a.status && a.status !== 'present' && inR(a.day)).forEach(a => E.push({ d: a.day, k: a.status === 'absent' ? 'bad' : 'warn', t: `${attL(a.status)} — الحصة ${AR(a.period)}`, x: [subj(a.subject_id), nm(a.teacher_id)].filter(Boolean).join(' · ') }));
    D.bh.filter(b => inR(b.day)).forEach(b => E.push({ d: b.day, k: b.kind === 'positive' ? 'ok' : 'bad', t: (b.kind === 'positive' ? 'سلوك إيجابي: ' : 'ملاحظة سلوكية: ') + (b.category || ''), x: [b.note, nm(b.by_staff), b.referred ? 'مُحال' : ''].filter(Boolean).join(' · ') }));
    D.paper.forEach(r => { const e = D.exams.find(x => x.id === r.exam_id) || {}; if (!inR(e.exam_date || r.updated_at)) return; E.push({ d: e.exam_date || r.updated_at, k: 'info', t: 'اختبار ورقي: ' + (e.title || ''), x: r.absent ? 'غائب' : `${AR(N(r.score))} من ${AR(N(r.max_score))}` }); });
    D.quiz.forEach(r => { if (!inR(r.submitted_at)) return; const z = D.quizzes.find(x => x.id === r.quiz_id) || {}; E.push({ d: r.submitted_at, k: 'info', t: (z.kind === 'homework' ? 'واجب إلكتروني: ' : 'اختبار إلكتروني: ') + (z.title || ''), x: r.pending_manual ? 'بانتظار التصحيح' : `${AR(N(r.score))} من ${AR(N(r.max_score))}` }); });
    D.cases.forEach(c => { if (inR(c.opened_at)) E.push({ d: c.opened_at, k: 'warn', t: 'فُتحت حالة إرشادية: ' + (c.title || ''), x: c.status === 'closed' ? 'مغلقة' : 'مفتوحة' }); });
    D.exc.forEach(e => { if (inR(e.created_at)) E.push({ d: e.created_at, k: 'info', t: 'عذر من ولي الأمر', x: [e.kind, e.status === 'approved' ? 'مقبول' : e.status === 'rejected' ? 'مرفوض' : 'قيد المراجعة'].filter(Boolean).join(' · ') }); });
    D.pick.forEach(p => { if (inR(p.day)) E.push({ d: p.day, k: 'info', t: 'استئذان: ' + (p.reason || ''), x: p.person || '' }); });
    D.reps.forEach(r => { if (inR(r.created_at)) E.push({ d: r.created_at, k: 'info', t: 'تقرير لولي الأمر: ' + (r.title || ''), x: r.seen_at ? 'اطّلع عليه' : '' }); });
    return E.sort((a, b) => String(b.d).localeCompare(String(a.d)));
  }

  // ---------- الأنماط ----------
  if (!document.getElementById('s3css')) { const st = document.createElement('style'); st.id = 's3css'; st.textContent = `
.s3{--s3a:#F2C66D;--s3b:#C98A12}
.s3-hd{display:flex;gap:16px;align-items:center;flex-wrap:wrap;padding:18px;border-radius:20px;color:#fff;background:radial-gradient(600px 220px at 0 0,rgba(58,177,219,.45),transparent 60%),linear-gradient(135deg,#0A3A75,#082B5A);margin-bottom:14px}
.s3-av{width:64px;height:64px;border-radius:20px;display:grid;place-items:center;font-size:22px;font-weight:900;background:linear-gradient(145deg,var(--s3a),var(--s3b));box-shadow:0 10px 20px -10px rgba(0,0,0,.6);flex:none}
.s3-hd h2{margin:0;color:#fff;font-size:22px}.s3-hd p{margin:4px 0 0;color:#D6E6F5;font-size:13.5px}
.s3-hd .grow{flex:1;min-width:200px}
.s3-acts{display:flex;flex-wrap:wrap;gap:6px}.s3-acts .btn{background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.28);color:#fff;box-shadow:none}
.s3-acts .btn:hover{background:rgba(255,255,255,.24)}
.s3-flag{display:flex;gap:10px;align-items:flex-start;padding:12px 14px;border-radius:14px;margin-bottom:14px;background:#FFF5E6;border:1px solid #F2C66D;color:#7A4A00}
.s3-flag.ok{background:#EEF8F1;border-color:#9FD6B2;color:#1F6B3F}
.s3-flag ul{margin:4px 0 0;padding-inline-start:18px}
.s3-k{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;margin-bottom:14px}
.s3-k button{all:unset;cursor:pointer;display:block;padding:12px 14px;border-radius:16px;background:var(--card,#fff);border:1px solid var(--border);transition:transform .2s,box-shadow .2s}
.s3-k button:hover{transform:translateY(-2px);box-shadow:0 12px 22px -16px rgba(8,43,90,.6)}
.s3-k button:focus-visible{outline:3px solid var(--sky);outline-offset:2px}
.s3-k small{display:block;color:var(--muted);font-weight:700;font-size:12.5px}.s3-k b{display:block;font-size:24px;color:var(--navy);margin-top:2px}.s3-k span{font-size:12px;color:var(--muted)}
.s3-k .bad b{color:#C4321F}.s3-k .good b{color:#2E8B57}
.s3-tabs{display:flex;gap:6px;flex-wrap:wrap;border-bottom:1px solid var(--border);margin-bottom:12px}
.s3-tabs button{border:0;background:none;font:inherit;font-weight:800;color:var(--muted);padding:10px 12px;border-bottom:3px solid transparent;cursor:pointer}
.s3-tabs button[aria-selected=true]{color:var(--navy);border-color:var(--s3b)}
.s3-tabs button:focus-visible{outline:3px solid var(--sky);outline-offset:-3px}
.s3-tl{display:flex;flex-direction:column;gap:8px;border-inline-start:2px solid var(--border);padding-inline-start:14px}
.s3-ev{position:relative;padding:8px 12px;border-radius:12px;background:var(--card,#fff);border:1px solid var(--border);animation:ngIn .3s ease both}
.s3-ev::before{content:"";position:absolute;inset-inline-start:-21px;top:14px;width:12px;height:12px;border-radius:50%;background:#84B7E3;border:2px solid #fff}
.s3-ev.ok::before{background:#2E8B57}.s3-ev.bad::before{background:#C4321F}.s3-ev.warn::before{background:#E0A020}
.s3-ev b{font-size:14px}.s3-ev .m{display:flex;gap:10px;flex-wrap:wrap;font-size:12.5px;color:var(--muted);margin-top:2px}
.s3-bars{display:flex;flex-direction:column;gap:6px}.s3-bar{display:grid;grid-template-columns:110px 1fr 50px;gap:8px;align-items:center;font-size:13px}
.s3-bar i{display:block;height:10px;border-radius:6px;background:linear-gradient(90deg,var(--sky),var(--blue))}.s3-bar .tr{background:var(--pale);border-radius:6px}
.s3-g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px}
.s3-pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px}
.s3-pick button{all:unset;cursor:pointer;display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:14px;background:var(--card,#fff);border:1px solid var(--border);transition:transform .2s,border-color .2s}
.s3-pick button:hover{transform:translateY(-2px);border-color:var(--sky)}.s3-pick button:focus-visible{outline:3px solid var(--sky);outline-offset:2px}
.s3-pick i.s3-av{font-style:normal;width:38px;height:38px;border-radius:12px;font-size:14px;color:#fff!important;background:linear-gradient(145deg,#F2C66D,#C98A12)!important}
.s3-pick b{display:block}.s3-pick span span{font-size:12.5px;color:var(--muted)}
@media (max-width:600px){.s3-hd{padding:14px}.s3-av{width:52px;height:52px}.s3-bar{grid-template-columns:90px 1fr 40px}}
@media (prefers-reduced-motion:reduce){.s3-ev,.s3-k button,.s3-pick button{animation:none;transition:none}}
@media print{.s3-acts,.s3-tabs{display:none}}`; document.head.appendChild(st); }

  // ---------- العرض ----------
  const tbl = (head, rows) => rows.length ? `<div style="overflow-x:auto"><table class="tbl"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<p class="small muted">لا توجد بيانات في هذه الفترة.</p>`;
  const bars = L => { const mx = Math.max(1, ...L.map(x => x[1])); return L.length ? `<div class="s3-bars">${L.map(([k, v, t]) => `<div class="s3-bar"><span>${esc(k)}</span><span class="tr"><i style="width:${Math.round(v / mx * 100)}%"></i></span><b>${t != null ? t : AR(v)}</b></div>`).join('')}</div>` : '<p class="small muted">—</p>'; };

  function render(box, D, opt) {
    const s = D.s; let range = opt.range || 'all', tab = opt.tab || 'over';
    const from = () => range === '30' ? daysAgo(30) : range === '90' ? daysAgo(90) : null;
    const draw = () => {
      const C = calc(D, from()), E = timeline(D, from()), f = from(), inR = d => !f || String(d || '').slice(0, 10) >= f;
      const K = [
        ['att', 'نسبة الحضور', C.rate == null ? '—' : AR(C.rate) + '٪', C.days ? `${AR(C.days)} يوماً مرصوداً` : 'لا رصد', C.rate != null && C.rate < 90 ? 'bad' : C.rate != null ? 'good' : ''],
        ['att', 'غياب بلا عذر', AR(C.abs), `${AR(C.exc)} بعذر · ${AR(C.late)} تأخر`, C.abs >= 3 ? 'bad' : ''],
        ['eval', 'متوسط التقييمات', C.avg == null ? '—' : AR(C.avg) + '٪', `${AR(C.nScores)} تقييماً`, C.avg != null && C.avg < 60 ? 'bad' : C.avg != null ? 'good' : ''],
        ['beh', 'السلوك', `${AR(C.pos.length)} / ${AR(C.neg.length)}`, 'إيجابي / يحتاج متابعة', C.neg.length > C.pos.length ? 'bad' : ''],
        ['beh', 'الإرشاد', AR(C.open), `حالة مفتوحة · ${AR(C.refs)} إحالة`, C.open ? 'bad' : ''],
        ['fam', 'ولي الأمر', AR(D.exc.length), 'عذراً مُرسلاً', '']
      ];
      const tabs = [['over', 'نظرة عامة'], ['att', 'الحضور'], ['eval', 'التقييم والدرجات'], ['beh', 'السلوك والإرشاد'], ['fam', 'ولي الأمر'], ['more', 'المقاييس والموهبة']];
      let body = '';
      if (tab === 'over') body = E.length ? `<div class="s3-tl">${E.slice(0, 60).map(e => `<div class="s3-ev ${e.k}"><b>${esc(e.t)}</b><div class="m"><span>${dt(e.d)}</span>${e.x ? `<span>${esc(e.x)}</span>` : ''}</div></div>`).join('')}</div>${E.length > 60 ? `<p class="small muted">عُرض أحدث ٦٠ حدثاً من ${AR(E.length)}.</p>` : ''}` : '<p class="small muted">لا أحداث في هذه الفترة.</p>';
      if (tab === 'att') {
        const att = D.att.filter(a => inR(a.day)), patt = D.patt.filter(a => inR(a.day));
        const byM = {}; att.filter(a => a.status === 'absent').forEach(a => { const m = String(a.day).slice(0, 7); byM[m] = (byM[m] || 0) + 1; });
        const bySub = {}; patt.filter(a => a.status === 'absent').forEach(a => { const k = subj(a.subject_id) || 'بلا مادة'; bySub[k] = (bySub[k] || 0) + 1; });
        body = `<div class="s3-g2"><div class="sec-box"><b>الغياب حسب الشهر</b>${bars(Object.entries(byM).sort())}</div><div class="sec-box"><b>غياب الحصص حسب المادة</b>${bars(Object.entries(bySub).sort((a, b) => b[1] - a[1]).slice(0, 10))}</div></div>
          <h3>الحضور اليومي</h3>${tbl(['التاريخ', 'الحالة', 'الدقائق', 'ملاحظة', 'الراصد'], att.filter(a => a.status !== 'present').map(a => [dt(a.day), attL(a.status), a.minutes ? AR(a.minutes) : '—', esc(a.note || ''), esc(nm(a.by_staff))]))}
          <h3>الحضور بالحصة</h3>${tbl(['التاريخ', 'الحصة', 'الحالة', 'المادة', 'المعلم'], patt.filter(a => a.status !== 'present').map(a => [dt(a.day), AR(a.period), attL(a.status), esc(subj(a.subject_id)), esc(nm(a.teacher_id))]))}`;
      }
      if (tab === 'eval') {
        const noorBy = {}; D.noor.forEach(n => { (noorBy[n.subject || '—'] = noorBy[n.subject || '—'] || []).push(n); });
        body = `<h3>الاختبارات الورقية</h3>${tbl(['الاختبار', 'المادة', 'التاريخ', 'الدرجة', 'النسبة'], D.paper.map(r => { const e = D.exams.find(x => x.id === r.exam_id) || {}; return [esc(e.title || ''), esc(subj(e.subject_id)), dt(e.exam_date), r.absent ? 'غائب' : `${AR(N(r.score))} / ${AR(N(r.max_score))}`, r.absent || !N(r.max_score) ? '—' : AR(pct(N(r.score), N(r.max_score))) + '٪']; }).filter((_, i) => inR((D.exams.find(x => x.id === D.paper[i].exam_id) || {}).exam_date || D.paper[i].updated_at)))}
          <h3>الواجبات والاختبارات الإلكترونية</h3>${tbl(['العنوان', 'النوع', 'التاريخ', 'الدرجة', 'المحاولة'], D.quiz.filter(r => inR(r.submitted_at)).map(r => { const z = D.quizzes.find(x => x.id === r.quiz_id) || {}; return [esc(z.title || ''), z.kind === 'homework' ? 'واجب' : 'اختبار', dt(r.submitted_at), r.pending_manual ? 'بانتظار التصحيح' : `${AR(N(r.score))} / ${AR(N(r.max_score))}`, AR(r.attempt_no || 1)]; }))}
          <h3>درجات نور</h3>${Object.keys(noorBy).length ? `<div class="sec-box">${bars(Object.entries(noorBy).map(([k, L]) => { const sc = L.reduce((t, x) => t + N(x.score), 0), mx = L.reduce((t, x) => t + N(x.max_score), 0); return [k, mx ? pct(sc, mx) : 0, mx ? AR(pct(sc, mx)) + '٪' : '—']; }))}</div>` : '<p class="small muted">لا توجد درجات مستوردة من نور.</p>'}`;
      }
      if (tab === 'beh') {
        const bh = D.bh.filter(b => inR(b.day));
        body = `<div class="s3-g2"><div class="sec-box"><b>حسب التصنيف</b>${bars(Object.entries(bh.reduce((m, b) => (m[b.category || '—'] = (m[b.category || '—'] || 0) + 1, m), {})).sort((a, b) => b[1] - a[1]).slice(0, 10))}</div>
          <div class="sec-box"><b>النقاط</b><p style="font-size:28px;font-weight:900;margin:6px 0;color:${C.pts < 0 ? '#C4321F' : '#2E8B57'}">${AR(C.pts)}</p><p class="small muted">مجموع نقاط السلوك في الفترة</p></div></div>
          <h3>السجل السلوكي</h3>${tbl(['التاريخ', 'النوع', 'التصنيف', 'الملاحظة', 'الراصد', 'الإحالة'], bh.map(b => [dt(b.day), b.kind === 'positive' ? 'إيجابي' : 'يحتاج متابعة', esc(b.category || ''), esc(b.note || ''), esc(nm(b.by_staff)), b.referred ? esc(b.status || 'مُحال') : '—']))}
          <h3>الحالات الإرشادية</h3>${tbl(['العنوان', 'الحالة', 'فُتحت', 'المتابعة', 'الموجّه'], D.cases.map(c => [esc(c.title || ''), c.status === 'closed' ? 'مغلقة' : 'مفتوحة', dt(c.opened_at), dt(c.follow_date), esc(nm(c.counselor_id))]))}
          ${A._counsel && A._counsel.openCase ? '<p class="small muted">لفتح حالة أو متابعتها استخدم صفحة الإرشاد الطلابي.</p>' : ''}`;
      }
      if (tab === 'fam') {
        body = `<div class="sec-box" style="margin-bottom:12px"><b>بيانات التواصل</b><p style="margin:6px 0 0">${esc(s.guardian_name || 'ولي الأمر')}${s.guardian_phone ? ` · <a href="tel:${esc(s.guardian_phone)}" dir="ltr">${esc(s.guardian_phone)}</a>` : ' · لا يوجد رقم مسجّل'}</p></div>
          <h3>أعذار الغياب</h3>${tbl(['التاريخ', 'من', 'إلى', 'النوع', 'الحالة', 'الرد'], D.exc.filter(e => inR(e.created_at)).map(e => [dt(e.created_at), dt(e.day_from), dt(e.day_to), esc(e.kind || ''), e.status === 'approved' ? 'مقبول' : e.status === 'rejected' ? 'مرفوض' : 'قيد المراجعة', esc(e.reply || '')]))}
          <h3>التقارير المرسلة</h3>${tbl(['التاريخ', 'العنوان', 'الحالة', 'اطّلع'], D.reps.filter(r => inR(r.created_at)).map(r => [dt(r.created_at), esc(r.title || ''), r.status === 'published' ? 'منشور' : 'بانتظار الاعتماد', r.seen_at ? dt(r.seen_at) : '—']))}
          <h3>الاستئذان والنداء</h3>${tbl(['اليوم', 'السبب', 'المستلم', 'الحالة'], D.pick.filter(p => inR(p.day)).map(p => [dt(p.day), esc(p.reason || ''), esc(p.person || ''), esc(p.status || '')]))}`;
      }
      if (tab === 'more') {
        body = `<h3>المقاييس (البوصلة)</h3>${tbl(['المقياس', 'التاريخ', 'أعلى النتائج'], D.scales.map(r => { const run = D.runs.find(x => x.id === r.run_id) || {}; const sc = r.scores && typeof r.scores === 'object' ? Object.entries(r.scores).filter(([, v]) => typeof v === 'number').sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k}: ${AR(Math.round(v))}`).join('، ') : ''; return [esc(run.title || run.scale_key || ''), dt(r.created_at), esc(sc)]; }))}
          <h3>رعاية الموهوبين</h3>${D.gifted.length ? tbl(['البوابة', 'المستوى', 'المصدر', 'آخر تحديث'], D.gifted.map(g => [AR(g.gate || 0), esc(g.level || '—'), esc(g.source || '—'), dt(g.updated_at)])) : '<p class="small muted">لا يوجد ملف موهبة لهذا الطالب.</p>'}`;
      }
      box.innerHTML = `<div class="s3">
        <div class="s3-hd"><span class="s3-av" aria-hidden="true">${esc(initials(s.full_name))}</span><div class="grow"><h2>${esc(s.full_name)}</h2><p>${esc(cName(s.class_id) || '—')}${s.student_no ? ' · رقم ' + esc(s.student_no) : ''}${s.national_id && adminLike() ? ' · الهوية ' + esc(s.national_id) : ''}${s.active === false ? ' · غير نشط' : ''}</p></div>
          <div class="s3-acts">${s.guardian_phone && A.waOpen ? '<button class="btn sm" data-a="wa">واتساب ولي الأمر</button>' : ''}${navOK('refer') ? '<button class="btn sm" data-a="refer">إحالة</button>' : ''}${navOK('pmsg') ? '<button class="btn sm" data-a="pmsg">مراسلة ولي الأمر</button>' : ''}<button class="btn sm" data-a="print">طباعة الملف</button></div></div>
        ${C.flags.length ? `<div class="s3-flag" role="status"><span aria-hidden="true">⚠️</span><div><b>يحتاج متابعة</b><ul>${C.flags.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>` : `<div class="s3-flag ok" role="status"><span aria-hidden="true">✓</span><div><b>لا مؤشرات تستدعي المتابعة</b></div></div>`}
        <div class="row" style="justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px"><label class="small muted" for="s3R">الفترة</label><select class="in" id="s3R" style="max-width:200px"><option value="all">كل الفترات</option><option value="90">آخر ٩٠ يوماً</option><option value="30">آخر ٣٠ يوماً</option></select></div>
        <div class="s3-k">${K.map(([t, l, v, d, c]) => `<button type="button" data-t="${t}" class="${c}"><small>${l}</small><b>${v}</b><span>${d}</span></button>`).join('')}</div>
        <div class="s3-tabs" role="tablist" aria-label="أقسام الملف">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${tab === k}" data-tab="${k}" id="s3t-${k}">${l}</button>`).join('')}</div>
        <div role="tabpanel" aria-labelledby="s3t-${tab}" id="s3P">${body}</div></div>`;
      $('#s3R', box).value = range;
      $('#s3R', box).onchange = e => { range = e.target.value; draw(); };
      $$('[data-tab]', box).forEach(b => b.onclick = () => { tab = b.dataset.tab; draw(); const n = $(`[data-tab="${tab}"]`, box); n && n.focus(); });
      $$('.s3-k [data-t]', box).forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
      const act = $('.s3-acts', box);
      act.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
        if (a === 'print') A.printDoc('ملف الطالب الشامل', `${s.full_name} · ${cName(s.class_id)}`, printHtml(D, C, E));
        if (a === 'wa') A.waOpen(s.guardian_phone, `السلام عليكم ولي أمر الطالب ${s.full_name}،`);
        if (a === 'refer') { opt.close && opt.close(); location.hash = '#/refer'; }
        if (a === 'pmsg') { opt.close && opt.close(); location.hash = '#/pmsg'; } };
    };
    draw();
  }
  const navOK = k => (A.NAV || []).some(n => n[0] === k && (() => { try { return A.navOK(n); } catch (_) { return false; } })());

  function printHtml(D, C, E) {
    const s = D.s;
    return `<h3>البيانات</h3><table><tr><th>الطالب</th><td>${esc(s.full_name)}</td><th>الفصل</th><td>${esc(cName(s.class_id))}</td></tr><tr><th>رقم الطالب</th><td>${esc(s.student_no || '—')}</td><th>ولي الأمر</th><td>${esc(s.guardian_name || '')} ${esc(s.guardian_phone || '')}</td></tr></table>
      <h3>المؤشرات</h3><table><tr><th>نسبة الحضور</th><td>${C.rate == null ? '—' : AR(C.rate) + '٪'}</td><th>غياب بلا عذر</th><td>${AR(C.abs)}</td><th>بعذر</th><td>${AR(C.exc)}</td><th>تأخر</th><td>${AR(C.late)}</td></tr>
      <tr><th>متوسط التقييمات</th><td>${C.avg == null ? '—' : AR(C.avg) + '٪'}</td><th>سلوك إيجابي</th><td>${AR(C.pos.length)}</td><th>يحتاج متابعة</th><td>${AR(C.neg.length)}</td><th>حالات مفتوحة</th><td>${AR(C.open)}</td></tr></table>
      ${C.flags.length ? `<h3>يحتاج متابعة</h3><ul>${C.flags.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      <h3>السجل (أحدث ٤٠)</h3><table><tr><th>التاريخ</th><th>الحدث</th><th>التفاصيل</th></tr>${E.slice(0, 40).map(e => `<tr><td>${dt(e.d)}</td><td>${esc(e.t)}</td><td>${esc(e.x || '')}</td></tr>`).join('') || '<tr><td colspan="3">—</td></tr>'}</table>`;
  }

  // ---------- النافذة ----------
  A.student360 = async function (sid, o = {}) {
    if (!A.s360OK()) { A.toast('الملف الشامل غير متاح لحسابك', 'err'); return; }
    const m = A.modal(`<div id="s3M"><div class="spinner"></div></div>`, { cls: 'wide' });
    try { const D = await load(sid); render($('#s3M', m.el), D, { ...o, close: () => m.close() }); }
    catch (e) { $('#s3M', m.el).innerHTML = A.emptyBox ? A.emptyBox('تعذّر فتح الملف', esc(e.message)) : esc(e.message); }
  };
  // أي عنصر يحمل data-s360 يفتح الملف (للاستخدام في أي صفحة)
  document.addEventListener('click', e => { const el = e.target.closest('[data-s360]'); if (!el || !A.s360OK()) return; e.preventDefault(); A.student360(el.dataset.s360); });

  // ---------- الصفحة ----------
  V.s360 = function (root) {
    if (!A.s360OK()) { root.innerHTML = ''; location.hash = '#/home'; return; }
    const myCls = new Set((S.entries || []).filter(e => e.teacher_id === S.me.id).map(e => e.class_id));
    const classes = (S.classes || []).filter(c => adminLike() || myCls.has(c.id)).slice().sort(A.cmpCls || (() => 0));
    let cid = A.LS.get('s3_cls'); if (!classes.some(c => c.id === cid)) cid = (classes[0] || {}).id || '';
    root.innerHTML = `<div class="card"><div class="ph"><div><h2>ملف الطالب الشامل</h2><p class="muted" style="margin:4px 0 0">الحضور والتقييم والسلوك والإرشاد وولي الأمر لكل طالب في صفحة واحدة.</p></div></div>
      <div class="row" style="gap:8px;flex-wrap:wrap;margin:10px 0"><select class="in" id="s3C" style="max-width:260px" aria-label="الفصل">${classes.map(c => `<option value="${c.id}" ${c.id === cid ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
      <input class="in" id="s3Q" type="search" placeholder="ابحث باسم الطالب أو رقمه في كل الفصول" aria-label="بحث عن طالب" style="flex:1;min-width:220px"></div>
      <div id="s3L"><div class="spinner"></div></div></div><div id="s3V" style="margin-top:14px"></div>`;
    const L = $('#s3L', root), Vw = $('#s3V', root);
    const card = st => `<button type="button" data-sid="${st.id}"><i class="s3-av" aria-hidden="true">${esc(initials(st.full_name))}</i><span><b>${esc(st.full_name)}</b><span>${esc(cName(st.class_id))}${st.student_no ? ' · ' + esc(st.student_no) : ''}</span></span></button>`;
    const show = list => { L.innerHTML = list.length ? `<div class="s3-pick">${list.map(card).join('')}</div>` : '<p class="small muted">لا يوجد طلاب.</p>'; };
    const loadCls = async () => { L.innerHTML = '<div class="spinner"></div>'; const st = await safe(api.list('students', { class_id: cid }, { order: 'full_name' })); show(st.filter(x => x.active !== false)); };
    const open = async sid => { Vw.innerHTML = '<div class="card"><div class="spinner"></div></div>'; try { const D = await load(sid); Vw.innerHTML = '<div class="card" id="s3Box"></div>'; render($('#s3Box', Vw), D, {}); Vw.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); } catch (e) { Vw.innerHTML = `<div class="card">${A.emptyBox ? A.emptyBox('تعذّر فتح الملف', esc(e.message)) : esc(e.message)}</div>`; } };
    L.onclick = e => { const b = e.target.closest('[data-sid]'); if (b) open(b.dataset.sid); };
    $('#s3C', root).onchange = e => { cid = e.target.value; A.LS.set('s3_cls', cid); $('#s3Q', root).value = ''; loadCls(); };
    let t = 0; $('#s3Q', root).oninput = e => { clearTimeout(t); const v = e.target.value.trim(); if (!v) { loadCls(); return; } t = setTimeout(async () => {
      const r = api.search ? await safe(api.search('students', ['full_name', 'student_no', 'national_id'], v, { eq: { school_id: S.school.id }, limit: 30 })) : [];
      show(r.filter(x => x.active !== false && (adminLike() || myCls.has(x.class_id)))); }, 300); };
    if (cid) loadCls(); else L.innerHTML = '<p class="small muted">لا توجد فصول مسندة إليك.</p>';
    const pre = A.LS.get('s3_open'); if (pre) { A.LS.set('s3_open', ''); open(pre); }
  };
})();
