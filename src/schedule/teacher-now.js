/* «أين المعلم الآن» + «الحصص الخالية»
   حالة كل معلم في هذه اللحظة (في حصة / فارغ / حصة احتياط / تغطية / فسحة / غائب) من الجدول المعتمد
   وتأمين الحصص وقائمة المنتظرين والمناوبة، وكل الأوقات بتوقيت اليوم نفسه (DinaBell.dayPlan لكل فصل). */
(function () {
  const A = window.APP, V = window.VIEWS, { S, api, $, $$, esc, AR, DAYS, PER } = A;
  const can = () => !!(S.me && (S.me.is_owner || (A.tfeat && A.tfeat('tnow'))));
  const today = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
  const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const per = p => PER[p] || AR(p + 1);
  const cName = id => (A.cls(id) || (S.allClasses || []).find(c => c.id === id) || {}).name || '';
  const pName = id => A.personName(id) || '—';
  A.I.tnow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6 1.4 0 2.7.2 3.8.8"/><circle cx="17.5" cy="16.5" r="4.5"/><path d="M17.5 14.5v2l1.4 1"/></svg>';
  if (A.NAV && !A.NAV.some(n => n[0] === 'tnow')) { const i = A.NAV.findIndex(n => n[0] === 'board'); A.NAV.splice(i < 0 ? A.NAV.length : i + 1, 0, ['tnow', 'أين المعلم الآن', can]); }
  (function () { if (document.getElementById('tnowcss')) return; const st = document.createElement('style'); st.id = 'tnowcss'; st.textContent = `
    .tnw-bar{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}
    .tnw-ic{display:inline-flex;align-items:center;gap:8px;min-height:46px;padding:8px 16px;border-radius:14px;border:1px solid transparent;font:inherit;font-weight:800;cursor:pointer;color:#fff;background:linear-gradient(135deg,#005499,#082B5A);box-shadow:0 3px 0 rgba(8,43,90,.35)}
    .tnw-ic.free{background:linear-gradient(135deg,#25764A,#175234);box-shadow:0 3px 0 rgba(23,82,52,.35)}
    .tnw-ic svg{width:20px;height:20px}.tnw-ic b{background:#fff;color:#082B5A;border-radius:999px;min-width:24px;padding:0 7px;font-size:13px}
    .tnw-ic:focus-visible,.tnw-t:focus-visible,.tnw-chip:focus-visible,.tnw-p:focus-visible,.tnw-f:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}
    .tnw-fs{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}
    .tnw-f,.tnw-p{font:inherit;font-size:13px;min-height:36px;padding:4px 12px;border-radius:999px;border:1px solid var(--border);background:transparent;color:inherit;cursor:pointer}
    .tnw-f.on,.tnw-p.on{background:#082B5A;border-color:#082B5A;color:#fff}
    .tnw-p{display:flex;flex-direction:column;align-items:center;border-radius:12px;line-height:1.35}.tnw-p small{font-size:10.5px;opacity:.85}
    .tnw-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}
    .tnw-t{display:flex;flex-direction:column;gap:4px;text-align:start;font:inherit;color:inherit;background:var(--card,#fff);border:1px solid var(--border);border-inline-start:5px solid var(--tc,#5F7896);border-radius:12px;padding:10px 12px;cursor:pointer;min-height:44px}
    .tnw-s{display:inline-flex;align-items:center;gap:5px;align-self:flex-start;border-radius:999px;padding:1px 10px;font-size:12px;font-weight:800;background:var(--tb,#EEF2F7);color:var(--tf,#33475E)}
    .s-lesson{--tc:#005499;--tb:#E3F0FB;--tf:#00406F}.s-cover{--tc:#7B4FC9;--tb:#F0E9FB;--tf:#4F2D8F}.s-free{--tc:#2E8B57;--tb:#E4F5E9;--tf:#175234}
    .s-standby{--tc:#C9860A;--tb:#FFF1D2;--tf:#6B4A05}.s-break{--tc:#3AB1DB;--tb:#E2F5FB;--tf:#0B536B}.s-absent{--tc:#C53030;--tb:#FDEAEA;--tf:#8E1F1F}.s-off{--tc:#5F7896}
    .tnw-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
    .tnw-chip{font:inherit;font-size:13px;color:inherit;border:1px solid var(--border);background:transparent;border-radius:999px;padding:4px 12px;min-height:34px}
    button.tnw-chip{cursor:pointer}.tnw-chip.s-standby,.tnw-chip.s-free,.tnw-chip.s-absent{background:var(--tb);color:var(--tf);border-color:var(--tc)}
    .tnw-tl{display:flex;flex-direction:column;gap:6px;margin-top:8px}
    .tnw-row{display:grid;grid-template-columns:minmax(92px,auto) 1fr auto;gap:8px;align-items:center;border:1px solid var(--border);border-inline-start:5px solid var(--tc,#5F7896);border-radius:10px;padding:6px 10px}
    .tnw-row.now{box-shadow:0 0 0 2px #E8B931}.tnw-row small{display:block;opacity:.75;font-size:11.5px}`; document.head.appendChild(st); })();

  // ---------- البيانات ----------
  let TT = null;
  async function approved() {
    if (TT && Date.now() - TT.at < 12e4 && TT.school === S.school.id) return TT;
    const vers = await api.list('timetable_versions', { status: 'approved' }).catch(() => []);
    const slots = vers.length ? await api.list('timetable_slots', { version_id: vers.map(v => v.id) }).catch(() => []) : [];
    return TT = { at: Date.now(), school: S.school.id, vers, slots };
  }
  async function load() {
    const sec = A.section(), day = today(), dow = A.parseDate(day).getDay(), T = await approved();
    const [subs, board] = await Promise.all([api.list('substitutions', { day }).catch(() => []), api.list('daily_boards', { section_id: sec.id, day }).catch(() => [])]);
    const allCls = (S.allClasses && S.allClasses.length ? S.allClasses : S.classes || []).filter(c => c.active !== false && !c.is_test);
    const cls = allCls.filter(c => !c.section_id || c.section_id === sec.id);
    const secOf = cid => { const c = allCls.find(x => x.id === cid); return (c && (S.sections || []).find(s => s.id === c.section_id)) || sec; };
    const disp = {}; for (const s of new Set([sec, ...allCls.map(c => secOf(c.id))])) disp[s.id] = A.bell.loadDisp ? await A.bell.loadDisp(s.id).catch(() => []) : [];
    const plans = new Map();
    const plan = cid => { const k = cid || ''; if (!plans.has(k)) { const s = cid ? secOf(cid) : sec; plans.set(k, window.DinaBell.dayPlan(s, day, disp[s.id], cid || null)); } return plans.get(k); };
    const time = (cid, p) => plan(cid).items.find(x => x.k === 'p' && x.i === p) || null;
    const base = plan(null);
    const P = Math.max(0, ...[null, ...cls.map(c => c.id)].map(c => plan(c).items.filter(x => x.k === 'p').length));
    const ver = T.vers.find(v => v.section_id === sec.id);
    const slots = T.slots.filter(x => x.day === dow && x.subject_id);
    const mine = ver ? T.slots.filter(x => x.version_id === ver.id && x.subject_id) : [];
    const off = new Map((((board[0] || {}).data || {}).staffOff || []).filter(x => x.staff).map(x => [x.staff, x.reason || '']));
    const roster = ((sec.standby || {}).roster) || {};
    const standby = p => (roster[dow + '|' + p] || []).filter(Boolean);
    const duty = (() => { try { return A.dutyDay ? A.dutyDay(sec, day) : []; } catch (_) { return []; } })();
    const ids = new Set(mine.map(x => x.teacher_id).filter(Boolean));
    Object.values(roster).forEach(l => (l || []).filter(Boolean).forEach(t => ids.add(t)));
    const teachers = [...ids].sort((a, b) => pName(a).localeCompare(pName(b), 'ar'));
    const fmt = m => A.bell.fmt(m, base.sched || (A.bell.baseSched ? A.bell.baseSched(A.bell.bellOf(sec)) : {}) || {});
    const rng = x => x ? `${fmt(x.from)} – ${fmt(x.to)}` : '';
    // وقت الحصة p على مستوى القسم (قد يختلف بين فئات الفصول)
    const pTimes = p => [...new Set(cls.map(c => rng(time(c.id, p))).concat(cls.length ? [] : [rng(time(null, p))]).filter(Boolean))];
    const curP = () => { const n = nowMin(); for (const c of cls.length ? cls : [{ id: null }]) { const x = plan(c.id).items.find(y => y.k === 'p' && n >= y.from && n < y.to); if (x) return x.i; } return -1; };
    return { sec, day, dow, subs, cls, plan, time, base, P, mine, slots, off, standby, duty, teachers, rng, fmt, pTimes, curP };
  }

  const absentAt = (D, t, p) => D.off.has(t) || D.subs.some(x => x.absent_teacher === t && x.period === p);
  // حالة المعلم في الحصة p
  function atPeriod(D, t, p) {
    const cov = D.subs.find(x => x.sub_teacher === t && x.period === p);
    const les = D.slots.filter(x => x.teacher_id === t && x.period === p);
    if (cov) return { k: 'cover', label: 'حصة احتياط (يغطي)', cls: cov.class_id, txt: `${cName(cov.class_id)} — بدل ${pName(cov.absent_teacher)}` };
    if (absentAt(D, t, p)) return { k: 'absent', label: 'غير موجود', txt: D.off.get(t) || 'غياب / استئذان', les };
    if (les.length) return { k: 'lesson', label: 'في حصة', cls: les[0].class_id, txt: les.map(x => `${cName(x.class_id)} · ${A.subjName(x.subject_id)}`).join(' + ') };
    const n = D.standby(p).indexOf(t);
    if (n >= 0) return { k: 'standby', label: `منتظر ${AR(n + 1)} (احتياط)`, txt: 'فارغ ومكلّف بالانتظار' };
    return { k: 'free', label: 'فارغ', txt: 'لا حصة له' };
  }
  // حالته في هذه اللحظة (وقت كل حصة بتوقيت فصلها)
  function nowState(D, t) {
    const n = nowMin(), inT = (cid, p) => { const x = D.time(cid, p); return x && n >= x.from && n < x.to ? x : null; };
    if (D.base.src === 'holiday' || D.base.src === 'off') return { k: 'off', label: 'لا دوام اليوم', txt: D.base.name || '' };
    for (const c of D.subs.filter(x => x.sub_teacher === t)) { const x = inT(c.class_id, c.period); if (x) return Object.assign(atPeriod(D, t, c.period), { p: c.period, time: x }); }
    if (D.off.has(t)) return { k: 'absent', label: 'غير موجود', txt: D.off.get(t) || 'غياب / استئذان' };
    const les = D.slots.filter(x => x.teacher_id === t);
    for (const l of les) { const x = inT(l.class_id, l.period); if (x) return Object.assign(atPeriod(D, t, l.period), { p: l.period, time: x }); }
    const p = D.curP();
    if (p >= 0) {
      if (les.some(l => l.period === p)) return { k: 'break', label: 'في فسحة / صلاة', txt: `حصته ${per(p)} بعد الفاصل`, p };
      return Object.assign(atPeriod(D, t, p), { p });
    }
    const all = D.cls.flatMap(c => D.plan(c.id).items), start = Math.min(...all.map(x => x.from)), end = Math.max(...all.map(x => x.to));
    if (!all.length) return { k: 'off', label: 'لا توقيت لليوم', txt: '' };
    if (n < start) return { k: 'off', label: 'لم يبدأ الدوام', txt: 'يبدأ ' + D.fmt(start) };
    if (n >= end) return { k: 'off', label: 'انتهى الدوام', txt: '' };
    return all.some(x => x.k === 'b' && n >= x.from && n < x.to) ? { k: 'break', label: 'في فسحة / صلاة', txt: '' } : { k: 'break', label: 'بين الحصص', txt: '' };
  }
  const nextLesson = (D, t) => { const n = nowMin(); return D.slots.filter(x => x.teacher_id === t).map(x => ({ x, tm: D.time(x.class_id, x.period) })).filter(y => y.tm && y.tm.from > n).sort((a, b) => a.tm.from - b.tm.from)[0] || null; };
  const dutyNow = (D, t) => { const n = nowMin(); return D.duty.find(x => x.t === t && x.tm && n >= x.tm.from && n < x.tm.to); };
  const dutyName = x => x.sl.name + (x.pl && x.pl.n ? ' · ' + x.pl.n : '');
  const dayPill = D => window.DinaBell && D.base.sched && D.base.sched.dayRule !== undefined ? ' <span class="pill st-warn">⏱ توقيت خاص اليوم</span>' : '';

  // ---------- بطاقة المعلم: يومه كاملاً ----------
  async function teacherModal(t, D) {
    D = D || await load(); const st = nowState(D, t), n = nowMin(), du = D.duty.filter(x => x.t === t);
    const rows = Array.from({ length: D.P }, (_, p) => {
      const s = atPeriod(D, t, p), tm = s.cls ? D.time(s.cls, p) : null, tx = tm ? [D.rng(tm)] : D.pTimes(p);
      const isNow = st.p === p;
      return `<div class="tnw-row s-${s.k} ${isNow ? 'now' : ''}"><span><b>${per(p)}</b><small>${tx.join('<br>')}</small></span><span>${esc(s.txt)}</span><span class="tnw-s">${esc(s.label)}${isNow ? ' · الآن' : ''}</span></div>`;
    }).join('');
    const nx = nextLesson(D, t);
    A.modal(`<h3>${esc(pName(t))}</h3><p class="sub">${DAYS[D.dow]}${dayPill(D)}</p>
      <div class="tnw-row s-${st.k}"><span><b>الآن</b><small>${D.fmt(n)}</small></span><span>${esc(st.txt || '')}</span><span class="tnw-s">${esc(st.label)}</span></div>
      ${nx ? `<p class="small muted" style="margin:6px 0 0">حصته القادمة: ${per(nx.x.period)} — ${esc(cName(nx.x.class_id))} (${D.rng(nx.tm)})</p>` : ''}
      ${D.base.src === 'holiday' || D.base.src === 'off' ? '' : `<div class="tnw-tl">${rows || '<p class="muted">لا توقيت لهذا اليوم.</p>'}</div>`}
      ${du.length ? `<b style="display:block;margin-top:12px">الإشراف والمناوبة اليوم</b><ul class="small" style="margin:4px 0 0;padding-inline-start:18px">${du.map(x => `<li>${esc(dutyName(x))}${x.tm ? ' — ' + D.rng(x.tm) : ''}</li>`).join('')}</ul>` : ''}`, { cls: 'wide' });
  }

  // ---------- الحصص الخالية ----------
  async function freeModal(D) {
    D = D || await load();
    if (!D.P || D.base.src === 'holiday' || D.base.src === 'off') { A.modal(`<h3>الحصص الخالية</h3><p class="sub">لا دوام اليوم${D.base.name ? ' — ' + esc(D.base.name) : ''}.</p>`); return; }
    const n = nowMin(), cur = D.curP();
    const upcoming = Array.from({ length: D.P }, (_, p) => p).find(p => D.cls.some(c => { const x = D.time(c.id, p); return x && x.from > n; }));
    let sel = cur >= 0 ? cur : upcoming != null ? upcoming : 0;
    const m = A.modal(`<h3>الحصص الخالية والمعلمون المتاحون</h3><p class="sub">${DAYS[D.dow]} · ${esc(D.sec.name || '')}${dayPill(D)}</p><div class="tnw-fs" id="tnPs" role="group" aria-label="اختر الحصة"></div><div id="tnFb" aria-live="polite"></div>`, { cls: 'wide' });
    const draw = () => {
      $('#tnPs', m.el).innerHTML = Array.from({ length: D.P }, (_, p) => `<button type="button" class="tnw-p ${p === sel ? 'on' : ''}" aria-pressed="${p === sel}" data-p="${p}"><b>${per(p)}${p === cur ? ' · الآن' : ''}</b><small>${D.pTimes(p)[0] || ''}</small></button>`).join('');
      const has = D.cls.filter(c => D.time(c.id, sel));
      const lessons = D.mine.filter(x => x.day === D.dow && x.period === sel);
      const need = lessons.filter(x => x.teacher_id && absentAt(D, x.teacher_id, sel) && !D.subs.some(y => y.class_id === x.class_id && y.period === sel && y.sub_teacher));
      const empty = D.mine.length ? has.filter(c => !lessons.some(x => x.class_id === c.id)) : [];
      const covered = D.subs.filter(x => x.period === sel && x.sub_teacher && has.some(c => c.id === x.class_id));
      const avail = D.teachers.map(t => ({ t, s: atPeriod(D, t, sel) })).filter(x => x.s.k === 'free' || x.s.k === 'standby').sort((a, b) => (a.s.k === 'standby' ? 0 : 1) - (b.s.k === 'standby' ? 0 : 1) || D.standby(sel).indexOf(a.t) - D.standby(sel).indexOf(b.t));
      $('#tnFb', m.el).innerHTML = !D.mine.length ? A.emptyBox('لا يوجد جدول معتمد لهذا القسم بعد') : `
        ${need.length ? `<div class="sec-box" style="border-color:#C53030"><b>حصص تحتاج تغطية — معلمها غير موجود (${AR(need.length)})</b><div class="tnw-chips">${need.map(x => `<span class="tnw-chip s-absent">${esc(cName(x.class_id))} · ${esc(A.subjName(x.subject_id))} — ${esc(pName(x.teacher_id))}</span>`).join('')}</div></div>` : ''}
        <div class="sec-box" style="margin-top:8px"><b>فصول بلا حصة (${AR(empty.length)})</b><div class="tnw-chips">${empty.map(c => `<span class="tnw-chip">${esc(c.name)}</span>`).join('') || '<span class="small muted">كل الفصول لديها حصص</span>'}</div></div>
        <div class="sec-box" style="margin-top:8px"><b>المعلمون المتاحون (${AR(avail.length)})</b> <span class="small muted">— المنتظرون أولاً · اضغط الاسم لرؤية يومه</span><div class="tnw-chips">${avail.map(x => `<button type="button" class="tnw-chip s-${x.s.k}" data-tn="${x.t}">${esc(pName(x.t))}${x.s.k === 'standby' ? ' · منتظر ' + AR(D.standby(sel).indexOf(x.t) + 1) : ''}</button>`).join('') || '<span class="small muted">لا يوجد معلم متفرغ</span>'}</div></div>
        ${covered.length ? `<div class="sec-box" style="margin-top:8px"><b>حصص احتياط مؤمَّنة (${AR(covered.length)})</b><ul class="small" style="margin:4px 0 0;padding-inline-start:18px">${covered.map(x => `<li>${esc(cName(x.class_id))}: ${esc(pName(x.sub_teacher))} بدل ${esc(pName(x.absent_teacher))}</li>`).join('')}</ul></div>` : ''}`;
      $$('[data-p]', m.el).forEach(b => b.onclick = () => { sel = +b.dataset.p; draw(); const a = $(`[data-p="${sel}"]`, m.el); if (a) a.focus(); });
      $$('[data-tn]', m.el).forEach(b => b.onclick = () => teacherModal(b.dataset.tn, D));
    };
    draw();
  }

  // ---------- قائمة المعلمين ----------
  const FILTERS = [['', 'الكل'], ['lesson', 'في حصة'], ['free', 'فارغ'], ['standby', 'منتظر'], ['cover', 'حصة احتياط'], ['absent', 'غير موجود']];
  function listInto(box, D, state) {
    const L = D.teachers.map(t => ({ t, nm: pName(t), s: nowState(D, t) }));
    const q = (state.q || '').trim(), key = x => A.normKey ? A.normKey(x) : x;
    const shown = L.filter(x => (!state.f || x.s.k === state.f) && (!q || key(x.nm).includes(key(q))));
    $('.tnw-fs', box).innerHTML = FILTERS.map(([k, l]) => { const c = k ? L.filter(x => x.s.k === k).length : L.length; return `<button type="button" class="tnw-f ${state.f === k ? 'on' : ''}" aria-pressed="${state.f === k}" data-f="${k}">${l} (${AR(c)})</button>`; }).join('');
    $('.tnw-g', box).innerHTML = shown.map(x => { const du = dutyNow(D, x.t), nx = x.s.k === 'lesson' || x.s.k === 'cover' ? null : nextLesson(D, x.t);
      return `<button type="button" class="tnw-t s-${x.s.k}" data-tn="${x.t}"><b>${esc(x.nm)}</b><span class="tnw-s">${esc(x.s.label)}</span><span class="small">${esc(x.s.txt || '')}${x.s.time ? ` · <span dir="rtl">${D.rng(x.s.time)}</span>` : ''}</span>${du ? `<span class="small" style="font-weight:700">📍 ${esc(dutyName(du))}</span>` : ''}${nx ? `<span class="small muted">القادمة: ${per(nx.x.period)} — ${esc(cName(nx.x.class_id))}</span>` : ''}</button>`; }).join('') || A.emptyBox(D.teachers.length ? 'لا نتائج' : 'لا يوجد جدول معتمد لهذا القسم بعد');
    $$('[data-f]', box).forEach(b => b.onclick = () => { state.f = b.dataset.f; listInto(box, D, state); const a = $(`[data-f="${state.f}"]`, box); if (a) a.focus(); });
    $$('[data-tn]', box).forEach(b => b.onclick = () => teacherModal(b.dataset.tn, D));
  }
  const shell = () => '<input class="in" type="search" data-q placeholder="ابحث باسم المعلم" aria-label="ابحث باسم المعلم" style="max-width:320px"><div class="tnw-fs"></div><div class="tnw-g"></div>';
  async function mountList(box, D) {
    D = D || await load(); const state = { f: '', q: '' }; box.innerHTML = shell();
    $('[data-q]', box).oninput = e => { state.q = e.target.value; listInto(box, D, state); };
    listInto(box, D, state);
    return { refresh: async () => { D = await load(); listInto(box, D, state); } };
  }
  async function teachersModal() { const m = A.modal('<h3>المعلمون الآن</h3><div id="tnML"><p class="muted">يحمّل…</p></div>', { cls: 'wide' }); await mountList($('#tnML', m.el)); }

  A.tnow = { can, load, nowState, atPeriod, free: freeModal, teachers: teachersModal, teacher: teacherModal };

  // ---------- الصفحة ----------
  let timer = null;
  V.tnow = async function (root) {
    if (!can()) { root.innerHTML = ''; location.hash = '#/home'; return; }
    root.innerHTML = `<div class="card"><div class="head"><div class="grow"><h2 style="margin:0">أين المعلم الآن — ${esc((A.section() || {}).name || '')}</h2><p class="sub" style="margin:2px 0 0" id="tnSub">من الجدول المعتمد وتأمين الحصص وقائمة الانتظار · يتحدّث كل دقيقة</p></div></div>
      <div class="tnw-bar"><button type="button" class="tnw-ic free" id="tnFree">🟢 الحصص الخالية</button></div><div id="tnList"><p class="muted">يحمّل…</p></div></div>`;
    const box = $('#tnList', root);
    $('#tnFree', root).onclick = () => freeModal().catch(() => A.toast('تعذّر تحميل البيانات', 'err'));
    let h; try { const D = await load(); h = await mountList(box, D); $('#tnSub', root).insertAdjacentHTML('beforeend', dayPill(D)); } catch (_) { box.innerHTML = A.emptyBox('تعذّر تحميل البيانات'); return; }
    clearInterval(timer); timer = setInterval(() => { if (!document.body.contains(box)) return clearInterval(timer); if (!document.hidden) h.refresh().catch(() => { }); }, 60000);
  };

  // ---------- أيقونتان ظاهرتان في اللوحة اليومية ----------
  const prev = V.board;
  if (prev) V.board = function (root) {
    const r = prev(root);
    const tm = $('#bdTm', root);
    if (tm && can()) {
      tm.insertAdjacentHTML('afterend', `<div class="tnw-bar"><button type="button" class="tnw-ic free" id="bdFree">🟢 الحصص الخالية <b hidden></b></button><button type="button" class="tnw-ic" id="bdTch">${A.I.tnow} المعلمون الآن</button></div>`);
      $('#bdFree', root).onclick = () => freeModal().catch(() => A.toast('تعذّر تحميل البيانات', 'err'));
      $('#bdTch', root).onclick = () => teachersModal().catch(() => A.toast('تعذّر تحميل البيانات', 'err'));
      load().then(D => { const p = D.curP(), el = $('#bdFree b', root); if (!el || p < 0 || !D.mine.length) return; el.textContent = AR(D.teachers.filter(t => ['free', 'standby'].includes(atPeriod(D, t, p).k)).length); el.hidden = false; el.title = 'معلمون متاحون الآن'; }).catch(() => { });
    }
    return r;
  };
})();
