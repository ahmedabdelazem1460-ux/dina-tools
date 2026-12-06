/* منصة دينا — الاختبارات الورقية والتصحيح الآلي + اللجان
   أنواع أسئلة متعددة في الورقة نفسها (اختيار من متعدد، صح وخطأ، مزاوجة بأبجد هوز حطي كلمن أو A–N)، نماذج عربية وإنجليزية،
   أوراق تظليل بأسماء الطلاب من قاعدة البيانات، تصحيح آلي من المسح، استيراد نتائج جاهزة من Excel، تحليل الاختبارات الإلكترونية،
   تحليل الأسئلة والمهارات، تقرير شامل يُصدَّر ويُرسل للزملاء، مشاركة النتائج مع أولياء الأمور، ولجان بتوزيع مرن. */
(function () {
  const A = window.APP, V = window.VIEWS, { S, api, $, $$, esc, AR, I } = A;
  A.I.paper = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="9" cy="9" r="1.6"/><circle cx="15" cy="9" r="1.6" fill="currentColor"/><circle cx="9" cy="15" r="1.6" fill="currentColor"/><circle cx="15" cy="15" r="1.6"/></svg>';
  if (!document.getElementById('paper-lay-css')) { const st0 = document.createElement('style'); st0.id = 'paper-lay-css'; st0.textContent = `.pe-lay2{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:14px;align-items:start;margin-top:8px}.pe-vw{direction:ltr;position:relative;overflow:hidden;border:1px solid #c9d6e8;border-radius:10px;background:#fff;box-shadow:0 4px 14px rgba(8,43,90,.12);max-width:100%;justify-self:end}.pe-vw-in{transform-origin:top left;width:210mm;direction:ltr;pointer-events:none}.pe-vw .omr-page{position:relative;width:210mm;height:297mm;overflow:hidden;background:#fff;color:#082B5A;font-family:'GE SS Two','Myriad Pro',sans-serif}.pe-adv{width:100%}.pe-adv>summary{cursor:pointer;padding:2px 4px}.pe-adv>summary:focus-visible{outline:2px solid var(--blue,#005499);outline-offset:2px}@media(max-width:820px){.pe-lay2{grid-template-columns:1fr}.pe-vw{justify-self:center}}@media(prefers-reduced-motion:no-preference){.pe-vw{transition:box-shadow .2s}}`; document.head.appendChild(st0); }
  const KINDS = { diagnostic: 'تشخيصي', periodic: 'فتري', final: 'نهائي', quiz: 'قصير' };
  const QT = { mcq: 'اختيار من متعدد', tf: 'صح وخطأ', match: 'مزاوجة', essay: 'مقالي (يصححه المعلم)' }, QT_EN = { mcq: 'Multiple choice', tf: 'True / False', match: 'Matching', essay: 'Essay (teacher-marked)' };
  const LEVELS = [['ممتاز', 90, '#1fa35a'], ['جيد جداً', 80, '#2d9cf0'], ['جيد', 65, '#f2b600'], ['مقبول', 50, '#f0a35e'], ['يحتاج دعماً', 0, '#e5382f']];
  const levelOf = p => LEVELS.find(l => p >= l[1]) || LEVELS[LEVELS.length - 1];
  const MODELS = ['A', 'B', 'C', 'D'];
  const pct = (a, b) => b ? Math.round(a / b * 1000) / 10 : 0;
  const clsName = id => (A.cls(id) || {}).name || '';
  const realMe = () => S.realMe || S.me;
  const lead = () => realMe().is_owner || (A.hasModule && A.hasModule('supervision'));
  const mine = e => e.teacher_id === S.me.id || (e.teachers || []).includes(S.me.id);
  const canSee = e => lead() || mine(e);
  const canEdit = e => lead() || mine(e);
  const specOf = e => e.spec && (e.spec.parts || []).length ? e.spec : { lang: 'ar', parts: [{ type: 'mcq', count: e.n_questions, options: e.n_options }] };
  const QS = e => DinaOMR.expand(specOf(e)).qs;
  const isEn = e => specOf(e).lang === 'en';
  // بيانات ترويسة الورقة (الفصل/الفترة، العام، الزمن، الدرجة…) — spec.h
  const TERMS = { t1: ['الفصل الدراسي الأول', 'First Term'], t2: ['الفصل الدراسي الثاني', 'Second Term'], t3: ['الفصل الدراسي الثالث', 'Third Term'], p1: ['الفترة الدراسية الأولى', 'First Period'], p2: ['الفترة الدراسية الثانية', 'Second Period'], p3: ['الفترة الدراسية الثالثة', 'Third Period'] };
  // تنسيق تاريخ الورقة: اللغة (عربي/English) والتقويم (ميلادي/هجري) والشهر (اسم كامل/رقم). الترتيب في العربية يوم ← شهر ← سنة من اليمين لليسار
  const MON_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], MON_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const fmtDate = (iso, h, en) => { h = h || {}; const m0 = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(iso || ''); if (!m0) return iso || '';
    const L = (h.dl === 'en' || h.dl === 'ar' ? h.dl : en ? 'en' : 'ar') === 'en'; let y = +m0[1], mo = +m0[2], d = +m0[3], nm = '';
    if (h.dc === 'hijri') { try { const dt = new Date(y, mo - 1, d, 12), loc = (L ? 'en' : 'ar') + '-SA-u-ca-islamic-umalqura-nu-latn', g = (a, t) => (a.find(x => x.type === t) || {}).value;
      const P = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(dt), N = new Intl.DateTimeFormat(loc, { month: 'long' }).formatToParts(dt);
      d = +g(P, 'day'); mo = +g(P, 'month'); y = +g(P, 'year'); nm = g(N, 'month') || ''; } catch (_) { } }
    if (!nm) nm = (L ? MON_EN : MON_AR)[mo - 1]; const suf = h.dc === 'hijri' ? (L ? ' AH' : 'هـ') : '', p2 = n => String(n).padStart(2, '0');
    const s = h.dm === 'num' ? (L ? `${p2(d)} / ${p2(mo)} / ${y}` : `${d} / ${mo} / ${y}`) + suf : `${d} ${nm} ${y}${suf}`;
    return (L ? '\u2066' : '\u2067') + s + '\u2069'; };
  const hdrSub = (sp, c) => { const h = sp.h || {}, en = sp.lang === 'en', sh = h.show || {}, a = [];
    if (sh.subject !== false && c.subj) a.push(c.subj); if (sh.kind !== false && c.kind) a.push(c.kind);
    const tm = h.term === 'custom' ? (h.termTxt || '') : h.term ? (TERMS[h.term] || [])[en ? 1 : 0] : ''; if (tm) a.push(tm); if (h.year) a.push(h.year);
    if (sh.date !== false && c.date) a.push(fmtDate(c.date, h, en)); if (h.dur) a.push((en ? 'Time: ' : 'الزمن: ') + h.dur); if (h.total) a.push((en ? 'Marks: ' : 'الدرجة: ') + h.total); if (h.extra) a.push(h.extra);
    return a.join(' · '); };
  const lab = (e, q, k) => k >= 0 ? ((QS(e)[q] || {}).lab || [])[k] || '?' : k === -2 ? '⚠' : '—';
  const keyOf = (e, r) => (e.models.find(m => m.name === (r && r.model)) || e.models[0] || { answers: [] }).answers;
  // السؤال الملغى: «full» = تُمنح درجته كاملة للجميع، «skip» = يُستبعد من الدرجة الكلية
  // اعتماد الأسئلة المُدخلة فقط: السؤال الموضوعي بلا إجابة (في أي نموذج) يُستبعد تلقائياً من النموذج والدرجة والتحليل (ak=entered، الافتراضي) أو يُحسب صفراً (ak=all)
  const XC = new WeakMap(), xinv = e => XC.delete(e);
  const akMode = e => { const a = specOf(e).ak; return a === 'all' || a === 'entered' ? a : (e.source ? 'all' : 'entered'); };
  const entQ = (e, Q, q) => !!Q.teacher || (e.models && e.models.length ? e.models : [{ answers: [] }]).every(m => (m.answers || [])[q] >= 0);
  const exSet = e => { let s = XC.get(e); if (s) return s; s = new Set(); if (akMode(e) === 'entered') QS(e).forEach((Q, q) => { if (!entQ(e, Q, q)) s.add(q); }); XC.set(e, s); return s; };
  const VD = (e, q) => (e.voids || {})[q] || (exSet(e).has(q) ? 'skip' : '');
  const skipOf = e => { const t = new Set(); QS(e).forEach((_, q) => { if (VD(e, q)) t.add(q); }); return t; }; // أسئلة خارج المفتاح (غير مُدخلة/محذوفة/ملغاة) لا تُراجع ولا يُرسم لها علامات
  const W = (e, q) => VD(e, q) === 'skip' ? 0 : +(e.weights[q] ?? 1);
  // درجة السؤال للطالب: المقالي = قيمة الدائرة التي ظللها المعلم، والموضوعي = الدرجة كاملة إن طابق المفتاح
  const markQ = (e, qs, key, ans, marks, q) => { const w = W(e, q), Q = qs[q] || {}; if (VD(e, q) === 'full') return w; if (marks && marks[q] != null && marks[q] !== '') return Math.min(w, Math.max(0, +marks[q] || 0)); const a = ans ? ans[q] : undefined; if (a === undefined || a < 0) return 0; if (Q.teacher) return Math.min(w, (Q.vals || [])[a] || 0); return a === key[q] ? w : 0; };
  const scoreOf = (e, model, ans, marks) => { const key = (e.models.find(m => m.name === model) || e.models[0] || { answers: [] }).answers, qs = QS(e); let s = 0, mx = 0; for (let q = 0; q < e.n_questions; q++) { mx += W(e, q); s += markQ(e, qs, key, ans, marks, q); } return [Math.round(s * 100) / 100, mx]; };
  const markOf = (e, r, q) => markQ(e, QS(e), keyOf(e, r), r.answers, r.marks, q);
  const okQ = (e, r, q) => { const Q = QS(e)[q] || {}; if (r.marks || Q.teacher) return markOf(e, r, q) >= W(e, q) / 2; return r.answers[q] >= 0 && r.answers[q] === keyOf(e, r)[q]; };
  const partScores = (e, r) => { let q0 = 0; return specOf(e).parts.map(p => { let s = 0, m = 0; for (let q = q0; q < q0 + (+p.count || 0); q++) { m += W(e, q); s += r.absent ? 0 : markOf(e, r, q); } q0 += +p.count || 0; return [Math.round(s * 100) / 100, m]; }); };
  const skey = (sid, name, cls) => sid || ('n:' + A.normKey(name || '') + '|' + (cls || ''));
  const legend = e => { const sp = specOf(e), en = sp.lang === 'en', L = DinaOMR.LABELS[en ? 'en' : 'ar']; let q = 1; return sp.parts.map(p => { const a = q, b = q + (+p.count || 0) - 1; q = b + 1; const n = p.type === 'tf' ? 2 : +p.options || 4; if (p.type === 'essay') return `${a}–${b}: ${en ? 'Essay — marked by the teacher in the grey rows' : 'مقالي — يرصد المعلم الدرجة في الصفوف الرمادية'}`; const ls = (L[p.type || 'mcq'] || L.mcq).slice(0, n); return `${a}–${b}: ${(en ? QT_EN : QT)[p.type || 'mcq']}${p.type === 'tf' ? (en ? ' (T = True, F = False)' : ' (ص = صح، خ = خطأ)') : ` (${ls[0]}–${ls[ls.length - 1]})`}`; }).join(' · '); };
  let st = { view: 'list', exam: null, tab: 'key' };
  // ذاكرة مؤقتة للتنقل الفوري بين التبويبات (تُحدَّث بعد كل حفظ)
  const CACHE = new Map(), cget = (k, fn) => { if (!CACHE.has(k)) CACHE.set(k, fn().catch(e => { CACHE.delete(k); throw e; })); return CACHE.get(k); }, cdel = pre => [...CACHE.keys()].forEach(k => k.startsWith(pre) && CACHE.delete(k));
  const resOf = e => cget('re:' + e.id, () => api.list('paper_results', { exam_id: e.id })).then(l => l.map(x => ({ ...x })));
  let GEN = 0; const upsRes = async (e, rows) => { const r = await api.ups('paper_results', rows, 'exam_id,skey'); GEN++; cdel('re:' + e.id); return r; };
  // إعادة احتساب كل النتائج بعد تعديل المفتاح أو الدرجات أو إلغاء سؤال، مع تسجيل كل تغيّر في السجل
  const logRows = async (e, rows, reason) => { if (!rows.length) return; const by = A.personName ? A.personName(S.me.id) : ''; try { await api.ins('paper_score_log', rows.map(x => ({ school_id: e.school_id || S.school.id, exam_id: e.id, reason, by_name: by, ...x }))); cdel('lg:' + e.id); } catch (_) {} };
  async function rescore(e, reason) {
    cdel('re:' + e.id); const L = await resOf(e), rows = [], logs = [];
    L.forEach(r => { const sc = r.absent ? [0, scoreOf(e, r.model, [])[1]] : scoreOf(e, r.model, r.answers || [], r.marks);
      if (+r.score !== sc[0] || +r.max_score !== sc[1]) { rows.push({ ...r, score: sc[0], max_score: sc[1], updated_at: new Date().toISOString() }); logs.push({ skey: r.skey, student_name: r.student_name, old_score: r.score, new_score: sc[0], old_max: r.max_score, new_max: sc[1] }); } });
    if (!rows.length) return 0; await upsRes(e, rows); await logRows(e, logs, reason); return rows.length;
  }
  async function roster(e) { const ids = e.class_ids || []; if (!ids.length) return []; let l = []; try { l = await cget('ro:' + ids.join(','), () => api.list('students', { class_id: ids, active: true })); } catch (_) {} return l.slice().sort((a, b) => clsName(a.class_id).localeCompare(clsName(b.class_id), 'ar') || a.full_name.localeCompare(b.full_name, 'ar')); }
  // تحويل حرف/كلمة إجابة إلى رقم البديل حسب نوع السؤال (يقبل العربية والإنجليزية والأرقام)
  const TF_WORDS = { 'ص': 0, 'صح': 0, 'صواب': 0, 't': 0, 'true': 0, '√': 0, '✓': 0, 'خ': 1, 'خطأ': 1, 'خطا': 1, 'f': 1, 'false': 1, '×': 1, 'x': 1 };
  function parseAns(Q, tok) {
    tok = String(tok == null ? '' : tok).trim(); if (!tok || tok === '-' || tok === '—') return -1;
    const t = tok.toLowerCase().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    if (Q.teacher) { const v = +t.replace('½', '.5').replace(/^\./, '0.').replace(',', '.'); if (!isFinite(v)) return -1; let bi = -1, bd = 1e9; (Q.vals || []).forEach((x, i) => { const d = Math.abs(x - v); if (d < bd) { bd = d; bi = i; } }); return bi; }
    if (Q.type === 'tf' && t in TF_WORDS) return TF_WORDS[t];
    if (/^\d+$/.test(t)) { const n = +t - 1; return n >= 0 && n < Q.n ? n : -1; }
    const AR_ = DinaOMR.LABELS.ar[Q.type || 'mcq'] || [], EN_ = DinaOMR.LABELS.en[Q.type || 'mcq'] || [];
    let i = AR_.indexOf(tok); if (i < 0 && tok === 'ه') i = AR_.indexOf('هـ'); if (i < 0) i = EN_.findIndex(x => x.toLowerCase() === t);
    return i >= 0 && i < Q.n ? i : -1;
  }
  const tokens = s => { s = String(s || '').trim(); if (/[\s,،;|]/.test(s)) return s.split(/[\s,،;|]+/).filter(Boolean); const out = []; for (let i = 0; i < s.length; i++) { if (s[i + 1] === 'ـ') { out.push(s[i] + 'ـ'); i++; } else out.push(s[i]); } return out; };
  // ترقيم الأسئلة داخل كل سؤال (قسم): «٣ (ق١)» = الفقرة ٣ من السؤال الأول
  const qNum = (e, q) => { const ps = specOf(e).parts; if (ps.length < 2) return String(q + 1); let a = 0; for (let i = 0; i < ps.length; i++) { const n = +ps[i].count || 0; if (q < a + n) return (q - a + 1) + ' (ق' + (i + 1) + ')'; a += n; } return String(q + 1); };
  const qN = (e, q) => AR(qNum(e, q));
  const nidOf = st => String(st.national_id || st.student_no || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '');
  const nz = x => String(x || '').replace(/^0+/, '');
  // ربط الورقة بالطالب: رقم الهوية المظلل أولاً، ثم ترتيب الطالب في شريط التعريف، ثم الباركود
  const matchStudent = (R, r, bc) => { const d = r.gid && !r.gid.bad && r.gid.digits.length >= 4 ? r.gid.digits : bc ? String(bc).replace(/\D/g, '') : ''; const byId = d ? R.find(x => nidOf(x) && nz(nidOf(x)) === nz(d)) : null; const byIdx = r.id.idx >= 1 && r.id.idx <= R.length ? R[r.id.idx - 1] : null; return { stu: byId || byIdx, how: byId ? 'رقم الهوية' : byIdx ? 'ترتيب الورقة' : '', conflict: !!(byId && byIdx && byId.id !== byIdx.id), digits: d }; };
  const ansText = (e, ans) => QS(e).map((Q, q) => ans[q] >= 0 ? Q.lab[ans[q]] : '-').join(' ');

  // ===================== القائمة =====================
  V.paper = async function (root) {
    if (!(A.canAssess && A.canAssess())) { root.innerHTML = `<div class="card">${A.emptyBox('هذا البند غير مفعّل لحسابك', 'يفعّله مالك النظام.')}</div>`; return; }
    if (st.view === 'exam' && st.exam) return examView(root);
    const top = A.LS.get('pp_t') || 'exams';
    root.innerHTML = `<div class="pp-wrap"><div class="row" style="gap:8px;flex-wrap:wrap;margin:8px 0"><div class="chip-filter" id="ppT" style="margin:0"><button data-t="exams" class="${top === 'exams' ? 'on' : ''}">الاختبارات الورقية</button><button data-t="comm" class="${top === 'comm' ? 'on' : ''}">لجان الاختبارات</button></div></div><div id="ppB"><div class="spinner"></div></div></div>`;
    $$('#ppT button', root).forEach(b => b.onclick = () => { A.LS.set('pp_t', b.dataset.t); V.paper(root); });
    if (top === 'comm') return V.lijan && A.lijanCan && A.lijanCan() ? V.lijan($('#ppB', root), { embed: true }) : committees($('#ppB', root), root);
    const all = (await api.list('paper_exams', { school_id: S.school.id }, { order: 'created_at', desc: true })).filter(e => (!e.section_id || e.section_id === S.sectionId) && canSee(e));
    const box = $('#ppB', root);
    box.innerHTML = `<div class="row" style="gap:8px;margin:6px 0 10px;flex-wrap:wrap"><input class="in" id="ppQ" placeholder="بحث باسم الاختبار" style="max-width:240px"><div class="grow"></div>
        <button class="btn ghost sm" id="ppQz">تحليل اختبار إلكتروني</button><button class="btn ghost sm" id="ppRd">تحليل اختبار جاهز (Excel)</button><button class="btn" id="ppNew">${I.plus} اختبار ورقي جديد</button></div>
      <div class="scroll"><table class="tbl"><thead><tr><th>الاختبار</th><th>المادة</th><th>النوع</th><th>الأسئلة</th><th>الفصول</th><th>المعلمون</th><th>التاريخ</th><th></th></tr></thead><tbody id="ppL"></tbody></table></div>`;
    const draw = () => { const q = A.normKey($('#ppQ', box).value || ''); $('#ppL', box).innerHTML = all.filter(e => !q || A.normKey(e.title).includes(q)).map(e => `<tr class="click" data-o="${e.id}"><td><b>${esc(e.title)}</b>${e.source && e.source.quiz_id ? ' <span class="pill st-submitted">إلكتروني</span>' : e.source && e.source.import ? ' <span class="pill st-empty">مستورد</span>' : ''}${isEn(e) ? ' <span class="pill st-empty">EN</span>' : ''}</td><td>${esc(A.subjName(e.subject_id) || '—')}</td><td><span class="pill st-submitted">${KINDS[e.kind] || e.kind}</span></td><td class="small">${AR(e.n_questions)} · ${esc(specOf(e).parts.map(p => QT[p.type || 'mcq']).filter((v, i, a) => a.indexOf(v) === i).join('، '))}</td><td class="small">${esc((e.class_ids || []).map(clsName).join('، '))}</td><td class="small">${esc([e.teacher_id, ...(e.teachers || [])].filter(Boolean).map(A.personName).join('، '))}</td><td class="small">${e.exam_date ? AR(e.exam_date) : '—'}</td><td class="nowrap"><button class="btn ghost sm" data-cp="${e.id}" title="نسخ لمادة أخرى / للغة أخرى" aria-label="نسخ لمادة أخرى">⧉</button>${canEdit(e) ? ` <button class="btn bad sm" data-d="${e.id}" aria-label="حذف">×</button>` : ''}</td></tr>`).join('') || `<tr><td colspan="8">${A.emptyBox('لا توجد اختبارات ورقية بعد', 'ابدأ من «اختبار ورقي جديد»، أو حلّل اختباراً جاهزاً أو إلكترونياً.')}</td></tr>`;
      $$('[data-o]', box).forEach(r => r.onclick = ev => { if (ev.target.closest('[data-d],[data-cp]')) return; st = { view: 'exam', exam: all.find(x => x.id === r.dataset.o), tab: 'key' }; V.paper(root); });
      $$('[data-cp]', box).forEach(b => b.onclick = () => copyExamDialog(all.find(x => x.id === b.dataset.cp), root));
      $$('[data-d]', box).forEach(b => b.onclick = async () => { const e = all.find(x => x.id === b.dataset.d); if (!(await A.confirmBox(`حذف «${esc(e.title)}» ونتائجه نهائياً؟`, 'حذف', true))) return; await api.del('paper_exams', e.id); all.splice(all.indexOf(e), 1); draw(); }); };
    $('#ppQ', box).oninput = draw; draw();
    $('#ppNew', box).onclick = () => editExam(null, root);
    $('#ppRd', box).onclick = () => editExam(null, root, { import: true });
    $('#ppQz', box).onclick = () => fromQuiz(root);
  };

  // ---------- قوالب الورقة الجاهزة (للمدرسة أو خاصة) + نسخ قالب/اختبار لمادة أخرى ----------
  const TPL_KEYS = ['parts', 'rh', 'br', 'gap', 'gapx', 'align', 'nolab', 'sep', 'sepN', 'colLine'];
  const tplLocKey = () => 'paper_tpls_' + (S.school ? S.school.id : '');
  const tplShared = () => (((S.school || {}).settings || {}).paper_tpls) || [];
  const tplAll = () => tplShared().map(t => ({ ...t, shared: true })).concat((A.LS.get(tplLocKey()) || []).map(t => ({ ...t, shared: false })));
  async function tplWrite(shared, local) {
    A.LS.set(tplLocKey(), local.map(({ shared: _s, ...t }) => t));
    if (S.me.is_owner) { const settings = { ...(S.school.settings || {}), paper_tpls: shared.map(({ shared: _s, ...t }) => t) }; const r = await api.updateSchool(S.school.id, { settings }); S.school.settings = (r && r.settings) || settings; }
  }
  // الإعدادات الافتراضية لإضافات الورقة وترويستها في الاختبارات الجديدة: شخصي ← المدرسة ← المضمّن
  const DEF_BUILTIN = { x: { hand: true, handPos: 'top', grader: true } }, defKey = () => 'paper_def_' + ((S.school || {}).id || '');
  const defGet = () => { let mine = A.LS.get(defKey()); if (typeof mine === 'string') { try { mine = JSON.parse(mine); } catch (_) { mine = null; } } mine = mine && typeof mine === 'object' ? mine : null; const _m = mine, sc = (((S.school || {}).settings || {}).paper_def); return JSON.parse(JSON.stringify(_m || sc || DEF_BUILTIN)); };
  const defSrc = () => (() => { let v = A.LS.get(defKey()); if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { v = null; } } return v && typeof v === 'object'; })() ? 'شخصي' : (((S.school || {}).settings || {}).paper_def) ? 'المدرسة' : 'المضمّن';
  const tplSplit = list => [list.filter(t => t.shared), list.filter(t => !t.shared)];
  const tplPick = sp => { const o = {}; TPL_KEYS.forEach(k => { if (sp[k] !== undefined && sp[k] !== '' && sp[k] !== null) o[k] = JSON.parse(JSON.stringify(sp[k])); }); return o; };
  const tplName = t => t.name + (t.subject_id ? ' · ' + (A.subjName(t.subject_id) || '') : '') + (t.shared ? '' : ' (خاص بي)');
  function copyExamDialog(e, root) {
    const m = A.modal(`<h3>نسخ «${esc(e.title)}» لمادة أخرى</h3><p class="sub">يُنشأ اختبار جديد بنفس تخطيط الورقة والأقسام والدرجات. مفاتيح الإجابة والمهارات تُترك فارغة لتعبئتها حسب المادة.</p>
      <div class="field"><label>المواد المطلوبة</label><div class="perm-grid" id="cpS" style="max-height:220px;overflow:auto">${S.subjects.filter(x => x.id !== e.subject_id).map(x => `<label class="chk small"><input type="checkbox" value="${x.id}"> ${esc(x.name)}</label>`).join('')}</div></div>
      <div class="field"><label for="cpL">لغة الورقة الجديدة</label><select class="in" id="cpL"><option value="">كما هي (${isEn(e) ? 'English' : 'العربية'})</option><option value="ar">العربية</option><option value="en">English</option></select></div>
      <label class="chk small"><input type="checkbox" id="cpB"> أنشئ أيضاً النسخة بالعكس (${isEn(e) ? 'العربية' : 'English'}) لكل مادة</label>
      <div class="acts"><button class="btn ok" id="cpGo">إنشاء النسخ</button></div>`, { cls: 'wide' });
    m.el.querySelector('#cpGo').onclick = ev => A.run(ev.currentTarget, async () => {
      const subs = $$('#cpS input:checked', m.el).map(i => i.value); if (!subs.length) throw new Error('اختر مادة واحدة على الأقل');
      const l1 = m.el.querySelector('#cpL').value || (isEn(e) ? 'en' : 'ar'), langs = [l1]; if (m.el.querySelector('#cpB').checked) langs.push(l1 === 'en' ? 'ar' : 'en');
      const n = e.n_questions, rows = [];
      subs.forEach(sid => langs.forEach(lg => { const sp = JSON.parse(JSON.stringify(specOf(e))); delete sp.printed; sp.lang = lg; const nm = A.subjName(sid) || '';
        rows.push({ school_id: S.school.id, section_id: S.sectionId, teacher_id: S.me.id, title: `${e.title.replace(/\s*—\s*[^—]*$/, '') || e.title} — ${nm}${lg !== (isEn(e) ? 'en' : 'ar') || langs.length > 1 ? (lg === 'en' ? ' (EN)' : ' (عربي)') : ''}`, subject_id: sid, kind: e.kind, exam_date: null, n_questions: n, n_options: e.n_options, spec: sp, class_ids: e.class_ids || [], models: (e.models || []).map(x => ({ name: x.name, answers: Array.from({ length: n }, () => -1) })), weights: (e.weights || []).slice(), skills: Array.from({ length: n }, () => null), teachers: [] }); }));
      await api.ins('paper_exams', rows); m.close(); A.toast(`أُنشئ ${AR(rows.length)} اختبار — تجدها في القائمة`, 'ok'); V.paper(root);
    });
  }

  // ---------- إنشاء / تعديل الاختبار ----------
  function editExam(e, root, opt = {}) {
    const cls = S.classes.filter(c => c.active), isNew = !e;
    e = e || { title: '', kind: 'diagnostic', n_questions: 20, n_options: 4, class_ids: [], models: [{ name: 'A', answers: [] }], weights: [], skills: [], teachers: [], subject_id: (S.subjects[0] || {}).id, spec: { lang: 'ar', sep: 'line', parts: [{ type: 'mcq', count: 20, options: 4 }], ...(() => { const d = defGet(); return { ...(d.x && Object.keys(d.x).length ? { x: d.x } : {}), ...(d.h && Object.keys(d.h).length ? { h: d.h } : {}) }; })() } };
    const sp = JSON.parse(JSON.stringify(specOf(e)));
    const staff = S.staff.filter(p => p.active && !p.is_owner && p.id !== S.me.id).sort((a, b) => a.full_name.localeCompare(b.full_name, 'ar'));
    const m = A.modal(`<h3>${isNew ? (opt.import ? 'تحليل اختبار جاهز' : 'اختبار ورقي جديد') : 'تعديل الاختبار'}</h3>
      ${opt.import ? '<p class="sub">عرّف الاختبار وأقسام أسئلته، ثم استورد نتائجه من Excel من تبويب «التصحيح» (إجابات الطلاب بالحروف أو درجات كل سؤال) ليُحلَّل كاملاً.</p>' : ''}
      <div class="grid g2"><div class="field"><label for="peT">اسم الاختبار</label><input class="in" id="peT" value="${esc(e.title)}" placeholder="مثال: رياضيات ٤ — التشخيصي ١"></div>
        <div class="field"><label for="peS">المادة</label><select class="in" id="peS">${S.subjects.map(s => `<option value="${s.id}" ${s.id === e.subject_id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="peK">نوع الاختبار</label><select class="in" id="peK">${Object.entries(KINDS).map(([k, l]) => `<option value="${k}" ${e.kind === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="field"><label for="peD">التاريخ</label><input class="in" type="date" id="peD" value="${e.exam_date || ''}"></div>
        <div class="field"><label for="peL">لغة الورقة</label><select class="in" id="peL"><option value="ar" ${sp.lang !== 'en' ? 'selected' : ''}>العربية (أ ب ج د · ص/خ · أبجد هوز)</option><option value="en" ${sp.lang === 'en' ? 'selected' : ''}>English (A B C D · T/F · A–N)</option></select></div>
        <div class="field"><label for="peM">عدد نماذج الإجابة</label><select class="in" id="peM">${[1, 2, 3, 4].map(n => `<option ${e.models.length === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>
      <div class="sec-box"><div class="row" style="justify-content:space-between"><b>أقسام الأسئلة</b><span class="small" id="peTot"></span></div><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><label class="small">كثافة الصفوف <select class="in" id="peRh" style="max-width:150px"><option value="0" ${!sp.rh ? 'selected' : ''}>عادية</option><option value="5.8" ${sp.rh === 5.8 ? 'selected' : ''}>مضغوطة</option><option value="5.4" ${sp.rh === 5.4 ? 'selected' : ''}>مضغوطة جداً</option></select></label><span class="small muted">نماذج جاهزة للورقة:</span><button class="btn ghost sm" type="button" data-pre="a">نموذج الورقة المعتمدة (٦٠ اختيار)</button><button class="btn ghost sm" type="button" data-pre="b">٤٠ اختيار + مزاوجة وصح/خطأ جنباً إلى جنب</button><button class="btn ghost sm" type="button" data-pre="c">١٥ اختيار فقط</button></div><div id="peP" style="margin-top:8px"></div><button class="btn ghost sm" id="pePA" type="button">${I.plus} قسم أسئلة</button></div>
      <div class="sec-box" id="peTp"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><b>قوالبي الجاهزة</b><span class="small muted">قالب واحد يخدم النسختين: العربية والإنجليزية</span></div><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center"><select class="in" id="tpS" style="max-width:300px" aria-label="القوالب المحفوظة"></select><button class="btn ghost sm" type="button" id="tpAr">تطبيق — عربي</button><button class="btn ghost sm" type="button" id="tpEn">Apply — English</button><button class="btn ghost sm" type="button" id="tpCp">نسخ لمادة أخرى</button><button class="btn ghost sm" type="button" id="tpDl">حذف</button><span style="flex:1"></span><button class="btn sm" type="button" id="tpSv">حفظ تخطيط الأقسام الحالي كقالب</button></div></div>
      <div class="sec-box" id="peHd"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><b>بيانات ترويسة الورقة</b><span class="small muted">تظهر تحت عنوان الاختبار — اترك الحقل فارغاً ليُخفى</span></div>
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px;align-items:end">
          <label class="small">الفصل / الفترة<select class="in" data-hk="term" style="min-width:170px"><option value="">— بدون —</option>${Object.keys(TERMS).map(k => `<option value="${k}">${TERMS[k][0]}</option>`).join('')}<option value="custom">نص آخر…</option></select></label>
          <label class="small" id="peHdT" style="display:none">النص<input class="in" data-hk="termTxt" placeholder="مثال: اختبار منتصف الفصل" style="min-width:170px"></label>
          <label class="small">العام الدراسي<input class="in" data-hk="year" placeholder="١٤٤٨هـ" style="width:120px"></label>
          <label class="small">الزمن<input class="in" data-hk="dur" placeholder="ساعة واحدة" style="width:120px"></label>
          <label class="small">الدرجة<input class="in" data-hk="total" placeholder="٢٠" style="width:90px"></label>
          <label class="small">نص إضافي<input class="in" data-hk="extra" placeholder="اختياري" style="width:150px"></label></div>
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px;align-items:end">
          <label class="small">الأرقام في الورقة<select class="in" data-hk="num" style="min-width:190px"><option value="">تلقائي (حسب لغة الورقة)</option><option value="ar">عربية (٠١٢٣٤٥)</option><option value="en">إنجليزية (English digits)</option></select></label>
          <label class="small">لغة التاريخ<select class="in" data-hk="dl" style="min-width:130px"><option value="">تلقائي</option><option value="ar">عربي</option><option value="en">English</option></select></label>
          <label class="small">التقويم<select class="in" data-hk="dc" style="min-width:110px"><option value="">ميلادي</option><option value="hijri">هجري</option></select></label>
          <label class="small">الشهر<select class="in" data-hk="dm" style="min-width:130px"><option value="">اسم الشهر كاملاً</option><option value="num">رقم الشهر</option></select></label>
          <span class="small muted" id="peDp" aria-live="polite"></span></div>
        <div class="row" style="gap:12px;flex-wrap:wrap;margin-top:6px"><label class="chk small"><input type="checkbox" data-hs="subject" checked> اسم المادة</label><label class="chk small"><input type="checkbox" data-hs="kind" checked> نوع الاختبار</label><label class="chk small"><input type="checkbox" data-hs="date" checked> تاريخ الاختبار</label></div></div>
      <div class="sec-box" id="peXt"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><b>إضافات أسفل الورقة</b><span class="small muted">تُرسم في المساحة المتبقية فقط ولا تؤثر على القراءة الآلية</span></div>
        <div class="grid g2" style="margin-top:8px;align-items:start"><div>
          <label class="chk"><input type="checkbox" data-xk="hand"> خانة اسم الطالب بخط اليد</label><label class="small" style="display:block;margin:2px 0 6px">موضعها <select class="in" data-xk="handPos" style="max-width:260px"><option value="top">تحت الاسم والباركود مباشرة (تنزل الأسئلة بقدر ارتفاع الخانة)</option><option value="bottom">أسفل الورقة</option></select></label>
          <div class="row" style="gap:6px;flex-wrap:wrap;margin:2px 0 8px;align-items:center" id="xtHandSet"><label class="small">العرض <input class="in" type="number" min="30" max="166" step="1" data-xk="hW" placeholder="كامل" style="width:70px;display:inline-block"> مم</label><label class="small">الارتفاع <input class="in" type="number" min="5" max="24" step="0.5" data-xk="hH" placeholder="تلقائي" style="width:70px;display:inline-block"> مم</label><label class="small">الخط <input class="in" type="number" min="6" max="14" step="0.5" data-xk="hFs" placeholder="٨" style="width:62px;display:inline-block"> نقطة</label><select class="in" data-xk="hAl" style="max-width:190px" aria-label="محاذاة خانة الاسم"><option value="start">محاذاة: من البداية (يمين بالعربي)</option><option value="center">في الوسط</option><option value="end">من النهاية</option></select></div>
          <label class="chk"><input type="checkbox" data-xk="seat"> خانات رقم الجلوس بخط اليد <input class="in" type="number" min="3" max="8" data-xk="seatN" value="5" style="width:64px;display:inline-block" aria-label="عدد خانات رقم الجلوس"></label>
          <label class="chk"><input type="checkbox" data-xk="grader"> المعلم المصحح والتوقيع</label><div class="row" style="gap:6px;flex-wrap:wrap;margin:2px 0 6px;align-items:center"><select class="in" data-xk="graderPos" style="max-width:200px" aria-label="موضع مربع المصحح"><option value="end">في الزاوية (يمين بالعربي / يسار بالإنجليزي)</option><option value="start">في الزاوية المقابلة</option><option value="center">في المنتصف</option><option value="full">شريط بكامل العرض</option></select><label class="small">العرض <input class="in" type="number" min="40" max="120" data-xk="gW" value="78" style="width:70px;display:inline-block"> مم</label><label class="small">الارتفاع <input class="in" type="number" min="10" max="40" data-xk="gH" value="15" style="width:64px;display:inline-block"> مم</label></div>
          <div class="row" style="gap:6px;flex-wrap:wrap;margin:0 0 6px;align-items:center" id="xtGrSet"><label class="small">فراغ أعلى النص <input class="in" type="number" min="0" max="12" step="0.5" data-xk="gPt" placeholder="١٫٥" style="width:62px;display:inline-block"> مم</label><label class="small">فراغ أسفل النص <input class="in" type="number" min="0" max="12" step="0.5" data-xk="gPb" placeholder="١٫٥" style="width:62px;display:inline-block"> مم</label><label class="small">بين السطرين <input class="in" type="number" min="0" max="10" step="0.5" data-xk="gGp" placeholder="٢" style="width:62px;display:inline-block"> مم</label><label class="small">الخط <input class="in" type="number" min="6" max="13" step="0.5" data-xk="gFs" placeholder="٧٫٦" style="width:62px;display:inline-block"> نقطة</label><select class="in" data-xk="gAl" style="max-width:190px" aria-label="محاذاة النص رأسياً"><option value="center">النص في وسط المربع</option><option value="top">النص من الأعلى</option><option value="bottom">النص من الأسفل</option><option value="spread">توزيع متساوٍ بين الحدّين</option></select></div>
          <label class="chk"><input type="checkbox" data-xk="rev"> + المراجع والتوقيع</label></div>
        <div><label class="chk"><input type="checkbox" data-xk="notes"> مساحة للتدليل / الحل</label>
          <div class="row" style="gap:6px;flex-wrap:wrap;margin:4px 0"><select class="in" data-xk="npos" style="max-width:190px" aria-label="موضع مساحة التدليل"><option value="below">أسفل الأسئلة</option><option value="side">بجانب الأسئلة (عمود)</option></select><input class="in" data-xk="nlabel" placeholder="عنوان المساحة (اختياري)" style="max-width:200px"><label class="chk small"><input type="checkbox" data-xk="nlines" checked> أسطر</label></div></div></div>
        <div style="margin-top:10px"><div class="row" style="gap:6px;flex-wrap:wrap;align-items:center"><b class="small">نص الأسئلة على الورقة</b><span class="small muted" id="xtCnt"></span><span style="flex:1"></span><button class="btn ghost sm" type="button" id="xtBank">+ من بنك الأسئلة</button><label class="btn ghost sm" for="xtImgF" style="cursor:pointer;margin:0">+ ملف كما هو (صورة)<input type="file" id="xtImgF" multiple accept=".pdf,image/*" style="display:none"></label><label class="btn ghost sm" for="xtFile" style="cursor:pointer;margin:0">+ استخراج النص من ملف<input type="file" id="xtFile" multiple accept=".pdf,.docx,.txt,image/*" style="display:none"></label><button class="btn ghost sm" type="button" id="xtPaste">+ لصق نص</button><button class="btn ghost sm" type="button" id="xtClr">مسح</button></div>
          <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:6px"><label class="small">الأعمدة <select class="in" data-xk="qtCols" style="max-width:110px"><option value="0">تلقائي</option><option value="1">١</option><option value="2">٢</option><option value="3">٣</option></select></label><label class="small">الخط <select class="in" data-xk="qtFs" style="max-width:120px"><option value="0">تلقائي (يلائم المساحة)</option>${[9, 8, 7.5, 7, 6.5, 6, 5.5].map(v => `<option value="${v}">${v} نقطة</option>`).join('')}</select></label><label class="small">ترقيم من <input class="in" type="number" min="1" data-xk="qtFrom" value="1" style="width:70px;display:inline-block"></label></div></div>
        <div id="xtImgs" class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"></div><div class="row small" style="gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center"><span class="muted">الافتراضي للاختبارات الجديدة: <b id="xtDs"></b></span><button class="btn ghost sm" type="button" id="xtDefMe">حفظ الحالي كافتراضي لي</button>${S.me.is_owner ? '<button class="btn ghost sm" type="button" id="xtDefSc">حفظ كافتراضي للمدرسة</button>' : ''}<button class="btn ghost sm" type="button" id="xtDefRs">إعادة الافتراضي</button></div><div class="small" id="xtWarn" style="margin-top:8px"></div></div>
      <div class="sec-box" id="peLay"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><b>أبعاد الورقة والفواصل بين الأسئلة</b><span class="row" style="gap:6px"><label class="chk small"><input type="checkbox" id="peFill" checked> تظليل تجريبي في المعاينة</label><button class="btn ghost sm" type="button" id="peRst">إعادة الأبعاد للافتراضي</button></span></div>
        <div class="pe-lay2"><div><div class="pe-gl" id="peG"></div><div class="small" id="peWarn" style="margin-top:8px"></div></div><div class="pe-vw" id="peVw" aria-label="معاينة ورقة التظليل"><div class="pe-vw-in" id="peVi"></div></div></div></div>
      <div class="field"><label>الفصول</label><div class="perm-grid" id="peC">${cls.map(c => `<label class="chk small"><input type="checkbox" value="${c.id}" ${e.class_ids.includes(c.id) ? 'checked' : ''}> ${esc(c.name)}</label>`).join('')}</div></div>
      <details class="sec-box" ${(e.teachers || []).length ? 'open' : ''}><summary><b>معلمون مشاركون في الاختبار</b> <span class="small muted">(يرون الاختبار ويصححون ويحللون)</span></summary><input class="in" id="peTq" placeholder="بحث بالاسم" style="margin:8px 0 6px;max-width:260px"><div class="perm-grid" id="peTs" style="max-height:180px;overflow:auto">${staff.map(p => `<label class="chk small"><input type="checkbox" value="${p.id}" ${(e.teachers || []).includes(p.id) ? 'checked' : ''}> ${esc(p.full_name)}</label>`).join('')}</div></details>
      <div class="acts"><button class="btn" id="peGo">${isNew ? 'إنشاء' : 'حفظ'}</button></div>`, { cls: 'wide' });
    const P = m.el.querySelector('#peP'), adv = new Set(), f1 = x => AR(String(+(+x).toFixed(2)).replace('.', '٫'));
    const nf = (key, label, lo, hi, step, ph, v, attr) => `<label class="small">${label} <input class="in" type="number" min="${lo}" max="${hi}" step="${step}" ${attr}="${key}" value="${v == null || v === '' ? '' : v}" placeholder="${ph}" style="width:84px"></label>`;
    const sepOpts = (v, inh) => `${inh ? `<option value="" ${!v ? 'selected' : ''}>كما في الإعداد العام</option>` : ''}${[['none', 'بلا فاصل'], ['line', 'خط خفيف بين الأسئلة'], ['group', 'خط خفيف + خط أوضح كل عدد'], ['zebra', 'تظليل متناوب للصفوف']].map(([k, l]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${l}</option>`).join('')}`;
    const advHTML = (p, i, Lx) => { const h = Lx && Lx.heads.find(x => x.part === i), v = p.orient === 'v';
      return `<details class="pe-adv" data-adv="${i}" ${adv.has(i) ? 'open' : ''}><summary class="small"><b>تخصيص أبعاد هذا القسم وفواصله</b>${h ? `<span class="muted"> — الآن: ${v ? AR(h.K || 0) + ' سؤالاً في الصف × ' + AR(h.nb || 0) + ' صفوف' : AR(h.C || 1) + ' عمود × ' + AR(h.rows || 0) + ' صفاً · المسافة ' + f1(h.dx || 0) + ' مم'}</span>` : ''}</summary>
        <div class="row" style="gap:8px;flex-wrap:wrap;padding:8px;background:#f4f8fd;border-radius:8px;margin-top:4px">
          ${nf('rh', 'ارتفاع الصف (مم)', 5, 9, 0.1, 'تلقائي', p.rh, 'data-pp')}
          ${v ? nf('vcol', 'عرض عمود السؤال (مم)', 6.8, 13, 0.1, '٧٫٨', p.vcol, 'data-pp') : nf('dx', 'المسافة بين الدوائر (مم)', 5.3, 9, 0.1, '٦٫٤', p.dx, 'data-pp') + nf('cpad', 'الفراغ بين الأعمدة (مم)', 0.5, 14, 0.1, '٢٫٥', p.cpad, 'data-pp') + nf('numw', 'عرض خانة الرقم (مم)', 6, 14, 0.1, '٨', p.numw, 'data-pp')}
          <label class="small">الفاصل بين الأسئلة <select class="in" data-ps="sep" style="max-width:230px">${sepOpts(p.sep || '', true)}</select></label>
          ${nf('sepN', 'تمييز كل (سؤال)', 2, 20, 1, 'الإعداد العام', p.sepN, 'data-pp')}
          <label class="small">${v ? 'خط بين صفوف الأسئلة' : 'خط بين الأعمدة'} <select class="in" data-ps="colLine" style="max-width:150px"><option value="" ${p.colLine == null ? 'selected' : ''}>كما في العام</option><option value="1" ${p.colLine === true ? 'selected' : ''}>نعم</option><option value="0" ${p.colLine === false ? 'selected' : ''}>لا</option></select></label>
          <label class="chk small"><input type="checkbox" data-pb="nohead" ${p.nohead ? 'checked' : ''}> إخفاء عنوان القسم (يوفّر مساحة)</label>
          <button class="btn ghost sm" type="button" data-prst="${i}">إعادة أبعاد القسم</button></div></details>`; };
    const GK = ['br', 'gap', 'gapx', 'align', 'sep', 'sepN', 'colLine'], PK = ['rh', 'dx', 'cpad', 'numw', 'vcol', 'sep', 'sepN', 'colLine', 'nohead'];
    const drawG = () => { const G = m.el.querySelector('#peG'); if (!G) return;
      G.innerHTML = `<div class="row" style="gap:8px;flex-wrap:wrap">${nf('br', 'حجم الدائرة (مم)', 1.9, 2.8, 0.05, '٢٫٢٥', sp.br, 'data-g')}${nf('gap', 'الفراغ الرأسي بين الأقسام (مم)', 0.8, 9, 0.2, '٢٫٢', sp.gap, 'data-g')}${nf('gapx', 'الفراغ بين الأقسام المتجاورة (مم)', 1, 14, 0.5, '٣٫٥', sp.gapx, 'data-g')}</div>
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><label class="small">محاذاة الأقسام <select class="in" data-gs="align" style="max-width:160px"><option value="" ${!sp.align || sp.align === 'c' ? 'selected' : ''}>وسط الورقة</option><option value="s" ${sp.align === 's' ? 'selected' : ''}>بداية السطر</option><option value="e" ${sp.align === 'e' ? 'selected' : ''}>نهاية السطر</option></select></label>
          <label class="small">الفاصل بين الأسئلة (كل الأقسام) <select class="in" data-gs="sep" style="max-width:250px">${sepOpts(sp.sep || 'none', false)}</select></label>${nf('sepN', 'تمييز كل (سؤال)', 2, 20, 1, '٥', sp.sepN, 'data-g')}
          <label class="chk small"><input type="checkbox" data-gb="colLine" ${sp.colLine ? 'checked' : ''}> خط فاصل بين الأعمدة المتكررة</label></div>
        <p class="small muted" style="margin:8px 0 0">القيم الفارغة = الافتراضي. تُقصّ القيم لحدود آمنة للقراءة الآلية؛ والفواصل شكلية لا تؤثر على القراءة. غيّر الأبعاد <b>قبل</b> الطباعة: تعديلها بعد طباعة الأوراق يمنع قراءة المطبوع سابقاً.</p>`;
      $$('[data-g]', G).forEach(i => i.onchange = () => { if (i.value === '') delete sp[i.dataset.g]; else sp[i.dataset.g] = +i.value; setTimeout(drawP); });
      $$('[data-gs]', G).forEach(i => i.onchange = () => { const k = i.dataset.gs; if (!i.value || (k === 'align' && i.value === 'c')) delete sp[k]; else sp[k] = i.value; setTimeout(drawP); });
      $$('[data-gb]', G).forEach(i => i.onchange = () => { if (i.checked) sp[i.dataset.gb] = true; else delete sp[i.dataset.gb]; setTimeout(drawP); }); };
    let vwT = 0; const drawVw = () => { cancelAnimationFrame(vwT); vwT = requestAnimationFrame(() => { const vw = m.el.querySelector('#peVw'), vi = m.el.querySelector('#peVi'); if (!vw || !vi) return;
      let h = ''; try { const tot = sp.parts.reduce((a, p) => a + (+p.count || 0), 0); if (!tot) { vi.innerHTML = ''; return; } const qs = DinaOMR.expand(sp).qs, fill = m.el.querySelector('#peFill').checked ? qs.map((Q, q) => Q.teacher ? q % Q.n : (q * 7 + 3) % Q.n) : null;
        h = DinaOMR.sheetHTML({ spec: sp, idx: 1, model: 0, modelName: 'A', name: 'اسم الطالب هنا', cls: 'الفصل', nid: '1234567890', fill, title: (m.el.querySelector('#peT').value || 'اسم الاختبار'), sub: hdrSub(sp, { subj: (m.el.querySelector('#peS').selectedOptions[0] || {}).textContent, kind: (m.el.querySelector('#peK').selectedOptions[0] || {}).textContent, date: m.el.querySelector('#peD').value }), foot: S.school.name }); } catch (err) { h = ''; }
      vi.innerHTML = h; vw.style.width = ''; const w = Math.max(160, Math.min(330, (vw.parentElement.clientWidth || 330) - 2)), sc = w / 793.7; vi.style.transform = 'scale(' + sc + ')'; vw.style.width = w + 'px'; vw.style.height = (1122.5 * sc) + 'px'; const xw = m.el.querySelector('#xtWarn'); if (xw) { try { const pl = DinaOMR.xplan(sp), M = { grader: 'المصحح والتوقيع', hand: 'اسم/جلوس بخط اليد', qt: 'نص الأسئلة', notes: 'مساحة التدليل', img: 'الملف كما هو (صغير جداً — قلّل الأسئلة أو الصفحات)' }; xw.innerHTML = !pl.X.hand && !pl.X.grader && !pl.X.nt.on && !pl.X.qt.length && !pl.X.img.length ? '<span class="muted">المساحة المتبقية أسفل الأسئلة ≈ ' + AR(Math.max(0, Math.round(pl.free))) + ' مم</span>' : (pl.miss.length ? '<b style="color:var(--bad)">لا تتسع: ' + pl.miss.map(k => M[k]).join('، ') + ' — قلّل أسئلة الورقة أو الأبعاد أو الخط.</b>' : '<span style="color:#2E8B57">✓ كل الإضافات تتسع — المتبقي ≈ ' + AR(Math.round(pl.free)) + ' مم' + (pl.qt ? ' · الأسئلة ' + AR(pl.qt.cols) + ' أعمدة بخط ' + AR(pl.qt.fs) : '') + '</span>'); } catch (_) { } } }); };
    const drawP = () => {
      const tot = sp.parts.reduce((a, p) => a + (+p.count || 0), 0), ok = tot > 0 && tot <= 100 && DinaOMR.capacity(sp);
      const Lx = tot ? DinaOMR.layout(sp) : null;
      drawG(); drawVw(); const wr = m.el.querySelector('#peWarn');
      if (wr && Lx) { const w = []; if (Lx.heads.some(h => !h.vert && h.dx && h.dx < 5.6)) w.push('مسافة الدوائر أقل من ٥٫٦ مم في قسم أو أكثر — قد تقلّ دقة القراءة الآلية'); if (Lx.R < 2.05) w.push('الدوائر صغيرة جداً — يفضّل ٢٫٢ مم فأكثر'); if (sp.parts.some(p => +p.rh && +p.rh < 5.4) || (sp.rh && sp.rh < 5.4)) w.push('ارتفاع الصف أقل من ٥٫٤ مم يقارب حجم الدائرة'); const pr = (e.spec || {}).printed; if (pr && DinaOMR.sig(sp) !== pr) w.push('<b style="color:var(--bad)">التخطيط تغيّر عمّا طُبعت به أوراق سابقة — لن تُقرأ تلك الأوراق صحيحة</b>'); wr.innerHTML = w.map(x => `<div class="notice warn" style="display:block;margin-top:4px">${x}</div>`).join(''); }
      P.innerHTML = sp.parts.map((p, i) => `<div class="row pe-part" style="gap:6px;flex-wrap:wrap;margin-bottom:6px"><b class="small" style="min-width:52px">القسم ${AR(i + 1)}</b>
        <select class="in" data-pt="${i}" style="max-width:170px">${Object.entries(QT).map(([k, l]) => `<option value="${k}" ${p.type === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <label class="small">عدد الأسئلة <input class="in" type="number" min="1" max="100" data-pc="${i}" value="${p.count}" style="width:76px"></label>
        ${p.type === 'tf' ? '<span class="small muted">بديلان</span>' : p.type === 'essay' ? `<label class="small">الدرجة القصوى لكل سؤال <input class="in" type="number" min="1" max="${p.half ? 6.5 : 13}" step="${p.half ? 0.5 : 1}" data-pm="${i}" value="${p.max || 5}" style="width:70px"></label><label class="chk small"><input type="checkbox" data-ph="${i}" ${p.half ? 'checked' : ''}> أنصاف درجات</label><span class="small muted">يظلل المعلم الدرجة في صف رمادي خاص به</span>` : `<label class="small">${p.type === 'match' ? 'عدد البدائل (حتى ١٤)' : 'عدد الفقرات'} <input class="in" type="number" min="2" max="${p.type === 'match' ? 14 : 5}" data-po="${i}" value="${p.options || 4}" style="width:70px"></label>`}
        <input class="in" data-pl="${i}" value="${esc(p.label || '')}" placeholder="عنوان السؤال في الورقة (اختياري) — مثل: أكمل الفراغات" style="flex:1;min-width:200px">
        ${sp.parts.length > 1 ? `<button class="btn bad sm" type="button" data-pr="${i}" aria-label="حذف القسم">×</button>` : ''}
        <div class="row pe-lay" style="gap:8px;flex-wrap:wrap;width:100%;padding:4px 8px;margin-top:-2px;background:#f4f8fd;border-radius:8px"><span class="small muted">الترتيب في الورقة:</span>
          <label class="small">الاتجاه <select class="in" data-pv="${i}" style="max-width:190px"><option value="h" ${p.orient !== 'v' ? 'selected' : ''}>أفقي — كل سؤال صف</option><option value="v" ${p.orient === 'v' ? 'selected' : ''}>عمودي — كل سؤال عمود</option></select></label>
          <label class="small">${p.orient === 'v' ? 'الأسئلة في الصف الواحد' : 'الأسئلة في العمود قبل تكراره'} <input class="in" type="number" min="0" max="50" data-pk="${i}" value="${+p.perCol || ''}" placeholder="تلقائي" style="width:76px"></label>
          ${i > 0 ? `<label class="chk small"><input type="checkbox" data-pj="${i}" ${p.join ? 'checked' : ''}> بجانب القسم السابق (في المكان نفسه)</label>${p.join && Lx && Lx.heads.some(h => h.part === i && h.joinFail) ? '<b class="small" style="color:var(--bad)">لا يتسع بجانب السابق — وُضع تحته</b>' : ''}` : ''}</div>${advHTML(p, i, Lx)}</div>`).join('');
      const fillP = Lx ? Math.min(100, Math.round((Lx.used - 48.5) / (277.5 - 48.5) * 100)) : 0; m.el.querySelector('#peTot').innerHTML = `${AR(tot)} سؤالاً · تشغل ${AR(fillP)}٪ من الورقة ${ok ? '' : `<b style="color:var(--bad)">— ${tot > 100 ? 'الحد ١٠٠ سؤال' : 'أكبر من سعة ورقة واحدة: قلّل الأسئلة أو البدائل'}</b>`}`;
      $$('[data-pt]', P).forEach(s => s.onchange = () => { const p = sp.parts[+s.dataset.pt]; p.type = s.value; p.options = s.value === 'match' ? Math.max(p.options || 4, 6) : s.value === 'tf' ? 2 : Math.min(p.options || 4, 5); if (s.value === 'essay') { p.max = p.max || 5; p.count = Math.min(p.count, 20); } drawP(); });
      $$('[data-pc]', P).forEach(i => i.onchange = () => { sp.parts[+i.dataset.pc].count = Math.max(1, Math.min(100, +i.value || 1)); setTimeout(drawP); });
      $$('[data-po]', P).forEach(i => i.onchange = () => { const p = sp.parts[+i.dataset.po]; p.options = Math.max(2, Math.min(p.type === 'match' ? 14 : 5, +i.value || 4)); setTimeout(drawP); });
      $$('[data-pv]', P).forEach(i => i.onchange = () => { sp.parts[+i.dataset.pv].orient = i.value === 'v' ? 'v' : 'h'; drawP(); });
      $$('[data-pk]', P).forEach(i => i.onchange = () => { sp.parts[+i.dataset.pk].perCol = Math.max(0, Math.min(50, Math.round(+i.value || 0))); setTimeout(drawP); });
      $$('[data-pj]', P).forEach(i => i.onchange = () => { sp.parts[+i.dataset.pj].join = i.checked; drawP(); });
      $$('[data-pr]', P).forEach(b => b.onclick = () => { sp.parts.splice(+b.dataset.pr, 1); adv.clear(); drawP(); });
      $$('[data-adv]', P).forEach(d => d.ontoggle = () => { d.open ? adv.add(+d.dataset.adv) : adv.delete(+d.dataset.adv); });
      $$('[data-pp]', P).forEach(inp => inp.onchange = () => { const i = +inp.closest('[data-adv]').dataset.adv, k = inp.dataset.pp, p = sp.parts[i]; if (inp.value === '') delete p[k]; else p[k] = +inp.value; setTimeout(drawP); });
      $$('[data-ps]', P).forEach(sel => sel.onchange = () => { const i = +sel.closest('[data-adv]').dataset.adv, k = sel.dataset.ps, p = sp.parts[i]; if (sel.value === '') delete p[k]; else p[k] = k === 'colLine' ? sel.value === '1' : sel.value; setTimeout(drawP); });
      $$('[data-pb]', P).forEach(c => c.onchange = () => { const i = +c.closest('[data-adv]').dataset.adv; if (c.checked) sp.parts[i][c.dataset.pb] = true; else delete sp.parts[i][c.dataset.pb]; setTimeout(drawP); });
      $$('[data-prst]', P).forEach(b => b.onclick = () => { PK.forEach(k => delete sp.parts[+b.dataset.prst][k]); drawP(); });
      $$('[data-pl]', P).forEach(i => i.oninput = () => { sp.parts[+i.dataset.pl].label = i.value.trim(); });
      $$('[data-pm]', P).forEach(i => i.onchange = () => { const p = sp.parts[+i.dataset.pm]; p.max = Math.max(1, Math.min(p.half ? 6.5 : 13, +i.value || 5)); setTimeout(drawP); });
      $$('[data-ph]', P).forEach(i => i.onchange = () => { const p = sp.parts[+i.dataset.ph]; p.half = i.checked; p.max = Math.min(p.max || 5, p.half ? 6.5 : 13); setTimeout(drawP); });
    };
    const PRE = { a: [{ type: 'mcq', count: 60, options: 4, perCol: 20 }, { type: 'match', count: 10, options: 10, perCol: 10 }, { type: 'tf', count: 10, options: 2, perCol: 5, join: true }, { type: 'essay', count: 6, max: 7, perCol: 3, label: 'الأسئلة المقالية' }, { type: 'essay', count: 1, max: 9, label: 'العملي' }],
      b: [{ type: 'mcq', count: 40, options: 4, perCol: 10 }, { type: 'match', count: 10, options: 11, perCol: 10 }, { type: 'tf', count: 12, options: 2, perCol: 6, join: true }, { type: 'essay', count: 4, max: 5, perCol: 2 }],
      c: [{ type: 'mcq', count: 15, options: 4 }] };
    $$('[data-pre]', m.el).forEach(b => b.onclick = () => { const pr = JSON.parse(JSON.stringify(PRE[b.dataset.pre])); sp.parts = pr; sp.rh = b.dataset.pre === 'a' ? 5.4 : 0; const rs = m.el.querySelector('#peRh'); if (rs) rs.value = String(sp.rh || 0); drawP(); });
    { const tpS = m.el.querySelector('#tpS'); const fillTp = (sel) => { const L = tplAll(), sub = m.el.querySelector('#peS').value; L.sort((a, b) => (b.subject_id === sub) - (a.subject_id === sub)); tpS.innerHTML = L.length ? L.map(t => `<option value="${t.id}" data-sh="${t.shared ? 1 : 0}">${esc(tplName(t))}</option>`).join('') : '<option value="">— لا قوالب محفوظة بعد —</option>'; if (sel) tpS.value = sel; };
      fillTp(); m.el.querySelector('#peS').addEventListener('change', () => fillTp(tpS.value));
      const cur = () => tplAll().find(t => t.id === tpS.value);
      const apply = lg => { const t = cur(); if (!t) return A.toast('لا يوجد قالب محدد', 'err'); TPL_KEYS.forEach(k => delete sp[k]); Object.assign(sp, JSON.parse(JSON.stringify(t.spec)), { lang: lg }); if (!sp.sep) sp.sep = 'none'; m.el.querySelector('#peL').value = lg; const rs = m.el.querySelector('#peRh'); if (rs) rs.value = String(sp.rh || 0); drawP(); A.toast(`طُبّق القالب «${t.name}» (${lg === 'en' ? 'English' : 'العربية'})`, 'ok'); };
      m.el.querySelector('#tpAr').onclick = () => apply('ar'); m.el.querySelector('#tpEn').onclick = () => apply('en');
      m.el.querySelector('#tpDl').onclick = async ev => A.run(ev.currentTarget, async () => { const t = cur(); if (!t) return; if (t.shared && !S.me.is_owner) throw new Error('القوالب المشتركة يحذفها المالك فقط'); if (!(await A.confirmBox(`حذف القالب «${esc(t.name)}»؟ الاختبارات التي أُنشئت منه لا تتأثر.`, 'حذف', true))) return; const [sh, lo] = tplSplit(tplAll().filter(x => x.id !== t.id)); await tplWrite(sh, lo); fillTp(); });
      m.el.querySelector('#tpSv').onclick = () => { const own = !!S.me.is_owner, q = A.modal(`<h3>حفظ التخطيط كقالب</h3><div class="field"><label for="tqN">اسم القالب</label><input class="in" id="tqN" placeholder="مثال: ورقة ٤٠ اختيار + صح/خطأ"></div><label class="chk small"><input type="checkbox" id="tqSub" checked> ربطه بمادة «${esc(A.subjName(m.el.querySelector('#peS').value) || '')}»</label>${own ? '<label class="chk small"><input type="checkbox" id="tqSh" checked> متاح لكل المعلمين</label>' : '<p class="small muted">يُحفظ لك وحدك.</p>'}<div class="acts"><button class="btn ok" id="tqGo">حفظ القالب</button></div>`);
        q.el.querySelector('#tqGo').onclick = ev => A.run(ev.currentTarget, async () => { const nm = q.el.querySelector('#tqN').value.trim(); if (!nm) throw new Error('اكتب اسم القالب'); const n = sp.parts.reduce((a, x) => a + (+x.count || 0), 0); if (!n) throw new Error('لا أقسام لحفظها');
          const t = { id: 'tp' + Date.now().toString(36), name: nm, subject_id: q.el.querySelector('#tqSub').checked ? m.el.querySelector('#peS').value : null, spec: tplPick(sp), by: S.me.id, at: new Date().toISOString(), shared: own && q.el.querySelector('#tqSh').checked };
          const [sh, lo] = tplSplit(tplAll().concat([t])); await tplWrite(sh, lo); q.close(); fillTp(t.id); A.toast('حُفظ القالب', 'ok'); }); };
      m.el.querySelector('#tpCp').onclick = () => { const t = cur(); if (!t) return A.toast('لا يوجد قالب محدد', 'err'); const q = A.modal(`<h3>نسخ القالب «${esc(t.name)}» لمادة أخرى</h3><div class="perm-grid" id="tcS" style="max-height:240px;overflow:auto">${S.subjects.filter(x => x.id !== t.subject_id).map(x => `<label class="chk small"><input type="checkbox" value="${x.id}"> ${esc(x.name)}</label>`).join('')}</div><div class="acts"><button class="btn ok" id="tcGo">نسخ</button></div>`);
        q.el.querySelector('#tcGo').onclick = ev => A.run(ev.currentTarget, async () => { const ids = $$('#tcS input:checked', q.el).map(i => i.value); if (!ids.length) throw new Error('اختر مادة'); if (t.shared && !S.me.is_owner) { /* نسخة خاصة */ }
          const mk = sid => ({ ...JSON.parse(JSON.stringify(t)), id: 'tp' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), subject_id: sid, name: t.name, by: S.me.id, at: new Date().toISOString(), shared: t.shared && !!S.me.is_owner }); const add = ids.map(mk); const [sh, lo] = tplSplit(tplAll().concat(add)); await tplWrite(sh, lo); q.close(); fillTp(add[0].id); A.toast(`نُسخ القالب إلى ${AR(add.length)} مادة`, 'ok'); }); }; }
    m.el.querySelector('#pePA').onclick = () => { sp.parts.push({ type: 'tf', count: 10, options: 2 }); drawP(); };
    m.el.querySelector('#peTq').oninput = ev => { const q = A.normKey(ev.target.value); $$('#peTs label', m.el).forEach(l => l.style.display = !q || A.normKey(l.textContent).includes(q) ? '' : 'none'); };
    m.el.querySelector('#peRh').onchange = ev => { sp.rh = +ev.target.value || 0; drawP(); };
    m.el.querySelector('#peRst').onclick = () => { GK.forEach(k => delete sp[k]); delete sp.rh; sp.parts.forEach(p => PK.forEach(k => delete p[k])); m.el.querySelector('#peRh').value = '0'; drawP(); };
    { const xs = () => sp.x || (sp.x = {}), q = k => m.el.querySelector(`[data-xk="${k}"]`);
      const load = () => { const x = sp.x || {}, nt = x.notes || {}; q('hand').checked = !!x.hand; q('handPos').value = x.handPos === 'top' ? 'top' : 'bottom'; q('graderPos').value = x.graderPos || 'end'; q('gW').value = x.gW || 78; q('gH').value = x.gH || 15; ['hW', 'hH', 'hFs', 'gPt', 'gPb', 'gGp', 'gFs'].forEach(k => { q(k).value = x[k] == null || x[k] === 0 ? '' : x[k]; }); q('hAl').value = x.hAl || 'start'; q('gAl').value = x.gAl || 'center'; q('seat').checked = !!x.seat; q('seatN').value = x.seatN || 5; q('grader').checked = !!x.grader; q('rev').checked = !!x.rev; q('notes').checked = !!nt.on; q('npos').value = nt.pos === 'side' ? 'side' : 'below'; q('nlabel').value = nt.label || ''; q('nlines').checked = nt.lines !== false; q('qtCols').value = String(x.qtCols || 0); q('qtFs').value = String(x.qtFs || 0); q('qtFrom').value = x.qtFrom || 1; cnt(); };
      const drawImgs = () => { const L = ((sp.x || {}).img) || [], bx = m.el.querySelector('#xtImgs'); bx.innerHTML = L.map((im, i) => `<span style="position:relative;display:inline-block"><img src="${im.u}" alt="" style="height:54px;border:1px solid #cfd9e8;border-radius:6px;background:#fff"><button type="button" class="btn ghost sm" data-ri="${i}" aria-label="إزالة الصورة" style="position:absolute;top:-8px;left:-8px;padding:0 6px;min-height:0;line-height:18px">✕</button></span>`).join('') + (L.length ? '<span class="small muted">الملف كما هو — يوضع في المساحة المتبقية بأكبر حجم يتسع</span>' : ''); bx.querySelectorAll('[data-ri]').forEach(b => b.onclick = () => { sp.x.img.splice(+b.dataset.ri, 1); if (!sp.x.img.length) delete sp.x.img; cnt(); read(); }); };
      const trim = c => { const sc = Math.min(1, 500 / c.width), t = document.createElement('canvas'); t.width = Math.max(1, Math.round(c.width * sc)); t.height = Math.max(1, Math.round(c.height * sc)); const g = t.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0, t.width, t.height); const d = g.getImageData(0, 0, t.width, t.height).data; let x0 = t.width, y0 = t.height, x1 = -1, y1 = -1; for (let y = 0; y < t.height; y++) for (let x = 0; x < t.width; x++) { const i = (y * t.width + x) * 4; if (d[i + 3] > 20 && d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114 < 225) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
        if (x1 < 0) return c; const mx = Math.round(t.width * 0.012), my = Math.round(t.height * 0.012); x0 = Math.max(0, x0 - mx); y0 = Math.max(0, y0 - my); x1 = Math.min(t.width - 1, x1 + mx); y1 = Math.min(t.height - 1, y1 + my); const r = 1 / sc, o = document.createElement('canvas'); o.width = Math.round((x1 - x0 + 1) * r); o.height = Math.round((y1 - y0 + 1) * r); o.getContext('2d').drawImage(c, Math.round(x0 * r), Math.round(y0 * r), o.width, o.height, 0, 0, o.width, o.height); return o; };
      const pack = (c, q) => { c = trim(c); const sc = Math.min(1, 1500 / c.width), o = document.createElement('canvas'); o.width = Math.round(c.width * sc); o.height = Math.round(c.height * sc); const g = o.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height); g.drawImage(c, 0, 0, o.width, o.height); return { u: o.toDataURL('image/jpeg', q), w: o.width, h: o.height }; };
      const fileCanvases = async f => { if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') { const lib = await A._loadPdf(), doc = await lib.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise, out = []; for (let i = 1; i <= Math.min(doc.numPages, 4); i++) { const pg = await doc.getPage(i), vp = pg.getViewport({ scale: 2 }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; out.push(c); } return out; }
        const bmp = await createImageBitmap(f), c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0); return [c]; };
      m.el.querySelector('#xtImgF').onchange = ev => { const fl = [...ev.target.files]; ev.target.value = ''; if (!fl.length) return; A.run(null, async () => { let add = []; for (const f of fl) { try { add = add.concat((await fileCanvases(f)).map(c => pack(c, 0.7))); } catch (er) { A.toast(f.name + ': ' + er.message, 'err'); } }
        if (!add.length) return; let all = ((sp.x || {}).img || []).concat(add).slice(0, 6); if (all.reduce((a, i) => a + i.u.length, 0) > 1400000) { A.toast('الملف كبير — قد يبطئ الحفظ؛ يُفضّل ملف أقل صفحات', 'err'); } xs().img = all; cnt(); read(); A.toast('أُضيف الملف كما هو (' + AR(add.length) + ' صورة)', 'ok'); }); };
      const cnt = () => { m.el.querySelector('#xtCnt').textContent = '(' + AR((((sp.x || {}).qt) || []).length) + ' سؤال)'; drawImgs(); };
      const read = () => { const x = xs(); x.hand = q('hand').checked; x.handPos = q('handPos').value; x.graderPos = q('graderPos').value; x.gW = +q('gW').value || 78; x.gH = +q('gH').value || 15; ['hW', 'hH', 'hFs', 'gPt', 'gPb', 'gGp', 'gFs'].forEach(k => { const v = q(k).value; if (v === '' || !isFinite(+v)) delete x[k]; else x[k] = +v; }); x.hAl = q('hAl').value; x.gAl = q('gAl').value; x.seat = q('seat').checked; x.seatN = +q('seatN').value || 5; x.grader = q('grader').checked; x.rev = q('rev').checked && x.grader; x.notes = { on: q('notes').checked, pos: q('npos').value, label: q('nlabel').value.trim(), lines: q('nlines').checked }; x.qtCols = +q('qtCols').value || 0; x.qtFs = +q('qtFs').value || 0; x.qtFrom = Math.max(1, +q('qtFrom').value || 1); if (!x.qt || !x.qt.length) delete x.qt; if (!x.img || !x.img.length) delete x.img; if (!x.hand && !x.seat && !x.grader && !x.notes.on && !x.qt && !x.img) delete sp.x; drawVw(); };
      m.el.querySelectorAll('#peXt [data-xk]').forEach(i => { i.onchange = read; if (i.tagName === 'INPUT' && i.type !== 'checkbox') i.oninput = read; });
      m.el.querySelector('#xtClr').onclick = () => { if (sp.x) { delete sp.x.qt; delete sp.x.img; } cnt(); read(); };
      const addQ = list => { xs().qt = (xs().qt || []).concat(list).slice(0, 100); cnt(); read(); };
      m.el.querySelector('#xtFile').onchange = ev => { const fl = [...ev.target.files]; ev.target.value = ''; if (!fl.length) return;
        if (!A._readQFiles) return A.toast('قارئ الملفات غير متاح', 'err');
        const w = A.modal(`<h3>أسئلة من ملف</h3><div id="xfR" class="small" role="status" aria-live="polite">جارٍ قراءة الملفات…</div><div id="xfL"></div>`, { cls: 'wide' }); A._ocrProg = t => { const r = w.el.querySelector('#xfR'); if (r) r.textContent = t; };
        (async () => { let R; try { R = await A._readQFiles(fl); } catch (er) { w.el.querySelector('#xfR').textContent = 'تعذّرت القراءة: ' + er.message; return; } finally { A._ocrProg = null; if (A._ocrDone) A._ocrDone(); }
          const Q = (R.qs || []).filter(x => x.body && ['mcq', 'tf', undefined, null, ''].includes(x.qtype) || (x.body && (x.options || []).length));
          w.el.querySelector('#xfR').textContent = (R.rep || []).join(' · ');
          if (!Q.length) { w.el.querySelector('#xfL').innerHTML = A.emptyBox('لم تُستخرج أسئلة اختيار من الملف — جرّب «لصق نص» أو ملفاً أوضح'); return; }
          const ocr = Q.some(x => x._ocr);
          w.el.querySelector('#xfL').innerHTML = (ocr ? '<p class="small" style="color:#b45309">القراءة ضوئية: راجع النصوص وصحّحها قبل الإضافة.</p>' : '') + `<div class="scroll" style="max-height:50vh">${Q.map((x, i) => `<div style="padding:6px 0;border-bottom:1px solid #eef2f8"><label class="chk small"><input type="checkbox" data-i="${i}" checked> <b>${AR(i + 1)}</b></label><textarea class="in" data-b="${i}" rows="2" dir="auto" style="margin:4px 0">${esc(x.body)}</textarea><textarea class="in" data-o="${i}" rows="${Math.max(2, (x.options || []).length)}" dir="auto" placeholder="الخيارات: كل خيار في سطر">${esc((x.options || []).map(o => o.t).join('\n'))}</textarea>${(x.options || []).some(o => o.ok) ? `<span class="small muted">الإجابة المكتشفة: ${esc((x.options || []).filter(o => o.ok).map(o => o.t).join('، '))}</span>` : ''}</div>`).join('')}</div><label class="chk small" style="margin-top:8px"><input type="checkbox" id="xfK" checked> اضبط مفتاح النموذج (أ) من الإجابات المكتشفة</label><div class="acts"><button class="btn ok" id="xfGo">إضافة المحدد إلى الورقة</button></div>`;
          w.el.querySelector('#xfGo').onclick = () => { const ids = [...w.el.querySelectorAll('#xfL input[data-i]:checked')].map(i => +i.dataset.i); if (!ids.length) return A.toast('اختر سؤالاً واحداً على الأقل', 'err');
            const pick = ids.map(i => ({ src: Q[i], b: w.el.querySelector(`[data-b="${i}"]`).value.trim(), o: w.el.querySelector(`[data-o="${i}"]`).value.split('\n').map(l => l.trim()).filter(Boolean) })).filter(x => x.b), start = ((xs().qt || []).length) + (xs().qtFrom || 1) - 1;
            if (w.el.querySelector('#xfK').checked) { const qs2 = DinaOMR.expand(sp).qs; pick.forEach((x, j) => { const qi = start + j, Qs = qs2[qi]; if (!Qs || Qs.teacher) return; const k = (x.src.options || []).findIndex(o => o.ok); if (k >= 0 && k < Qs.n) { e.models[0].answers = e.models[0].answers || []; while (e.models[0].answers.length <= qi) e.models[0].answers.push(-1); e.models[0].answers[qi] = k; } }); }
            addQ(pick.map(x => ({ b: x.b, o: x.o }))); w.close(); A.toast('أُضيف ' + AR(pick.length) + ' سؤال إلى الورقة', 'ok'); }; })(); };
      m.el.querySelector('#xtPaste').onclick = () => { const d = A.modal(`<h3>لصق أسئلة جاهزة</h3><p class="sub">افصل بين الأسئلة بسطر فارغ. السطر الأول نص السؤال، والأسطر التالية الخيارات (يُحذف ترقيم أ) ب) 1) تلقائياً).</p><textarea class="in" id="xpT" rows="12" dir="rtl" placeholder="ما عاصمة المملكة العربية السعودية؟&#10;الرياض&#10;جدة&#10;مكة&#10;الدمام&#10;&#10;السؤال الثاني …"></textarea><div class="acts"><button class="btn ok" id="xpGo">إضافة</button></div>`, { cls: 'wide' });
        d.el.querySelector('#xpGo').onclick = () => { const out = d.el.querySelector('#xpT').value.split(/\n\s*\n/).map(b => b.split('\n').map(l => l.trim()).filter(Boolean)).filter(a => a.length).map(a => ({ b: a[0].replace(/^[\d٠-٩]+\s*[-.)؟]\s*/, ''), o: a.slice(1).map(l => l.replace(/^(\(?[أ-ي]\)|\(?[A-Fa-f]\)|[\d٠-٩]+[-.)])\s*/, '')) })); if (!out.length) return A.toast('لا أسئلة في النص', 'err'); addQ(out); d.close(); }; };
      m.el.querySelector('#xtBank').onclick = async ev => A.run(ev.currentTarget, async () => { const sid = m.el.querySelector('#peS').value; const all = (await api.list('questions', { school_id: S.school.id, subject_id: sid }, { order: 'created_at' })).filter(x => ['mcq', 'tf'].includes(x.qtype));
        const d = A.modal(`<h3>اختيار أسئلة من البنك</h3><input class="in" id="xbQ" placeholder="بحث في نص السؤال" style="margin-bottom:6px"><div class="scroll" id="xbL" style="max-height:52vh">${all.length ? all.map((x, i) => `<label class="chk small" style="display:block;padding:4px 0;border-bottom:1px solid #eef2f8"><input type="checkbox" data-i="${i}"> ${esc(String(x.body).slice(0, 140))} <span class="faint">(${x.qtype === 'tf' ? 'صح/خطأ' : AR((x.options || []).length) + ' خيارات'})</span></label>`).join('') : A.emptyBox('لا أسئلة اختيار في بنك هذه المادة')}</div><label class="chk small" style="margin-top:8px"><input type="checkbox" id="xbK" checked> اضبط مفتاح النموذج (أ) من الإجابات الصحيحة في البنك</label><div class="acts"><button class="btn ok" id="xbGo">إضافة المحدد</button></div>`, { cls: 'wide' });
        d.el.querySelector('#xbQ').oninput = e2 => { const t = A.normKey(e2.target.value); d.el.querySelectorAll('#xbL label').forEach(l => l.style.display = !t || A.normKey(l.textContent).includes(t) ? '' : 'none'); };
        d.el.querySelector('#xbGo').onclick = () => { const ids = [...d.el.querySelectorAll('#xbL input:checked')].map(i => +i.dataset.i); if (!ids.length) return A.toast('اختر سؤالاً واحداً على الأقل', 'err'); const pick = ids.map(i => all[i]), start = ((xs().qt || []).length) + (xs().qtFrom || 1) - 1;
          if (d.el.querySelector('#xbK').checked) { const qs2 = DinaOMR.expand(sp).qs; pick.forEach((x, j) => { const qi = start + j, Q = qs2[qi]; if (!Q || Q.teacher || x.qtype !== 'mcq') return; const k = (x.options || []).findIndex(o => o.ok); if (k >= 0 && k < Q.n) { e.models[0].answers = e.models[0].answers || []; while (e.models[0].answers.length <= qi) e.models[0].answers.push(-1); e.models[0].answers[qi] = k; } }); }
          addQ(pick.map(x => ({ b: x.body, o: x.qtype === 'mcq' ? (x.options || []).map(o => o.t) : [] }))); d.close(); }; });
      const defSnap = () => { const x = JSON.parse(JSON.stringify(sp.x || {})); delete x.qt; delete x.img; delete x.qtFrom; const h = JSON.parse(JSON.stringify(sp.h || {})); delete h.term; delete h.termTxt; delete h.dur; delete h.total; return { x, h }; };
      const ds = () => { m.el.querySelector('#xtDs').textContent = defSrc(); };
      m.el.querySelector('#xtDefMe').onclick = () => { A.LS.set(defKey(), JSON.stringify(defSnap())); ds(); A.toast('حُفظ كافتراضي لاختباراتك الجديدة', 'ok'); };
      const sc = m.el.querySelector('#xtDefSc'); if (sc) sc.onclick = ev => A.run(ev.currentTarget, async () => { const settings = { ...(S.school.settings || {}), paper_def: defSnap() }; const r = await api.updateSchool(S.school.id, { settings }); S.school.settings = (r && r.settings) || settings; ds(); A.toast('حُفظ كافتراضي للمدرسة', 'ok'); });
      m.el.querySelector('#xtDefRs').onclick = ev => A.run(ev.currentTarget, async () => { A.LS.set(defKey(), ''); if (S.me.is_owner && ((S.school.settings || {}).paper_def) && await A.confirmBox('إلغاء الافتراضي المحفوظ للمدرسة أيضاً؟', 'إلغاء', false)) { const settings = { ...(S.school.settings || {}) }; delete settings.paper_def; const r = await api.updateSchool(S.school.id, { settings }); S.school.settings = (r && r.settings) || settings; } ds(); A.toast('أُعيد الافتراضي — يسري على الاختبارات الجديدة', 'ok'); });
      ds(); load(); }
    { const hq = k => m.el.querySelector(`[data-hk="${k}"]`), hs = k => m.el.querySelector(`[data-hs="${k}"]`), HK = ['term', 'termTxt', 'year', 'dur', 'total', 'extra', 'num', 'dl', 'dc', 'dm'], HS = ['subject', 'kind', 'date'];
      const dpv = () => { const el = m.el.querySelector('#peDp'), dv = (m.el.querySelector('#peD') || {}).value || new Date().toISOString().slice(0, 10); if (el) el.innerHTML = 'مثال: <bdi>' + fmtDate(dv, sp.h || {}, sp.lang === 'en') + '</bdi>'; };
      const hload = () => { const h = sp.h || {}; HK.forEach(k => hq(k).value = h[k] || ''); HS.forEach(k => hs(k).checked = (h.show || {})[k] !== false); m.el.querySelector('#peHdT').style.display = h.term === 'custom' ? '' : 'none'; };
      const hread = () => { const h = {}; HK.forEach(k => { const v = hq(k).value.trim(); if (v) h[k] = v; }); if (h.term !== 'custom') delete h.termTxt; const sh = {}; HS.forEach(k => { if (!hs(k).checked) sh[k] = false; }); if (Object.keys(sh).length) h.show = sh; if (Object.keys(h).length) sp.h = h; else delete sp.h; m.el.querySelector('#peHdT').style.display = h.term === 'custom' ? '' : 'none'; dpv(); drawVw(); };
      m.el.querySelectorAll('#peHd [data-hk],#peHd [data-hs]').forEach(i => { i.onchange = hread; if (i.tagName === 'INPUT' && i.type !== 'checkbox') i.oninput = hread; });
      ['#peS', '#peK', '#peD'].forEach(id => m.el.querySelector(id).addEventListener('change', () => { dpv(); drawVw(); })); hload(); }
    m.el.querySelector('#peFill').onchange = drawVw; window.addEventListener('resize', drawVw); m.el.querySelector('#peT').addEventListener('input', drawVw);
    drawP();
    m.el.querySelector('#peGo').onclick = ev => A.run(ev.currentTarget, async () => {
      const title = m.el.querySelector('#peT').value.trim(); if (!title) throw new Error('اكتب اسم الاختبار');
      sp.lang = m.el.querySelector('#peL').value;
      const n = sp.parts.reduce((a, p) => a + (+p.count || 0), 0); if (!n || n > 100) throw new Error('عدد الأسئلة بين ١ و١٠٠'); if (!DinaOMR.capacity(sp)) throw new Error('الأسئلة أكبر من سعة ورقة تظليل واحدة — قلّل عدد الأسئلة أو بدائل المزاوجة');
      const ids = $$('#peC input:checked', m.el).map(i => i.value); if (!ids.length) throw new Error('اختر فصلاً واحداً على الأقل');
      { const pr = (e.spec || {}).printed; if (!isNew && pr && DinaOMR.sig(sp) !== pr) { if (!(await A.confirmBox('غيّرتَ <b>تخطيط الورقة</b> (الأبعاد أو الأعمدة أو عدد الأسئلة) بعد أن طُبعت أوراق بالتخطيط السابق.<br>الأوراق المطبوعة سابقاً <b>لن تُقرأ آلياً بشكل صحيح</b> بعد هذا التعديل، وتحتاج إعادة طباعة.<br>هل تريد المتابعة؟', 'متابعة التعديل', true))) return; delete sp.printed; } }
      const qs = DinaOMR.expand(sp).qs, nm = +m.el.querySelector('#peM').value;
      const models = MODELS.slice(0, nm).map((x, i) => ({ name: x, answers: Array.from({ length: n }, (_, q) => { const v = ((e.models[i] || {}).answers || [])[q]; return !qs[q].teacher && v != null && v >= 0 && v < qs[q].n ? v : -1; }) }));
      const mcq = sp.parts.filter(p => p.type === 'mcq').map(p => +p.options || 4);
      const row = { title, subject_id: m.el.querySelector('#peS').value, kind: m.el.querySelector('#peK').value, exam_date: m.el.querySelector('#peD').value || null, n_questions: n, n_options: Math.max(2, Math.min(5, mcq.length ? Math.max(...mcq) : 4)), spec: sp, class_ids: ids, models, weights: Array.from({ length: n }, (_, q) => qs[q].teacher ? qs[q].max : (e.weights[q] ?? 1)), skills: Array.from({ length: n }, (_, q) => e.skills[q] || null), teachers: $$('#peTs input:checked', m.el).map(i => i.value), ...(opt.import && isNew ? { source: { import: true } } : {}) };
      let saved; if (isNew) saved = (await api.ins('paper_exams', { ...row, school_id: S.school.id, section_id: S.sectionId, teacher_id: S.me.id }))[0]; else saved = (await api.upd('paper_exams', e.id, row)) || { ...e, ...row };
      m.close(); st = { view: 'exam', exam: saved, tab: opt.import ? 'grade' : isNew ? 'key' : st.tab }; V.paper(root);
    });
  }

  // ---------- تحليل اختبار إلكتروني (من بنك الاختبارات) ----------
  async function fromQuiz(root) {
    const qz = (await api.list('quizzes', { school_id: S.school.id }, { order: 'created_at', desc: true })).filter(z => z.status !== 'draft' && (lead() || z.teacher_id === S.me.id));
    const m = A.modal(`<h3>تحليل اختبار إلكتروني</h3><p class="sub">تُنقل محاولات الطلاب (أفضل محاولة لكل طالب) إلى محرك التحليل: توزيع الدرجات، الصعوبة والتمييز، المهارات، التقرير الشامل والإرسال. أسئلة الاختيار من متعدد والصح والخطأ تُحلَّل بالبدائل، وبقية الأنواع بالدرجة.</p>
      ${qz.length ? `<div class="field"><label for="qzS">الاختبار</label><select class="in" id="qzS">${qz.map(z => `<option value="${z.id}">${esc(z.title)} — ${esc(A.subjName(z.subject_id) || '')}</option>`).join('')}</select></div><div class="acts"><button class="btn" id="qzGo">تحليل</button></div>` : A.emptyBox('لا توجد اختبارات إلكترونية منشورة', 'أنشئها من تبويب «الاختبارات الإلكترونية وأوراق العمل».')}`, { cls: 'wide' });
    const go = m.el.querySelector('#qzGo'); if (!go) return;
    go.onclick = ev => A.run(ev.currentTarget, async () => {
      const z = qz.find(x => x.id === m.el.querySelector('#qzS').value);
      const qb = await api.list('questions', { id: z.question_ids }); const Qs = z.question_ids.map(id => qb.find(q => q.id === id)).filter(Boolean);
      if (!Qs.length) throw new Error('لا توجد أسئلة في هذا الاختبار');
      const at = await api.list('quiz_attempts', { quiz_id: z.id }); if (!at.length) throw new Error('لا توجد محاولات للطلاب بعد');
      const best = {}; at.forEach(a => { const k = A.normKey(a.student_name) + '|' + a.class_id; if (!best[k] || a.score >= best[k].score) best[k] = a; });
      // الأقسام: كل سؤال بنوعه، ونجمع المتتالي من النوع نفسه
      const parts = []; Qs.forEach(q => { const t = q.qtype === 'mcq' ? 'mcq' : q.qtype === 'tf' ? 'tf' : 'mcq', o = q.qtype === 'mcq' ? Math.max(2, Math.min(5, (q.options || []).length || 4)) : 2; const last = parts[parts.length - 1]; if (last && last.type === t && (t === 'tf' || last.options === o)) last.count++; else parts.push({ type: t, count: 1, options: o }); });
      const key = Qs.map(q => q.qtype === 'mcq' ? (q.options || []).findIndex(o => o.ok) : q.qtype === 'tf' ? (/^(صواب|صح|true)/i.test(String(q.answer)) ? 0 : 1) : -1);
      const markMode = Qs.some(q => q.qtype !== 'mcq' && q.qtype !== 'tf');
      const cls = [...new Set(Object.values(best).map(a => a.class_id).filter(Boolean))];
      const ex = (await api.ins('paper_exams', { school_id: S.school.id, section_id: S.sectionId, teacher_id: S.me.id, title: 'تحليل: ' + z.title, subject_id: z.subject_id, kind: 'quiz', n_questions: Qs.length, n_options: 4, spec: { lang: 'ar', parts }, class_ids: cls.length ? cls : (z.class_ids || []), models: [{ name: 'A', answers: key }], weights: Qs.map(q => +q.points || 1), skills: Qs.map(q => q.lesson_id ? { lesson_id: q.lesson_id, name: q.skill || null } : (q.skill ? { name: q.skill } : null)), source: { quiz_id: z.id } }))[0];
      const R = await roster(ex);
      const rows = Object.values(best).map(a => { const ans = Qs.map(q => { const v = (a.answers || {})[q.id]; if (q.qtype === 'mcq') return v === undefined || v === '' ? -1 : +v; if (q.qtype === 'tf') return v === 'صواب' ? 0 : v === 'خطأ' ? 1 : -1; return -1; });
        const marks = markMode ? Qs.map((q, i) => { const pq = (a.per_q || {})[q.id]; if (q.qtype === 'mcq' || q.qtype === 'tf') return ans[i] >= 0 && ans[i] === key[i] ? (+q.points || 1) : 0; return pq && pq.score != null ? +pq.score : pq && pq.ok ? (+q.points || 1) : 0; }) : null;
        const s = R.find(x => A.normKey(x.full_name) === A.normKey(a.student_name) && x.class_id === a.class_id), [score, mx] = scoreOf(ex, 'A', ans, marks);
        return { exam_id: ex.id, student_id: s ? s.id : null, student_name: a.student_name, class_id: a.class_id, model: 'A', answers: ans, marks, score, max_score: mx, absent: false, skey: skey(s && s.id, a.student_name, a.class_id), updated_at: new Date().toISOString() }; });
      await upsRes(ex, rows);
      m.close(); A.toast(`نُقلت ${AR(rows.length)} نتيجة للتحليل`, 'ok'); st = { view: 'exam', exam: ex, tab: 'results' }; V.paper(root);
    });
  }

  // ===================== صفحة الاختبار =====================
  async function examView(root) {
    const e = st.exam, ed = canEdit(e);
    const tabs = [['key', 'نماذج الإجابة'], ['sheets', 'طباعة الأوراق'], ['grade', 'التصحيح والاستيراد'], ['results', 'النتائج'], ['items', 'تحليل البنود'], ['skills', 'تحليل المهارات'], ['report', 'التقرير والإرسال'], ['share', 'أولياء الأمور']].concat(A.tfeat('examvoid') ? [['log', 'سجل الدرجات']] : []);
    root.innerHTML = `<div class="pp-wrap"><div class="head" style="margin-top:6px"><div class="grow"><button class="btn ghost sm" id="peBack">→ كل الاختبارات</button><h2 style="margin:8px 0 0">${esc(e.title)}</h2><p class="sub" style="margin:2px 0 0">${esc(A.subjName(e.subject_id) || '')} · ${KINDS[e.kind] || ''} · ${AR(e.n_questions)} سؤالاً (${esc(specOf(e).parts.map(p => `${QT[p.type || 'mcq']} ${AR(p.count)}`).join('، '))})${isEn(e) ? ' · English' : ''} · ${esc(e.class_ids.map(clsName).join('، '))}${e.exam_date ? ' · ' + AR(e.exam_date) : ''}</p></div>${ed ? '<button class="btn ghost sm" id="peEd">تعديل البيانات والأقسام والمعلمين</button>' : ''}</div>
      <div class="tabs" id="peTabs">${tabs.map(([k, l]) => `<button data-t="${k}" class="${st.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div><div id="peB"><div class="spinner"></div></div></div>`;
    $('#peBack', root).onclick = async () => { await flushKey(e); st = { view: 'list' }; V.paper(root); };
    const eb = $('#peEd', root); if (eb) eb.onclick = async () => { await flushKey(e); editExam(e, root); };
    const box = $('#peB', root), body = () => { const t = st.tab, tok = (body.n = (body.n || 0) + 1); box.innerHTML = '<div class="spinner"></div>'; const fn = ({ key: tKey, sheets: tSheets, grade: tGrade, results: tResults, items: tItems, skills: tSkills, report: tReport, share: tShare, log: tLog })[t]; Promise.resolve(fn(box, e, root)).catch(err => { if (tok === body.n) box.innerHTML = A.emptyBox('تعذّر التحميل', esc(err.message)); }); };
    $$('#peTabs button', root).forEach(b => b.onclick = async () => { if (st.tab === b.dataset.t) return; if (st.tab === 'key') await flushKey(e); st.tab = b.dataset.t; $$('#peTabs button', root).forEach(x => x.classList.toggle('on', x === b)); body(); });
    body();
    // تحميل مسبق في الخلفية لتكون التبويبات فورية
    roster(e).catch(() => {}); resOf(e).catch(() => {});
  }
  const saveExam = async (e, patch) => { const r = await api.upd('paper_exams', e.id, patch); Object.assign(e, r || patch); xinv(e); };

  // ---------- نماذج الإجابة والدرجات والمهارات ----------
  // ===== اعتماد الأسئلة المُدخلة فقط + حالة تحرير المفتاح (حفظ/تراجع/إعادة) =====
  const KSM = new WeakMap();
  const stateOf = e => JSON.stringify({ models: e.models, weights: e.weights, skills: e.skills, voids: e.voids || {}, ak: specOf(e).ak || null });
  const ksOf = e => { let k = KSM.get(e); if (!k) { k = { hist: [], fut: [], dirty: false, saving: false, again: false, manual: false, savedAt: null, t: null, base: stateOf(e), abase: specOf(e).ak || null, ui: null }; KSM.set(e, k); } return k; };
  const applyState = (e, s) => { const o = JSON.parse(s); e.models = o.models; e.weights = o.weights; e.skills = o.skills; e.voids = o.voids; const sp = { ...specOf(e) }; if (o.ak) sp.ak = o.ak; else delete sp.ak; e.spec = sp; xinv(e); };
  const autoOn = () => A.LS.get('pp_as') !== '0';
  const f2n = x => Math.round(x * 100) / 100;
  const rng = a => { const o = []; let i = 0; while (i < a.length) { let j = i; while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++; o.push(j > i ? a[i] + '–' + a[j] : '' + a[i]); i = j + 1; } return o; };
  // الأسئلة: معتمدة (لها إجابة في كل النماذج أو مقالية) / غير مُدخلة (تُستبعد أو تُحسب صفراً حسب الإعداد) / ملغاة يدوياً
  function approval(e) {
    const qs = QS(e), en = akMode(e) === 'entered', by = []; let q0 = 0, nOk = 0, nEx = 0, nVo = 0, nDel = 0, nZero = 0, nWarn = 0, marks = 0; const zq = [];
    specOf(e).parts.forEach((p, pi) => { const c = +p.count || 0, o = [], x = [], v = [], d = [], z = [], wn = []; let mk = 0;
      for (let q = q0; q < q0 + c; q++) { const un = !entQ(e, qs[q] || {}, q), vo = (e.voids || {})[q];
        if (vo === 'skip') d.push(q - q0 + 1); else if (vo) { v.push(q - q0 + 1); mk += W(e, q); } else if (un && en) x.push(q - q0 + 1); else { o.push(q - q0 + 1); mk += W(e, q); if (un) wn.push(q - q0 + 1); else if (!(+W(e, q) > 0)) { z.push(q - q0 + 1); zq.push(q); } } }
      by.push({ pi, type: p.type || 'mcq', c, o, x, v, d, z, wn, mk: f2n(mk) }); nOk += o.length; nEx += x.length; nVo += v.length; nDel += d.length; nZero += z.length; nWarn += wn.length; marks += mk; q0 += c; });
    return { by, nOk, nEx, nVo, nDel, nZero, zq, nWarn, en, marks: f2n(marks), total: qs.length };
  }
  const apLine = (e, a, pre) => { const t = (arr, k) => a.by.filter(b => b[k].length).map(b => `<span class="nowrap">القسم ${AR(b.pi + 1)}: ${rng(b[k]).map(AR).join('، ')}</span>`).join(' · ');
    return `<div class="pk-ap"><span class="pill st-approved">✓ معتمد: <b>${AR(a.nOk)}</b> سؤالاً · مجموع الدرجات <b>${AR(a.marks)}</b></span>
      ${a.nEx ? `<span class="pill st-submitted">✗ غير معتمد (لم تُدخل إجابته): <b>${AR(a.nEx)}</b> سؤالاً — مستبعدة من النموذج والدرجة</span>` : ''}
      ${a.nWarn ? `<span class="pill st-returned">⚠ لم تُدخل إجابتها وتُحسب صفراً: <b>${AR(a.nWarn)}</b></span>` : ''}
      ${a.nVo ? `<span class="pill st-returned">⊘ ملغى (درجته كاملة للجميع): <b>${AR(a.nVo)}</b></span>` : ''}${a.nDel ? `<span class="pill st-empty">🗑 محذوف من التصحيح: <b>${AR(a.nDel)}</b></span>` : ''}${a.nZero ? `<span class="pill st-returned">⚠ معتمد بدرجة صفر: <b>${AR(a.nZero)}</b> <button class="btn sm" id="kZ" type="button" style="margin-inline-start:6px">ضبط درجتها</button></span>` : ''}</div>
      ${a.nEx ? `<p class="small muted" style="margin:2px 0 0">غير المعتمد — ${t(e, 'x')}</p>` : ''}${a.nWarn ? `<p class="small muted" style="margin:2px 0 0">تُحسب صفراً — ${t(e, 'wn')}</p>` : ''}${a.nVo ? `<p class="small muted" style="margin:2px 0 0">الملغى — ${t(e, 'v')}</p>` : ''}${a.nDel ? `<p class="small muted" style="margin:2px 0 0">المحذوف (تبقى الورقة كما هي ولا يُحسب في الدرجة) — ${t(e, 'd')}</p>` : ''}${a.nZero ? `<p class="small muted" style="margin:2px 0 0">درجتها صفر فلن تُضيف للمجموع — ${t(e, 'z')}</p>` : ''}`; };
  async function keySave(e, o) {
    const ks = ksOf(e); clearTimeout(ks.t); if (o && o.manual) ks.manual = true;
    if (ks.saving) { ks.again = true; return; }
    ks.saving = true; const manual = ks.manual; ks.manual = false; ks.ui && ks.ui('saving');
    try { const snap = stateOf(e), patch = { models: e.models, weights: e.weights, skills: e.skills, voids: e.voids || {} };
      if ((specOf(e).ak || null) !== (ks.abase || null)) patch.spec = specOf(e);
      await api.upd('paper_exams', e.id, patch); ks.abase = specOf(e).ak || null; ks.base = snap; xinv(e);
      const n = await rescore(e, 'تعديل المفتاح أو الدرجات أو إلغاء سؤال'); ks.dirty = stateOf(e) !== snap; ks.savedAt = new Date(); ks.ui && ks.ui('saved', { n, manual });
    } catch (err) { ks.ui && ks.ui('err'); A.toast(err.message || 'تعذّر الحفظ', 'bad'); }
    finally { ks.saving = false; if (ks.again) { ks.again = false; keySave(e); } }
  }
  // عند مغادرة تبويب المفتاح أو الصفحة: لا يضيع شيء
  async function flushKey(e) {
    const ks = KSM.get(e); if (!ks || !ks.dirty) return;
    for (let i = 0; i < 50 && ks.saving; i++) await new Promise(r => setTimeout(r, 100));
    if (!ks.dirty) return;
    if (autoOn() || await A.confirmBox('لديك تعديلات غير محفوظة في نموذج الإجابة. هل تحفظها قبل المغادرة؟', 'حفظ')) { await keySave(e, { manual: false }); for (let i = 0; i < 50 && ks.saving; i++) await new Promise(r => setTimeout(r, 100)); }
    else { applyState(e, ks.base); ks.dirty = false; ks.hist = []; ks.fut = []; }
  }
  const pkCss = () => { if (document.getElementById('pkcols-css')) return; const s = document.createElement('style'); s.id = 'pkcols-css'; s.textContent = `
.pk-cols{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(252px,1fr);gap:6px 12px;overflow-x:auto;padding:2px 2px 6px;scrollbar-width:thin}
.pk-cols .pk-row{flex-wrap:wrap;min-width:0}.pk-cols .pk-s,.pk-cols .pk-v{flex:1 1 100%;width:auto}.pk-cols .pk-opts{flex-wrap:wrap}
.pk-row.pk-d{border-style:dashed;border-color:#b42318;background:#fff5f4}.pk-row.pk-d .pk-n,.pk-row.pk-d .pk-opts{text-decoration:line-through;opacity:.55}.pk-act{display:flex;gap:4px;align-items:center;flex:1 1 100%;flex-wrap:wrap}.pk-act .btn{padding:2px 8px;min-height:30px}
.pk-row.pk-x{opacity:.55;border-style:dashed;background:#f7f9fc}.pk-row.pk-x:focus-within,.pk-row.pk-x:hover{opacity:1}
.pk-ap{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 4px}.pk-ap .pill{white-space:normal}.pk-bar{display:flex;gap:8px 14px;flex-wrap:wrap;align-items:center;margin:6px 0 10px;padding:8px 10px;border:1px solid var(--border);border-radius:12px;background:#f7f9fc}
.pk-bar label{display:inline-flex;gap:6px;align-items:center}.pk-bar select.in{padding:3px 6px;width:auto;min-width:0}.nowrap{white-space:nowrap}
.pk-sum{width:100%;border-collapse:collapse;margin:8px 0}.pk-sum th,.pk-sum td{border-bottom:1px solid #e3e9f2;padding:6px 8px;text-align:right}
@media (max-width:480px){.pk-cols{grid-auto-columns:minmax(86%,1fr)}}`; document.head.appendChild(s); };
  const kSumHTML = (e, a) => `<div class="pk-ap"><span class="pill st-approved">✓ المعتمد: <b>${AR(a.nOk)}</b> سؤالاً · الدرجة الكلية <b>${AR(a.marks)}</b></span>${a.nEx ? `<span class="pill st-submitted">✗ غير معتمد: <b>${AR(a.nEx)}</b></span>` : ''}${a.nVo ? `<span class="pill st-returned">⊘ ملغى: <b>${AR(a.nVo)}</b></span>` : ''}${a.nDel ? `<span class="pill st-empty">🗑 محذوف: <b>${AR(a.nDel)}</b></span>` : ''}${a.nZero ? `<span class="pill st-returned">⚠ بدرجة صفر: <b>${AR(a.nZero)}</b></span>` : ''}</div>
    <table class="pk-sum"><thead><tr><th>القسم</th><th>المعتمد</th><th>درجاته</th><th>غير معتمد / محذوف</th></tr></thead><tbody>${a.by.map(b => `<tr><td>${AR(b.pi + 1)}: ${QT[b.type] || ''}</td><td><b>${AR(b.o.length)}</b> من ${AR(b.c)}</td><td>${AR(b.mk)}</td><td class="small">${b.x.length ? 'غير مُدخل: ' + rng(b.x).map(AR).join('، ') : ''}${b.x.length && b.v.length ? '<br>' : ''}${(b.x.length || b.v.length) && b.d.length ? '<br>' : ''}${b.v.length ? 'ملغى: ' + rng(b.v).map(AR).join('، ') : ''}${b.v.length && b.d.length ? '<br>' : ''}${b.d.length ? 'محذوف: ' + rng(b.d).map(AR).join('، ') : ''}${!b.x.length && !b.v.length && !b.d.length ? '—' : ''}</td></tr>`).join('')}</tbody></table>
    <p class="small muted">${a.nEx ? 'الأسئلة غير المعتمدة حُذفت من نموذج التصحيح: لا تُحسب في الدرجة ولا في التحليل ولا في أوراق الطلاب المصححة. أدخل إجابتها لاحقاً فتُعتمد تلقائياً.' : a.nWarn ? 'تنبيه: هناك أسئلة لم تُدخل إجابتها وتُحسب صفراً (الإعداد: «تُحسب كلها»).' : 'كل أسئلة النموذج معتمدة.'}</p>`;

  async function tKey(box, e, root) {
    const ed = canEdit(e), qs = QS(e), parts = specOf(e).parts, ks = ksOf(e), nQ = qs.length; let mi = 0; pkCss();
    while (e.weights.length < nQ) e.weights.push(1); while (e.skills.length < nQ) e.skills.push(null);
    const gk = (() => { const c = A.cls(e.class_ids[0]) || {}; return c.stage + '|' + c.grade_word; })();
    let lessons = []; try { lessons = await cget('le:' + e.subject_id + gk, () => api.list('curriculum', { school_id: S.school.id, subject_id: e.subject_id, grade_key: gk }, { order: 'sort' })); } catch (_) {}
    const num = (k, d) => { const v = A.LS.get(k); return v == null || v === '' ? d : +v; };
    const opt = { kc: num('pp_kc', 25), adv: A.LS.get('pp_ks') === '1', hid: A.LS.get('pp_kh') === '1' };
    const cur = () => e.models[mi]; const pOfQ = q => { let a = 0; for (let i = 0; i < parts.length; i++) { a += +parts[i].count || 0; if (q < a) return i; } return 0; }; ks.defP = ks.defP || {};
    const uni = (a, b) => { const v = []; for (let q = a; q < b; q++) if (!qs[q].teacher) v.push(+e.weights[q] || 0); return v.length && v.every(x => x === v[0]) ? v[0] : ''; };
    const snapPush = () => { ks.hist.push(stateOf(e)); if (ks.hist.length > 80) ks.hist.shift(); ks.fut = []; };
    const touch = () => { xinv(e); ks.dirty = true; ks.ui && ks.ui('dirty'); if (autoOn()) { clearTimeout(ks.t); ks.t = setTimeout(() => keySave(e), 700); } };
    const mut = fn => { snapPush(); fn(); touch(); };
    const live = sel => { const el = $(sel, box); return el && document.body.contains(el) ? el : null; };
    ks.ui = (k, d) => { const el = live('#kSt'); if (!el) return;
      const tm = ks.savedAt ? new Date(ks.savedAt).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }) : '';
      const T = { dirty: autoOn() ? ['● جارٍ الحفظ…', 'st-submitted'] : ['● تعديلات غير محفوظة — اضغط «حفظ واعتماد»', 'st-returned'], saving: ['⏳ جارٍ الحفظ…', 'st-submitted'], saved: ['✓ تم الحفظ ' + tm, 'st-approved'], err: ['⚠ تعذّر الحفظ — اضغط «حفظ واعتماد» للمحاولة', 'st-returned'], clean: ['✓ محفوظ', 'st-approved'] }[k];
      el.className = 'pill ' + T[1]; el.textContent = T[0];
      if (k === 'saved' && d) { const a = approval(e), rs = d.n ? ` · أُعيد احتساب درجات ${AR(d.n)} طالباً وسُجّل التغيير` : '';
        if (d.manual) { const mm = A.modal(`<h3>✓ تم حفظ واعتماد نموذج الإجابة</h3>${kSumHTML(e, a)}${rs ? `<p class="small">${rs.slice(3)}</p>` : ''}<div class="acts"><button class="btn" data-close>حسناً</button></div>`, { cls: 'wide' }); mm.el.querySelector('[data-close]').onclick = mm.close; }
        else A.toast(`حُفظ تلقائياً ✓ — معتمد ${AR(a.nOk)} سؤالاً (${AR(a.marks)} درجة)${a.nEx ? ` · غير معتمد ${AR(a.nEx)}` : ''}${a.nVo ? ` · ملغى ${AR(a.nVo)}` : ''}${rs}`, 'ok'); } };
    const refresh = () => { const ap = live('#kAp'); if (!ap) return; const a = approval(e), ah = apLine(e, a); if (ap.__h !== ah) { ap.innerHTML = ah; ap.__h = ah; }
      $$('.pk-row[data-r]', box).forEach(r => r.classList.toggle('pk-x', !entQ(e, qs[+r.dataset.r] || {}, +r.dataset.r)));
      const fl = cur().answers.filter((x, q) => x >= 0 && !(qs[q] || {}).teacher).length, fe = live('#kFill'); if (fe) fe.textContent = `${AR(fl)} من ${AR(qs.filter(Q => !Q.teacher).length)} مُدخلة في هذا النموذج`;
      const u = live('#kUn'), r2 = live('#kRe'); if (u) u.disabled = !ks.hist.length; if (r2) r2.disabled = !ks.fut.length; };
    const undo = () => { if (!ks.hist.length) return; ks.fut.push(stateOf(e)); applyState(e, ks.hist.pop()); touch(); draw(); A.toast('تم التراجع', 'ok'); };
    const redo = () => { if (!ks.fut.length) return; ks.hist.push(stateOf(e)); applyState(e, ks.fut.pop()); touch(); draw(); A.toast('تمت الإعادة', 'ok'); };
    const draw = () => {
      const m = cur(), a = approval(e); let q0 = 0; const dis = ed ? '' : 'disabled';
      box.innerHTML = `<div class="row" style="gap:8px;margin:12px 0 4px;flex-wrap:wrap;align-items:center"><div class="chip-filter" id="kM" style="margin:0">${e.models.map((x, i) => `<button data-i="${i}" class="${i === mi ? 'on' : ''}">نموذج ${x.name}</button>`).join('')}</div>
          <span class="pill" id="kSt" role="status" aria-live="polite"></span><span class="small muted" id="kFill"></span><div class="grow"></div>
          ${ed ? `<button class="btn ghost sm" id="kUn" title="تراجع (Ctrl+Z)">↶ تراجع</button><button class="btn ghost sm" id="kRe" title="إعادة (Ctrl+Y)">↷ إعادة</button>${mi > 0 ? `<button class="btn ghost sm" id="kCp">نسخ مفتاح نموذج A</button>` : ''}<button class="btn ghost sm" id="kPaste">لصق المفتاح</button><label class="btn ghost sm" style="cursor:pointer">📄 استيراد من ورقة تظليل<input type="file" id="kImp" accept="application/pdf,image/*" hidden></label><label class="btn ghost sm" style="cursor:pointer">📷 تصوير<input type="file" id="kCam" accept="image/*" capture="environment" hidden></label><button class="btn ok sm" id="kSv">${I.check || '✓'} حفظ واعتماد</button>` : ''}</div>
        <div id="kAp">${apLine(e, a)}</div>
        <div class="pk-bar" role="group" aria-label="إعدادات نموذج الإجابة">
          <label class="small">الأسئلة غير المُدخلة <select class="in" id="kAk" ${dis}><option value="entered" ${akMode(e) === 'entered' ? 'selected' : ''}>تُستبعد تلقائياً (الافتراضي)</option><option value="all" ${akMode(e) === 'all' ? 'selected' : ''}>تُحسب كلها (الفارغ صفر)</option></select></label>
          <label class="small">أسئلة العمود <select class="in" id="kKc">${[10, 15, 20, 25, 30, 40, 50, 0].map(v => `<option value="${v}" ${opt.kc === v ? 'selected' : ''}>${v ? AR(v) : 'القسم كله'}</option>`).join('')}</select></label>
          <label class="chk small"><input type="checkbox" id="kAdv" ${opt.adv ? 'checked' : ''}> المهارة والإلغاء</label>
          <label class="chk small"><input type="checkbox" id="kHid" ${opt.hid ? 'checked' : ''}> إخفاء غير المُدخلة</label>
          <label class="chk small"><input type="checkbox" id="kAs" ${autoOn() ? 'checked' : ''} ${dis}> حفظ تلقائي</label>
          ${ed ? `<span class="small" role="group" aria-label="درجة لمدى من الأسئلة" style="display:inline-flex;gap:4px;align-items:center;flex-wrap:wrap">درجة لمدى: ${parts.length > 1 ? `<select class="in" id="kRp" aria-label="القسم">${parts.map((p, i) => `<option value="${i}">القسم ${AR(i + 1)}</option>`).join('')}</select>` : ''} من <input class="in" id="kRa" type="number" min="1" max="${nQ}" style="width:62px"> إلى <input class="in" id="kRb" type="number" min="1" max="${nQ}" style="width:62px"> = <input class="in" id="kRm" type="number" step="0.25" min="0" style="width:70px" placeholder="الدرجة"><button class="btn ghost sm" id="kRg" type="button">تطبيق</button></span>` : ''}</div>
        ${parts.map((p, pi) => { const a0 = q0; q0 += +p.count || 0; const vis = []; for (let q = a0; q < q0; q++) if (!(opt.hid && !entQ(e, qs[q], q))) vis.push(q); const R = opt.kc > 0 ? Math.min(opt.kc, vis.length) : vis.length;
          return `<div class="sec-box pk-sec"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:6px"><b>القسم ${AR(pi + 1)}: ${QT[p.type || 'mcq']} <span class="small muted">— الأسئلة ${AR(a0 + 1)}–${AR(q0)}</span></b>${ed && p.type !== 'essay' ? `<span class="row" style="gap:4px"><label class="small">درجة كل سؤال في القسم <input class="in" type="number" step="0.25" min="0" data-pw="${pi}" value="${uni(a0, q0)}" placeholder="متفاوتة" style="width:84px"></label><button class="btn ghost sm" data-pwa="${pi}" data-a="${a0}" data-b="${q0}">تطبيق على القسم</button><span class="small muted">أو ${[0.5, 1, 2].map(v => `<button class="btn ghost sm" type="button" data-pwq="${pi}" data-v="${v}" data-a="${a0}" data-b="${q0}">${AR(v)}</button>`).join(' ')}</span></span>` : ''}</div>
          <div class="pk-cols" style="grid-template-rows:repeat(${Math.max(1, R)},auto)">${vis.map(q => { const Q = qs[q]; return `<div class="pk-row ${Q.teacher ? 'pk-essay' : ''} ${entQ(e, Q, q) ? '' : 'pk-x'} ${(e.voids || {})[q] ? 'pk-d' : ''}" data-r="${q}"><b class="pk-n">${qN(e, q)}</b>${Q.teacher ? `<div class="pk-opts"><span class="small">تصحيح يدوي · من ${AR(Q.max)}</span></div>` : `<div class="pk-opts ${Q.n > 6 ? 'many' : ''}">${Q.lab.map((L, k) => `<button class="pk-o ${m.answers[q] === k ? 'on' : ''}" data-q="${q}" data-k="${k}" ${dis} aria-pressed="${m.answers[q] === k}" aria-label="سؤال ${qNum(e, q)} ${L}">${L}</button>`).join('')}</div>`}
            <input class="in pk-w" type="number" step="0.25" min="0" data-w="${q}" value="${e.weights[q] ?? 1}" ${ed && !Q.teacher ? '' : 'disabled'} aria-label="درجة السؤال ${qNum(e, q)}">
            ${ed && A.tfeat('examvoid') ? `<div class="pk-act">${(e.voids || {})[q] ? `<span class="pill ${(e.voids || {})[q] === 'skip' ? 'st-empty' : 'st-returned'}">${(e.voids || {})[q] === 'skip' ? '🗑 محذوف من التصحيح' : '⊘ ملغى — درجة كاملة للجميع'}</span><button class="btn ghost sm" type="button" data-rs="${q}">استعادة</button>` : `<button class="btn ghost sm" type="button" data-dl="${q}" title="تبقى الورقة كما هي ويُحذف هذا السؤال من التصحيح والدرجة والتحليل" aria-label="حذف السؤال ${qNum(e, q)} من التصحيح">🗑 حذف</button><button class="btn ghost sm" type="button" data-cn="${q}" title="يُلغى السؤال ويُمنح كل الطلاب درجته كاملة" aria-label="إلغاء السؤال ${qNum(e, q)}">⊘ إلغاء</button>`}</div>` : ''}
            ${opt.adv ? `${A.tfeat('examvoid') ? `<select class="in pk-v" data-v="${q}" ${dis} aria-label="حالة السؤال ${qNum(e, q)}" title="إلغاء السؤال"><option value="">معتمد</option><option value="full" ${VD(e, q) === 'full' ? 'selected' : ''}>ملغى — درجة كاملة للجميع</option><option value="skip" ${(e.voids || {})[q] === 'skip' ? 'selected' : ''}>ملغى — يُستبعد من المجموع</option></select>` : ''}
            <select class="in pk-s" data-s="${q}" ${dis} aria-label="مهارة السؤال ${qNum(e, q)}"><option value="">— المهارة / الدرس —</option>${lessons.map(l => `<option value="${l.id}" ${((e.skills[q] || {}).lesson_id === l.id) ? 'selected' : ''}>${esc(l.lesson)}</option>`).join('')}<option value="__t" ${(e.skills[q] && !e.skills[q].lesson_id && e.skills[q].name) ? 'selected' : ''}>${e.skills[q] && !e.skills[q].lesson_id && e.skills[q].name ? esc(e.skills[q].name) : 'مهارة بنص حر…'}</option></select>` : ''}</div>`; }).join('') || '<span class="small muted">لا أسئلة للعرض</span>'}</div></div>`; }).join('')}
        <p class="small muted">الأسئلة مرتبة في أعمدة من الأعلى للأسفل (غيّر عدد الأسئلة في العمود من الإعدادات أعلاه). الباهتة = لم تُدخل إجابتها بعد. ${lessons.length ? '' : 'لربط الأسئلة بدروس المنهج أدخل الدروس من «الاختبارات ← المنهج والدروس»، أو اختر «مهارة بنص حر».'}</p>`;
      ks.ui(ks.saving ? 'saving' : ks.dirty ? 'dirty' : 'clean'); refresh();
      $$('#kM button', box).forEach(b => b.onclick = () => { mi = +b.dataset.i; draw(); });
      $$('.pk-o', box).forEach(b => b.onclick = () => { const q = +b.dataset.q, k = +b.dataset.k; let wset = false; mut(() => { cur().answers[q] = cur().answers[q] === k ? -1 : k; if (cur().answers[q] >= 0 && !(+e.weights[q] > 0) && !(e.voids || {})[q] && !qs[q].teacher) { e.weights[q] = ks.defP[pOfQ(q)] || ks.defW || 1; wset = true; } }); if (wset) { const wi = $(`[data-w="${q}"]`, box); if (wi) wi.value = e.weights[q]; } $$(`.pk-o[data-q="${q}"]`, box).forEach(x => { x.classList.toggle('on', +x.dataset.k === cur().answers[q]); x.setAttribute('aria-pressed', +x.dataset.k === cur().answers[q]); }); refresh(); });
      $$('[data-w]', box).forEach(i => i.onchange = () => { mut(() => { e.weights[+i.dataset.w] = Math.max(0, +i.value || 0); if (+i.value > 0) { ks.defW = +i.value; ks.defP[pOfQ(+i.dataset.w)] = +i.value; } }); refresh(); });
      box.onclick = ev => { const z = ev.target.closest && ev.target.closest('#kZ'); if (!z || !ed) return; const ap = approval(e), dv = ks.defW || 1;
        const mm = A.modal(`<h3>ضبط درجة الأسئلة المعتمدة بدرجة صفر</h3><p class="sub">${AR(ap.nZero)} سؤالاً أُدخلت إجابتها لكن درجتها صفر، فلا تُضيف شيئاً لمجموع الطالب.</p><label class="small">درجة كل سؤال منها <input class="in" id="zV" type="number" step="0.25" min="0" value="${dv}" style="width:90px"></label><div class="acts"><button class="btn ok" id="zGo">تطبيق</button><button class="btn ghost" id="zNo">إغلاق</button></div>`);
        mm.el.querySelector('#zNo').onclick = mm.close; mm.el.querySelector('#zGo').onclick = () => { const v = +mm.el.querySelector('#zV').value; if (!(v > 0)) return A.toast('اكتب درجة أكبر من صفر', 'err'); mm.close(); mut(() => { ap.zq.forEach(q => { e.weights[q] = v; }); ks.defW = v; }); draw(); A.toast(`ضُبطت درجة ${AR(ap.zq.length)} سؤالاً إلى ${AR(v)}`, 'ok'); }; };
      const setVoid = (q, v) => { const y = window.scrollY; mut(() => { e.voids = { ...(e.voids || {}) }; if (v) e.voids[q] = v; else delete e.voids[q]; }); draw(); window.scrollTo(0, y); A.toast(v === 'skip' ? `حُذف السؤال ${qNum(e, q)} من التصحيح (الورقة كما هي)` : v ? `أُلغي السؤال ${qNum(e, q)} ويُمنح الجميع درجته كاملة` : `أُعيد السؤال ${qNum(e, q)}`, 'ok'); };
      $$('[data-dl]', box).forEach(b => b.onclick = () => setVoid(+b.dataset.dl, 'skip')); $$('[data-cn]', box).forEach(b => b.onclick = () => setVoid(+b.dataset.cn, 'full')); $$('[data-rs]', box).forEach(b => b.onclick = () => setVoid(+b.dataset.rs, ''));
      $$('[data-v]', box).forEach(i => i.onchange = () => { const q = +i.dataset.v; mut(() => { e.voids = { ...(e.voids || {}) }; if (i.value) e.voids[q] = i.value; else delete e.voids[q]; }); refresh(); });
      $$('[data-s]', box).forEach(s => s.onchange = () => { const q = +s.dataset.s; mut(() => { if (s.value === '__t') { const n = prompt('اسم المهارة', (e.skills[q] || {}).name || ''); e.skills[q] = n ? { name: n.trim() } : null; } else e.skills[q] = s.value ? { lesson_id: s.value, name: (lessons.find(l => l.id === s.value) || {}).lesson } : null; }); draw(); });
      $$('[data-pwa]', box).forEach(b => b.onclick = () => { const v = +$(`[data-pw="${b.dataset.pwa}"]`, box).value; if (!(v >= 0)) return; mut(() => { for (let q = +b.dataset.a; q < +b.dataset.b; q++) if (!qs[q].teacher) e.weights[q] = v; if (v > 0) { ks.defW = v; ks.defP[+b.dataset.pwa] = v; } }); draw(); A.toast(`ضُبطت درجة كل أسئلة القسم إلى ${AR(v)}`, 'ok'); });
      $$('[data-pwq]', box).forEach(b => b.onclick = () => { const v = +b.dataset.v; mut(() => { for (let q = +b.dataset.a; q < +b.dataset.b; q++) if (!qs[q].teacher) e.weights[q] = v; ks.defW = v; ks.defP[+b.dataset.pwq] = v; }); draw(); A.toast(`ضُبطت درجة كل أسئلة القسم إلى ${AR(v)}`, 'ok'); });
      const rg = $('#kRg', box); if (rg) rg.onclick = () => { const pp = $('#kRp', box) ? +$('#kRp', box).value : 0, off = parts.slice(0, pp).reduce((x, p) => x + (+p.count || 0), 0), cnt = +parts[pp].count || 0, a = Math.round(+$('#kRa', box).value), z = Math.round(+$('#kRb', box).value), v = +$('#kRm', box).value; if (!(a >= 1 && z >= a && z <= cnt) || !(v >= 0) || $('#kRm', box).value === '') return A.toast('اكتب رقم أول سؤال وآخر سؤال ثم الدرجة', 'err'); const y = window.scrollY; let n = 0;
        mut(() => { for (let q = off + a - 1; q < off + z; q++) if (!qs[q].teacher) { e.weights[q] = v; n++; } if (v > 0) { ks.defW = v; ks.defP[pp] = v; } }); draw(); window.scrollTo(0, y); A.toast(`ضُبطت درجة ${AR(n)} سؤالاً (من ${AR(a)} إلى ${AR(z)}) إلى ${AR(v)}`, 'ok'); };
      const cp = $('#kCp', box); if (cp) cp.onclick = () => { mut(() => { cur().answers = e.models[0].answers.slice(); }); draw(); };
      const ps = $('#kPaste', box); if (ps) ps.onclick = () => { const t2 = prompt(isEn(e) ? 'Paste the key: letters in order (e.g. A B C D T F …) or numbers' : 'الصق المفتاح بالترتيب: حروف (أ ب ج د ص خ …) أو أرقام البدائل (1 2 3 4)، يمكن الفصل بمسافات'); if (!t2) return; const tk = tokens(t2); mut(() => { cur().answers = qs.map((Q, q) => Q.teacher ? -1 : parseAns(Q, tk[q])); }); draw(); };
      const un = $('#kUn', box); if (un) un.onclick = undo; const re = $('#kRe', box); if (re) re.onclick = redo;
      const sv = $('#kSv', box); if (sv) sv.onclick = ev => A.run(ev.currentTarget, async () => { await keySave(e, { manual: true }); });
      const ak = $('#kAk', box); if (ak) ak.onchange = () => { mut(() => { e.spec = { ...specOf(e), ak: ak.value }; }); draw(); };
      $('#kKc', box).onchange = ev => { A.LS.set('pp_kc', String(ev.target.value)); opt.kc = +ev.target.value; draw(); };
      $('#kAdv', box).onchange = ev => { A.LS.set('pp_ks', ev.target.checked ? '1' : '0'); opt.adv = ev.target.checked; draw(); };
      $('#kHid', box).onchange = ev => { A.LS.set('pp_kh', ev.target.checked ? '1' : '0'); opt.hid = ev.target.checked; draw(); };
      $('#kAs', box).onchange = ev => { A.LS.set('pp_as', ev.target.checked ? '1' : '0'); if (ev.target.checked && ks.dirty) touch(); ks.ui(ks.dirty ? 'dirty' : 'clean'); A.toast(ev.target.checked ? 'الحفظ التلقائي مفعّل' : 'الحفظ التلقائي متوقف — احفظ بزر «حفظ واعتماد»', 'ok'); };
      const onImp = ev => { const f = ev.target.files[0]; ev.target.value = ''; if (f) importSheet(f); };
      const im = $('#kImp', box), ca = $('#kCam', box); if (im) im.onchange = onImp; if (ca) ca.onchange = onImp;
    };
    if (window.__pkKd) document.removeEventListener('keydown', window.__pkKd);
    window.__pkKd = ev => { if (!live('#kAp') || !ed || /^(INPUT|SELECT|TEXTAREA)$/.test(ev.target.tagName) || document.querySelector('.ovl')) return; const k = ev.key.toLowerCase();
      if ((ev.ctrlKey || ev.metaKey) && k === 'z' && !ev.shiftKey) { ev.preventDefault(); undo(); } else if ((ev.ctrlKey || ev.metaKey) && (k === 'y' || (k === 'z' && ev.shiftKey))) { ev.preventDefault(); redo(); } };
    document.addEventListener('keydown', window.__pkKd);
    // استيراد المفتاح من ورقة تظليل ممسوحة (يظلّل المعلم الإجابات الصحيحة في ورقة التظليل ثم تُمسح)
    async function importSheet(file) {
      let pages; try { pages = await DinaOMR.fileToCanvases(file); } catch (err) { return A.toast('تعذّر فتح الملف: ' + err.message, 'bad'); }
      if (!pages.length) return A.toast('لم أجد صفحات في الملف', 'bad');
      const r = DinaOMR.readCanvas(pages[0].cv); if (!r.ok) return A.toast(r.error || 'تعذّرت قراءة الورقة — تأكد من ظهور المربعات السوداء الأربعة في الزوايا', 'bad');
      const rd = r.read(specOf(e)), ans = rd.ans.map((x, q) => (qs[q] || {}).teacher ? -1 : x), got = ans.filter(x => x >= 0).length, multi = ans.filter(x => x === -2).length, uns = rd.unsure.filter((u, q) => u && !(qs[q] || {}).teacher).length;
      const img = DinaOMR.rectify(pages[0].cv, r, 560).toDataURL('image/jpeg', 0.6), ti0 = Math.min(mi, e.models.length - 1);
      const d = A.modal(`<h3>استيراد نموذج الإجابة من ورقة تظليل</h3><div class="grid g2" style="align-items:start"><img src="${img}" alt="الورقة الممسوحة" style="max-width:100%;border:1px solid var(--border);border-radius:10px">
        <div><div class="pk-ap"><span class="pill st-approved">قُرئت <b>${AR(got)}</b> إجابة من <b>${AR(qs.filter(Q => !Q.teacher).length)}</b> سؤالاً</span>${multi ? `<span class="pill st-returned">تظليل متعدد: <b>${AR(multi)}</b> (تُتجاهل)</span>` : ''}${uns ? `<span class="pill st-submitted">غير مؤكدة: <b>${AR(uns)}</b></span>` : ''}${pages.length > 1 ? `<span class="pill st-submitted">أُخذت الصفحة الأولى من ${AR(pages.length)}</span>` : ''}</div>
        <label class="small" style="display:block;margin:8px 0">يُحفظ في <select class="in" id="kiM" style="width:auto">${e.models.map((x, i) => `<option value="${i}" ${i === ti0 ? 'selected' : ''}>نموذج ${x.name}</option>`).join('')}</select></label>
        <label class="small" style="display:block;margin:8px 0">طريقة الاعتماد <select class="in" id="kiT" style="width:auto"><option value="merge">دمج: يستبدل المظلَّل فقط ويُبقي الباقي</option><option value="replace">استبدال كامل لمفتاح النموذج</option></select></label>
        <p class="small muted">الإجابات المقروءة: <span dir="auto">${esc(ansText(e, ans))}</span></p><p class="small muted">يمكنك التراجع عن الاستيراد بزر «تراجع»، وتعديل أي إجابة بعده.</p>
        <div class="acts"><button class="btn ok" id="kiGo" ${got ? '' : 'disabled'}>اعتماد كنموذج إجابة</button><button class="btn ghost" data-close>إلغاء</button></div></div></div>`, { cls: 'wide' });
      d.el.querySelector('[data-close]').onclick = d.close;
      d.el.querySelector('#kiGo').onclick = () => { const ti = +d.el.querySelector('#kiM').value, mode = d.el.querySelector('#kiT').value;
        mut(() => { const mm = e.models[ti], out = Array.from({ length: nQ }, (_, q) => mode === 'replace' ? -1 : (mm.answers[q] ?? -1)); ans.forEach((x, q) => { if (x >= 0) out[q] = x; }); mm.answers = out; });
        mi = ti; d.close(); draw(); A.toast(`اعتُمدت ${AR(got)} إجابة في نموذج ${e.models[ti].name}`, 'ok'); };
    }
    draw();
  }

  // ---------- طباعة أوراق التظليل ----------
  async function tSheets(box, e, root) {
    let comms = []; try { comms = (await cget('cm', () => api.list('exam_committees', { school_id: S.school.id }, { order: 'created_at', desc: true }))).filter(c => c.class_ids.some(x => e.class_ids.includes(x))); } catch (_) {}
    const PR = Object.assign({ order: 'class', copies: 1, cover: false, noLogo: false, noIns: false, nolab: false, foot: '' }, specOf(e).print || {}); let pick = null;
    const [R] = await Promise.all([roster(e)]), by = Object.fromEntries(e.class_ids.map(c => [c, R.filter(s => s.class_id === c).length])), empty = e.class_ids.filter(c => !by[c]);
    box.innerHTML = `<div class="sec-box" style="margin-top:12px"><b>ورقة تظليل لكل طالب باسمه من قاعدة البيانات</b><p class="small muted" style="margin:4px 0 8px">كل ورقة تحمل رقم الطالب ونموذجه في شريط التعريف فيتعرّف عليها التصحيح الآلي مباشرة. ${AR(R.length)} طالباً: ${e.class_ids.map(c => `${esc(clsName(c))} (${AR(by[c] || 0)})`).join('، ')}.</p>
      <div class="small" style="margin-bottom:8px;color:#082B5A">${esc(legend(e))}</div>
      <details class="pe-adv" id="prD" style="margin:0 0 10px"><summary class="small"><b>إعدادات الطباعة المتقدمة</b> <span class="muted">— الترتيب، النسخ، اختيار طلاب، أغلفة الفصول، الشعار والتذييل</span></summary>
        <div class="row" style="gap:10px;flex-wrap:wrap;padding:8px;background:#f4f8fd;border-radius:8px;margin-top:4px;align-items:flex-end">
          <label class="small">ترتيب الأوراق <select class="in" id="prO" style="max-width:210px">${[['class', 'بالفصل ثم الاسم (الافتراضي)'], ['name', 'أبجدي لكل الطلاب'], ['nid', 'برقم الهوية'], ['seat', 'برقم الجلوس']].map(([k, l]) => `<option value="${k}" ${PR.order === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="small">نسخ لكل طالب <input class="in" type="number" min="1" max="5" id="prN" value="${PR.copies}" style="width:70px"></label>
          <button class="btn ghost sm" type="button" id="prPick">اختيار طلاب محددين <span id="prPc"></span></button>
          <label class="chk small"><input type="checkbox" id="prCv" ${PR.cover ? 'checked' : ''}> ورقة غلاف لكل فصل (للتسليم والتوزيع)</label>
          <label class="chk small"><input type="checkbox" id="prNl" ${PR.noLogo ? 'checked' : ''}> إخفاء الشعار</label>
          <label class="chk small"><input type="checkbox" id="prNi" ${PR.noIns ? 'checked' : ''}> إخفاء سطر التعليمات</label>
          <label class="chk small"><input type="checkbox" id="prLb" ${PR.nolab ? 'checked' : ''}> إخفاء الحروف داخل الدوائر</label>
          <label class="small grow" style="min-width:200px">نص التذييل <input class="in" id="prF" value="${esc(PR.foot || '')}" placeholder="الافتراضي: اسم المدرسة والمنصة"></label>
          <button class="btn ghost sm" type="button" id="prSv">حفظ هذه الإعدادات للاختبار</button></div>
        <p class="small muted" style="margin:6px 0 0">اطبع بحجم ١٠٠٪ (بلا «ملاءمة الصفحة») على ورق A4. القراءة الآلية تعتمد المربعات السوداء الأربعة فتتحمّل اختلاف المسح والتصوير. تغيير أبعاد الورقة بعد الطباعة من «تعديل البيانات والأقسام» ينبّهك لأن المطبوع سابقاً لن يُقرأ.</p></details>
      <div class="row" style="gap:10px;flex-wrap:wrap"><label class="small">توزيع النماذج <select class="in" id="shM" style="max-width:200px">${e.models.map((m, i) => `<option value="${i}">نموذج ${m.name} للجميع</option>`).join('')}${e.models.length > 1 ? '<option value="alt">بالتناوب بين النماذج</option>' : ''}</select></label>
        <label class="small">الفصل <select class="in" id="shC" style="max-width:200px"><option value="">كل الفصول</option>${e.class_ids.map(c => `<option value="${c}">${esc(clsName(c))}</option>`).join('')}</select></label>
        ${comms.length ? `<label class="small">رقم الجلوس من <select class="in" id="shCm" style="max-width:220px"><option value="">— بلا رقم جلوس —</option>${comms.map(c => `<option value="${c.id}" ${c.exam_id === e.id ? 'selected' : ''}>${esc(c.title)}</option>`).join('')}</select></label>` : ''}
        <label class="small">أوراق احتياطية بلا اسم <input class="in" type="number" min="0" max="80" id="shX" value="${R.length ? 0 : 30}" style="width:80px"></label>
        <button class="btn" id="shGo">${I.print} طباعة الأوراق</button><button class="btn ghost" id="shPv">معاينة الورقة</button><button class="btn ghost" id="shOne">ورقة نموذجية فارغة</button><button class="btn ghost" id="shFill">ورقة نموذجية مظلّلة للتدريب</button></div>
      ${empty.length ? `<div class="notice warn" style="margin-top:8px;display:block">فصول بلا طلاب في قاعدة البيانات: <b>${esc(empty.map(clsName).join('، '))}</b>. ${realMe().is_owner ? 'أضف أسماءهم الآن لتُطبع الأوراق بأسمائهم:' : 'اطلب من الإدارة إضافة الطلاب، أو اطبع أوراقاً احتياطية بلا اسم واربطها بالطالب عند التصحيح.'} ${realMe().is_owner ? `<button class="btn sm" id="shAdd">إضافة طلاب</button>` : ''}</div>` : ''}
      <p class="small muted" style="margin-top:8px">${R.filter(x => nidOf(x)).length < R.length ? `<b style="color:var(--warn)">${AR(R.length - R.filter(x => nidOf(x)).length)} طالباً بلا رقم هوية في قاعدة البيانات</b> — تُطبع أوراقهم بلا باركود وتُربط بترتيب الورقة. أضف أرقام الهوية من «الحضور والسلوك ← الطلاب». ` : 'كل الطلاب لهم رقم هوية: يُطبع باركود الهوية تحت الاسم ويُقرأ آلياً للربط. '}الورقة الاحتياطية بلا اسم تُصحَّح آلياً أيضاً، ويُختار اسم الطالب لها من قائمة الفصل في شاشة المراجعة قبل الحفظ.</p></div>`;
    const print = (pages) => { const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:-9999px;width:900px;height:1200px;border:0'; document.body.appendChild(f); const base = location.href.replace(/[^/]*$/, '').split('#')[0];
      f.contentDocument.write(`<!doctype html><html lang="${isEn(e) ? 'en' : 'ar'}" dir="${isEn(e) ? 'ltr' : 'rtl'}"><head><meta charset="utf-8"><base href="${base}"><style>@font-face{font-family:'GE SS Two';font-weight:400 500;src:url(fonts/gess-two-medium.woff2)}@font-face{font-family:'GE SS Two';font-weight:600 900;src:url(fonts/gess-two-bold.woff2)}${DinaOMR.PAGE_CSS}</style></head><body>${pages.join('')}</body></html>`); f.contentDocument.close();
      const doc = f.contentDocument, ready = Promise.all([doc.fonts ? doc.fonts.ready : null, ...[...doc.images].map(im => im.complete ? null : new Promise(r => { im.onload = im.onerror = r; }))]);
      Promise.race([ready, new Promise(r => setTimeout(r, 1500))]).then(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 4000); }); };
    const readPr = () => ({ order: $('#prO', box).value, copies: Math.max(1, Math.min(5, Math.round(+$('#prN', box).value || 1))), cover: $('#prCv', box).checked, noLogo: $('#prNl', box).checked, noIns: $('#prNi', box).checked, nolab: $('#prLb', box).checked, foot: $('#prF', box).value.trim() });
    const mkCommon = () => { const P2 = readPr(), sp0 = specOf(e), sp2 = { ...sp0 }; if (P2.nolab) sp2.nolab = true; else delete sp2.nolab;
      return { P2, common: { spec: sp2, legend: sp0.parts.length > 1 ? '' : legend(e), noLogo: P2.noLogo, noIns: P2.noIns, title: e.title, sub: hdrSub(sp0, { subj: A.subjName(e.subject_id) || '', kind: isEn(e) ? ({ diagnostic: 'Diagnostic', periodic: 'Periodic', final: 'Final', quiz: 'Quiz' }[e.kind] || '') : (KINDS[e.kind] || ''), date: e.exam_date || '' }), foot: P2.foot || (S.school.name + (isEn(e) ? ' — Dina Study Planning Platform' : ' — منصة دينا للتخطيط الدراسي')) } }; };
    const seatOf = s => { const cm = comms.find(c => c.id === ($('#shCm', box) || {}).value); if (!cm) return ''; const x = cm.seating.find(z => z.student_id === s.id); return x ? `${x.label || x.seat} · ${cm.rooms[x.room] ? cm.rooms[x.room].name : ''}` : ''; };
    const updPc = () => { $('#prPc', box).textContent = pick ? `(${AR(pick.size)})` : ''; }; updPc();
    const cover = (cn, n, title) => `<div class="omr-page" dir="rtl" style="display:flex;align-items:center;justify-content:center;text-align:center"><div><div style="font-size:34pt;font-weight:800">${esc(cn || 'بلا فصل')}</div><div style="font-size:17pt;color:#005499;margin-top:4mm">${esc(title)}</div><div style="font-size:15pt;margin-top:10mm">${AR(n)} ورقة</div></div></div>`;
    $('#shGo', box).onclick = () => { A.toast('يجهّز الأوراق للطباعة…'); const { P2, common } = mkCommon(), mm = $('#shM', box).value, fc = $('#shC', box).value, extra = Math.max(0, Math.min(80, +$('#shX', box).value || 0));
      let L = R.map((s, i) => [s, i]).filter(([s]) => (!fc || s.class_id === fc) && (!pick || pick.has(s.id)));
      if (P2.order === 'name') L.sort((a, b) => a[0].full_name.localeCompare(b[0].full_name, 'ar')); else if (P2.order === 'nid') L.sort((a, b) => nz(nidOf(a[0])).localeCompare(nz(nidOf(b[0])), 'en', { numeric: true })); else if (P2.order === 'seat') L.sort((a, b) => seatOf(a[0]).localeCompare(seatOf(b[0]), 'ar', { numeric: true }));
      if (!L.length && !extra) return A.toast('لا توجد أوراق للطباعة', 'warn');
      const pages = []; let j = 0, lastC = null; L.forEach(([s, i], k) => { if (P2.cover && P2.order === 'class' && s.class_id !== lastC) { lastC = s.class_id; pages.push(cover(clsName(s.class_id), L.filter(x => x[0].class_id === s.class_id).length * P2.copies, e.title)); }
        for (let c = 0; c < P2.copies; c++) { const mi = mm === 'alt' ? j % e.models.length : +mm; j++; pages.push(DinaOMR.sheetHTML({ ...common, idx: i + 1, model: mi, modelName: e.models[mi].name, name: s.full_name, cls: clsName(s.class_id), nid: nidOf(s), seat: seatOf(s) })); } });
      for (let k = 0; k < extra; k++) { const mi = mm === 'alt' ? k % e.models.length : +mm; pages.push(DinaOMR.sheetHTML({ ...common, idx: 4095, model: mi, modelName: e.models[mi].name, cls: fc ? clsName(fc) : '' })); }
      const sg = DinaOMR.sig(specOf(e)); if (specOf(e).printed !== sg) saveExam(e, { spec: { ...specOf(e), printed: sg } }).catch(() => {});
      A.toast(`${AR(pages.length)} صفحة`, 'ok'); print(pages); };
    $('#shOne', box).onclick = () => { const { common } = mkCommon(); print([DinaOMR.sheetHTML({ ...common, idx: 4095, model: 0, modelName: e.models[0].name })]); };
    $('#shFill', box).onclick = () => { const { common } = mkCommon(), qs = QS(e); print([DinaOMR.sheetHTML({ ...common, idx: 4095, model: 0, modelName: e.models[0].name, name: isEn(e) ? 'Sample student' : 'نموذج توضيحي', fill: qs.map((Q, q) => Q.teacher ? -1 : (q * 3 + 1) % Q.n) })]); };
    $('#shPv', box).onclick = () => { const { common } = mkCommon(), s0 = R[0] || {}, mi = 0; const m2 = A.modal(`<h3>معاينة الورقة</h3><div style="display:flex;justify-content:center"><div class="pe-vw" id="pvW" style="max-width:100%"><div class="pe-vw-in" id="pvI"></div></div></div><p class="small muted" style="text-align:center">معاينة الصفحة الأولى بحسب الإعدادات الحالية</p>`, {});
      const vw = m2.el.querySelector('#pvW'), vi = m2.el.querySelector('#pvI'); vi.innerHTML = DinaOMR.sheetHTML({ ...common, idx: 1, model: mi, modelName: e.models[mi].name, name: s0.full_name || 'اسم الطالب', cls: s0.class_id ? clsName(s0.class_id) : 'الفصل', nid: nidOf(s0) || '1234567890', seat: seatOf(s0) }); const w = Math.min(520, (m2.el.clientWidth || 520) - 40), sc = w / 793.7; vi.style.transform = 'scale(' + sc + ')'; vw.style.width = w + 'px'; vw.style.height = (1122.5 * sc) + 'px'; };
    $('#prSv', box).onclick = ev => A.run(ev.currentTarget, async () => { await saveExam(e, { spec: { ...specOf(e), print: readPr() } }); A.toast('حُفظت إعدادات الطباعة لهذا الاختبار', 'ok'); });
    $('#prPick', box).onclick = () => { const sel = new Set(pick || R.map(x => x.id)); const m3 = A.modal(`<h3>اختيار الطلاب للطباعة</h3><div class="row" style="gap:6px;margin-bottom:6px"><input class="in" id="pkQ" placeholder="بحث بالاسم" style="max-width:240px"><button class="btn ghost sm" id="pkA">تحديد الكل</button><button class="btn ghost sm" id="pkN">إلغاء الكل</button></div><div class="perm-grid" id="pkL" style="max-height:50vh;overflow:auto">${R.map(x => `<label class="chk small"><input type="checkbox" value="${x.id}" ${sel.has(x.id) ? 'checked' : ''}> ${esc(x.full_name)} <span class="faint">— ${esc(clsName(x.class_id))}</span></label>`).join('')}</div><div class="acts"><button class="btn" id="pkOk">اعتماد</button></div>`, { cls: 'wide' });
      const q = m3.el.querySelector('#pkQ'); q.oninput = () => { const k = A.normKey(q.value); $$('#pkL label', m3.el).forEach(l => l.style.display = !k || A.normKey(l.textContent).includes(k) ? '' : 'none'); };
      m3.el.querySelector('#pkA').onclick = () => $$('#pkL input', m3.el).forEach(i => i.checked = true); m3.el.querySelector('#pkN').onclick = () => $$('#pkL input', m3.el).forEach(i => i.checked = false);
      m3.el.querySelector('#pkOk').onclick = () => { const ids = $$('#pkL input:checked', m3.el).map(i => i.value); pick = ids.length === R.length ? null : new Set(ids); updPc(); m3.close(); }; };
    const add = $('#shAdd', box); if (add) add.onclick = () => addStudents(e, empty, () => tSheets(box, e, root));
  }
  function addStudents(e, cids, done) {
    const m = A.modal(`<h3>إضافة طلاب إلى قاعدة البيانات</h3><p class="sub">سطر لكل طالب: الاسم، ثم رقم الهوية (للربط الآلي والباركود)، ثم رقم الطالب اختيارياً — مفصولة بفاصلة أو ملصوقة من Excel. يُضافون إلى الفصل المختار ويظهرون في كل المنصة.</p>
      <div class="field"><label for="asC">الفصل</label><select class="in" id="asC">${cids.map(c => `<option value="${c}">${esc(clsName(c))}</option>`).join('')}</select></div>
      <textarea class="in" id="asT" rows="10" placeholder="نورة محمد القحطاني، 1100000001، 1001&#10;سارة أحمد الغامدي، 1100000002"></textarea><div class="acts"><button class="btn" id="asGo">إضافة</button></div>`, { cls: 'wide' });
    m.el.querySelector('#asGo').onclick = ev => A.run(ev.currentTarget, async () => {
      const cid = m.el.querySelector('#asC').value, c = A.cls(cid) || {}; const rows = m.el.querySelector('#asT').value.split(/\n/).map(l => l.split(/[\t,،]/).map(x => x.trim())).filter(r => r[0] && r[0].length > 2).map(r => ({ school_id: S.school.id, section_id: c.section_id || S.sectionId, class_id: cid, full_name: r[0].replace(/\s+/g, ' '), national_id: (r[1] || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '') || null, student_no: r[2] || null, active: true }));
      if (!rows.length) throw new Error('اكتب اسماً واحداً على الأقل'); await api.ins('students', rows); cdel('ro:'); m.close(); A.toast(`أُضيف ${AR(rows.length)} طالباً`, 'ok'); done();
    });
  }

  // ---------- التصحيح: المسح، الإدخال اليدوي، استيراد Excel ----------
  // ---------- حفظ الأوراق: استبدال بتأكيد، تصحيح أولي غير معتمد، سجل التعديلات ----------
  const GS_D = { auto: 'off', dup: 'ask' };
  const gsGet = () => { let o = {}; try { o = JSON.parse(A.LS.get('pp_gs') || '{}'); } catch (_) {} return { ...GS_D, ...o }; }, gsSet = o => A.LS.set('pp_gs', JSON.stringify({ ...gsGet(), ...o }));
  const sheetRow = (e, p, prev) => { const [score, mx] = p.absent ? [0, scoreOf(e, p.model, [])[1]] : scoreOf(e, p.model, p.ans);
    const row = { exam_id: e.id, student_id: p.stu.id, skey: p.stu.id, student_name: p.stu.full_name, class_id: p.stu.class_id, model: p.model, answers: p.absent ? [] : p.ans, marks: null, score, max_score: mx, absent: !!p.absent, sheet_img: p.img || (prev && prev.sheet_img) || null, updated_at: new Date().toISOString() };
    if (p.prelim) row.prelim = true; else if (prev && prev.prelim) row.prelim = false; return row; };
  // يعيد { saved, skipped, replaced } أو null عند الإلغاء. dup: ask | replace | skip
  async function commitSheets(e, items, o) {
    o = o || {}; cdel('re:' + e.id); const old = await resOf(e), by = new Map(old.map(r => [r.skey, r]));
    let rows = items.map(p => sheetRow(e, p, by.get(p.stu.id))); const dups = rows.filter(r => by.has(r.skey));
    if (dups.length) { const pol = o.dup || gsGet().dup;
      if (pol === 'skip') rows = rows.filter(r => !by.has(r.skey));
      else if (pol === 'ask') { const ch = await new Promise(res => { let done = false; const m = A.modal(`<h3 style="padding-inline-end:36px">أوراق لها نتائج سابقة (${AR(dups.length)})</h3><p class="small muted">سيُستبدل الحفظ السابق بالقراءة الجديدة، ويُسجَّل التغيير في سجل الدرجات.</p>
          <div class="scroll" style="max-height:46vh"><table class="tbl"><thead><tr><th>الطالب</th><th>الدرجة السابقة</th><th>الدرجة الجديدة</th></tr></thead><tbody>${dups.map(r => { const p = by.get(r.skey); return `<tr><td><b>${esc(r.student_name)}</b></td><td>${p.absent ? 'غائب' : AR(p.score) + ' / ' + AR(p.max_score)}${p.prelim ? ' <span class="pill st-submitted">أولي</span>' : ''}</td><td>${r.absent ? 'غائب' : AR(r.score) + ' / ' + AR(r.max_score)}${+p.score !== +r.score ? ' <b style="color:' + (r.score > p.score ? '#2E8B57' : '#b42318') + '">' + (r.score > p.score ? '▲' : '▼') + '</b>' : ''}</td></tr>`; }).join('')}</tbody></table></div>
          <div class="acts" style="flex-wrap:wrap"><button class="btn ghost" data-c="cancel">إلغاء</button><div class="grow"></div><button class="btn ghost" data-c="skip">حفظ الجديد فقط (تخطي المكرر)</button><button class="btn ok" data-c="replace">استبدال الكل</button></div>`, { cls: 'wide', onClose: () => { if (!done) res('cancel'); } });
          m.el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { done = true; res(b.dataset.c); m.close(); }); });
        if (ch === 'cancel') return null; if (ch === 'skip') rows = rows.filter(r => !by.has(r.skey)); } }
    if (!rows.length) return { saved: 0, skipped: items.length, replaced: 0 };
    await upsRes(e, rows);
    const lg = rows.filter(r => by.has(r.skey) && (+by.get(r.skey).score !== +r.score || +by.get(r.skey).max_score !== +r.max_score || by.get(r.skey).absent !== r.absent)).map(r => { const p = by.get(r.skey); return { skey: r.skey, student_name: r.student_name, old_score: p.score, new_score: r.score, old_max: p.max_score, new_max: r.max_score }; });
    await logRows(e, lg, o.reason || 'استبدال بقراءة جديدة للورقة');
    return { saved: rows.length, skipped: items.length - rows.length, replaced: rows.filter(r => by.has(r.skey)).length, keys: new Set(rows.map(r => r.skey)) }; }
  const OMR_VARS = [{}, { tw: 1100 }, { tw: 1400, kb: 0.8 }, { tw: 1800, kb: 0.66 }, { tw: 2200, kb: 0.85 }, { tw: 1300, kb: 0.58 }];
  // إعادة قراءة ورقة طالب محدد: تُقرأ ثم تُراجع ثم يُؤكَّد الاستبدال بمقارنة الدرجة السابقة والجديدة
  function rereadResult(e, r, R0, after) { if (!r) return; const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/pdf,image/*'; inp.onchange = () => { const f = inp.files[0]; if (!f) return; A.run(null, async () => {
      const pages = await DinaOMR.fileToCanvases(f); if (!pages.length) throw new Error('الملف لا يحتوي صفحات'); const cv = pages[0].cv; let rd = null; for (const v of OMR_VARS) { const x = DinaOMR.readCanvas(cv, v); if (x.ok) { rd = x; break; } }
      if (!rd) throw new Error('تعذّرت قراءة الورقة. جرّب صورة أوضح، أو ارفعها من «التصحيح والاستيراد» لتحديد زواياها يدوياً.');
      const rr = rd.read(specOf(e)), model = rd.soft || !e.models[rd.id.model] ? r.model : e.models[rd.id.model].name;
      const stu = (R0.find(x => x.id === r.student_id)) || { id: r.student_id, full_name: r.student_name, class_id: r.class_id }, R2 = R0.some(x => x.id === stu.id) ? R0 : [stu, ...R0];
      sheetEditor(e, { stu, model, ans: rr.ans, absent: !!rd.absent, img: DinaOMR.rectify(cv, rd, 700).toDataURL('image/jpeg', 0.62), unsure: rr.unsure.map((u, q) => u ? q : -1).filter(q => q >= 0), how: 'إعادة قراءة' }, R2,
        { title: r.student_name + (pages.length > 1 ? ' — قُرئت الصفحة الأولى فقط' : ''), saveLabel: 'استبدال الورقة', autoNext: false, onSave: async it => {
          const p = { stu: it.stu || stu, model: it.model, ans: it.ans, absent: it.absent, img: DinaOMR.rectify(cv, rd, 700).toDataURL('image/jpeg', 0.62), prelim: false }; const out = await commitSheets(e, [p], { dup: 'ask', reason: 'إعادة قراءة الورقة' });
          if (!out) throw new Error('أُلغي الاستبدال'); cdel('re:' + e.id); A.toast(out.saved ? 'استُبدلت نتيجة الورقة' : 'لم يُستبدل شيء', 'ok'); after && after(); } });
    }); }; inp.click(); }
  async function tGrade(box, e, root) {
    const [R, res0] = await Promise.all([roster(e), resOf(e)]), qs = QS(e); let res = res0;
    const bySk = Object.fromEntries(res.map(r => [r.skey, r]));
    box.innerHTML = `<div id="gNt" style="margin-top:12px"></div><div class="grid g2" style="align-items:start;margin-top:12px"><div class="sec-box"><b>تصحيح آلي من الأوراق الممسوحة</b><p class="small muted" style="margin:4px 0 8px">ارفع ملف PDF من الماسح أو صوراً (أو مجلداً كاملاً). يُتعرَّف على الطالب ونموذجه تلقائياً، ثم تراجع قبل الحفظ.</p>
        <div class="row" id="gSet" style="gap:10px;flex-wrap:wrap;margin-bottom:8px;align-items:center"><label class="small">الإضافة التلقائية بعد القراءة <select class="in" id="gsA" style="width:auto"><option value="off">يدوية (أراجع ثم أحفظ)</option><option value="ready">حفظ الجاهزة تلقائياً</option><option value="all">حفظ الكل (ما يحتاج مراجعة يُحفظ أولياً)</option></select></label><label class="small">إن وُجدت نتيجة سابقة للطالب <select class="in" id="gsD" style="width:auto"><option value="ask">اسألني قبل الاستبدال</option><option value="replace">استبدل مباشرة</option><option value="skip">تخطَّ المكرر</option></select></label></div>
        <label class="drop" id="gDrop" tabindex="0"><input type="file" id="gF" accept="application/pdf,image/*" multiple hidden><span>اسحب الملفات هنا أو <u>اختر ملفات</u></span><small>PDF أو صور (JPG/PNG)</small></label>
        <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><label class="btn ghost sm">اختيار مجلد<input type="file" id="gD" webkitdirectory multiple hidden></label><button class="btn sky sm" id="gCam">📷 المسح بكاميرا الجوال</button></div><p class="small muted" style="margin:6px 0 0">القراءة تتحمل الميل والدوران والظلال وصور الجوال، وتُعرض كل ورقة مصححة للمراجعة قبل الحفظ.</p><div id="gOut" style="margin-top:10px"></div></div>
      <div class="sec-box"><b>استيراد نتائج جاهزة (Excel)</b><p class="small muted" style="margin:4px 0 8px">لاختبار صُحّح خارج المنصة أو نتائج من نظام آخر: عمود للاسم، وعمود للفصل (اختياري)، ثم عمود لكل سؤال — إما إجابة الطالب بالحرف (أ ب ج د / A B C D / ص خ / T F) أو درجته في السؤال. سطر باسم «المفتاح» أو KEY يُعتمد مفتاحاً للنموذج A.</p>
        <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn ghost sm" id="gTpl">${I.down} قالب Excel</button><label class="btn sm">استيراد ملف<input type="file" id="gX" accept=".xlsx,.xls,.csv" hidden></label></div><div id="gXo" class="small" style="margin-top:8px"></div>
        ${qs.some(Q => Q.teacher) ? `<hr style="border:0;border-top:1px dashed var(--border);margin:12px 0"><b>رصد درجات الأسئلة المقالية</b><p class="small muted" style="margin:4px 0 8px">إن لم تظلل الدرجات في الصف الرمادي بالورقة، اكتبها هنا بعد التصحيح اليدوي (تقبل الأنصاف مثل ٢٫٥). تُضاف لدرجة الطالب فوراً.</p><button class="btn ghost sm" id="gEs">فتح جدول رصد المقالي</button>` : ''}
        <hr style="border:0;border-top:1px dashed var(--border);margin:12px 0"><b>إدخال يدوي / غياب</b><p class="small muted" style="margin:4px 0 8px">اكتب الإجابات بالترتيب مفصولة بمسافات (مثل: أ ب ص خ هـ) واكتب «-» للفارغ، أو علّم الطالب غائباً.</p>
        <div class="scroll" style="max-height:380px"><table class="tbl"><thead><tr><th>الطالب</th><th>نموذج</th><th>الإجابات</th><th>غائب</th><th>الدرجة</th></tr></thead><tbody>${R.map(s => { const r = bySk[s.id]; return `<tr data-s="${s.id}"><td><b>${esc(s.full_name)}</b><div class="small muted">${esc(clsName(s.class_id))}</div></td><td><select class="in" data-m style="width:70px">${e.models.map(m => `<option ${r && r.model === m.name ? 'selected' : ''}>${m.name}</option>`).join('')}</select></td><td><input class="in" data-a dir="${isEn(e) ? 'ltr' : 'rtl'}" style="min-width:180px" value="${r && !r.marks ? esc(ansText(e, r.answers)) : ''}" ${r && r.marks ? 'placeholder="درجات مستوردة"' : ''}></td><td><input type="checkbox" data-ab ${r && r.absent ? 'checked' : ''} aria-label="غائب"></td><td class="small">${r ? (r.absent ? 'غائب' : AR(r.score) + ' / ' + AR(r.max_score)) : '—'}</td></tr>`; }).join('') || `<tr><td colspan="5">${A.emptyBox('لا يوجد طلاب في قاعدة البيانات لهذه الفصول', 'استخدم الاستيراد أو المسح مع الأوراق الاحتياطية.')}</td></tr>`}</tbody></table></div>
        ${R.length ? '<button class="btn sm" id="gSaveM" style="margin-top:8px">حفظ الإدخال اليدوي</button>' : ''}</div></div>`;
    const out = $('#gOut', box), pending = [], seen = new Set();
    // قراءة صفحة واحدة ← عنصر مراجعة: الطالب، النموذج، الإجابات، الغياب، الأسئلة غير المؤكدة، والورقة مقوَّمة
    const ingest = (cv, label, bcIn, opt) => { const r = DinaOMR.readCanvas(cv, opt);
      if (!r.ok) return { label, error: r.error, img: DinaOMR.thumb(cv, 360), cv, noCorners: !!r.noCorners };
      const rd = r.read(specOf(e)); window.__ring = rd.ring;
      // قراءة بثقة منخفضة لهوية الورقة لا تُقبل إلا إذا طابقت الدوائر المطبوعة مواضعها المتوقعة (وإلا فالزوايا خاطئة)
      if ((r.weak || r.soft) && rd.ring < 0.55) return { label, error: 'تعذّر تحديد حدود الورقة بدقة (علامات الزوايا غير واضحة) — جرّب «تحديد الزوايا» يدوياً', img: DinaOMR.thumb(cv, 360), cv, noCorners: true };
      const ans = rd.ans, M = matchStudent(R, r, bcIn || null), model = (e.models[r.id.model] || e.models[0]).name;
      return { label, stu: M.stu, how: M.how, conflict: M.conflict, digits: M.digits, model, ans, absent: !!r.absent, unsure: rd.unsure.map((u, q) => u ? q : -1).filter(q => q >= 0), soft: !!r.soft, weak: !!r.weak,
        img: DinaOMR.rectify(cv, r, 700).toDataURL('image/jpeg', 0.62), sig: r.soft ? 's' + Math.random() : r.id.idx + '|' + r.id.model + '|' + (r.barcode || '') }; };
    const handle = async files => {
      out.innerHTML = '<div class="spinner"></div>'; let n = 0;
      for (const f of files) { if (!/pdf|image/i.test(f.type) && !/\.(pdf|jpe?g|png|webp|heic)$/i.test(f.name)) continue; let pages = []; try { pages = await DinaOMR.fileToCanvases(f); } catch (err) { pending.push({ label: f.name, error: err.message }); continue; }
        for (const pg of pages) { n++; out.innerHTML = `<div class="om-prog"><b>يقرأ الورقة ${AR(n)}…</b><div class="tt-bar"><i style="width:${Math.min(98, n * 3)}%"></i></div></div>`; await new Promise(r => setTimeout(r, 10));
          let it = ingest(pg.cv, pg.label);
          if (it.ans && (!it.stu) && window.BarcodeDetector) { try { const det = new BarcodeDetector({ formats: ['code_39'] }); const f2 = await det.detect(pg.cv); const bc = (f2[0] || {}).rawValue; if (bc) it = ingest(pg.cv, pg.label, bc); } catch (_) {} }
          pending.push(it); } }
      await autoSave(); drawPending();
    };
    const autoSave = async () => { const g = gsGet(); if (g.auto === 'off') return; const cnt = new Map(); pending.forEach(p => { if (p.ans && p.stu) cnt.set(p.stu.id, (cnt.get(p.stu.id) || 0) + 1); });
      const L = pending.filter(p => p.ans && p.stu && cnt.get(p.stu.id) === 1 && (g.auto === 'all' || !needs(p))); if (!L.length) return;
      L.forEach(p => { p.prelim = needs(p); }); let r; try { r = await commitSheets(e, L, { dup: g.dup }); } catch (err) { A.toast('تعذّرت الإضافة التلقائية: ' + err.message, 'err'); return; } if (!r) return;
      const sk = r.keys || new Set(); for (let k = pending.length - 1; k >= 0; k--) if (pending[k].stu && sk.has(pending[k].stu.id) && L.includes(pending[k])) pending.splice(k, 1);
      res = await resOf(e); A.toast(`أُضيفت تلقائياً ${AR(r.saved)} ورقة${r.replaced ? ' (استُبدل ' + AR(r.replaced) + ')' : ''}${L.some(p => p.prelim) ? ' — بعضها تصحيح أولي غير معتمد' : ''}`, 'ok'); if (notes) notes.draw(); };
    const usq = p => (p.unsure || []).filter(q => !VD(e, q)), mq = p => (p.ans || []).map((x, q) => x === -2 && !VD(e, q) ? q : -1).filter(q => q >= 0); // الأسئلة خارج المفتاح لا تُحتسب مشكوكاً فيها
    const keyFor = it => (e.models.find(m => m.name === it.model) || e.models[0] || { answers: [] }).answers;
    const flags = it => { if (!it.ans) return ['err']; const f = []; if (!it.stu) f.push('nostu'); if (it.conflict) f.push('conf');
      if (it.stu && pending.filter(p => p.ans && p.stu && p.stu.id === it.stu.id).length > 1) f.push('dup');
      if (it.stu && bySk[it.stu.id]) f.push('old'); if (it.soft) f.push('noid'); if (it.weak) f.push('weak'); if (!it.absent && mq(it).length) f.push('multi'); if (!it.absent && usq(it).length) f.push('unsure'); if (it.absent) f.push('abs'); return f; };
    const FL = { err: ['تعذّرت القراءة', 'bad'], nostu: ['حدّد الطالب', 'bad'], conf: ['تعارض في هوية الطالب', 'bad'], dup: ['ورقة مكررة للطالب', 'bad'], old: ['سبق تصحيحها (ستُستبدل)', 'warn'], multi: ['تظليل متعدد', 'warn'], unsure: ['أسئلة غير مؤكدة', 'warn'], abs: ['غائب', 'warn'], noid: ['النموذج غير محدد — اختره', 'bad'], weak: ['هوية الورقة بثقة منخفضة — تحقق', 'warn'] };
    const needs = it => flags(it).some(f => ['err', 'nostu', 'conf', 'dup', 'multi', 'unsure', 'noid', 'weak'].includes(f));
    // معالجة الأوراق المتعذّرة: إعادة القراءة بإعدادات مختلفة، ثم تحديد زوايا الورقة بالنقر
    const VARS = [{ tw: 1100 }, { tw: 1400, kb: 0.8 }, { tw: 1800, kb: 0.66 }, { tw: 2200, kb: 0.85 }, { tw: 1300, kb: 0.58 }, { tw: 1000, kb: 0.9 }];
    const retry = async (i, btn) => { const p = pending[i]; if (!p || !p.cv) return; if (btn) { btn.disabled = true; btn.textContent = '… جارٍ المحاولة'; }
      for (let k = 0; k < VARS.length; k++) { await new Promise(r => setTimeout(r, 30)); let it; try { it = ingest(p.cv, p.label, null, VARS[k]); } catch (_) { continue; }
        if (it.ans) { pending[i] = it; A.toast(`نجحت القراءة (محاولة ${AR(k + 1)})${it.soft ? ' — حدّد الطالب والنموذج' : ''}`, 'ok'); drawPending(); return; } }
      A.toast('لم تنجح القراءة التلقائية — استخدم «تحديد الزوايا» لتعيين العلامات الأربع بالنقر', 'warn'); drawPending(); };
    const cornerPicker = i => { const p = pending[i]; if (!p || !p.cv) return; let wk = p.cv; const pts = [], NM = ['١ — أعلى اليسار', '٢ — أعلى اليمين', '٣ — أسفل اليمين', '٤ — أسفل اليسار'];
      const m = A.modal(`<h3 style="padding-inline-end:36px">تحديد زوايا الورقة — <span class="small muted">${esc(p.label)}</span></h3>
        <p class="small muted" style="margin:4px 0">اضغط على <b>مركز العلامة السوداء</b> في كل زاوية بهذا الترتيب، والورقة بوضعها الصحيح (العنوان في الأعلى). إن كانت مقلوبة فاستخدم «تدوير».</p>
        <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:6px"><span class="pill st-submitted" id="cpN" role="status"></span><button class="btn ghost sm" id="cpR" type="button">⟳ تدوير ٩٠°</button><button class="btn ghost sm" id="cpU" type="button">↶ تراجع</button><button class="btn ghost sm" id="cpC" type="button">مسح النقاط</button><button class="btn ghost sm" id="cpZ" type="button" aria-pressed="false">🔍 تكبير للدقة</button></div>
        <div style="overflow:auto;max-height:64vh;border:1px solid var(--border);border-radius:10px;background:#f4f6f9"><canvas id="cpV" style="max-height:62vh;max-width:100%;width:auto;height:auto;display:block;margin:0 auto;cursor:crosshair;touch-action:manipulation" aria-label="صورة الورقة — انقر العلامات الأربع"></canvas></div>
        <div class="acts"><button class="btn ghost" id="cpX" type="button">إلغاء</button><button class="btn ok" id="cpG" type="button" disabled>قراءة الورقة</button></div>`, { cls: 'wide' });
      const el = m.el, cv = el.querySelector('#cpV'), draw = () => { const sc = Math.min(1, 1500 / wk.width); cv.width = Math.round(wk.width * sc); cv.height = Math.round(wk.height * sc); const x = cv.getContext('2d'); x.drawImage(wk, 0, 0, cv.width, cv.height);
          pts.forEach((q, k) => { const u = q[0] * sc, v = q[1] * sc; x.beginPath(); x.arc(u, v, 14, 0, 7); x.lineWidth = 3; x.strokeStyle = '#d92d20'; x.stroke(); x.fillStyle = '#d92d20'; x.font = 'bold 22px sans-serif'; x.fillText(String(k + 1), u + 18, v - 12); });
          el.querySelector('#cpN').textContent = pts.length < 4 ? 'انقر العلامة ' + NM[pts.length] : '✓ تم تحديد الزوايا الأربع'; el.querySelector('#cpG').disabled = pts.length < 4; };
      cv.onclick = ev => { if (pts.length >= 4) return; const r = cv.getBoundingClientRect(), k = wk.width / r.width; pts.push([(ev.clientX - r.left) * k, (ev.clientY - r.top) * k]); draw(); };
      el.querySelector('#cpZ').onclick = ev => { const on = ev.currentTarget.getAttribute('aria-pressed') !== 'true'; ev.currentTarget.setAttribute('aria-pressed', on); cv.style.maxHeight = on ? 'none' : '62vh'; cv.style.width = on ? '100%' : 'auto'; };
      el.querySelector('#cpU').onclick = () => { pts.pop(); draw(); }; el.querySelector('#cpC').onclick = () => { pts.length = 0; draw(); }; el.querySelector('#cpX').onclick = m.close;
      el.querySelector('#cpR').onclick = () => { const c2 = document.createElement('canvas'); c2.width = wk.height; c2.height = wk.width; const x = c2.getContext('2d'); x.translate(c2.width, 0); x.rotate(Math.PI / 2); x.drawImage(wk, 0, 0); wk = c2; pts.length = 0; draw(); };
      el.querySelector('#cpG').onclick = ev => A.run(ev.currentTarget, async () => { await new Promise(r => setTimeout(r, 30)); const it = ingest(wk, p.label, null, { corners: pts });
        if (!it.ans) { A.toast('تعذّرت القراءة من هذه الزوايا — تأكد من نقر مراكز العلامات بالترتيب الصحيح', 'warn'); return; } pending[i] = it; m.close(); A.toast('قُرئت الورقة — راجعها وحدّد الطالب والنموذج', 'ok'); drawPending(); });
      draw(); };
    let pf = 'all', openAtRef = null; const notes = notesPanel($('#gNt', box), e, R, { getRes: () => res, getPending: () => pending, openPending: i => openAtRef && openAtRef(i), reload: async () => { res = await resOf(e); notes.draw(); if (pending.length) drawPending(); } });
    const drawPending = () => {
      const ok = pending.filter(p => p.ans), bad = pending.length - ok.length, rv = ok.filter(needs).length, SKP = skipOf(e);
      const list = pending.map((p, i) => [p, i]).filter(([p]) => pf === 'all' || (pf === 'rev' ? (p.ans && needs(p)) : pf === 'ok' ? p.ans && !needs(p) : !p.ans));
      out.innerHTML = `<div class="om-sum">${[['all', '', pending.length, 'ورقة'], ['ok', 'ok', ok.length - rv, 'جاهزة'], ['rev', 'warn', rv, 'تحتاج مراجعة'], ['bad', 'bad', bad, 'تعذّرت']].map(([k, c, n, l]) => `<button type="button" class="${c} ${pf === k ? 'on' : ''}" data-sf="${k}" aria-pressed="${pf === k}" title="عرض: ${l}"><b>${AR(n)}</b><span>${l}</span></button>`).join('')}</div>
        <div class="row" style="gap:6px;flex-wrap:wrap;margin:8px 0"><div class="chip-filter" id="pfT" style="margin:0">${[['all', 'الكل'], ['rev', 'تحتاج مراجعة'], ['ok', 'جاهزة'], ['bad', 'تعذّرت']].map(([k, l]) => `<button data-v="${k}" class="${pf === k ? 'on' : ''}">${l}</button>`).join('')}</div><div class="grow"></div>${rv ? '<button class="btn ghost sm" id="gRev">مراجعة الأوراق المعلّمة واحدة واحدة</button>' : ''}<button class="btn ghost sm" id="gClr">مسح القائمة</button></div>
        <div class="om-grid">${list.map(([p, i]) => { const fl = flags(p), sc = p.ans ? (p.absent ? null : scoreOf(e, p.model, p.ans)) : null;
          return `<div class="om-card ${!p.ans ? 'bad' : needs(p) ? 'warn' : 'ok'}"><button class="om-th" data-ov="${i}" aria-label="مراجعة ${esc(p.label)}"><img data-an="${i}" src="${p.img || ''}" alt="" loading="lazy"></button>
            <div class="om-b">${p.ans ? `<select class="in" data-ps="${i}" aria-label="الطالب">${'<option value="">— اختر الطالب —</option>' + R.map(x => `<option value="${x.id}" ${p.stu && p.stu.id === x.id ? 'selected' : ''}>${esc(x.full_name)} — ${esc(clsName(x.class_id))}</option>`).join('')}</select>
              <div class="row" style="justify-content:space-between;gap:6px;margin-top:4px"><span class="small muted">${p.soft ? `<select class="in" data-pm="${i}" aria-label="النموذج" style="width:auto;padding:2px 6px">${e.models.map(m => `<option ${m.name === p.model ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select>` : 'نموذج ' + esc(p.model)}${p.how ? ' · ' + esc(p.how) : ''}</span><b>${sc ? AR(sc[0]) + ' / ' + AR(sc[1]) : p.absent ? 'غائب' : ''}</b></div>` : `<b class="small">${esc(p.label)}</b><div class="small" style="color:var(--bad)">${esc(p.error || '')}</div>${p.cv ? `<div class="small muted" style="margin-top:4px">${p.noCorners ? 'لم تُكتشف علامات الزوايا — جرّب «تحديد الزوايا» وانقر العلامات الأربع.' : 'جرّب «إعادة القراءة» بإعدادات مختلفة، ثم «تحديد الزوايا» إن لزم.'}</div>` : ''}`}
              <div class="om-fl">${fl.filter(f => f !== 'err').map(f => `<button type="button" class="pill ${FL[f][1] === 'bad' ? 'st-returned' : 'st-submitted'}" data-pf="${i}:${f}" title="اضغط للمعالجة">${FL[f][0]}${f === 'unsure' ? ` (${AR(usq(p).length)})` : f === 'multi' ? ` (${AR(mq(p).length)})` : ''}</button>`).join('')}</div>
              ${p.ans ? `<button class="btn ghost sm" data-ov="${i}" style="margin-top:6px;width:100%">مراجعة وتعديل</button>` : `<div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap">${p.cv ? `<button class="btn sm" data-rt="${i}">↻ إعادة القراءة</button><button class="btn ghost sm" data-cr="${i}">✛ تحديد الزوايا</button>` : ''}<button class="btn bad sm" data-rm="${i}">إزالة</button></div>`}</div></div>`; }).join('') || A.emptyBox('لا توجد أوراق في هذا التصنيف')}</div>
        ${ok.length ? `<div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap"><button class="btn ok" id="gSave">حفظ النتائج (${AR(ok.filter(p => p.stu).length)})</button>${rv ? `<button class="btn ghost" id="gSaveOk">حفظ الجاهزة فقط (${AR(ok.filter(p => p.stu && !needs(p)).length)})</button><button class="btn ghost" id="gSaveP" title="تُحفظ كل الأوراق، وما يحتاج مراجعة يُحفظ كتصحيح أولي غير معتمد ولا يدخل التحليل حتى تعتمده">حفظ الكل (الأولي غير معتمد)</button>` : ''}</div>` : ''}`;
      // العلامات على الصور (تُرسم بعد العرض)
      $$('img[data-an]', out).forEach(im => { const p = pending[+im.dataset.an]; if (p && p.ans && p.img) DinaOMR.annotateURL(p.img, specOf(e), p.absent ? null : p.ans, keyFor(p), SKP).then(u => { im.src = u; }); });
      $$('#pfT button', out).forEach(b => b.onclick = () => { pf = b.dataset.v; drawPending(); });
      $$('[data-sf]', out).forEach(b => b.onclick = () => { pf = pf === b.dataset.sf && pf !== 'all' ? 'all' : b.dataset.sf; drawPending(); const g = $('.om-grid', out); if (g) g.scrollTop = 0; });
      $$('[data-pm]', out).forEach(s2 => s2.onchange = () => { const p = pending[+s2.dataset.pm]; p.model = s2.value; p.soft = false; drawPending(); A.toast(`اعتُمد النموذج ${s2.value} لهذه الورقة وأُعيد احتساب درجتها`, 'ok'); });
      $$('[data-rt]', out).forEach(b => b.onclick = () => retry(+b.dataset.rt, b));
      $$('[data-cr]', out).forEach(b => b.onclick = () => cornerPicker(+b.dataset.cr));
      $$('[data-pf]', out).forEach(b => b.onclick = () => { const [ix, fg] = b.dataset.pf.split(':'), i = +ix;
        if (fg === 'nostu' || fg === 'conf' || fg === 'dup') { const sel = $(`[data-ps="${i}"]`, out); if (sel) { sel.scrollIntoView({ block: 'center' }); sel.focus(); } return; }
        if (fg === 'noid') { const sel = $(`[data-pm="${i}"]`, out); if (sel) { sel.scrollIntoView({ block: 'center' }); sel.focus(); } return; }
        if (pending[i] && pending[i].ans) openAt(i, { focus: fg === 'multi' ? 'multi' : 'unsure' }); });
      $$('[data-ps]', out).forEach(s => s.onchange = () => { pending[+s.dataset.ps].stu = R.find(x => x.id === s.value) || null; pending[+s.dataset.ps].how = 'يدوي'; drawPending(); });
      $$('[data-rm]', out).forEach(b => b.onclick = () => { pending.splice(+b.dataset.rm, 1); drawPending(); });
      const openAt = (i, ox) => { const idx = pending.map((p, k) => k).filter(k => pending[k].ans); sheetEditor(e, pending[i], R, { focus: (ox || {}).focus, title: pending[i].label, onSave: async it => { Object.assign(pending[i], it, { unsure: [] }); drawPending(); },
        nav: { prev: idx[idx.indexOf(i) - 1], next: idx[idx.indexOf(i) + 1], go: k => openAt(k) } }); };
      $$('[data-ov]', out).forEach(b => b.onclick = () => { const i = +b.dataset.ov; if (pending[i] && pending[i].ans) openAt(i); });
      const rvb = $('#gRev', out); if (rvb) rvb.onclick = () => { const i = pending.findIndex(p => p.ans && needs(p)); if (i >= 0) openAt(i); };
      $('#gClr', out).onclick = () => { pending.length = 0; seen.clear(); out.innerHTML = ''; };
      const save = (only, pre) => ev => A.run(ev.currentTarget, async () => {
        const L = pending.filter(p => p.ans && p.stu && (!only || !needs(p))); const dupIds = new Set(); L.forEach(p => { if (L.filter(x => x.stu.id === p.stu.id).length > 1) dupIds.add(p.stu.id); });
        if (dupIds.size) throw new Error(`يوجد أكثر من ورقة للطالب نفسه (${AR(dupIds.size)}) — راجعها أولاً`);
        if (!L.length) throw new Error('حدّد الطالب لكل ورقة');
        L.forEach(p => { p.prelim = !!pre && needs(p); });
        const r = await commitSheets(e, L); if (!r) return;
        A.toast(`حُفظت ${AR(r.saved)} نتيجة${r.replaced ? ' (استُبدل ' + AR(r.replaced) + ')' : ''}${r.skipped ? ' · تُخطّي ' + AR(r.skipped) : ''}${L.some(p => p.prelim) ? ' — الأولية غير معتمدة حتى تعتمدها' : ''}`, 'ok'); st.tab = 'results'; examView(root);
      });
      const sv = $('#gSave', out); if (sv) sv.onclick = save(false); const so = $('#gSaveOk', out); if (so) so.onclick = save(true); const sp = $('#gSaveP', out); if (sp) sp.onclick = save(false, true);
      openAtRef = openAt; if (notes) notes.draw();
    };
    notes.draw();
    const cam = $('#gCam', box); if (cam) cam.onclick = () => camScan(e, ingest, it => { if (seen.has(it.sig)) return false; seen.add(it.sig); pending.push(it); return true; }, () => drawPending());
    { const g = gsGet(); $('#gsA', box).value = g.auto; $('#gsD', box).value = g.dup; $('#gsA', box).onchange = ev => gsSet({ auto: ev.target.value }); $('#gsD', box).onchange = ev => gsSet({ dup: ev.target.value }); }
    $('#gF', box).onchange = ev => handle([...ev.target.files]); $('#gD', box).onchange = ev => handle([...ev.target.files]);
    const dz = $('#gDrop', box); dz.onclick = () => $('#gF', box).click(); dz.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); $('#gF', box).click(); } };
    dz.ondragover = ev => { ev.preventDefault(); dz.classList.add('over'); }; dz.ondragleave = () => dz.classList.remove('over'); dz.ondrop = ev => { ev.preventDefault(); dz.classList.remove('over'); handle([...ev.dataTransfer.files]); };
    const sm = $('#gSaveM', box); if (sm) sm.onclick = ev => A.run(ev.currentTarget, async () => {
      const rows = []; $$('tr[data-s]', box).forEach(tr => { const s = R.find(x => x.id === tr.dataset.s), txt = tr.querySelector('[data-a]').value.trim(), ab = tr.querySelector('[data-ab]').checked, model = tr.querySelector('[data-m]').value; if (!txt && !ab) return;
        const tk = tokens(txt), ans = qs.map((Q, q) => parseAns(Q, tk[q])); const [score, mx] = ab ? [0, scoreOf(e, model, [])[1]] : scoreOf(e, model, ans);
        rows.push({ exam_id: e.id, student_id: s.id, skey: s.id, student_name: s.full_name, class_id: s.class_id, model, answers: ab ? [] : ans, marks: null, score, max_score: mx, absent: ab, updated_at: new Date().toISOString() }); });
      if (!rows.length) throw new Error('لا يوجد إدخال'); await upsRes(e, rows); A.toast(`حُفظت ${AR(rows.length)} نتيجة`, 'ok'); examView(root);
    });
    const es = $('#gEs', box); if (es) es.onclick = () => essayDialog(e, R, res, () => examView(root));
    $('#gTpl', box).onclick = () => { const head = ['الاسم', 'الفصل', ...qs.map((_, q) => 'س' + qNum(e, q))]; const keyRow = ['المفتاح', '', ...qs.map((Q, q) => { const k = e.models[0].answers[q]; return k >= 0 ? Q.lab[k] : ''; })]; const rows = [head, keyRow, ...R.map(s => [s.full_name, clsName(s.class_id)])]; const ws = XLSX.utils.aoa_to_sheet(rows); ws['!views'] = [{ RTL: !isEn(e) }]; const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'النتائج'); XLSX.writeFile(wb, `قالب نتائج - ${e.title}.xlsx`); };
    $('#gX', box).onchange = ev => { const f = ev.target.files[0]; ev.target.value = ''; if (!f) return; A.run(null, async () => {
      const wb = XLSX.read(await f.arrayBuffer()); const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' }).filter(r => r.some(x => String(x).trim()));
      if (rows.length < 2) throw new Error('الملف فارغ');
      const head = rows[0].map(x => String(x).trim()), ni = Math.max(0, head.findIndex(h => /اسم|name|طالب|student/i.test(h))), ci = head.findIndex(h => /فصل|صف|شعبة|class|section/i.test(h));
      const qCols = head.map((h, i) => i).filter(i => i !== ni && i !== ci).slice(0, e.n_questions);
      if (!qCols.length) throw new Error('لم أجد أعمدة للأسئلة');
      let data = rows.slice(1); const kr = data.find(r => /^(المفتاح|مفتاح|key|answer key)$/i.test(String(r[ni]).trim()));
      if (kr) { e.models[0].answers = qs.map((Q, q) => parseAns(Q, kr[qCols[q]])); await saveExam(e, { models: e.models }); data = data.filter(r => r !== kr); }
      const sample = data.flatMap(r => qCols.map(i => String(r[i]).trim())).filter(Boolean), numeric = sample.length && sample.filter(v => /^[\d٠-٩.,]+$/.test(v)).length / sample.length > 0.8 && !qs.every(Q => Q.type === 'mcq' && false);
      const looksLetters = sample.some(v => /^[أ-يA-Za-z]+ـ?$/.test(v));
      const marksMode = numeric && !looksLetters;
      if (marksMode && akMode(e) === 'entered') await saveExam(e, { spec: { ...specOf(e), ak: 'all' } });
      const findCls = n => { n = A.normKey(String(n || '')); return n ? (e.class_ids.find(c => A.normKey(clsName(c)) === n || A.normKey(clsName(c)).includes(n)) || null) : null; };
      const out2 = data.filter(r => String(r[ni]).trim()).map(r => { const name = String(r[ni]).trim().replace(/\s+/g, ' '), cid = ci >= 0 ? findCls(r[ci]) : null; const s = R.find(x => A.normKey(x.full_name) === A.normKey(name) && (!cid || x.class_id === cid));
        const ans = marksMode ? qs.map(() => -1) : qs.map((Q, q) => parseAns(Q, r[qCols[q]])), marks = marksMode ? qs.map((_, q) => { const v = String(r[qCols[q]]).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(',', '.'); return v === '' ? 0 : +v || 0; }) : null;
        const absent = qCols.every(i => String(r[i]).trim() === '' || /^غ|^غائب|^abs/i.test(String(r[i]).trim())); const [score, mx] = absent ? [0, scoreOf(e, 'A', [])[1]] : scoreOf(e, 'A', ans, marks);
        return { exam_id: e.id, student_id: s ? s.id : null, skey: skey(s && s.id, name, s ? s.class_id : cid), student_name: s ? s.full_name : name, class_id: s ? s.class_id : cid, model: 'A', answers: absent ? [] : ans, marks: absent ? null : marks, score, max_score: mx, absent, updated_at: new Date().toISOString() }; });
      if (!out2.length) throw new Error('لا توجد صفوف طلاب');
      await upsRes(e, out2);
      const un = out2.filter(r => !r.student_id).length;
      $('#gXo', box).innerHTML = `<span style="color:var(--ok)">استُورد ${AR(out2.length)} طالباً ${marksMode ? '(درجات لكل سؤال)' : '(إجابات بالحروف)'}${kr ? ' · واعتُمد المفتاح من الملف' : ''}.</span>${un ? ` <b>${AR(un)}</b> غير مطابقين لأسماء قاعدة البيانات وحُفظوا بأسمائهم كما في الملف.` : ''}`;
      A.toast('اكتمل الاستيراد', 'ok'); setTimeout(() => { st.tab = 'results'; examView(root); }, 1400);
    }); };
  }

  // ---------- محرر ورقة الطالب: الورقة المصححة بجانب شبكة الإجابات (تعديل بالنقر) ----------
  if (!document.getElementById('omr-pro-css')) { const s = document.createElement('style'); s.id = 'omr-pro-css'; s.textContent = `
  .om-prog{padding:10px;border:1px solid var(--border);border-radius:12px;background:#f7fafd}.om-prog .tt-bar{height:8px;border-radius:9px;background:#e3ebf5;overflow:hidden;margin-top:6px}.om-prog .tt-bar i{display:block;height:100%;background:linear-gradient(90deg,#005499,#3AB1DB)}
  .om-sum{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.om-sum b{display:block;font-size:20px;color:var(--navy)}.om-sum span{font-size:12px;color:var(--muted)}
  .om-sum .ok b{color:#2E8B57}.om-sum .warn b{color:#b54708}.om-sum .bad b{color:#b42318}
  .om-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;max-height:620px;overflow:auto;padding:2px}
  .om-card{border:1px solid var(--border);border-radius:14px;background:#fff;overflow:hidden;box-shadow:0 3px 10px rgba(8,43,90,.07);display:flex;flex-direction:column}
  .om-card.ok{border-top:4px solid #2E8B57}.om-card.warn{border-top:4px solid #f79009}.om-card.bad{border-top:4px solid #d92d20}
  .om-th{border:0;padding:0;background:#f4f6f9;cursor:zoom-in;display:block;height:150px;overflow:hidden}.om-th img{width:100%;display:block;object-fit:cover;object-position:top}
  .om-b{padding:8px}.om-b select{width:100%;font-size:12px}.om-fl{display:flex;gap:4px;flex-wrap:wrap;margin-top:4px}.om-fl .pill{font-size:10.5px}
  .om-ed{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:14px;align-items:start}@media(max-width:860px){.om-ed{grid-template-columns:1fr}}
  .om-img{position:sticky;top:0;border:1px solid var(--border);border-radius:12px;overflow:auto;max-height:72vh;background:#f4f6f9}.om-imw{position:relative;width:100%;cursor:zoom-in}.om-imw img{width:100%;display:block}.om-imw.zm{width:220%;cursor:zoom-out}
  .om-hl{position:absolute;border:3px solid #d92d20;border-radius:8px;background:rgba(217,45,32,.12);box-shadow:0 0 0 4px rgba(255,255,255,.85),0 0 0 7px rgba(217,45,32,.35);pointer-events:none}.om-hl.pulse{animation:omhl 1.1s ease-out 2}@keyframes omhl{0%{box-shadow:0 0 0 4px #fff,0 0 0 4px rgba(217,45,32,.7)}100%{box-shadow:0 0 0 4px #fff,0 0 0 22px rgba(217,45,32,0)}}
  .om-n{min-width:34px;min-height:32px;border:1.5px solid #b9c6da;border-radius:9px;background:#fff;color:var(--navy);font:inherit;font-weight:800;cursor:pointer}.om-n:hover{border-color:#005499;background:#eef5fc}.om-n:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}.om-q.act{outline:2px solid #d92d20;outline-offset:1px}.om-q.act .om-n{background:#d92d20;border-color:#d92d20;color:#fff}
  .om-sum>button{border:1px solid var(--border);border-radius:12px;padding:6px 8px;text-align:center;background:#fff;font:inherit;cursor:pointer;color:inherit}.om-sum>button:hover{border-color:#3AB1DB}.om-sum>button.on{border-color:#005499;box-shadow:0 0 0 2px #3AB1DB66;background:#f2f8fe}.om-sum>button:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}button.pill{border:0;font:inherit;cursor:pointer}button.pill:hover{filter:brightness(.95)}button.pill:focus-visible{outline:3px solid #3AB1DB;outline-offset:1px}
  @media(prefers-reduced-motion:reduce){.om-hl.pulse{animation:none}}
  .om-qs{max-height:66vh;overflow:auto;padding-inline-end:4px}.om-q{display:flex;align-items:center;gap:6px;padding:4px 6px;border-radius:10px;border:1px solid transparent}.om-q.un{background:#fff7e6;border-color:#f7c46c}.om-q.wr{background:#fdf0ef}.om-q.rt{background:#effaf3}
  .om-q b{min-width:28px;text-align:center;color:var(--navy)}.om-o{width:32px;height:32px;border-radius:50%;border:2px solid #9aa8bc;background:#fff;font:inherit;font-weight:800;color:#34465f;cursor:pointer}
  .om-o.k{border-color:#2E8B57;box-shadow:0 0 0 2px #BADF93}.om-o.on{background:#082B5A;border-color:#082B5A;color:#fff}.om-o.on.bad{background:#d92d20;border-color:#d92d20}.om-o.on.k{background:#2E8B57;border-color:#2E8B57}
  .om-o:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}.om-st{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:8px}
  .om-leg{display:flex;gap:10px;flex-wrap:wrap;font-size:12px;color:var(--muted);margin:6px 0}.om-leg i{display:inline-block;width:12px;height:12px;border-radius:50%;vertical-align:middle;margin-inline-end:4px}
  .om-cam{position:relative;border-radius:14px;overflow:hidden;background:#000;aspect-ratio:3/4;max-height:62vh;margin:0 auto}.om-cam video{width:100%;height:100%;object-fit:cover}.om-cam .fr{position:absolute;inset:6%;border:3px dashed rgba(255,255,255,.7);border-radius:12px;pointer-events:none;transition:border-color .2s}
  .om-cam.hit .fr{border:4px solid #2E8B57;box-shadow:0 0 0 999px rgba(46,139,87,.18)}.om-cam .msg{position:absolute;bottom:10px;inset-inline:10px;background:rgba(8,43,90,.8);color:#fff;border-radius:10px;padding:6px 10px;font-size:13px;text-align:center}
  @media(prefers-reduced-motion:reduce){.om-cam .fr{transition:none}}`; document.head.appendChild(s); }
  function sheetEditor(e, it0, R, o) {
    const qs = QS(e), it = JSON.parse(JSON.stringify({ model: it0.model, ans: it0.ans || qs.map(() => -1), absent: !!it0.absent })), unsure = new Set((it0.unsure || []).filter(q => !VD(e, q))); let stu = it0.stu || null;
    const visQ = qs.map((_, q) => q).filter(q => !VD(e, q)), hidN = qs.length - visQ.length; let hl = -1;
    const key = () => (e.models.find(m => m.name === it.model) || e.models[0] || { answers: [] }).answers;
    const m = A.modal(`<div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><h3 style="margin:0;padding-inline-end:36px">مراجعة الورقة${o.title ? ' — <span class="small muted">' + esc(o.title) + '</span>' : ''}</h3></div>
      <div class="om-st"><label class="small grow" style="min-width:220px">الطالب <select class="in" id="seS"><option value="">— اختر الطالب —</option>${R.map(x => `<option value="${x.id}" ${stu && stu.id === x.id ? 'selected' : ''}>${esc(x.full_name)} — ${esc(clsName(x.class_id))}</option>`).join('')}</select></label>
        <label class="small">النموذج <select class="in" id="seM" style="width:80px">${e.models.map(x => `<option ${x.name === it.model ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
        <label class="chk"><input type="checkbox" id="seA" ${it.absent ? 'checked' : ''}> غائب</label><span class="pill st-approved" id="seSc" style="font-size:15px"></span></div>
      <div class="om-leg"><span><i style="background:#2E8B57"></i>إجابة صحيحة</span><span><i style="background:#d92d20"></i>إجابة الطالب الخاطئة</span><span><i style="border:2px solid #f79009"></i>فارغ أو متعدد</span><span><i style="background:#fff7e6;border:1px solid #f7c46c;border-radius:3px"></i>قراءة غير مؤكدة — تحقق منها</span></div>
      <div class="om-ed"><div class="om-img" id="seW">${it0.img ? `<div class="om-imw" id="seIW"><img id="seI" src="${it0.img}" alt="ورقة الطالب المصححة" title="اضغط للتكبير" tabindex="0"><div class="om-hl" id="seHL" hidden></div></div>` : '<p class="small muted" style="padding:20px">لا توجد صورة لهذه الورقة (إدخال يدوي).</p>'}</div>
        <div>${hidN ? `<p class="small muted" style="margin:0 0 6px">تُعرض الأسئلة المعتمدة في مفتاح الإجابة فقط (${AR(visQ.length)} من ${AR(qs.length)}) — ${AR(hidN)} سؤالاً محذوفاً أو ملغى لا يُراجع.</p>` : ''}<div class="row" style="gap:6px;margin-bottom:6px;flex-wrap:wrap"><button type="button" class="btn ghost sm" id="seNx">التالي للتحقق ▸</button><span class="small muted" id="seNc" role="status"></span></div><div class="om-qs" id="seQ"></div></div></div>
      <div class="acts" style="flex-wrap:wrap">${o.onDelete ? '<button class="btn bad" id="seD">حذف النتيجة</button>' : ''}${o.nav ? `<button class="btn ghost" id="seP" ${o.nav.prev === undefined ? 'disabled' : ''}>→ السابقة</button><button class="btn ghost" id="seN" ${o.nav.next === undefined ? 'disabled' : ''}>التالية ←</button>` : ''}<div class="grow"></div><button class="btn ghost" id="seX">إلغاء</button><button class="btn ok" id="seOk">${o.saveLabel || 'تأكيد الورقة'}</button></div>`, { cls: 'wide' });
    const el = m.el, Q = el.querySelector('#seQ'); let tm = null;
    const paint = () => { const k = key(); el.querySelector('#seSc').textContent = it.absent ? 'غائب' : (() => { const [s, mx] = scoreOf(e, it.model, it.ans); return `${AR(s)} / ${AR(mx)} (${AR(pct(s, mx))}٪)`; })();
      Q.innerHTML = it.absent ? '<p class="small muted">الطالب غائب — لا تُحسب إجاباته.</p>' : visQ.map(q => { const qq = qs[q]; const a = it.ans[q], kk = qq.teacher ? -1 : k[q], cls = unsure.has(q) ? 'un' : a < 0 || qq.teacher ? '' : a === kk ? 'rt' : 'wr';
        return `<div class="om-q ${cls} ${hl === q ? 'act' : ''}" data-row="${q}">${it0.img ? `<button type="button" class="om-n" data-hl="${q}" title="إظهار السؤال على ورقة الطالب" aria-label="إظهار السؤال ${esc(String(qN(e, q)))} على الورقة" aria-pressed="${hl === q}">${qN(e, q)}</button>` : `<b>${qN(e, q)}</b>`}${qq.lab.map((L, j) => `<button class="om-o ${a === j ? 'on' : ''} ${j === kk ? 'k' : ''} ${a === j && kk >= 0 && j !== kk ? 'bad' : ''}" data-q="${q}" data-o="${j}" aria-pressed="${a === j}" aria-label="س${q + 1} ${esc(L)}">${esc(L)}</button>`).join('')}${a === -2 ? '<span class="pill st-submitted">متعدد</span>' : ''}${unsure.has(q) ? '<span class="small" style="color:#b54708">تحقق</span>' : ''}</div>`; }).join('');
      $$('[data-hl]', Q).forEach(b => b.onclick = () => showQ(+b.dataset.hl));
      const chk = flagList(); el.querySelector('#seNc').textContent = chk.length ? `${AR(chk.length)} سؤال يحتاج تحققاً` : 'لا أسئلة تحتاج تحققاً ✓'; el.querySelector('#seNx').disabled = !chk.length;
      $$('[data-q]', Q).forEach(b => b.onclick = () => { const q = +b.dataset.q, j = +b.dataset.o; it.ans[q] = it.ans[q] === j ? -1 : j; unsure.delete(q); paint(); });
      const im = el.querySelector('#seI'); if (im && it0.img) { clearTimeout(tm); tm = setTimeout(() => DinaOMR.annotateURL(it0.img, specOf(e), it.absent ? null : it.ans, key(), skipOf(e)).then(u => { im.src = u; }), 120); } };
    const flagList = () => visQ.filter(q => unsure.has(q) || it.ans[q] === -2);
    // إبراز السؤال على صورة ورقة الطالب
    const showQ = q => { hl = q; const im = el.querySelector('#seI'), box = el.querySelector('#seHL'), wr = el.querySelector('#seW'); paint();
      const row = Q.querySelector(`[data-row="${q}"]`); if (row) row.scrollIntoView({ block: 'nearest' });
      if (!im || !box) return; const go = () => { let b = null; try { b = DinaOMR.qBox(specOf(e), q); } catch (_) {}
        if (!b || !im.naturalWidth || Math.abs(im.naturalHeight / im.naturalWidth - b.H / b.W) > 0.06) { box.hidden = true; A.toast('تعذّر تحديد موضع السؤال على هذه الصورة', 'warn'); return; }
        box.hidden = false; box.style.cssText = `left:${(b.x0 / b.W * 100).toFixed(2)}%;top:${(b.y0 / b.H * 100).toFixed(2)}%;width:${((b.x1 - b.x0) / b.W * 100).toFixed(2)}%;height:${((b.y1 - b.y0) / b.H * 100).toFixed(2)}%`;
        box.classList.remove('pulse'); void box.offsetWidth; box.classList.add('pulse');
        const rm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches; const r = box.getBoundingClientRect(), w = wr.getBoundingClientRect();
        wr.scrollTo({ top: wr.scrollTop + (r.top - w.top) - w.height / 2 + r.height / 2, left: wr.scrollLeft + (r.left - w.left) - w.width / 2 + r.width / 2, behavior: rm ? 'auto' : 'smooth' }); };
      if (im.complete) go(); else im.addEventListener('load', go, { once: true }); };
    el.querySelector('#seNx').onclick = () => { const L = flagList(); if (!L.length) return; const n = L.find(q => q > hl) ?? L[0]; showQ(n); };
    const zi = el.querySelector('#seIW'); if (zi) { const z = () => zi.classList.toggle('zm'); zi.onclick = z; const gi = el.querySelector('#seI'); gi.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); z(); } }; }
    el.querySelector('#seS').onchange = ev => { stu = R.find(x => x.id === ev.target.value) || null; };
    el.querySelector('#seM').onchange = ev => { it.model = ev.target.value; paint(); };
    el.querySelector('#seA').onchange = ev => { it.absent = ev.target.checked; paint(); };
    el.querySelector('#seX').onclick = () => m.close();
    const commit = async () => { if (!stu && !o.allowNoStu) { A.toast('اختر الطالب', 'warn'); return false; } await o.onSave({ stu, model: it.model, ans: it.ans, absent: it.absent, how: stu && (!it0.stu || stu.id !== it0.stu.id) ? 'يدوي' : it0.how }); return true; };
    el.querySelector('#seOk').onclick = ev => A.run(ev.currentTarget, async () => { if (await commit()) { m.close(); if (o.nav && o.nav.next !== undefined && o.autoNext !== false) o.nav.go(o.nav.next); } });
    if (o.nav) { const go = k => async () => { if (k === undefined) return; await commit(); m.close(); o.nav.go(k); }; el.querySelector('#seP').onclick = go(o.nav.prev); el.querySelector('#seN').onclick = go(o.nav.next); }
    const dl = el.querySelector('#seD'); if (dl) dl.onclick = ev => A.run(ev.currentTarget, async () => { if (!(await A.confirmBox('حذف نتيجة هذا الطالب في الاختبار؟', 'حذف', true))) return; await o.onDelete(); m.close(); });
    paint();
    if (o.focus) { const L = flagList().filter(q => o.focus === 'multi' ? it.ans[q] === -2 : unsure.has(q) || it.ans[q] === -2); if (L.length) showQ(L[0]); }
    else if (typeof o.focus === 'number' && visQ.includes(o.focus)) showQ(o.focus);
  }
  // ---------- ملاحظات التصحيح: النقص والأوراق غير المظللة والتظليل المتعدد والإجابات الفارغة (تفاعلية وقابلة للطباعة) ----------
  const NK = { missing: ['لم تُصحَّح ورقته', 'bad'], blank: ['ورقة غير مظللة تماماً', 'bad'], multi: ['تظليل متعدد', 'warn'], empty: ['إجابات فارغة', 'warn'], unsure: ['قراءة غير مؤكدة', 'warn'], nostu: ['ورقة بلا طالب محدد', 'bad'], dup: ['ورقة مكررة لنفس الطالب', 'bad'] };
  function notesCss() { if (document.getElementById('gn-css')) return; const s = document.createElement('style'); s.id = 'gn-css'; s.textContent = `.gn-cls{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px;margin:8px 0}.gn-c{text-align:right;display:flex;flex-direction:column;gap:4px;padding:8px 10px;border:1.5px solid var(--border);border-radius:12px;background:#fff;cursor:pointer;font:inherit;color:inherit}.gn-c:hover{border-color:#3AB1DB}.gn-c:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}.gn-c.on{border-color:#005499;box-shadow:0 0 0 2px #3AB1DB55}.gn-set{background:#f7f9fc;border:1px dashed var(--border);border-radius:10px;padding:8px 10px;margin:6px 0}.gn-done{opacity:.55}.gn-a{white-space:nowrap}.gn-a .btn{margin-inline-end:4px}@media(max-width:600px){.gn-a{white-space:normal}}`; document.head.appendChild(s); }
  function notesPanel(host, e, R, cx) {
    notesCss();
    const qs = QS(e), nt = qs.map((_, q) => q).filter(q => !qs[q].teacher && !(e.voids || {})[q]), aqA = nt.filter(q => !exSet(e).has(q)), aq = aqA.length ? aqA : nt;
    const defS = { k: { missing: 1, blank: 1, multi: 1, empty: 1, unsure: 1, nostu: 1, dup: 1 }, minEmpty: 1, showDone: 0 };
    let S2 = defS; try { const o = JSON.parse(A.LS.get('pp_ns') || '{}'); S2 = { ...defS, ...o, k: { ...defS.k, ...(o.k || {}) } }; } catch (_) {}
    const dkey = 'pp_nd_' + e.id; let done = new Set(); try { done = new Set(JSON.parse(A.LS.get(dkey) || '[]')); } catch (_) {}
    const saveS = () => A.LS.set('pp_ns', JSON.stringify(S2)), saveD = () => A.LS.set(dkey, JSON.stringify([...done]));
    let flt = 'all', cf = '', lim = 30, showSet = false;
    const stuName = s => s ? s.full_name : '—', numOf = s => { const i = R.findIndex(x => x.id === s.id); return i + 1; };
    const compute = () => {
      const res = cx.getRes(), pend = cx.getPending(), by = new Map(); const sv = new Map(res.map(r => [r.student_id || r.skey, r]));
      const recs = R.map(s => { const pi = pend.map((p, i) => [p, i]).filter(([p]) => p.ans && p.stu && p.stu.id === s.id).pop(), r = sv.get(s.id);
        if (pi) return { s, src: 'new', ans: pi[0].ans, absent: !!pi[0].absent, marks: null, pi: pi[1], unsure: pi[0].unsure || [] };
        if (r) return { s, src: 'saved', ans: r.answers || [], absent: !!r.absent, marks: r.marks || null, r, unsure: [] };
        return { s, src: null }; });
      const notes = [];
      recs.forEach(x => { const s = x.s, base = { s, src: x.src, pi: x.pi, r: x.r };
        if (!x.src) return notes.push({ ...base, kind: 'missing', det: '' });
        if (x.absent || x.marks) return;
        const filled = aq.filter(q => x.ans[q] >= 0 || x.ans[q] === -2);
        if (aq.length && !filled.length) return notes.push({ ...base, kind: 'blank', det: 'لم يُظلَّل أي سؤال' });
        const mu = aq.filter(q => x.ans[q] === -2); if (mu.length) notes.push({ ...base, kind: 'multi', qs: mu, det: 'الأسئلة: ' + mu.map(q => qN(e, q)).join('، ') });
        const em = aq.filter(q => !(x.ans[q] >= 0) && x.ans[q] !== -2); if (em.length && em.length >= S2.minEmpty) notes.push({ ...base, kind: 'empty', qs: em, det: `${AR(em.length)} من ${AR(aq.length)}: ` + em.map(q => qN(e, q)).join('، ') });
        const us = (x.unsure || []).filter(q => aq.includes(q)); if (us.length) notes.push({ ...base, kind: 'unsure', qs: us, det: 'الأسئلة: ' + us.map(q => qN(e, q)).join('، ') }); });
      pend.forEach((p, i) => { if (!p.ans) return; if (!p.stu) notes.push({ s: null, src: 'new', pi: i, kind: 'nostu', det: p.label || '' }); else if (pend.filter(y => y.ans && y.stu && y.stu.id === p.stu.id).length > 1 && pend.findIndex(y => y.ans && y.stu && y.stu.id === p.stu.id) !== i) notes.push({ s: p.stu, src: 'new', pi: i, kind: 'dup', det: p.label || '' }); });
      notes.forEach(n => { n.key = n.kind + '|' + (n.s ? n.s.id : 'p' + n.pi); });
      const cls = [...new Set(R.map(s => s.class_id))].map(c => { const L = R.filter(s => s.class_id === c), rc = recs.filter(x => x.s.class_id === c); const got = rc.filter(x => x.src && !x.absent).length, ab = rc.filter(x => x.absent).length;
        return { c, n: L.length, got, ab, miss: L.length - got - ab, missL: rc.filter(x => !x.src).map(x => x.s) }; });
      return { recs, notes, cls, any: recs.some(x => x.src) || pend.length > 0 };
    };
    const mkRow = (s, it, extra) => { const [score, mx] = it.absent ? [0, scoreOf(e, it.model, [])[1]] : scoreOf(e, it.model, it.ans); return { exam_id: e.id, student_id: s.id, skey: s.id, student_name: s.full_name, class_id: s.class_id, model: it.model, answers: it.absent ? [] : it.ans, marks: null, score, max_score: mx, absent: !!it.absent, updated_at: new Date().toISOString(), ...(extra || {}) }; };
    const setAbsent = async list => { // list: [{s, src, pi, r}]
      const rows = []; list.forEach(n => { if (n.src === 'new' && cx.getPending()[n.pi]) { cx.getPending()[n.pi].absent = true; } else if (n.s) rows.push(mkRow(n.s, { model: (n.r && n.r.model) || e.models[0].name, ans: [], absent: true }, n.r && n.r.sheet_img ? { sheet_img: n.r.sheet_img } : null)); });
      if (rows.length) await upsRes(e, rows); await cx.reload(); };
    const edit = n => { const s = n.s, qq = qs.map(() => -1);
      if (n.src === 'new') return cx.openPending(n.pi);
      const r = n.r; sheetEditor(e, { model: r ? r.model : e.models[0].name, ans: r && r.answers && r.answers.length ? r.answers : qq, absent: r ? r.absent : false, img: r ? r.sheet_img : null, stu: s }, R,
        { title: s ? s.full_name : '', saveLabel: 'حفظ الورقة', autoNext: false, onSave: async it => { const row = mkRow(s, it, r && r.sheet_img ? { sheet_img: r.sheet_img } : null); await upsRes(e, [row]);
            if (r && (+r.score !== row.score || +r.max_score !== row.max_score)) await logRows(e, [{ skey: r.skey, student_name: r.student_name, old_score: r.score, new_score: row.score, old_max: r.max_score, new_max: row.max_score }], 'تعديل ورقة من ملاحظات التصحيح'); await cx.reload(); A.toast('حُفظت الورقة', 'ok'); } }); };
    const vis = D => D.notes.filter(n => S2.k[n.kind] && (flt === 'all' || n.kind === flt) && (!cf || (n.s && String(n.s.class_id) === cf)) && (S2.showDone || !done.has(n.key)));
    const exportRows = D => { const L = vis(D); return [['الطالب', 'الفصل', 'رقم الطالب', 'الملاحظة', 'التفاصيل'], ...L.map(n => [n.s ? n.s.full_name : '—', n.s ? clsName(n.s.class_id) : '', n.s ? numOf(n.s) : '', NK[n.kind][0], n.det])]; };
    const draw = () => { const D = compute(); if (!live2()) return;
      const cnt = k => D.notes.filter(n => n.kind === k && S2.k[k] && (S2.showDone || !done.has(n.key))).length, L = vis(D), nDone = D.notes.filter(n => done.has(n.key)).length;
      if (!D.any) { host.innerHTML = `<div class="sec-box"><b>ملاحظات التصحيح</b><p class="small muted" style="margin:4px 0 0">بعد رفع أوراق الطلاب ستظهر هنا ملاحظات كل فصل: الأوراق الناقصة وأرقام الطلاب الذين لم تُصحَّح أوراقهم، والأوراق غير المظللة، والتظليل المتعدد، والإجابات الفارغة.</p></div>`; return; }
      host.innerHTML = `<div class="sec-box gn-box"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><b>ملاحظات التصحيح <span class="small muted">(${AR(L.length)} ملاحظة)</span></b><span class="row" style="gap:6px;flex-wrap:wrap"><button class="btn ghost sm" id="gnSet">⚙ الإعدادات</button><button class="btn ghost sm" id="gnPr">${I.print || ''} طباعة</button><button class="btn ghost sm" id="gnX">${I.down || ''} Excel</button></span></div>
        <div class="gn-cls">${D.cls.map(c => `<button class="gn-c ${cf === String(c.c) ? 'on' : ''}" data-c="${c.c}" aria-pressed="${cf === String(c.c)}"><b>${esc(clsName(c.c) || 'بلا فصل')}</b><span class="small">${AR(c.n)} طالباً</span>${A.bar ? A.bar(pct(c.got + c.ab, c.n), 100) : ''}<span class="small"><span style="color:var(--ok)">صُحّح ${AR(c.got)}</span>${c.ab ? ` · غائب ${AR(c.ab)}` : ''}${c.miss ? ` · <b style="color:var(--bad)">ناقص ${AR(c.miss)}</b>` : ' · <b style="color:var(--ok)">مكتمل ✓</b>'}</span></button>`).join('')}</div>
        ${showSet ? `<div class="gn-set"><b class="small">الملاحظات المعروضة</b><div class="row" style="gap:10px;flex-wrap:wrap;margin:6px 0">${Object.keys(NK).map(k => `<label class="chk small"><input type="checkbox" data-sk="${k}" ${S2.k[k] ? 'checked' : ''}> ${NK[k][0]}</label>`).join('')}</div><label class="small">أقل عدد أسئلة فارغة للتنبيه <input class="in" type="number" min="1" max="${Math.max(1, aq.length)}" id="gnMin" value="${S2.minEmpty}" style="width:70px"></label>
          <label class="chk small" style="margin-inline-start:12px"><input type="checkbox" id="gnShow" ${S2.showDone ? 'checked' : ''}> إظهار ما تمت مراجعته (${AR(nDone)})</label> ${nDone ? '<button class="btn ghost sm" id="gnRst">استعادة المتجاهَل</button>' : ''}</div>` : ''}
        <div class="chip-filter" id="gnF" style="margin:8px 0 6px"><button data-f="all" class="${flt === 'all' ? 'on' : ''}">الكل ${AR(Object.keys(NK).reduce((a, k) => a + cnt(k), 0))}</button>${Object.keys(NK).filter(k => S2.k[k] && cnt(k)).map(k => `<button data-f="${k}" class="${flt === k ? 'on' : ''}">${NK[k][0]} ${AR(cnt(k))}</button>`).join('')}</div>
        ${L.length ? `<div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:6px">${L.some(n => n.kind === 'missing') ? '<button class="btn ghost sm" id="gnAbM">تسجيل الناقصين (المعروضين) غائبين</button>' : ''}${L.some(n => n.kind === 'blank') ? '<button class="btn ghost sm" id="gnAbB">تسجيل الأوراق الفارغة (المعروضة) غائبين</button>' : ''}<button class="btn ghost sm" id="gnDn">تمت مراجعة المعروض</button></div>
          <div class="scroll"><table class="tbl gn-t"><thead><tr><th>الرقم</th><th>الطالب</th><th>الفصل</th><th>الملاحظة</th><th>التفاصيل</th><th>إجراء</th></tr></thead><tbody>${L.slice(0, lim).map((n, i) => `<tr class="${done.has(n.key) ? 'gn-done' : ''}"><td>${n.s ? AR(numOf(n.s)) : '—'}</td><td><b>${esc(stuName(n.s))}</b></td><td class="small">${n.s ? esc(clsName(n.s.class_id)) : ''}</td><td><span class="pill ${NK[n.kind][1] === 'bad' ? 'st-returned' : 'st-submitted'}">${NK[n.kind][0]}</span></td><td class="small">${esc(n.det)}</td>
            <td class="gn-a">${n.kind === 'missing' ? `<button class="btn ghost sm" data-ed="${i}">إدخال الإجابات</button><button class="btn ghost sm" data-ab="${i}">غائب</button>` : n.kind === 'blank' ? `<button class="btn ghost sm" data-ed="${i}">فتح</button><button class="btn ghost sm" data-ab="${i}">غائب</button>` : `<button class="btn ghost sm" data-ed="${i}">مراجعة وتعديل</button>`}<button class="btn ghost sm" data-dn="${i}" title="${done.has(n.key) ? 'إرجاع الملاحظة' : 'تمت المراجعة — إخفاء'}">${done.has(n.key) ? '↺' : '✓'}</button></td></tr>`).join('')}</tbody></table></div>
          ${L.length > lim ? `<button class="btn ghost sm" id="gnMore" style="margin-top:6px">عرض المزيد (${AR(L.length - lim)})</button>` : ''}` : A.emptyBox('لا ملاحظات بهذا التصنيف ✓', 'كل الأوراق سليمة وفق الإعدادات الحالية.')}</div>`;
      $$('.gn-c', host).forEach(b => b.onclick = () => { cf = cf === b.dataset.c ? '' : b.dataset.c; lim = 30; draw(); });
      $$('#gnF button', host).forEach(b => b.onclick = () => { flt = b.dataset.f; lim = 30; draw(); });
      $('#gnSet', host).onclick = () => { showSet = !showSet; draw(); };
      $$('[data-sk]', host).forEach(c => c.onchange = () => { S2.k[c.dataset.sk] = c.checked ? 1 : 0; saveS(); draw(); });
      const mn = $('#gnMin', host); if (mn) mn.onchange = () => { S2.minEmpty = Math.max(1, +mn.value || 1); saveS(); draw(); };
      const sh = $('#gnShow', host); if (sh) sh.onchange = () => { S2.showDone = sh.checked ? 1 : 0; saveS(); draw(); };
      const rs = $('#gnRst', host); if (rs) rs.onclick = () => { done.clear(); saveD(); draw(); };
      const more = $('#gnMore', host); if (more) more.onclick = () => { lim += 50; draw(); };
      $$('[data-ed]', host).forEach(b => b.onclick = () => edit(L[+b.dataset.ed]));
      $$('[data-ab]', host).forEach(b => b.onclick = ev => A.run(ev.currentTarget, async () => { await setAbsent([L[+b.dataset.ab]]); A.toast('سُجّل غائباً', 'ok'); }));
      $$('[data-dn]', host).forEach(b => b.onclick = () => { const n = L[+b.dataset.dn]; done.has(n.key) ? done.delete(n.key) : done.add(n.key); saveD(); draw(); });
      const bulk = (id, kind, msg) => { const b = $(id, host); if (b) b.onclick = ev => A.run(ev.currentTarget, async () => { const T = L.filter(n => n.kind === kind); if (!(await A.confirmBox(`${msg} <b>${AR(T.length)}</b> طالباً؟`, 'تأكيد'))) return; await setAbsent(T); A.toast(`سُجّل ${AR(T.length)} غائباً`, 'ok'); }); };
      bulk('#gnAbM', 'missing', 'تسجيل غياب'); bulk('#gnAbB', 'blank', 'تسجيل غياب');
      const dn = $('#gnDn', host); if (dn) dn.onclick = () => { L.forEach(n => done.add(n.key)); saveD(); draw(); };
      $('#gnX', host).onclick = () => { const ws = XLSX.utils.aoa_to_sheet(exportRows(D)); ws['!views'] = [{ RTL: true }]; const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'ملاحظات التصحيح'); XLSX.writeFile(wb, `ملاحظات التصحيح - ${e.title}.xlsx`); };
      $('#gnPr', host).onclick = () => { const tb = (h, rows) => `<table style="width:100%;border-collapse:collapse;margin:8px 0" border="1" cellpadding="5"><thead><tr>${h.map(x => `<th style="background:#e8f0fa">${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${esc(String(x))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
        const body = `<h3>ملخص الفصول</h3>${tb(['الفصل', 'عدد الطلاب', 'صُحّح', 'غائب', 'ناقص', 'أرقام الناقصين'], D.cls.map(c => [clsName(c.c) || '', c.n, c.got, c.ab, c.miss, c.missL.map(s => numOf(s)).join('، ')]))}<h3>الملاحظات (${L.length})</h3>${tb(exportRows(D)[0], exportRows(D).slice(1))}`;
        A.printDoc('ملاحظات تصحيح: ' + e.title, esc(e.class_ids.map(clsName).join('، ')), body, false); };
    };
    const live2 = () => host && document.body.contains(host);
    return { draw };
  }
  // ---------- المسح بكاميرا الجوال: تُقرأ الورقة تلقائياً بمجرد ظهورها كاملة ----------
  function camScan(e, ingest, add, done) {
    const m = A.modal(`<h3>المسح بالكاميرا</h3><p class="small muted">وجّه الكاميرا إلى الورقة حتى تظهر علاماتها السوداء الأربع داخل الإطار. تُقرأ تلقائياً ويُسمع تنبيه، ثم ضع الورقة التالية.</p>
      <div class="om-cam" id="cmB"><video id="cmV" playsinline muted autoplay></video><div class="fr"></div><div class="msg" id="cmM">يجهّز الكاميرا…</div></div>
      <div class="row" style="justify-content:space-between;gap:8px;margin-top:8px;flex-wrap:wrap"><span><b id="cmN">٠</b> ورقة مقروءة · <span id="cmL" class="small muted"></span></span><div class="row" style="gap:6px"><select class="in" id="cmC" style="max-width:200px" aria-label="الكاميرا"></select><button class="btn ok" id="cmD">إنهاء ومراجعة</button></div></div>`, { cls: 'wide' });
    const el = m.el, v = el.querySelector('#cmV'), msg = el.querySelector('#cmM'); let stream = null, timer = null, n = 0, busy = false, ac = null;
    const beep = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o2 = ac.createOscillator(), g = ac.createGain(); o2.frequency.value = 880; g.gain.value = 0.15; o2.connect(g); g.connect(ac.destination); o2.start(); o2.stop(ac.currentTime + 0.15); } catch (_) { } if (navigator.vibrate) navigator.vibrate(80); };
    const stop = () => { clearInterval(timer); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; };
    const start = async devId => { stop(); try { stream = await navigator.mediaDevices.getUserMedia({ video: devId ? { deviceId: { exact: devId }, width: { ideal: 1920 }, height: { ideal: 2560 } } : { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 2560 } }, audio: false }); v.srcObject = stream; await v.play().catch(() => { });
        msg.textContent = 'ضع الورقة داخل الإطار';
        const ds = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'), cs = el.querySelector('#cmC'); cs.innerHTML = ds.map((d, i) => `<option value="${d.deviceId}" ${stream.getVideoTracks()[0].getSettings().deviceId === d.deviceId ? 'selected' : ''}>${esc(d.label || 'كاميرا ' + (i + 1))}</option>`).join(''); cs.onchange = () => start(cs.value);
        timer = setInterval(tick, 450);
      } catch (err) { msg.textContent = 'تعذّر تشغيل الكاميرا: اسمح للمتصفح باستخدامها، أو ارفع صور الأوراق بدلاً منها.'; } };
    const tick = () => { if (busy || !v.videoWidth) return; busy = true; try { const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
        const it = ingest(c, 'كاميرا ' + (n + 1)); if (it.ans) { if (add(it)) { n++; beep(); el.querySelector('#cmN').textContent = AR(n); el.querySelector('#cmL').textContent = 'آخر ورقة: ' + (it.stu ? it.stu.full_name : 'طالب غير محدد'); const b = el.querySelector('#cmB'); b.classList.add('hit'); msg.textContent = '✓ قُرئت — ضع الورقة التالية'; setTimeout(() => b.classList.remove('hit'), 900); } else msg.textContent = 'هذه الورقة مقروءة من قبل — ضع الورقة التالية'; } } catch (_) { } busy = false; };
    el.querySelector('#cmD').onclick = () => { stop(); m.close(); done(); };
    const obs = new MutationObserver(() => { if (!document.body.contains(el)) { stop(); obs.disconnect(); } }); obs.observe(document.body, { childList: true, subtree: true });
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { msg.textContent = 'هذا المتصفح لا يدعم الكاميرا — ارفع صور الأوراق بدلاً منها.'; return; }
    start();
  }
  function essayDialog(e, R, res, done) {
    const qs = QS(e), eq = qs.map((Q, q) => [Q, q]).filter(([Q, q]) => Q.teacher && !(e.voids || {})[q]);
    const rows = R.map(s => ({ s, r: res.find(x => x.skey === s.id) })).concat(res.filter(r => !r.student_id).map(r => ({ s: null, r })));
    const m = A.modal(`<h3>رصد درجات الأسئلة المقالية — ${esc(e.title)}</h3><p class="sub">اكتب درجة كل سؤال مقالي (٠ إلى الدرجة القصوى). الخلية الفارغة لا تغيّر ما رُصد سابقاً من الورقة.</p>
      <div class="scroll" style="max-height:60vh"><table class="tbl"><thead><tr><th>الطالب</th>${eq.map(([Q, q]) => `<th>س${qN(e, q)}<div class="small muted">من ${AR(Q.max)}</div></th>`).join('')}<th>المجموع</th></tr></thead><tbody>${rows.map(({ s, r }, i) => `<tr data-i="${i}"><td><b>${esc(s ? s.full_name : r.student_name)}</b><div class="small muted">${esc(clsName(s ? s.class_id : r.class_id))}</div></td>${eq.map(([Q, q]) => { const a = r && !r.marks ? r.answers[q] : undefined, v = r && r.marks ? r.marks[q] : a >= 0 ? Q.vals[a] : ''; return `<td><input class="in es-in" data-q="${q}" inputmode="decimal" value="${v === '' || v == null ? '' : v}" style="width:64px" ${r && r.absent ? 'disabled' : ''}></td>`; }).join('')}<td class="small">${r ? (r.absent ? 'غائب' : AR(r.score) + ' / ' + AR(r.max_score)) : '—'}</td></tr>`).join('')}</tbody></table></div>
      <div class="acts"><button class="btn" id="esGo">حفظ الدرجات</button></div>`, { cls: 'wide' });
    m.el.querySelector('#esGo').onclick = ev => A.run(ev.currentTarget, async () => {
      const out = [];
      $$('tr[data-i]', m.el).forEach(tr => { const { s, r } = rows[+tr.dataset.i]; const ins = $$('.es-in', tr).filter(i => i.value.trim() !== ''); if (!ins.length || (r && r.absent)) return;
        const base = r ? JSON.parse(JSON.stringify(r)) : { exam_id: e.id, student_id: s.id, skey: s.id, student_name: s.full_name, class_id: s.class_id, model: e.models[0].name, answers: qs.map(() => -1), marks: null, absent: false };
        ins.forEach(i => { const q = +i.dataset.q, Q = qs[q], v = Math.max(0, Math.min(Q.max, +String(i.value).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(',', '.').replace('½', '.5') || 0)); if (base.marks) base.marks[q] = v; else { base.answers = qs.map((_, k) => base.answers[k] ?? -1); base.answers[q] = parseAns(Q, String(v)); } });
        const [score, mx] = scoreOf(e, base.model, base.answers, base.marks); out.push({ exam_id: e.id, student_id: base.student_id || null, skey: base.skey || skey(base.student_id, base.student_name, base.class_id), student_name: base.student_name, class_id: base.class_id, model: base.model, answers: base.answers, marks: base.marks, score, max_score: mx, absent: false, updated_at: new Date().toISOString() }); });
      if (!out.length) throw new Error('لم تُدخل أي درجة'); await upsRes(e, out); m.close(); A.toast(`رُصدت درجات ${AR(out.length)} طالباً`, 'ok'); done();
    });
  }

  // ---------- مرشحات مشتركة ----------
  const ctxF = { c: '', m: '' };
  const filterUI = e => `<div class="row" style="gap:8px;margin:12px 0;flex-wrap:wrap"><label class="small">الفصل <select class="in" id="fC" style="max-width:200px"><option value="">كل الفصول</option>${e.class_ids.map(c => `<option value="${c}" ${ctxF.c === c ? 'selected' : ''}>${esc(clsName(c))}</option>`).join('')}</select></label>${e.models.length > 1 ? `<label class="small">النموذج <select class="in" id="fM" style="max-width:120px"><option value="">الكل</option>${e.models.map(m => `<option ${ctxF.m === m.name ? 'selected' : ''}>${m.name}</option>`).join('')}</select></label>` : ''}</div>`;
  async function loadRes(e, all) { const r = await resOf(e); return all ? r : r.filter(x => (!ctxF.c || x.class_id === ctxF.c) && (!ctxF.m || x.model === ctxF.m)); }
  const bindF = (box, again) => { const c = $('#fC', box); if (c) c.onchange = () => { ctxF.c = c.value; again(); }; const m = $('#fM', box); if (m) m.onchange = () => { ctxF.m = m.value; again(); }; };

  // ---------- الحسابات المشتركة للتحليل والتقرير ----------
  function analyze(e, all) {
    all = all.filter(r => !r.prelim); // التصحيح الأولي غير المعتمد لا يدخل التحليل
    const pres = all.filter(r => !r.absent), sc = pres.map(r => pct(r.score, r.max_score)), qs = QS(e);
    const avg = sc.length ? Math.round(sc.reduce((a, b) => a + b, 0) / sc.length * 10) / 10 : 0, mx = sc.length ? Math.max(...sc) : 0, mn = sc.length ? Math.min(...sc) : 0;
    const sd = sc.length ? Math.round(Math.sqrt(sc.reduce((a, b) => a + (b - avg) ** 2, 0) / sc.length) * 10) / 10 : 0;
    const sorted = sc.slice().sort((a, b) => a - b), med = sorted.length ? (sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2) : 0;
    const pass = sc.filter(p => p >= 50).length, levels = LEVELS.map(l => [l, sc.filter(p => levelOf(p) === l).length]);
    const parts = specOf(e).parts.map((pp, i) => { const v = pres.map(r => partScores(e, r)[i]); const m = v.length ? v[0][1] : 0; return { type: pp.type || 'mcq', count: pp.count, max: m, avg: v.length && m ? Math.round(v.reduce((a, x) => a + x[0], 0) / v.length / m * 1000) / 10 : 0 }; });
    const bins = Array(10).fill(0); sc.forEach(p => bins[Math.min(9, Math.floor(p / 10))]++);
    const S2 = pres.slice().sort((a, b) => pct(b.score, b.max_score) - pct(a.score, a.max_score)), g = Math.max(1, Math.round(S2.length * 0.27)), up = S2.slice(0, g), lo = S2.slice(-g);
    const multiM = e.models.length > 1, mean = v => v.length ? v.reduce((x, y) => x + y, 0) / v.length : 0, vari = v => { if (v.length < 2) return 0; const m = mean(v); return v.reduce((x, y) => x + (y - m) ** 2, 0) / v.length; };
    const pear = (x, y) => { if (x.length < 3) return null; const mx = mean(x), my = mean(y); let sxy = 0, sxx = 0, syy = 0; x.forEach((v, i) => { sxy += (v - mx) * (y[i] - my); sxx += (v - mx) ** 2; syy += (y[i] - my) ** 2; }); return sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : null; };
    const vdOf = q => VD(e, q), isVal = q => !vdOf(q) && W(e, q) > 0;
    const tot = pres.map(r => qs.reduce((a, _, q) => a + markOf(e, r, q), 0));
    const items = qs.map((Q, q) => { const w = W(e, q), vd = vdOf(q), dist = Array(Q.n).fill(0), dU = Array(Q.n).fill(0), dL = Array(Q.n).fill(0), ofd = Array(Q.n).fill(0), chd = Array(Q.n).fill(0); let blank = 0, multi = 0;
      pres.forEach(r => { if (r.marks) return; const a = r.answers[q], k = keyOf(e, r)[q]; if (a >= 0) dist[a]++; else if (a === -2) multi++; else blank++; if (!Q.teacher) for (let j = 0; j < Q.n; j++) if (j !== k) { ofd[j]++; if (a === j) chd[j]++; } });
      up.forEach(r => { const a = r.answers[q]; if (!r.marks && a >= 0) dU[a]++; }); lo.forEach(r => { const a = r.answers[q]; if (!r.marks && a >= 0) dL[a]++; });
      const sc2 = pres.map(r => markOf(e, r, q)), pOf = list => !list.length ? 0 : Q.teacher ? list.reduce((a, r) => a + markOf(e, r, q), 0) / list.length / (w || 1) : list.filter(r => okQ(e, r, q)).length / list.length;
      const p = pOf(pres), cU = up.filter(r => okQ(e, r, q)).length, cL = lo.filter(r => okQ(e, r, q)).length, D = up.length ? cU / up.length - cL / lo.length : 0;
      const rest = pres.map((r, i) => tot[i] - sc2[i]), pb = pear(sc2, rest), k = e.models[0].answers[q];
      const weak = Q.teacher || pres.every(r => r.marks) ? [] : ofd.map((of, j) => ({ j, of })).filter(x => x.of >= 5 && chd[x.j] / x.of < 0.05).map(x => Q.lab[x.j]);
      const cls = e.class_ids.map(c => ({ c, p: pOf(pres.filter(r => r.class_id === c)), n: pres.filter(r => r.class_id === c).length })).filter(x => x.n), mod = multiM ? e.models.map(m => ({ m: m.name, p: pOf(pres.filter(r => r.model === m.name)), n: pres.filter(r => r.model === m.name).length })).filter(x => x.n) : [];
      const fl = [], nP = pres.length || 1, objective = !Q.teacher && !pres.every(r => r.marks); let grade = 'ok', rec = '', suspect = false;
      if (vd) { grade = 'void'; fl.push(vd === 'full' ? 'ملغى — تُمنح درجته كاملة للجميع' : 'ملغى — مستبعد من الدرجة الكلية'); }
      else if (pres.length < 3) { grade = 'na'; fl.push('عدد الأوراق قليل للحكم'); }
      else {
        if (D < 0) fl.push('تمييز سالب: المتفوقون أخطأوا أكثر من الضعاف'); else if (D < 0.2) fl.push('تمييز ضعيف');
        if (pb != null && pb < 0) fl.push('ارتباط سالب بالدرجة الكلية');
        if (p >= 0.9) fl.push('سهل جداً'); if (p < 0.2) fl.push('صعب جداً');
        if (objective && !multiM && k >= 0) { const bj = dist.map((n, j) => [n, j]).filter(x => x[1] !== k).sort((x, y) => y[0] - x[0])[0]; if (bj && bj[0] > dist[k] && bj[0] / nP >= 0.2) { suspect = true; fl.unshift(`بديل «${Q.lab[bj[1]]}» اختاره أكثر من الصحيح — تحقق من المفتاح`); } else if (bj && up.length && dU[bj[1]] > cU && dU[bj[1]] >= 2) fl.push(`بديل «${Q.lab[bj[1]]}» جذب المتفوقين أكثر من الصحيح`); }
        if (weak.length) fl.push(`مموّهات ضعيفة (<٥٪): ${weak.join('، ')}`);
        if (blank / nP > 0.15) fl.push(`ترك ${Math.round(blank / nP * 100)}٪ — غموض أو ضيق وقت`); if (multi / nP > 0.05) fl.push(`تظليل متعدد ${Math.round(multi / nP * 100)}٪`);
        grade = D < 0 || suspect || (pb != null && pb < -0.05) ? 'bad' : D >= 0.4 && p >= 0.2 && p < 0.9 ? 'great' : D >= 0.3 ? 'good' : D >= 0.2 ? 'ok' : 'weak';
        rec = grade === 'bad' ? 'راجع المفتاح وصياغة السؤال، أو ألغِه من التقدير' : grade === 'weak' ? (p >= 0.9 ? 'سؤال سهل: يصلح للتدرّج لا للتمييز' : p < 0.2 ? 'راجع الصياغة أو ركّز تعليم المهارة' : weak.length ? 'استبدل المموّهات الضعيفة' : 'أعد صياغته ليميّز أفضل') : weak.length ? 'حسّن المموّهات الضعيفة' : '';
      }
      return { q, Q, w, voided: vd, dist, blank, multi, p, D, k, weak, pb, mean: mean(sc2), sd: Math.sqrt(vari(sc2)), dU, dL, cU, cL, cls, mod, fl, grade, rec }; });
    const valid = items.filter(it => isVal(it.q)), kV = valid.length, totV = pres.map(r => valid.reduce((a, it) => a + markOf(e, r, it.q), 0)), vT = vari(totV), sumVi = valid.reduce((a, it) => a + vari(pres.map(r => markOf(e, r, it.q))), 0), maxPts = valid.reduce((a, it) => a + it.w, 0);
    const alpha = kV > 1 && vT > 0 && pres.length > 2 ? kV / (kV - 1) * (1 - sumVi / vT) : null, sdPts = Math.sqrt(vT), sem = alpha != null ? sdPts * Math.sqrt(Math.max(0, 1 - alpha)) : null;
    const rated = valid.filter(it => it.grade !== 'na'), gc = { great: 0, good: 0, ok: 0, weak: 0, bad: 0 }; rated.forEach(it => gc[it.grade]++);
    const ist = { g: up.length, k: kV, alpha, sem, semPct: sem != null && maxPts ? sem / maxPts * 100 : null, sdPts, maxPts, meanP: mean(rated.map(it => it.p)), meanD: mean(rated.map(it => it.D)), meanPb: mean(rated.filter(it => it.pb != null).map(it => it.pb)), gc, rated: rated.length, voided: items.length - kV,
      dBands: [['صعب جداً (<٠٫٢)', rated.filter(it => it.p < 0.2).length], ['صعب (٠٫٢–٠٫٤)', rated.filter(it => it.p >= 0.2 && it.p < 0.4).length], ['متوسط (٠٫٤–٠٫٨)', rated.filter(it => it.p >= 0.4 && it.p < 0.8).length], ['سهل (٠٫٨–٠٫٩)', rated.filter(it => it.p >= 0.8 && it.p < 0.9).length], ['سهل جداً (≥٠٫٩)', rated.filter(it => it.p >= 0.9).length]],
      tBands: [['سالب', rated.filter(it => it.D < 0).length], ['ضعيف (<٠٫٢)', rated.filter(it => it.D >= 0 && it.D < 0.2).length], ['مقبول (٠٫٢–٠٫٣)', rated.filter(it => it.D >= 0.2 && it.D < 0.3).length], ['جيد (٠٫٣–٠٫٤)', rated.filter(it => it.D >= 0.3 && it.D < 0.4).length], ['ممتاز (≥٠٫٤)', rated.filter(it => it.D >= 0.4).length]] };
    ist.relLabel = alpha == null ? 'غير محسوب' : alpha >= 0.9 ? 'ممتاز' : alpha >= 0.8 ? 'جيد جداً' : alpha >= 0.7 ? 'جيد' : alpha >= 0.6 ? 'مقبول' : 'ضعيف';
    const R2 = []; const nm = list => list.map(it => qNum(e, it.q)).join('، ');
    if (pres.length < 30) R2.push(['warn', `عدد الأوراق (${pres.length}) أقل من ٣٠: تُقرأ مؤشرات الصعوبة والتمييز والثبات بحذر.`]);
    if (alpha != null) R2.push([alpha >= 0.7 ? 'ok' : 'warn', `ثبات الاختبار ${alpha.toFixed(2)} (${ist.relLabel}) والخطأ المعياري للقياس ≈ ${sem.toFixed(2)} درجة (${ist.semPct.toFixed(1)}٪ من الدرجة الكلية).${alpha < 0.7 ? ' لرفعه: زد عدد الأسئلة الجيدة وعالج الأسئلة الضعيفة التمييز.' : ''}`]);
    const bad = rated.filter(it => it.grade === 'bad'); if (bad.length) R2.push(['bad', `أسئلة معيبة تحتاج قراراً (تمييز سالب أو احتمال خطأ في المفتاح): ${nm(bad)}.`]);
    const weakI = rated.filter(it => it.grade === 'weak'); if (weakI.length) R2.push(['warn', `أسئلة ضعيفة التمييز: ${nm(weakI)}.`]);
    const easy = rated.filter(it => it.p >= 0.9), hard = rated.filter(it => it.p < 0.2); if (easy.length) R2.push(['warn', `أسئلة سهلة جداً (٩٠٪ فأكثر أجابوا): ${nm(easy)}.`]); if (hard.length) R2.push(['warn', `أسئلة صعبة جداً (أقل من ٢٠٪): ${nm(hard)}.`]);
    const wk = rated.filter(it => it.weak.length); if (wk.length) R2.push(['warn', `مموّهات ضعيفة لم يختَرها أحد تقريباً في: ${nm(wk)} — استبدلها لتزيد قوة التمييز.`]);
    const bl = rated.filter(it => it.blank / (pres.length || 1) > 0.15); if (bl.length) R2.push(['warn', `أسئلة تُركت كثيراً (>١٥٪): ${nm(bl)} — قد تكون غامضة أو ضاق الوقت في نهاية الورقة.`]);
    if (rated.length && ist.meanP > 0.8) R2.push(['warn', 'الاختبار سهل عموماً (متوسط الصعوبة فوق ٠٫٨): أضف أسئلة تقيس مستويات أعلى.']); else if (rated.length && ist.meanP < 0.4) R2.push(['warn', 'الاختبار صعب عموماً (متوسط الصعوبة دون ٠٫٤): راجع مناسبته للمنهج الذي دُرّس.']);
    if (!R2.some(x => x[0] !== 'ok') && rated.length) R2.push(['ok', 'لا ملاحظات جوهرية على بنود الاختبار.']); ist.recs = R2;
    const groups = {}; e.skills.forEach((s, q) => { if (!s) return; const k = s.lesson_id || 'n:' + s.name; (groups[k] = groups[k] || { name: s.name || 'مهارة', lesson_id: s.lesson_id || null, qs: [] }).qs.push(q); });
    const mast = (r, G) => { let s = 0, m = 0; G.qs.forEach(q => { const w = W(e, q); m += w; if (r.marks) s += Math.min(w, +r.marks[q] || 0); else if (okQ(e, r, q)) s += w; }); return m ? Math.round(s / m * 100) : 0; };
    const skills = Object.values(groups).map(G => ({ ...G, p: pres.length ? Math.round(pres.reduce((a, r) => a + mast(r, G), 0) / pres.length) : 0 })).sort((a, b) => a.p - b.p);
    const classes = e.class_ids.map(c => { const l = pres.filter(r => r.class_id === c), v = l.map(r => pct(r.score, r.max_score)); return { c, n: l.length, abs: all.filter(r => r.class_id === c && r.absent).length, avg: v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : 0, pass: v.filter(p => p >= 50).length }; }).filter(x => x.n || x.abs);
    return { pres, sc, avg, mx, mn, sd, med, pass, bins, items, skills, mast, classes, S2, levels, parts, ist };
  }
  const lvl = p => p >= 0.8 ? ['سهل', 'st-approved'] : p >= 0.4 ? ['متوسط', 'st-submitted'] : ['صعب', 'st-returned'];
  function histCanvas(bins) { const cv = document.createElement('canvas'); cv.width = 900; cv.height = 260; const x = cv.getContext('2d'), mxB = Math.max(1, ...bins), bw = 90; x.fillStyle = '#fff'; x.fillRect(0, 0, 900, 260); x.font = '13px "GE SS Two",sans-serif'; x.textAlign = 'center'; bins.forEach((n, i) => { const hgt = n / mxB * 190, X = (9 - i) * bw; x.fillStyle = i >= 8 ? '#2E9E5B' : i >= 5 ? '#3AB1DB' : '#E0574F'; x.fillRect(X + 14, 210 - hgt, bw - 28, hgt); x.fillStyle = '#082B5A'; x.fillText(String(n), X + bw / 2, 204 - hgt); x.fillStyle = '#5b6b82'; x.fillText(`${i * 10}–${i * 10 + 10}%`, X + bw / 2, 236); }); return cv; }

  // ---------- النتائج ----------
  async function tResults(box, e, root) {
    const all = await loadRes(e), Z = analyze(e, all), tot = e.weights.reduce((a, w, i) => a + W(e, i), 0);
    box.innerHTML = filterUI(e) + `<div class="grid g4"><div class="kpi navy"><div class="k">أوراق الاختبار</div><div class="v">${AR(all.length)}</div><div class="d">غائب: ${AR(all.length - Z.pres.length)}</div></div>
        <div class="kpi"><div class="k">متوسط الدرجات</div><div class="v">${AR(Z.avg)}<small>٪</small></div><div class="d">${AR(Math.round(Z.avg * tot) / 100)} من ${AR(tot)} · الوسيط ${AR(Z.med)}٪</div></div>
        <div class="kpi"><div class="k">نسبة النجاح</div><div class="v" style="color:var(--ok)">${AR(pct(Z.pass, Z.pres.length))}<small>٪</small></div><div class="d">${AR(Z.pass)} من ${AR(Z.pres.length)}</div></div>
        <div class="kpi"><div class="k">الأعلى / الأدنى</div><div class="v" style="font-size:22px">${AR(Z.mx)}٪ / ${AR(Z.mn)}٪</div><div class="d">الانحراف المعياري ${AR(Z.sd)}</div></div></div>
      <div class="grid g2" style="margin-top:12px;align-items:start"><div class="sec-box"><b>مستويات الطلاب</b><div class="lv-bar">${Z.levels.map(([l, n]) => n ? `<span style="flex:${n};background:${l[2]}" title="${l[0]}: ${n}"></span>` : '').join('')}</div><div class="row" style="gap:10px;flex-wrap:wrap;margin-top:6px">${Z.levels.map(([l, n]) => `<span class="small"><i class="lv-dot" style="background:${l[2]}"></i>${l[0]} <b>${AR(n)}</b></span>`).join('')}</div></div>
        <div class="sec-box"><b>متوسط كل قسم</b>${Z.parts.map((pp, i) => `<div style="margin-top:6px"><div class="row" style="justify-content:space-between"><span class="small">القسم ${AR(i + 1)}: ${QT[pp.type]} (${AR(pp.count)} س · ${AR(pp.max)} درجة)</span><b>${AR(pp.avg)}٪</b></div>${A.bar(pp.avg, 100)}</div>`).join('')}</div></div>
      <div class="grid g2" style="margin-top:12px;align-items:start"><div class="sec-box"><div class="row" style="justify-content:space-between"><b>توزيع الدرجات</b><span class="row" style="gap:6px"><button class="btn ghost sm" id="rPng">PNG</button><button class="btn ghost sm" id="rX">${I.down} Excel</button><button class="btn ghost sm" id="rPa">${I.print || ""} الأوراق المصححة</button></span></div><div id="rH"></div></div>
        <div class="sec-box"><b>مقارنة الفصول</b><div class="scroll"><table class="tbl"><thead><tr><th>الفصل</th><th>حاضر</th><th>غائب</th><th>المتوسط</th><th>النجاح</th></tr></thead><tbody>${Z.classes.map(x => `<tr><td><b>${esc(clsName(x.c) || 'بلا فصل')}</b></td><td>${AR(x.n)}</td><td>${AR(x.abs)}</td><td>${AR(x.avg)}٪</td><td>${AR(pct(x.pass, x.n))}٪</td></tr>`).join('') || `<tr><td colspan="5">${A.emptyBox('لا توجد نتائج')}</td></tr>`}</tbody></table></div></div></div>
      ${all.some(r => r.prelim) ? `<div class="sec-box" style="margin-top:12px;border-color:#f7c46c;background:#fff9ec"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><b>${AR(all.filter(r => r.prelim).length)} نتيجة تصحيح أولي غير معتمد</b><span class="small muted">محفوظة ولا تدخل التحليل والتقارير حتى تعتمدها. راجع كل ورقة ثم اعتمدها، أو أعد قراءتها.</span><span class="grow"></span><button class="btn ok sm" id="rApAll">اعتماد كل الأولية</button></div></div>` : ''}
      <div class="scroll" style="margin-top:12px"><table class="tbl"><thead><tr><th>#</th><th>الطالب</th><th>الفصل</th><th>النموذج</th>${specOf(e).parts.length > 1 ? specOf(e).parts.map((pp, i) => `<th class="small">ق${AR(i + 1)}</th>`).join('') : ''}<th>الدرجة</th><th>المستوى</th><th>النسبة</th><th>الحضور</th><th></th></tr></thead><tbody>${all.sort((a, b) => pct(b.score, b.max_score) - pct(a.score, a.max_score)).map((r, i) => `<tr><td>${AR(i + 1)}</td><td><b>${esc(r.student_name)}</b>${r.prelim ? ' <span class="pill st-submitted" title="تصحيح أولي غير معتمد — لا يدخل التحليل والتقارير">أولي</span>' : ''}${r.student_id ? '' : ' <span class="pill st-empty" title="غير مرتبط بطالب في قاعدة البيانات">غير مرتبط</span>'}</td><td>${esc(clsName(r.class_id))}</td><td>${r.model}</td>${specOf(e).parts.length > 1 ? partScores(e, r).map(([a, b]) => `<td class="small">${r.absent ? '—' : AR(a) + '/' + AR(b)}</td>`).join('') : ''}<td>${r.absent ? '—' : AR(r.score) + ' / ' + AR(r.max_score)}</td><td class="small">${r.absent ? '—' : levelOf(pct(r.score, r.max_score))[0]}</td><td>${r.absent ? '—' : `<span class="pill ${pct(r.score, r.max_score) >= 80 ? 'st-approved' : pct(r.score, r.max_score) >= 50 ? 'st-submitted' : 'st-returned'}">${AR(pct(r.score, r.max_score))}٪</span>`}</td><td>${r.absent ? '<span class="pill st-returned">غائب</span>' : 'حاضر'}</td><td style="white-space:nowrap"><button class="btn ghost sm" data-img="${r.id}">${r.sheet_img ? 'الورقة والتعديل' : 'تعديل'}</button> <button class="btn ghost sm" data-rr="${r.id}" title="قراءة ورقة هذا الطالب مرة أخرى واستبدال نتيجته">↻ إعادة قراءة</button>${r.prelim ? ` <button class="btn ok sm" data-ap="${r.id}">اعتماد</button>` : ''}</td></tr>`).join('') || `<tr><td colspan="12">${A.emptyBox('لا توجد نتائج بعد', 'صحّح الأوراق أو استورد النتائج من تبويب «التصحيح والاستيراد».')}</td></tr>`}</tbody></table></div>`;
    bindF(box, () => tResults(box, e, root));
    const cv = histCanvas(Z.bins); cv.style.cssText = 'width:100%;height:auto'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'توزيع الدرجات بفئات عشرية'); $('#rH', box).appendChild(cv);
    $('#rPng', box).onclick = () => { const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = `توزيع الدرجات - ${e.title}.png`; a.click(); };
    $('#rX', box).onclick = () => exportXlsx(e, all, Z);
    const R0 = await roster(e);
    $$('[data-ap]', box).forEach(b => b.onclick = ev => A.run(ev.currentTarget, async () => { await api.upd('paper_results', b.dataset.ap, { prelim: false }); cdel('re:' + e.id); A.toast('اعتُمدت النتيجة', 'ok'); tResults(box, e, root); }));
    const apa = $('#rApAll', box); if (apa) apa.onclick = ev => A.run(ev.currentTarget, async () => { const L = all.filter(r => r.prelim); if (!(await A.confirmBox(`اعتماد <b>${AR(L.length)}</b> نتيجة أولية وإدخالها في التحليل والتقارير؟`, 'اعتماد'))) return; for (const r of L) await api.upd('paper_results', r.id, { prelim: false }); cdel('re:' + e.id); A.toast('اعتُمدت كل النتائج الأولية', 'ok'); tResults(box, e, root); });
    $$('[data-rr]', box).forEach(b => b.onclick = () => rereadResult(e, all.find(y => y.id === b.dataset.rr), R0, () => tResults(box, e, root)));
    $$('[data-img]', box).forEach(b => b.onclick = () => { const r = all.find(y => y.id === b.dataset.img), R1 = R0.length ? R0 : [];
      const stu = R1.find(x => x.id === r.student_id) || (r.student_id ? { id: r.student_id, full_name: r.student_name, class_id: r.class_id } : null), R2 = stu && !R1.some(x => x.id === stu.id) ? [stu, ...R1] : R1;
      sheetEditor(e, { stu, model: r.model, ans: r.absent ? QS(e).map(() => -1) : (r.answers || []), absent: r.absent, img: r.sheet_img, how: '' }, R2, { title: r.student_name, saveLabel: 'حفظ التعديل', allowNoStu: !r.student_id,
        onSave: async it => { const ans = it.absent ? [] : it.ans, [score, mx] = it.absent ? [0, scoreOf(e, it.model, [])[1]] : scoreOf(e, it.model, ans, it.absent ? null : r.marks), s2 = it.stu || null;
          if (s2 && s2.id !== r.student_id) { await api.del('paper_results', r.id); }
          await upsRes(e, [{ exam_id: e.id, student_id: s2 ? s2.id : r.student_id, skey: s2 ? s2.id : r.skey, student_name: s2 ? s2.full_name : r.student_name, class_id: s2 ? s2.class_id : r.class_id, model: it.model, answers: ans, marks: it.absent ? null : r.marks, score, max_score: mx, absent: it.absent, sheet_img: r.sheet_img || null, updated_at: new Date().toISOString() }]);
          if (+r.score !== score || +r.max_score !== mx) await logRows(e, [{ skey: r.skey, student_name: r.student_name, old_score: r.score, new_score: score, old_max: r.max_score, new_max: mx }], 'تعديل ورقة الطالب يدوياً');
          cdel('re:' + e.id); A.toast('حُفظ التعديل', 'ok'); tResults(box, e, root); },
        onDelete: async () => { await api.del('paper_results', r.id); cdel('re:' + e.id); A.toast('حُذفت النتيجة', 'ok'); tResults(box, e, root); } }); });
    const pa = $('#rPa', box); if (pa) pa.onclick = ev => A.run(ev.currentTarget, async () => { const L = all.filter(r => r.sheet_img).sort((a, b) => clsName(a.class_id).localeCompare(clsName(b.class_id), 'ar') || a.student_name.localeCompare(b.student_name, 'ar')); if (!L.length) throw new Error('لا توجد صور أوراق');
      const imgs = []; for (const r of L) imgs.push(await DinaOMR.annotateURL(r.sheet_img, specOf(e), r.absent ? null : r.answers, keyOf(e, r), skipOf(e)));
      A.printDoc('الأوراق المصححة: ' + e.title, `${AR(L.length)} ورقة · الأخضر الإجابة الصحيحة، والأحمر إجابة الطالب الخاطئة`, L.map((r, i) => `<div style="page-break-after:always;text-align:center"><div style="font-weight:800;margin:0 0 4px">${esc(r.student_name)} — ${esc(clsName(r.class_id))} · ${r.absent ? 'غائب' : `${r.score} / ${r.max_score} (${pct(r.score, r.max_score)}%)`}</div><img src="${imgs[i]}" style="max-width:100%;max-height:250mm"></div>`).join(''), false); });
  }
  function exportXlsx(e, all, Z) {
    const wb = XLSX.utils.book_new(), add = (rows, n) => { const ws = XLSX.utils.json_to_sheet(rows); ws['!views'] = [{ RTL: true }]; XLSX.utils.book_append_sheet(wb, ws, n); };
    add(all.map(r => ({ الطالب: r.student_name, الفصل: clsName(r.class_id), النموذج: r.model, الدرجة: r.absent ? '' : r.score, 'من': r.max_score, 'النسبة %': r.absent ? '' : pct(r.score, r.max_score), المستوى: r.absent ? '' : levelOf(pct(r.score, r.max_score))[0], الحضور: r.absent ? 'غائب' : 'حاضر', ...Object.fromEntries(partScores(e, r).map(([a, b], i) => ['القسم ' + (i + 1) + ' (' + b + ')', r.absent ? '' : a])), ...Object.fromEntries(QS(e).map((Q, q) => ['س' + qNum(e, q), r.absent ? '' : r.marks ? r.marks[q] : Q.teacher ? markOf(e, r, q) : (r.answers[q] >= 0 ? Q.lab[r.answers[q]] : '')])) })), 'النتائج');
    itemSheets(e, Z).forEach(([rows, nm]) => add(rows, nm));
    add(Z.skills.map(s => ({ المهارة: s.name, 'عدد الأسئلة': s.qs.length, 'الإتقان %': s.p })), 'المهارات');
    add(Z.parts.map((pp, i) => ({ القسم: i + 1, النوع: QT[pp.type], 'عدد الأسئلة': pp.count, 'الدرجة': pp.max, 'المتوسط %': pp.avg })).concat(Z.levels.map(([l, n]) => ({ القسم: '', النوع: 'مستوى: ' + l[0], 'عدد الأسئلة': n }))), 'الأقسام والمستويات');
    add(Z.classes.map(x => ({ الفصل: clsName(x.c), حاضر: x.n, غائب: x.abs, 'المتوسط %': x.avg, 'النجاح %': pct(x.pass, x.n) })), 'الفصول');
    add(all.filter(r => !r.absent).map(r => Object.assign({ الطالب: r.student_name, الفصل: clsName(r.class_id), النموذج: r.model }, Object.fromEntries(QS(e).map((Q, q) => ['س' + qNum(e, q), r.answers && r.answers[q] >= 0 ? (okQ(e, r, q) ? '✓ ' : '✗ ') + Q.lab[r.answers[q]] : '—'])), { الدرجة: r.score })), 'فقرات الطلاب');
    XLSX.writeFile(wb, `تقرير ${e.title}.xlsx`);
  }

  // ---------- تحليل الأسئلة ----------
  const GR = { great: ['ممتاز', 'st-approved'], good: ['جيد', 'st-approved'], ok: ['مقبول', 'st-submitted'], weak: ['ضعيف', 'st-returned'], bad: ['معيب', 'st-returned'], void: ['ملغى', 'st-empty'], na: ['—', 'st-empty'] };
  const f2 = v => v == null ? '—' : (+v).toFixed(2), itSt = { f: '', o: 'q', open: new Set() };
  (function () { if (document.getElementById('pe-it-css')) return; const st = document.createElement('style'); st.id = 'pe-it-css'; st.textContent = `.it-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin:10px 0}.it-k>div{background:var(--card,#fff);border:1px solid var(--line,#dbe3ef);border-radius:12px;padding:10px 12px}.it-k b{display:block;font-size:20px;color:#082B5A}.it-k span{font-size:12px;color:#5b6b82}.it-rec{margin:6px 0;padding:8px 12px;border-radius:10px;border-inline-start:4px solid #3AB1DB;background:#f1f8fc;font-size:13px}.it-rec.warn{border-color:#d98a00;background:#fff8e8}.it-rec.bad{border-color:#c0392b;background:#fdeeee}.it-rec.ok{border-color:#2E8B57;background:#eef8f1}.it-bd{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:700px){.it-bd{grid-template-columns:1fr}}.it-bd .r{display:flex;align-items:center;gap:8px;margin:5px 0;font-size:12px}.it-bd .r i{display:block;height:8px;border-radius:4px;background:#005499;min-width:2px}.it-bd .r em{flex:0 0 120px;font-style:normal}.it-row{cursor:pointer}.it-row:focus-visible{outline:2px solid #005499;outline-offset:-2px}.it-det td{background:#f7fafd}.it-det table{width:100%;font-size:12px}.it-fl{display:block;font-size:11px;color:#8a3b2f;margin-top:2px}`; document.head.appendChild(st); })();
  function itemsSummaryText(e, Z) { const t = Z.ist; return `تحليل بنود «${e.title}» — ${AR(Z.pres.length)} ورقة · ${AR(t.k)} سؤالاً محسوباً${t.voided ? ' (+' + AR(t.voided) + ' ملغى)' : ''}\nالثبات (ألفا) ${t.alpha == null ? '—' : f2(t.alpha) + ' (' + t.relLabel + ')'} · الخطأ المعياري ${t.sem == null ? '—' : f2(t.sem)} درجة · متوسط الصعوبة ${f2(t.meanP)} · متوسط التمييز ${f2(t.meanD)}\nممتاز ${t.gc.great} · جيد ${t.gc.good} · مقبول ${t.gc.ok} · ضعيف ${t.gc.weak} · معيب ${t.gc.bad}\n` + t.recs.map(r => '• ' + r[1]).join('\n'); }
  function itemsPrintHtml(e, Z, full) {
    const t = Z.ist, n = Z.pres.length, bar = (pairs, tot) => pairs.map(([l, c]) => `<tr><td style="text-align:right">${l}</td><td style="width:60%"><div style="background:#005499;height:9px;width:${tot ? Math.max(c ? 2 : 0, Math.round(c / tot * 100)) : 0}%"></div></td><td>${c}</td></tr>`).join('');
    return `<table><tr><th>الأوراق</th><th>الأسئلة المحسوبة</th><th>الثبات α</th><th>الخطأ المعياري</th><th>متوسط الصعوبة</th><th>متوسط التمييز</th><th>معيبة</th></tr><tr><td>${n}</td><td>${t.k}${t.voided ? ' (+' + t.voided + ' ملغى)' : ''}</td><td>${t.alpha == null ? '—' : f2(t.alpha) + ' ' + t.relLabel}</td><td>${t.sem == null ? '—' : f2(t.sem) + ' درجة'}</td><td>${f2(t.meanP)}</td><td>${f2(t.meanD)}</td><td>${t.gc.bad}</td></tr></table>
      <h3>التوصيات</h3><ul style="text-align:right;font-size:12px">${t.recs.map(r => `<li>${esc(r[1])}</li>`).join('')}</ul>
      <div style="display:flex;gap:16px"><div style="flex:1"><h3>توزيع الصعوبة</h3><table>${bar(t.dBands, t.rated)}</table></div><div style="flex:1"><h3>توزيع التمييز</h3><table>${bar(t.tBands, t.rated)}</table></div></div>
      <h3 style="page-break-before:${full ? 'auto' : 'always'}">تفصيل البنود</h3><table style="font-size:10.5px"><tr><th>س</th><th>النوع</th><th>الدرجة</th><th>الصحيحة</th><th>توزيع الإجابات</th><th>فارغ</th><th>الصعوبة</th><th>التمييز</th><th>ر</th><th>الحكم</th><th>ملاحظات وتوصية</th></tr>${Z.items.map(it => `<tr><td>${qNum(e, it.q)}</td><td>${QT[it.Q.type || 'mcq']}</td><td>${it.w}</td><td>${it.Q.teacher ? 'يدوي' : it.k >= 0 ? it.Q.lab[it.k] : ''}</td><td style="font-size:9.5px">${it.Q.teacher ? '' : Z.pres.every(r => r.marks) ? 'درجات مستوردة' : it.Q.lab.map((L, k) => `${L} ${n ? Math.round(it.dist[k] / n * 100) : 0}%`).join(' · ')}</td><td>${n ? Math.round(it.blank / n * 100) : 0}%</td><td>${f2(it.p)}</td><td>${f2(it.D)}</td><td>${f2(it.pb)}</td><td>${GR[it.grade][0]}</td><td style="text-align:right;font-size:9.5px">${esc(it.fl.join(' · '))}${it.rec ? ' ← ' + esc(it.rec) : ''}</td></tr>`).join('')}</table>
      <p style="font-size:10px;color:#555;text-align:right">الصعوبة = نسبة الإجابة الصحيحة · التمييز = الفرق بين أعلى ٢٧٪ وأدنى ٢٧٪ · ر = ارتباط السؤال بمجموع بقية الأسئلة · الثبات: كودر-ريتشاردسون/ألفا كرونباخ على الأسئلة المعتمدة فقط.</p>`;
  }
  function itemSheets(e, Z) {
    const n = Z.pres.length, g = Z.ist.g || 1, t = Z.ist;
    const rows = Z.items.map(it => ({ السؤال: qNum(e, it.q), النوع: QT[it.Q.type || 'mcq'], الدرجة: it.w, الحالة: it.voided ? (it.voided === 'full' ? 'ملغى — درجة كاملة' : 'ملغى — مستبعد') : 'معتمد', الصحيحة: it.Q.teacher ? 'يدوي' : it.k >= 0 ? it.Q.lab[it.k] : '', ...Object.fromEntries(it.Q.teacher ? [] : it.Q.lab.map((L, k) => [L + ' %', n ? Math.round(it.dist[k] / n * 100) : 0])), 'فارغ %': n ? Math.round(it.blank / n * 100) : 0, 'تظليل متعدد %': n ? Math.round(it.multi / n * 100) : 0, 'الصعوبة': +it.p.toFixed(3), 'التمييز': +it.D.toFixed(3), 'الارتباط بالمجموع': it.pb == null ? '' : +it.pb.toFixed(3), 'صحيح في العليا %': Math.round(it.cU / g * 100), 'صحيح في الدنيا %': Math.round(it.cL / g * 100), 'الحكم': GR[it.grade][0], 'ملاحظات': it.fl.join(' · '), 'التوصية': it.rec }));
    const sum = [['عدد الأوراق الحاضرة', n], ['الأسئلة المحسوبة', t.k], ['الأسئلة الملغاة', t.voided], ['مجموع الدرجات المحسوبة', t.maxPts], ['الثبات (ألفا/كودر-ريتشاردسون)', t.alpha == null ? '' : +t.alpha.toFixed(3)], ['تفسير الثبات', t.relLabel], ['الانحراف المعياري (درجات)', +t.sdPts.toFixed(2)], ['الخطأ المعياري للقياس (درجات)', t.sem == null ? '' : +t.sem.toFixed(2)], ['متوسط الصعوبة', +t.meanP.toFixed(3)], ['متوسط التمييز', +t.meanD.toFixed(3)], ['متوسط الارتباط بالمجموع', +t.meanPb.toFixed(3)], ...Object.entries(t.gc).map(([k, v]) => ['أسئلة ' + GR[k][0], v]), ...t.dBands.map(([l, c]) => ['صعوبة: ' + l, c]), ...t.tBands.map(([l, c]) => ['تمييز: ' + l, c]), ...t.recs.map((r, i) => ['توصية ' + (i + 1), r[1]])].map(([a, b]) => ({ البند: a, القيمة: b }));
    return [[rows, 'تحليل البنود'], [sum, 'الثبات والملخص']];
  }
  async function tItems(box, e, root) {
    const all = await loadRes(e), Z = analyze(e, all); Z.items = Z.items.filter(it => !exSet(e).has(it.q));
    if (!Z.pres.length) { box.innerHTML = filterUI(e) + A.emptyBox('لا توجد نتائج بعد'); bindF(box, () => tItems(box, e, root)); return; }
    const n = Z.pres.length, t = Z.ist, objAll = Z.pres.every(r => r.marks);
    const flt = it => !itSt.f || (itSt.f === 'review' ? ['weak', 'bad'].includes(it.grade) || it.fl.length && !['void', 'na'].includes(it.grade) && it.grade !== 'great' && it.grade !== 'good' : it.grade === itSt.f);
    const view = () => { const list = Z.items.filter(flt); const k = itSt.o; return k === 'p' ? list.slice().sort((a, b) => a.p - b.p) : k === 'D' ? list.slice().sort((a, b) => a.D - b.D) : list; };
    const det = it => { const g = t.g || 1, hasO = !it.Q.teacher && !objAll;
      return `<tr class="it-det"><td colspan="9">${hasO ? `<table class="tbl"><thead><tr><th>البديل</th><th>الكل</th><th>الفئة العليا</th><th>الفئة الدنيا</th><th></th></tr></thead><tbody>${it.Q.lab.map((L, j) => `<tr><td><b>${L}</b>${j === it.k ? ' ✓' : ''}</td><td>${AR(Math.round(it.dist[j] / n * 100))}٪</td><td>${AR(Math.round(it.dU[j] / g * 100))}٪</td><td>${AR(Math.round(it.dL[j] / g * 100))}٪</td><td class="small">${j === it.k ? 'الصحيح' : it.weak.includes(L) ? '<span style="color:var(--bad)">مموّه ضعيف</span>' : ''}</td></tr>`).join('')}<tr><td>فارغ</td><td>${AR(Math.round(it.blank / n * 100))}٪</td><td colspan="3" class="small">${it.multi ? 'تظليل متعدد: ' + AR(it.multi) + ' ورقة' : ''}</td></tr></tbody></table>` : ''}
        <div class="small" style="margin-top:6px">${it.cls.length > 1 ? 'الصعوبة بالفصول: ' + it.cls.map(x => `${esc(clsName(x.c))} ${AR(f2(x.p))}`).join('، ') + '<br>' : ''}${it.mod.length > 1 ? 'بالنماذج: ' + it.mod.map(x => `${esc(x.m)} ${AR(f2(x.p))}`).join('، ') + '<br>' : ''}الارتباط بالمجموع: ${AR(f2(it.pb))} · متوسط الدرجة ${AR(f2(it.mean))} من ${AR(it.w)}${it.rec ? '<br><b>التوصية:</b> ' + esc(it.rec) : ''}</div></td></tr>`; };
    const tbl = () => view().map(it => `<tr class="it-row" tabindex="0" data-q="${it.q}" aria-expanded="${itSt.open.has(it.q)}"><td><b>${qN(e, it.q)}</b></td><td class="small">${QT[it.Q.type || 'mcq']}</td><td>${it.Q.teacher ? 'يدوي' : it.k >= 0 ? it.Q.lab[it.k] : '—'}</td><td><div class="it-dist">${it.Q.teacher ? `<span class="small">متوسط ${AR(Math.round(it.mean * 10) / 10)} من ${AR(it.w)}</span>` : objAll ? '<span class="faint small">درجات مستوردة</span>' : it.Q.lab.map((L, k) => `<span class="${k === it.k ? 'it-ok' : ''}">${L} ${AR(Math.round(it.dist[k] / n * 100))}٪</span>`).join('')}</div></td><td class="faint">${AR(Math.round(it.blank / n * 100))}٪</td><td><b>${AR(f2(it.p))}</b></td><td style="${it.D < 0.2 && !it.voided ? 'color:var(--bad)' : ''}">${AR(f2(it.D))}</td><td><span class="pill ${GR[it.grade][1]}">${GR[it.grade][0]}</span></td><td class="small">${it.fl.slice(0, 2).map(x => `<span class="it-fl">${esc(x)}</span>`).join('')}</td></tr>${itSt.open.has(it.q) ? det(it) : ''}`).join('');
    const paint = () => { $('#itB', box).innerHTML = tbl(); $('#itN', box).textContent = AR(view().length) + ' من ' + AR(Z.items.length); $$('.it-row', box).forEach(r => { const tg = () => { const q = +r.dataset.q; itSt.open.has(q) ? itSt.open.delete(q) : itSt.open.add(q); paint(); const nr = $(`.it-row[data-q="${q}"]`, box); if (nr) nr.focus(); }; r.onclick = tg; r.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tg(); } }; }); };
    const bands = (pairs) => { const mx = Math.max(1, ...pairs.map(x => x[1])); return pairs.map(([l, c]) => `<div class="r"><em>${l}</em><i style="width:${Math.round(c / mx * 100)}%"></i><b>${AR(c)}</b></div>`).join(''); };
    box.innerHTML = filterUI(e) + `<div class="it-k"><div><b>${AR(t.k)}${t.voided ? `<small style="font-size:12px"> +${AR(t.voided)} ملغى</small>` : ''}</b><span>أسئلة محسوبة</span></div><div><b>${t.alpha == null ? '—' : AR(f2(t.alpha))}</b><span>الثبات α — ${t.relLabel}</span></div><div><b>${t.sem == null ? '—' : AR(f2(t.sem))}</b><span>الخطأ المعياري (درجة)</span></div><div><b>${AR(f2(t.meanP))}</b><span>متوسط الصعوبة</span></div><div><b>${AR(f2(t.meanD))}</b><span>متوسط التمييز</span></div><div><b style="color:${t.gc.bad ? 'var(--bad)' : '#2E8B57'}">${AR(t.gc.bad)}</b><span>أسئلة معيبة</span></div></div>
      <div id="itRec">${t.recs.map(r => `<div class="it-rec ${r[0]}">${esc(r[1])}</div>`).join('')}</div>
      <details class="sec-box" style="margin:10px 0"><summary><b>توزيع الأسئلة حسب الصعوبة والتمييز</b></summary><div class="it-bd"><div><div class="small muted">الصعوبة</div>${bands(t.dBands)}</div><div><div class="small muted">التمييز</div>${bands(t.tBands)}</div></div></details>
      <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0"><label class="small">عرض <select class="in" id="itF" style="max-width:170px"><option value="">كل الأسئلة</option><option value="review">تحتاج مراجعة</option><option value="bad">معيبة</option><option value="weak">ضعيفة</option><option value="ok">مقبولة</option><option value="good">جيدة</option><option value="great">ممتازة</option><option value="void">ملغاة</option></select></label><label class="small">ترتيب <select class="in" id="itO" style="max-width:170px"><option value="q">رقم السؤال</option><option value="p">الأصعب أولاً</option><option value="D">الأضعف تمييزاً أولاً</option></select></label><span class="small muted" id="itN"></span><span style="flex:1"></span><button class="btn" id="itP">${I.print} طباعة / PDF</button><button class="btn ghost" id="itX">${I.down} Excel</button><button class="btn ghost sm" id="itC">نسخ الملخص</button></div>
      <p class="small muted">الصعوبة = نسبة من أجاب صحيحاً (كلما ارتفعت كان أسهل). التمييز = الفرق بين أعلى ٢٧٪ وأدنى ٢٧٪ (٠٫٣٠ فأكثر جيد، ٠٫٤٠ ممتاز، وأقل من ٠٫٢٠ يحتاج مراجعة). الأسئلة الملغاة لا تدخل في حساب الثبات. اضغط أي سؤال لعرض تفصيله.</p>
      <div class="scroll"><table class="tbl"><thead><tr><th>س</th><th>النوع</th><th>الصحيحة</th><th>توزيع الإجابات</th><th>فارغ</th><th>الصعوبة</th><th>التمييز</th><th>الحكم</th><th>ملاحظة</th></tr></thead><tbody id="itB"></tbody></table></div>`;
    bindF(box, () => tItems(box, e, root));
    $('#itF', box).value = itSt.f; $('#itO', box).value = itSt.o;
    $('#itF', box).onchange = ev => { itSt.f = ev.target.value; paint(); }; $('#itO', box).onchange = ev => { itSt.o = ev.target.value; paint(); };
    $('#itC', box).onclick = () => navigator.clipboard.writeText(itemsSummaryText(e, Z)).then(() => A.toast('نُسخ الملخص', 'ok'));
    $('#itX', box).onclick = () => { const wb = XLSX.utils.book_new(); itemSheets(e, Z).forEach(([rows, nm]) => { const ws = XLSX.utils.json_to_sheet(rows); ws['!views'] = [{ RTL: true }]; XLSX.utils.book_append_sheet(wb, ws, nm); }); XLSX.writeFile(wb, `تحليل بنود ${e.title}.xlsx`); };
    $('#itP', box).onclick = () => A.printDoc('تقرير تحليل البنود: ' + e.title, `${A.subjName(e.subject_id) || ''} · ${KINDS[e.kind] || ''}${e.exam_date ? ' · ' + e.exam_date : ''} · ${e.class_ids.map(clsName).join('، ')}`, itemsPrintHtml(e, Z), true);
    paint();
  }

  // ---------- تحليل المهارات + خطط علاجية ----------
  // سجل تغيّر الدرجات: من غيّر، متى، ولماذا، من كم إلى كم
  async function tLog(box, e) {
    const L = await cget('lg:' + e.id, () => api.list('paper_score_log', { exam_id: e.id }, { order: 'created_at', desc: true }));
    const vd = Object.entries(e.voids || {});
    box.innerHTML = `${vd.length ? `<div class="sec-box"><b>الأسئلة الملغاة</b><div class="small" style="margin-top:6px">${vd.map(([q, m]) => `<span class="pill st-empty">س${qN(e, +q)} — ${m === 'full' ? 'درجة كاملة للجميع' : 'مستبعد من المجموع'}</span>`).join(' ')}</div></div>` : ''}
      <div class="sec-box"><b>سجل تغيّر الدرجات</b> <span class="small muted">(${AR(L.length)} تغيير، يُسجَّل تلقائياً ولا يُعدَّل)</span>
      ${L.length ? `<div class="scroll" style="max-height:60vh;margin-top:8px"><table class="tbl"><thead><tr><th>الوقت</th><th>الطالب</th><th>قبل</th><th>بعد</th><th>السبب</th><th>بواسطة</th></tr></thead><tbody>${L.map(x => `<tr><td class="small">${esc(new Date(x.created_at).toLocaleString('ar-SA'))}</td><td>${esc(x.student_name || '')}</td><td>${AR(x.old_score ?? '—')} / ${AR(x.old_max ?? '—')}</td><td><b>${AR(x.new_score ?? '—')} / ${AR(x.new_max ?? '—')}</b></td><td class="small">${esc(x.reason || '')}</td><td class="small">${esc(x.by_name || '')}</td></tr>`).join('')}</tbody></table></div>` : A.emptyBox('لا تغييرات مسجلة بعد', 'عند تعديل المفتاح أو درجة سؤال أو إلغاء سؤال أو تعديل ورقة، تُسجَّل كل درجة تغيّرت هنا.')}</div>`;
  }
  async function tSkills(box, e, root) {
    const all = await loadRes(e), Z = analyze(e, all);
    if (!Z.skills.length) { box.innerHTML = filterUI(e) + A.emptyBox('لم يُربط أي سؤال بمهارة بعد', 'اربط الأسئلة بالدروس أو المهارات من تبويب «نماذج الإجابة».'); bindF(box, () => tSkills(box, e, root)); return; }
    box.innerHTML = filterUI(e) + `<div class="grid g2" style="align-items:start"><div class="sec-box"><b>إتقان المهارات (الأضعف أولاً)</b>${Z.skills.map(g => `<div style="margin-top:8px"><div class="row" style="justify-content:space-between"><span>${esc(g.name)} <span class="small muted">(${AR(g.qs.length)} س)</span></span><b>${AR(g.p)}٪</b></div>${A.bar(g.p, 100)}</div>`).join('')}</div>
      <div class="sec-box"><b>المهارات التي يحتاج كل طالب دعماً فيها</b><div class="scroll" style="max-height:420px"><table class="tbl"><thead><tr><th>الطالب</th><th>النسبة</th><th>مهارات أقل من ٦٠٪</th></tr></thead><tbody>${Z.pres.map(r => { const w = Z.skills.filter(g => Z.mast(r, g) < 60); return `<tr><td><b>${esc(r.student_name)}</b><div class="small muted">${esc(clsName(r.class_id))}</div></td><td>${AR(pct(r.score, r.max_score))}٪</td><td class="small">${esc(w.map(g => g.name).join('، ')) || '<span class="faint">—</span>'}</td></tr>`; }).join('')}</tbody></table></div>
      <button class="btn ok sm" id="sRem" style="margin-top:8px">إنشاء خطط علاجية وإثرائية من النتائج</button></div></div>`;
    bindF(box, () => tSkills(box, e, root));
    $('#sRem', box).onclick = ev => A.run(ev.currentTarget, async () => {
      const rows = Z.pres.map(r => { const p = pct(r.score, r.max_score), gaps = Z.skills.map(g => ({ lesson: g.name, lesson_id: g.lesson_id, p: Z.mast(r, g) })).filter(x => x.p < 60).sort((a, b) => a.p - b.p);
        const base = { school_id: S.school.id, teacher_id: S.me.id, student_name: r.student_name, class_id: r.class_id };
        return p >= 90 ? { ...base, kind: 'enrichment', gaps: [], actions: `أنشطة إثرائية بعد «${e.title}».` } : gaps.length ? { ...base, kind: 'remedial', gaps, actions: `مراجعة: ${gaps.slice(0, 3).map(x => x.lesson).join('، ')} — بعد «${e.title}».` } : null; }).filter(Boolean);
      if (!rows.length) return A.toast('لا توجد فجوات تستدعي خططاً');
      await api.ins('remedial_plans', rows); A.toast(`أُنشئت ${AR(rows.length)} خطة — تجدها في «الاختبارات ← الخطط العلاجية والإثرائية»`, 'ok');
    });
  }

  // ---------- التقرير الشامل والإرسال ----------
  async function tReport(box, e, root) {
    const all = await loadRes(e, true), Z = analyze(e, all);
    const summary = () => `تقرير اختبار «${e.title}» — ${A.subjName(e.subject_id) || ''}${e.exam_date ? ' (' + e.exam_date + ')' : ''}\nالطلاب: ${all.length} (غائب ${all.length - Z.pres.length}) · المتوسط ${Z.avg}% · النجاح ${pct(Z.pass, Z.pres.length)}% · الأعلى ${Z.mx}% · الأدنى ${Z.mn}%\n${Z.classes.length > 1 ? 'الفصول: ' + Z.classes.map(x => `${clsName(x.c)} ${x.avg}%`).join('، ') + '\n' : ''}${Z.skills.length ? 'أضعف المهارات: ' + Z.skills.slice(0, 3).map(s => `${s.name} ${s.p}%`).join('، ') + '\n' : ''}${Z.ist.alpha != null ? 'الثبات ' + Z.ist.alpha.toFixed(2) + ' (' + Z.ist.relLabel + ')\n' : ''}أسئلة تحتاج مراجعة: ${Z.items.filter(it => ['weak', 'bad'].includes(it.grade)).map(it => qNum(e, it.q)).join('، ') || 'لا يوجد'}`;
    box.innerHTML = `<div class="grid g2" style="margin-top:12px;align-items:start"><div class="sec-box"><b>التقرير الشامل</b><p class="small muted" style="margin:4px 0 8px">ملخص النتائج، توزيع الدرجات، مقارنة الفصول، تحليل الأسئلة والمهارات، والطلاب الأعلى والأحوج للدعم — بهوية دينا.</p>
        <textarea class="in" id="rpS" rows="7" readonly dir="rtl">${esc(summary())}</textarea>
        <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><button class="btn" id="rpP">${I.print} طباعة / PDF</button><button class="btn ghost" id="rpX">${I.down} Excel شامل</button><button class="btn ghost sm" id="rpC">نسخ الملخص</button><a class="btn ghost sm" id="rpW" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(summary())}">واتساب</a></div></div>
      <div class="sec-box"><b>إرسال التقرير للزملاء ومداولته</b><p class="small muted" style="margin:4px 0 8px">يصلهم الملخص في «الرسائل» داخل المنصة، ويمكن منحهم الاطلاع على الاختبار كاملاً بتحليلاته (يُضافون كمعلمين مشاركين).</p>
        <input class="in" id="rpQ" placeholder="بحث بالاسم" style="margin-bottom:6px"><div class="perm-grid" id="rpT" style="max-height:200px;overflow:auto">${S.staff.filter(p => p.active && p.id !== S.me.id).sort((a, b) => a.full_name.localeCompare(b.full_name, 'ar')).map(p => `<label class="chk small"><input type="checkbox" value="${p.id}"> ${esc(p.full_name)}${p.title ? ` <span class="faint">— ${esc(p.title)}</span>` : ''}</label>`).join('')}</div>
        <div class="field" style="margin-top:8px"><label for="rpN">ملاحظة مع التقرير (اختياري)</label><textarea class="in" id="rpN" rows="2" placeholder="مثال: نرجو مناقشة الأسئلة ٤ و٩ في اجتماع القسم"></textarea></div>
        <label class="chk"><input type="checkbox" id="rpG" checked> منحهم الاطلاع على الاختبار وتحليلاته</label>${A.noticeMsgBox ? A.noticeMsgBox('rpM', 'إرسال التقرير كرسالة أيضاً في صندوق الرسائل') : ''}<div class="acts"><button class="btn ok" id="rpGo">إرسال</button></div></div></div>`;
    $('#rpQ', box).oninput = ev => { const q = A.normKey(ev.target.value); $$('#rpT label', box).forEach(l => l.style.display = !q || A.normKey(l.textContent).includes(q) ? '' : 'none'); };
    $('#rpC', box).onclick = () => navigator.clipboard.writeText(summary()).then(() => A.toast('نُسخ الملخص', 'ok'));
    $('#rpX', box).onclick = () => exportXlsx(e, all, Z);
    $('#rpP', box).onclick = () => {
      const img = histCanvas(Z.bins).toDataURL('image/png'), top = Z.S2.slice(0, 5), low = Z.S2.slice(-5).reverse();
      A.printDoc('تقرير اختبار: ' + e.title, `${A.subjName(e.subject_id) || ''} · ${KINDS[e.kind] || ''}${e.exam_date ? ' · ' + e.exam_date : ''} · ${e.class_ids.map(clsName).join('، ')}`, `
        <table><tr><th>الطلاب</th><th>غائب</th><th>المتوسط</th><th>الوسيط</th><th>النجاح</th><th>الأعلى</th><th>الأدنى</th><th>الانحراف</th></tr><tr><td>${all.length}</td><td>${all.length - Z.pres.length}</td><td>${Z.avg}%</td><td>${Z.med}%</td><td>${pct(Z.pass, Z.pres.length)}%</td><td>${Z.mx}%</td><td>${Z.mn}%</td><td>${Z.sd}</td></tr></table>
        <h3>مستويات الطلاب</h3><table><tr>${Z.levels.map(([l]) => `<th>${l[0]}</th>`).join('')}</tr><tr>${Z.levels.map(([, n]) => `<td>${n} (${pct(n, Z.pres.length)}%)</td>`).join('')}</tr></table>
        ${Z.parts.length > 1 ? `<h3>متوسط الأقسام</h3><table><tr><th>القسم</th><th>النوع</th><th>الأسئلة</th><th>الدرجة</th><th>المتوسط</th></tr>${Z.parts.map((pp, i) => `<tr><td>${i + 1}</td><td>${QT[pp.type]}</td><td>${pp.count}</td><td>${pp.max}</td><td>${pp.avg}%</td></tr>`).join('')}</table>` : ''}
        <h3>توزيع الدرجات</h3><img src="${img}" style="width:100%">
        ${Z.classes.length ? `<h3>مقارنة الفصول</h3><table><tr><th>الفصل</th><th>حاضر</th><th>غائب</th><th>المتوسط</th><th>النجاح</th></tr>${Z.classes.map(x => `<tr><td>${esc(clsName(x.c))}</td><td>${x.n}</td><td>${x.abs}</td><td>${x.avg}%</td><td>${pct(x.pass, x.n)}%</td></tr>`).join('')}</table>` : ''}
        ${Z.skills.length ? `<h3>إتقان المهارات</h3><table><tr><th>المهارة</th><th>الأسئلة</th><th>الإتقان</th></tr>${Z.skills.map(s => `<tr><td style="text-align:right">${esc(s.name)}</td><td>${s.qs.map(q => qNum(e, q)).join('، ')}</td><td>${s.p}%</td></tr>`).join('')}</table>` : ''}
        <h3 style="page-break-before:always">تقرير تحليل البنود</h3>${itemsPrintHtml(e, Z, true)}
        <h3>الأعلى درجات</h3><table><tr><th>الطالب</th><th>الفصل</th><th>النسبة</th></tr>${top.map(r => `<tr><td style="text-align:right">${esc(r.student_name)}</td><td>${esc(clsName(r.class_id))}</td><td>${pct(r.score, r.max_score)}%</td></tr>`).join('')}</table>
        <h3>الأحوج للدعم</h3><table><tr><th>الطالب</th><th>الفصل</th><th>النسبة</th><th>مهارات تحتاج دعماً</th></tr>${low.map(r => `<tr><td style="text-align:right">${esc(r.student_name)}</td><td>${esc(clsName(r.class_id))}</td><td>${pct(r.score, r.max_score)}%</td><td style="font-size:10px">${esc(Z.skills.filter(g => Z.mast(r, g) < 60).map(g => g.name).join('، '))}</td></tr>`).join('')}</table>`);
    };
    $('#rpGo', box).onclick = ev => A.run(ev.currentTarget, async () => {
      const ids = $$('#rpT input:checked', box).map(i => i.value); if (!ids.length) throw new Error('اختر زميلاً واحداً على الأقل');
      const note = $('#rpN', box).value.trim(), grant = $('#rpG', box).checked;
      if (grant) { const t = [...new Set([...(e.teachers || []), ...ids.filter(id => id !== e.teacher_id)])]; await saveExam(e, { teachers: t }); }
      { const sb = 'تقرير اختبار: ' + e.title, bd = summary() + (note ? '\n\nملاحظة: ' + note : '') + (grant ? '\n\nللاطلاع على التحليل الكامل: «الاختبارات ← الاختبارات الورقية» ← ' + e.title : ''); if (A.notice) await A.notice(ids, sb, bd, { link: '#/assess', asMessage: !!($('#rpM', box) || {}).checked }); else await api.sendMessages(ids.map(id => ({ recipient_id: id, subject: sb, body: bd, kind: 'system' }))); }
      A.toast(`أُرسل التقرير إلى ${A.cnt(ids.length, 'زميل', 'زملاء')}`, 'ok'); $$('#rpT input', box).forEach(i => i.checked = false);
    });
  }

  // ---------- مشاركة النتائج مع أولياء الأمور ----------
  async function tShare(box, e) {
    const all = (await resOf(e)).sort((a, b) => clsName(a.class_id).localeCompare(clsName(b.class_id), 'ar') || a.student_name.localeCompare(b.student_name, 'ar'));
    const sh = Object.assign({ on: false, kind: 'result', comment: '', students: [] }, e.share || {}), sel = new Set(sh.students || []);
    const link = r => location.href.split('#')[0].replace(/[^/]*$/, '') + 'student.html?pr=' + r.token;
    const visible = r => sh.on && (!sel.size || sel.has(r.student_id));
    box.innerHTML = `<div class="sec-box" style="margin-top:12px"><b>مشاركة النتائج مع أولياء الأمور</b><p class="small muted" style="margin:4px 0 8px">لكل طالب رابط خاص لا يظهر فيه إلا نتيجته. أرسله لولي الأمر. يمكن إيقاف المشاركة في أي وقت فتتوقف الروابط.</p>
      <div class="row" style="gap:12px;flex-wrap:wrap;align-items:flex-end"><label class="chk"><input type="checkbox" id="shOn" ${sh.on ? 'checked' : ''}> المشاركة مفعّلة</label>
        <div class="chip-filter" id="shK" style="margin:0">${[['result', 'النتيجة فقط'], ['sheet', 'النتيجة مع صورة الورقة']].map(([k, l]) => `<button data-v="${k}" class="${sh.kind === k ? 'on' : ''}">${l}</button>`).join('')}</div>
        <div class="field" style="margin:0;flex:1;min-width:240px"><label for="shC">تعليق المعلم (يظهر لولي الأمر)</label><input class="in" id="shC" value="${esc(sh.comment || '')}" placeholder="مثال: نرجو متابعة مهارة الكسور في المنزل"></div><button class="btn" id="shS">حفظ</button></div></div>
      <div class="row" style="gap:8px;margin:10px 0"><span class="small muted">اترك الكل غير محدد لمشاركة جميع الطلاب، أو حدّد طلاباً بعينهم.</span><div class="grow"></div><button class="btn ghost sm" id="shCopy">نسخ كل الروابط</button></div>
      <div class="scroll"><table class="tbl"><thead><tr><th></th><th>الطالب</th><th>الفصل</th><th>النتيجة</th><th>الرابط</th></tr></thead><tbody>${all.map(r => `<tr><td><input type="checkbox" data-sel="${r.student_id || ''}" ${r.student_id && sel.has(r.student_id) ? 'checked' : ''} ${r.student_id ? '' : 'disabled'} aria-label="تحديد ${esc(r.student_name)}"></td><td><b>${esc(r.student_name)}</b></td><td>${esc(clsName(r.class_id))}</td><td>${r.absent ? 'غائب' : AR(r.score) + ' / ' + AR(r.max_score)}</td><td>${visible(r) ? `<button class="btn ghost sm" data-cp="${r.id}">نسخ</button> <a class="btn ghost sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`نتيجة ${r.student_name} في «${e.title}»: ${link(r)}`)}">واتساب</a>` : '<span class="faint small">غير مشارك</span>'}</td></tr>`).join('') || `<tr><td colspan="5">${A.emptyBox('لا توجد نتائج بعد')}</td></tr>`}</tbody></table></div>`;
    $$('#shK button', box).forEach(b => b.onclick = () => { sh.kind = b.dataset.v; $$('#shK button', box).forEach(x => x.classList.toggle('on', x === b)); });
    $('#shS', box).onclick = ev => A.run(ev.currentTarget, async () => { sh.on = $('#shOn', box).checked; sh.comment = $('#shC', box).value.trim(); sh.students = $$('[data-sel]:checked', box).map(i => i.dataset.sel).filter(Boolean); await saveExam(e, { share: sh }); A.toast(sh.on ? 'فُعّلت المشاركة' : 'أُوقفت المشاركة', 'ok'); tShare(box, e); });
    $$('[data-cp]', box).forEach(b => b.onclick = () => { const r = all.find(x => x.id === b.dataset.cp); navigator.clipboard.writeText(link(r)).then(() => A.toast('نُسخ الرابط', 'ok')); });
    $('#shCopy', box).onclick = () => { const L2 = all.filter(visible).map(r => `${r.student_name} (${clsName(r.class_id)}): ${link(r)}`); if (!L2.length) return A.toast('فعّل المشاركة واحفظ أولاً', 'warn'); navigator.clipboard.writeText(L2.join('\n')).then(() => A.toast(`نُسخت ${AR(L2.length)} روابط`, 'ok')); };
  }

  // ===================== اللجان (توزيع مرن) =====================
  const MODES = [['mix', 'خلط الفصول بالتناوب — لا يجلس طالبان من الفصل نفسه متجاورين'], ['grades', 'تناوب صفّين دراسيين مختلفين (مثل: رابع بجانب سادس)'], ['alpha', 'أبجدي داخل كل فصل ثم الفصل التالي'], ['alpha_all', 'أبجدي لكل الطلاب معاً'], ['number', 'حسب رقم الطالب'], ['random', 'عشوائي']];
  async function committees(box, root) {
    const list = (await api.list('exam_committees', { school_id: S.school.id }, { order: 'created_at', desc: true })).filter(c => !c.section_id || c.section_id === S.sectionId);
    box.innerHTML = `<div class="row" style="gap:8px;margin:10px 0"><span class="small muted">توزيع الطلاب على لجان الاختبار بأرقام جلوس وبطرق مرنة، مع تعديل يدوي، وكشوف توقيع وملصقات أبواب وبطاقات مقاعد.</span><div class="grow"></div><button class="btn" id="cNew">${I.plus} لجان جديدة</button></div>
      <div class="scroll"><table class="tbl"><thead><tr><th>العنوان</th><th>الطريقة</th><th>الفصول</th><th>اللجان</th><th>الطلاب</th><th>التاريخ</th><th></th></tr></thead><tbody>${list.map(c => `<tr><td><b>${esc(c.title)}</b></td><td class="small">${esc(((MODES.find(x => x[0] === (c.settings || {}).mode) || [])[1] || '').split(' — ')[0])}</td><td class="small">${esc(c.class_ids.map(clsName).join('، '))}</td><td>${AR(c.rooms.length)}</td><td>${AR(c.seating.length)}</td><td class="small">${A.fmtDT(c.created_at)}</td><td class="row" style="gap:4px;flex-wrap:nowrap"><button class="btn ghost sm" data-e="${c.id}">تعديل التوزيع</button><button class="btn ghost sm" data-p="${c.id}">طباعة</button><button class="btn bad sm" data-d="${c.id}" aria-label="حذف">×</button></td></tr>`).join('') || `<tr><td colspan="7">${A.emptyBox('لا توجد لجان بعد')}</td></tr>`}</tbody></table></div>`;
    $('#cNew', box).onclick = () => newCommittee(root);
    $$('[data-p]', box).forEach(b => b.onclick = () => printCommittee(list.find(c => c.id === b.dataset.p)));
    $$('[data-e]', box).forEach(b => b.onclick = () => editSeating(list.find(c => c.id === b.dataset.e), root));
    $$('[data-d]', box).forEach(b => b.onclick = async () => { if (!(await A.confirmBox('حذف هذا التوزيع؟', 'حذف', true))) return; cdel('cm'); await api.del('exam_committees', b.dataset.d); V.paper(root); });
  }
  async function newCommittee(root) {
    let exams = []; try { exams = (await api.list('paper_exams', { school_id: S.school.id }, { order: 'created_at', desc: true })).filter(x => (!x.section_id || x.section_id === S.sectionId) && canSee(x)); } catch (_) {}
    const cls = S.classes.filter(c => c.active), staff = S.staff.filter(p => p.active).sort((a, b) => a.full_name.localeCompare(b.full_name, 'ar'));
    let rooms = [{ name: 'لجنة ١', capacity: 20 }, { name: 'لجنة ٢', capacity: 20 }];
    const m = A.modal(`<h3>توزيع لجان جديد</h3><div class="grid g2"><div class="field"><label for="cT">العنوان</label><input class="in" id="cT" placeholder="مثال: اختبارات الفترة الأولى"></div>
        <div class="field"><label for="cMode">طريقة التوزيع</label><select class="in" id="cMode">${MODES.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div>
        <div class="field"><label for="cNum">ترقيم الجلوس</label><select class="in" id="cNum"><option value="cont">متسلسل لكل اللجان</option><option value="room">يبدأ من ١ في كل لجنة</option></select></div>
        <div class="field"><label for="cPre">بادئة رقم الجلوس (اختياري)</label><input class="in" id="cPre" placeholder="مثال: 4 أو ب-" dir="ltr"></div>
        <div class="field"><label for="cEx">ربط باختبار ورقي (يُطبع رقم الجلوس على أوراقه)</label><select class="in" id="cEx"><option value="">— بلا ربط —</option>${exams.map(x => `<option value="${x.id}">${esc(x.title)}</option>`).join('')}</select></div></div>
      <div class="field"><label>الفصول</label><div class="perm-grid" id="cC">${cls.map(c => `<label class="chk small"><input type="checkbox" value="${c.id}"> ${esc(c.name)}</label>`).join('')}</div></div>
      <div class="sec-box"><div class="row" style="justify-content:space-between"><b>اللجان</b><span class="small muted" id="cCap"></span></div><div id="cR" style="margin-top:8px"></div>
        <div class="row" style="gap:6px;margin-top:6px"><button class="btn ghost sm" type="button" id="cRA">${I.plus} لجنة</button><button class="btn ghost sm" type="button" id="cRN">إنشاء عدد لجان بسعة واحدة</button></div>
        <p class="small muted" style="margin:6px 0 0">لكل لجنة: الاسم، السعة، ملاحظ أو اثنان، ويمكن قصرها على فصول بعينها (مثل لجنة خاصة لفصل).</p></div>
      <div class="acts"><button class="btn" id="cGo">توزيع</button></div>`, { cls: 'wide' });
    const sel = (v, k, i) => `<select class="in" data-r${k}="${i}" style="max-width:170px"><option value="">— ملاحظ —</option>${staff.map(p => `<option value="${p.id}" ${v === p.id ? 'selected' : ''}>${esc(p.full_name)}</option>`).join('')}</select>`;
    const drawR = () => { const ids = $$('#cC input:checked', m.el).map(i => i.value);
      m.el.querySelector('#cR').innerHTML = rooms.map((r, i) => `<div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:6px;padding-bottom:6px;border-bottom:1px dashed var(--border)"><input class="in" data-rn="${i}" value="${esc(r.name)}" style="max-width:160px" aria-label="اسم اللجنة"><label class="small">السعة <input class="in" type="number" min="1" data-rc="${i}" value="${r.capacity}" style="width:70px"></label>${sel(r.proctor, 'p', i)}${sel(r.proctor2, 'q', i)}
        <details><summary class="small">الفصول ${r.classes && r.classes.length ? `(${AR(r.classes.length)})` : '(كل الفصول)'}</summary><div class="perm-grid" style="margin-top:4px">${ids.map(c => `<label class="chk small"><input type="checkbox" data-rk="${i}" value="${c}" ${(r.classes || []).includes(c) ? 'checked' : ''}> ${esc(clsName(c))}</label>`).join('') || '<span class="small muted">اختر الفصول أولاً</span>'}</div></details>
        ${rooms.length > 1 ? `<button class="btn bad sm" type="button" data-rx="${i}" aria-label="حذف اللجنة">×</button>` : ''}</div>`).join('');
      m.el.querySelector('#cCap').textContent = `السعة الكلية: ${AR(rooms.reduce((a, r) => a + (+r.capacity || 0), 0))}`;
      $$('[data-rn]', m.el).forEach(x => x.oninput = () => rooms[+x.dataset.rn].name = x.value);
      $$('[data-rc]', m.el).forEach(x => x.oninput = () => { rooms[+x.dataset.rc].capacity = Math.max(1, +x.value || 1); m.el.querySelector('#cCap').textContent = `السعة الكلية: ${AR(rooms.reduce((a, r) => a + (+r.capacity || 0), 0))}`; });
      $$('[data-rp]', m.el).forEach(x => x.onchange = () => rooms[+x.dataset.rp].proctor = x.value || null);
      $$('[data-rq]', m.el).forEach(x => x.onchange = () => rooms[+x.dataset.rq].proctor2 = x.value || null);
      $$('[data-rk]', m.el).forEach(x => x.onchange = () => { const r = rooms[+x.dataset.rk]; r.classes = $$(`[data-rk="${x.dataset.rk}"]:checked`, m.el).map(i => i.value); });
      $$('[data-rx]', m.el).forEach(x => x.onclick = () => { rooms.splice(+x.dataset.rx, 1); drawR(); }); };
    m.el.querySelector('#cRA').onclick = () => { rooms.push({ name: 'لجنة ' + AR(rooms.length + 1), capacity: 20 }); drawR(); };
    m.el.querySelector('#cRN').onclick = () => { const n = +prompt('عدد اللجان', '6'), c = +prompt('سعة كل لجنة', '20'); if (!(n > 0 && c > 0)) return; rooms = Array.from({ length: n }, (_, i) => ({ name: 'لجنة ' + AR(i + 1), capacity: c })); drawR(); };
    $$('#cC input', m.el).forEach(i => i.onchange = drawR); drawR();
    m.el.querySelector('#cGo').onclick = ev => A.run(ev.currentTarget, async () => {
      const title = m.el.querySelector('#cT').value.trim() || 'لجان الاختبار', ids = $$('#cC input:checked', m.el).map(i => i.value), mode = m.el.querySelector('#cMode').value; if (!ids.length) throw new Error('اختر فصلاً واحداً على الأقل');
      const R = rooms.map(r => ({ ...r, name: r.name.trim() || 'لجنة', capacity: +r.capacity || 1, classes: (r.classes || []).filter(c => ids.includes(c)) }));
      let stu = []; try { stu = await api.list('students', { class_id: ids, active: true }); } catch (_) {} if (!stu.length) throw new Error('لا يوجد طلاب في الفصول المختارة في قاعدة البيانات');
      if (R.reduce((a, r) => a + r.capacity, 0) < stu.length) throw new Error(`سعة اللجان ${R.reduce((a, r) => a + r.capacity, 0)} أقل من عدد الطلاب ${stu.length}`);
      const order = orderStudents(stu, ids, mode), seating = place(order, R, m.el.querySelector('#cNum').value, m.el.querySelector('#cPre').value.trim());
      if (seating.left.length) throw new Error(`${seating.left.length} طالباً لم يجدوا مقعداً بسبب قصر بعض اللجان على فصول معينة — زِد سعة اللجان العامة`);
      cdel('cm'); await api.ins('exam_committees', { school_id: S.school.id, section_id: S.sectionId, title, class_ids: ids, rooms: R, seating: seating.list, settings: { mode, num: m.el.querySelector('#cNum').value, prefix: m.el.querySelector('#cPre').value.trim() }, exam_id: m.el.querySelector('#cEx').value || null, created_by: S.me.id });
      m.close(); A.toast(`وُزّع ${AR(seating.list.length)} طالباً على ${AR(new Set(seating.list.map(x => x.room)).size)} لجنة`, 'ok'); V.paper(root);
    });
  }
  function orderStudents(stu, ids, mode) {
    const byN = (a, b) => a.full_name.localeCompare(b.full_name, 'ar'), byC = ids.map(c => stu.filter(s => s.class_id === c).sort(byN));
    if (mode === 'alpha') return byC.flat();
    if (mode === 'alpha_all') return stu.slice().sort(byN);
    if (mode === 'number') return stu.slice().sort((a, b) => String(a.student_no || '').localeCompare(String(b.student_no || ''), 'en', { numeric: true }) || byN(a, b));
    if (mode === 'random') { const a = stu.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
    if (mode === 'grades') { const gk = c => { const x = A.cls(c) || {}; return (x.stage || '') + '|' + (x.grade_word || x.name); }; const G = {}; ids.forEach(c => (G[gk(c)] = G[gk(c)] || []).push(...stu.filter(s => s.class_id === c).sort(byN))); const L = Object.values(G).sort((a, b) => b.length - a.length), out = [], mx = Math.max(...L.map(x => x.length)); for (let i = 0; i < mx; i++) L.forEach(l => { if (l[i]) out.push(l[i]); }); return out; }
    const out = [], mx = Math.max(...byC.map(x => x.length)); for (let i = 0; i < mx; i++) byC.forEach(l => { if (l[i]) out.push(l[i]); }); return out;
  }
  function place(order, R, num, pre) {
    const fill = R.map(() => 0), list = [], left = [];
    order.forEach(s => { let ri = R.findIndex((r, i) => fill[i] < r.capacity && r.classes.length && r.classes.includes(s.class_id)); if (ri < 0) ri = R.findIndex((r, i) => fill[i] < r.capacity && !r.classes.length); if (ri < 0) { left.push(s); return; } fill[ri]++; list.push({ student_id: s.id, name: s.full_name, class_id: s.class_id, room: ri }); });
    renumber(list, R, num, pre); return { list, left };
  }
  function renumber(list, R, num, pre) { let n = 0; R.forEach((_, ri) => { let k = 0; list.filter(x => x.room === ri).forEach(x => { n++; k++; x.seat = num === 'room' ? k : n; x.label = (pre || '') + x.seat; }); }); }
  function editSeating(c, root) {
    const L = c.seating.map(x => ({ ...x }));
    const m = A.modal(`<h3>تعديل التوزيع — ${esc(c.title)}</h3><p class="sub">انقل أي طالب إلى لجنة أخرى، ثم احفظ لإعادة الترقيم. السعة تُراعى تلقائياً بالتنبيه.</p>
      <input class="in" id="seQ" placeholder="بحث بالاسم" style="max-width:260px;margin-bottom:8px"><div id="seCap" class="small" style="margin-bottom:6px"></div>
      <div class="scroll" style="max-height:52vh"><table class="tbl"><thead><tr><th>الجلوس</th><th>الطالب</th><th>الفصل</th><th>اللجنة</th></tr></thead><tbody id="seB"></tbody></table></div>
      <div class="acts"><button class="btn" id="seGo">حفظ وإعادة الترقيم</button></div>`, { cls: 'wide' });
    const cap = () => { m.el.querySelector('#seCap').innerHTML = c.rooms.map((r, i) => { const n = L.filter(x => x.room === i).length; return `<span class="pill ${n > r.capacity ? 'st-returned' : 'st-empty'}">${esc(r.name)}: ${AR(n)}/${AR(r.capacity)}</span>`; }).join(' '); };
    const draw = () => { const q = A.normKey(m.el.querySelector('#seQ').value || ''); m.el.querySelector('#seB').innerHTML = L.map((x, i) => [x, i]).filter(([x]) => !q || A.normKey(x.name).includes(q)).map(([x, i]) => `<tr><td><b>${esc(x.label || x.seat)}</b></td><td>${esc(x.name)}</td><td>${esc(clsName(x.class_id))}</td><td><select class="in" data-mv="${i}" style="max-width:180px">${c.rooms.map((r, ri) => `<option value="${ri}" ${x.room === ri ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></td></tr>`).join(''); $$('[data-mv]', m.el).forEach(s => s.onchange = () => { L[+s.dataset.mv].room = +s.value; cap(); }); };
    m.el.querySelector('#seQ').oninput = draw; draw(); cap();
    m.el.querySelector('#seGo').onclick = ev => A.run(ev.currentTarget, async () => { const ord = c.rooms.flatMap((_, ri) => L.filter(x => x.room === ri)); renumber(ord, c.rooms, (c.settings || {}).num, (c.settings || {}).prefix); cdel('cm'); await api.upd('exam_committees', c.id, { seating: ord }); m.close(); A.toast('حُفظ التوزيع', 'ok'); V.paper(root); });
  }
  function printCommittee(c) {
    const m = A.modal(`<h3>طباعة — ${esc(c.title)}</h3><div class="acts" style="justify-content:flex-start;flex-wrap:wrap"><button class="btn" data-k="lists">كشوف اللجان مع التوقيع</button><button class="btn ghost" data-k="doors">ملصقات الأبواب</button><button class="btn ghost" data-k="cards">بطاقات المقاعد</button><button class="btn ghost" data-k="summary">ملخص اللجان والملاحظين</button></div>`);
    const sn = x => x.label || x.seat, pn = id => id ? A.personName(id) : '';
    $$('[data-k]', m.el).forEach(b => b.onclick = () => { m.close(); const k = b.dataset.k;
      if (k === 'lists') A.printDoc(c.title, 'كشوف اللجان', c.rooms.map((r, i) => { const L2 = c.seating.filter(s => s.room === i); if (!L2.length) return ''; return `<h3 style="page-break-before:${i ? 'always' : 'auto'}">${esc(r.name)} — ${AR(L2.length)} طالباً${r.proctor ? ' · الملاحظ: ' + esc(pn(r.proctor)) : ''}${r.proctor2 ? ' و' + esc(pn(r.proctor2)) : ''}</h3><table><tr><th>رقم الجلوس</th><th>الطالب</th><th>الفصل</th><th>الحضور</th><th>التوقيع</th></tr>${L2.map(s => `<tr><td><b>${esc(sn(s))}</b></td><td style="text-align:right">${esc(s.name)}</td><td>${esc(clsName(s.class_id))}</td><td></td><td style="width:30%"></td></tr>`).join('')}</table><p style="margin-top:14px">توقيع الملاحظ: ................................</p>`; }).join(''));
      else if (k === 'doors') A.printDoc(c.title, 'ملصقات أبواب اللجان', c.rooms.map((r, i) => { const L2 = c.seating.filter(s => s.room === i); if (!L2.length) return ''; return `<div style="page-break-before:${i ? 'always' : 'auto'};text-align:center;padding-top:40mm"><div style="font-size:54px;font-weight:800">${esc(r.name)}</div><div style="font-size:30px;margin-top:10mm">أرقام الجلوس ${esc(sn(L2[0]))} — ${esc(sn(L2[L2.length - 1]))}</div><div style="font-size:20px;margin-top:8mm;color:#005499">${esc([...new Set(L2.map(s => clsName(s.class_id)))].join('، '))}</div></div>`; }).join(''));
      else if (k === 'summary') A.printDoc(c.title, 'ملخص اللجان', `<table><tr><th>اللجنة</th><th>عدد الطلاب</th><th>أرقام الجلوس</th><th>الفصول</th><th>الملاحظون</th></tr>${c.rooms.map((r, i) => { const L2 = c.seating.filter(s => s.room === i); return L2.length ? `<tr><td><b>${esc(r.name)}</b></td><td>${L2.length}</td><td>${esc(sn(L2[0]))} — ${esc(sn(L2[L2.length - 1]))}</td><td>${esc([...new Set(L2.map(s => clsName(s.class_id)))].join('، '))}</td><td>${esc([pn(r.proctor), pn(r.proctor2)].filter(Boolean).join('، '))}</td></tr>` : ''; }).join('')}</table>`);
      else A.printDoc(c.title, 'بطاقات المقاعد', `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4mm">${c.seating.map(s => `<div style="border:1.5px solid #082B5A;border-radius:3mm;padding:4mm;text-align:center;break-inside:avoid"><div style="font-size:28px;font-weight:800">${esc(sn(s))}</div><div style="font-size:13px">${esc(s.name)}</div><div style="font-size:11px;color:#005499">${esc(clsName(s.class_id))} · ${esc(c.rooms[s.room].name)}</div></div>`).join('')}</div>`); });
  }
})();
