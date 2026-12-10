/* منصة دينا — جداول الإشراف والمناوبة المرتبطة بالجدول الزمني
   فترات (قبل الطابور، كل فسحة، الانصراف، أثناء حصة، أو وقت مخصص) تُحسب أوقاتها من «اليوم الدراسي والجدول الزمني» النشط في ذلك اليوم،
   فإذا تغيّر الجدول الزمني (رمضان، يوم مختصر) تتغير أوقات المناوبة تلقائياً. لكل فترة أماكن وعدد مناوبين، وتوزيع عادل آلي بلا تعارض،
   ومتابعة لحظية: من في موقعه الآن، تسجيل التواجد من المناوب نفسه أو المسؤول، الغياب والبديل، وتقرير العدالة والالتزام. */
(function () {
  const A = window.APP, V = window.VIEWS; if (!A) return;
  const { S, api, $, $$, esc, AR, DAYS, PER, I } = A;
  A.I.duty = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z"/><path d="M12 8v4l2.5 1.5"/></svg>';
  const uid = () => Math.random().toString(36).slice(2, 9);
  const today = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
  const nowMin = () => { const d = new Date(Date.now() + 3 * 36e5); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
  const dowOf = iso => A.parseDate(iso).getDay();
  const G = {}; const pn = id => (G[id] && G[id].name) || A.personName(id) || '—'; A.dutyName = pn;
  const can = () => S.me && (S.me.is_owner || A.perm('structure') || A.perm('timetable_edit') || (A.hasModule && (A.hasModule('supervision') || A.hasModule('attendance'))));
  if (A.NAV && !A.NAV.some(n => n[0] === 'duty')) { const i = A.NAV.findIndex(n => n[0] === 'board'); A.NAV.splice(i < 0 ? A.NAV.length : i + 1, 0, ['duty', 'الإشراف والمناوبة', () => can()]); }

  // ---------- الأوقات من الجدول الزمني ----------
  // بلا تاريخ = التوقيت العام (للجداول الأسبوعية) · بتاريخ = توقيت ذلك اليوم · sch = جدول بعينه (اليوم المميز)
  const bellCtx = (sec, iso, sch) => { const b = A.bell.bellOf(sec), s = sch || (iso ? A.bell.activeSched(b, iso) : A.bell.baseSched(b)); return { b, s, P: A.bell.maxP(s, sec) }; };
  const KINDS = [['start', 'قبل بداية اليوم (الطابور)'], ['break', 'فسحة'], ['end', 'بعد نهاية اليوم (الانصراف)'], ['period', 'أثناء حصة'], ['custom', 'وقت مخصص']];
  const toMin = t => { const [h, m] = String(t || '00:00').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
  function breakTime(s, P, brId) {
    const br = (s.breaks || []).find(x => x.id === brId); if (!br) return null;
    const it = A.bell.timeline(s, P, (br.classes || [])[0] || null).items; const k = it.findIndex(x => x.k === 'p' && x.i === +br.after - 1);
    const b = it.slice(k + 1).find(x => x.k === 'b' && x.label === (br.label || 'الفسحة')) || it.slice(k + 1).find(x => x.k === 'b');
    return b ? { from: b.from, to: b.to } : null;
  }
  function slotTime(sl, sec, iso, sch) {
    try {
      const { s, P } = bellCtx(sec, iso, sch), tl = A.bell.timeline(s, P, null);
      if (sl.kind === 'start') return { from: tl.start - (+sl.lead || 20), to: tl.start + (+sl.tail || 0) };
      if (sl.kind === 'end') { const E = (A.bell.dayEnd && A.bell.dayEnd(sec, s)) || tl.end; return { from: E - (+sl.tail || 0), to: E + (+sl.lead || 20) }; }
      if (sl.kind === 'break') { const t = breakTime(s, P, sl.ref); if (t) return t; const any = tl.items.filter(x => x.k === 'b')[+sl.idx || 0]; return any ? { from: any.from, to: any.to } : null; }
      if (sl.kind === 'period') { const p = tl.items.find(x => x.k === 'p' && x.i === +sl.ref); return p ? { from: p.from, to: p.to } : null; }
      return { from: toMin(sl.from), to: toMin(sl.to) };
    } catch (_) { return null; }
  }
  const fmtT = (m, sec) => { try { return A.bell.fmt(m, bellCtx(sec).s); } catch (_) { return AR(String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')); } };
  const range = (t, sec) => t ? `<span dir="ltr" style="display:inline-block;direction:rtl">${fmtT(t.from, sec)} – ${fmtT(t.to, sec)}</span>` : '—';
  const rangeTxt = (t, sec) => t ? `${fmtT(t.from, sec)} – ${fmtT(t.to, sec)}` : '';
  // أيام يختلف فيها وقت هذه الفترة (توقيت يوم خاص)
  const spT = (sl, sec) => { try { const g = JSON.stringify(slotTime(sl, sec)); return A.bell.spDays(sec).filter(d => slotDays(sl, sec).includes(d)).map(d => ({ d, t: slotTime(sl, sec, null, A.bell.daySched(d, sec)) })).filter(x => JSON.stringify(x.t) !== g); } catch (_) { return []; } };
  const spTxt = (sl, sec) => spT(sl, sec).map(x => `⏱ ${DAYS[x.d]}: ${x.t ? rangeTxt(x.t, sec) : 'لا توجد'}`).join(' · ');
  const spHTML = (sl, sec) => spT(sl, sec).map(x => `<div style="font-size:11px;font-weight:700;color:#7A5200;white-space:nowrap">⏱ ${DAYS[x.d]}: ${x.t ? rangeTxt(x.t, sec) : 'لا توجد'}</div>`).join('');
  const dayT = (sl, sec, d) => slotTime(sl, sec, null, A.bell.spDays && A.bell.spDays(sec).includes(d) ? A.bell.daySched(d, sec) : null);

  const CATS = { sup: 'إشراف', duty: 'مناوبة' };
  const catDef = k => k === 'start' || k === 'end' ? 'duty' : 'sup';
  const NOTES_DEF = {
    sup: 'التواجد في الموقع المحدد قبل بداية الفسحة بدقيقتين وحتى دخول آخر طالب.\nمتابعة سلوك الطلاب وسلامتهم ومنع التجمعات والممارسات الخطرة.\nالتأكد من نظافة الموقع والتزام الطلاب بآداب المقصف.\nإبلاغ الوكيل فوراً عن أي إصابة أو مخالفة.',
    duty: 'الحضور قبل بداية الفترة بخمس دقائق، والتواجد عند الموقع حتى نهايتها.\nاستقبال الطلاب ومتابعة دخولهم إلى الطابور / انصرافهم مع أولياء أمورهم فقط.\nعدم مغادرة الموقع قبل خروج آخر طالب، وتسليم المتأخرين للمسؤول.\nتسجيل الملاحظات في المنصة («أنا في موقعي») وإبلاغ الإدارة بالطوارئ.'
  };
  const SMART_DEF = { byLoad: true, prefFree: true, heavy: 6, avoidHeavy: true, spread: true, reserveFree: true };
  // نطاق المعلمين: هذا القسم أو دمج أقسام (أهلي/عالمي…)؛ أقسام «never» (البنات افتراضياً) لا يدخل معلموها أبداً
  const POOL_DEF = { mode: 'sec', secs: [], never: null, noF: true, assign: {}, cross: true, fairX: true };
  // الاعتماد: التوزيع مسودة لا تظهر لأحد حتى يُعتمد (pub = النسخة المعتمدة الظاهرة)
  const APPR_DEF = { on: true, who: 'managers' };
  const normSlot = x => { x.places = x.places || [{ n: '', need: 1 }]; x.days = Array.isArray(x.days) ? x.days : null; x.cat = x.cat || catDef(x.kind); x.reserve = +x.reserve || 0; return x; };
  const stable = v => Array.isArray(v) ? '[' + v.map(stable).join(',') + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}' : JSON.stringify(v === undefined ? null : v);
  const snap = c => JSON.parse(JSON.stringify({ slots: c.slots || [], roster: c.roster || {}, dated: c.dated || {}, off: c.off || {}, drange: c.drange || null }));
  const cfgOf = (sec, noG) => { const raw = sec.duty || {}, c = Object.assign({ slots: [], roster: {}, excl: [], perDay: 1, maxWeek: 0, gen: null, people: {}, places: [], notes: {}, map: null, exp: {}, smart: {}, guests: [], dated: {}, off: {}, show: {}, drange: null, track: {}, rules: [], exTitles: [] }, JSON.parse(JSON.stringify(raw))); c.track = Object.assign({ on: false, grace: 5, remind: 3, notifyLate: true, notifyRemind: true, notifyMiss: true, notify: [] }, c.track); c.smart = Object.assign({}, SMART_DEF, c.smart); c.notes = Object.assign({}, NOTES_DEF, c.notes); c.exp = Object.assign({ title: 'جدول الإشراف والمناوبة', time: true, notes: true, map: true, sign: true, by: 'slot' }, c.exp); c.slots.forEach(normSlot);
    c.pool = Object.assign({}, POOL_DEF, c.pool); c.pool.assign = c.pool.assign || {}; c.pool.secs = c.pool.secs || []; c.rules = c.rules || []; c.exTitles = c.exTitles || [];
    // جدول قائم قبل ميزة الاعتماد: يُعدّ معتمداً كما هو فلا يختفي شيء من الظاهر
    if (!raw.appr) { c.appr = Object.assign({}, APPR_DEF); if (!c.pub && c.slots.length) c.pub = Object.assign(snap(c), { at: c.gen || null, by: null, auto: true }); } else c.appr = Object.assign({}, APPR_DEF, c.appr);
    if (!noG) { Object.keys(G).forEach(k => delete G[k]); (c.guests = c.guests || []).forEach(g => { G[g.id] = g; }); } return c; };
  const liveOf = c => { if (!c.appr || !c.appr.on) return c; const p = c.pub; if (!p) return Object.assign({}, c, { slots: [], roster: {}, dated: {}, off: {} }); return Object.assign({}, c, { slots: JSON.parse(JSON.stringify(p.slots || [])).map(normSlot), roster: p.roster || {}, dated: p.dated || {}, off: p.off || {}, drange: p.drange || c.drange }); };
  const cfgLive = sec => liveOf(cfgOf(sec));
  const isDraft = c => !!(c.appr.on && (!c.pub ? (c.slots.length || Object.keys(c.roster).length) : stable(snap(c)) !== stable(snap(c.pub))));
  const canAppr = c => !!(S.me && (S.me.is_owner || (c.appr.who === 'managers' && can())));
  // الأقسام
  const allSecs = () => S.sections || [];
  const isGirls = s => /بنات/.test((s.name || '') + ' ' + (s.short_name || ''));
  const neverOf = cfg => Array.isArray(cfg.pool.never) ? cfg.pool.never : allSecs().filter(isGirls).map(s => s.id);
  const okSecs = cfg => allSecs().filter(s => !neverOf(cfg).includes(s.id));
  const selfNever = (sec, cfg) => neverOf(cfg).includes(sec.id);
  const poolSecs = (sec, cfg) => selfNever(sec, cfg) ? [sec.id] : cfg.pool.mode === 'merge' ? [...new Set([sec.id, ...cfg.pool.secs.filter(id => okSecs(cfg).some(s => s.id === id))])] : [sec.id];
  const secNm = id => { const s = allSecs().find(x => x.id === id); return s ? (s.short_name || s.name) : '—'; };
  // قواعد الاستثناء حسب النصاب (تُطبَّق على المعلمين لا على الأسماء الخارجية)
  const RACT = [['excl', 'استثناء كامل'], ['cap', 'حد أسبوعي'], ['perDay', 'حد يومي'], ['sup', 'إشراف فقط'], ['duty', 'مناوبة فقط'], ['prio2', 'أولوية أعلى'], ['prio0', 'أولوية أقل']];
  const ruleOf = (cfg, C, t) => { const o = {}; if (G[t]) return o; const n = (C.load || {})[t] || 0; (cfg.rules || []).forEach(r => { if (r.off) return; const lo = +r.from || 0, hi = r.to === '' || r.to == null ? 999 : +r.to; if (n < lo || n > hi) return; const v = Math.max(0, +r.val || 0);
    if (r.act === 'excl') o.excl = 1; else if (r.act === 'cap') o.cap = o.cap ? Math.min(o.cap, v) : v; else if (r.act === 'perDay') o.perDay = o.perDay ? Math.min(o.perDay, v || 1) : (v || 1); else if (r.act === 'sup' || r.act === 'duty') o.cats = [r.act]; else if (r.act === 'prio2') o.prio = 2; else if (r.act === 'prio0') o.prio = 0; }); return o; };
  const stf = t => (S.staff || []).find(x => x.id === t);
  const titleOut = (cfg, t) => { const x = stf(t); return !!(x && x.title && cfg.exTitles.includes(String(x.title).trim())); };
  const pOf = (cfg, t) => Object.assign({ days: null, cats: ['sup', 'duty'], max: 0, prio: 1 }, (cfg.people || {})[t] || {});
  const rkey = (sl, d) => sl.id + '|' + d + '|r';
  const daysOf = sec => Array.from({ length: sec.days || 5 }, (_, i) => i);
  const slotDays = (sl, sec) => sl.days && sl.days.length ? daysOf(sec).filter(d => sl.days.includes(d)) : daysOf(sec);
  const key = (sl, d, pi) => sl.id + '|' + d + '|' + pi;
  const needOf = (pl, d) => pl.nd && pl.nd[d] != null && pl.nd[d] !== '' ? Math.max(0, +pl.nd[d]) : (+pl.need || 1);
  function defaults(sec) {
    const { s } = bellCtx(sec);
    const out = [{ id: uid(), name: 'المناوبة الصباحية', kind: 'start', cat: 'duty', reserve: 1, lead: 20, places: [{ n: 'البوابة الرئيسية', need: 1 }, { n: 'الساحة والطابور', need: 2 }] }];
    (s.breaks || []).slice().sort((a, b) => a.after - b.after).forEach(br => out.push({ id: uid(), name: 'إشراف ' + (br.label || 'الفسحة'), kind: 'break', cat: 'sup', reserve: 1, ref: br.id, places: [{ n: 'الساحة', need: 2 }, { n: 'الممرات', need: 1 }, { n: 'المقصف', need: 1 }] }));
    out.push({ id: uid(), name: 'مناوبة الانصراف', kind: 'end', cat: 'duty', reserve: 1, lead: 30, places: [{ n: 'البوابة الرئيسية', need: 1 }, { n: 'منطقة انتظار الطلاب', need: 1 }] });
    return out;
  }

  // ---------- المنسوبون والأنصبة ----------
  let CACHE = null;
  async function load(sec) {
    const cfg = cfgOf(sec, true), sig = stable([cfg.pool, allSecs().map(s => s.id + ':' + stable((s.duty || {}).pub || (s.duty || {}).roster || {}).length)]);
    if (CACHE && CACHE.sec === sec.id && CACHE.sig === sig && Date.now() - CACHE.at < 120000) return CACHE;
    const own = selfNever(sec, cfg), never = new Set(neverOf(cfg).filter(id => id !== sec.id));
    // النصاب والانشغال من جداول الأقسام المسموحة فقط (جداول قسم البنات لا تدخل في توزيع البنين)
    const vers = (await api.list('timetable_versions', { status: 'approved' }).catch(() => [])).filter(v => own ? v.section_id === sec.id : !never.has(v.section_id));
    const slots = vers.length ? await api.list('timetable_slots', { version_id: vers.map(v => v.id) }).catch(() => []) : [];
    const vSec = Object.fromEntries(vers.map(v => [v.id, v.section_id])), bySec = {};
    const loadN = {}; slots.forEach(x => { if (x.teacher_id && x.subject_id) { loadN[x.teacher_id] = (loadN[x.teacher_id] || 0) + 1; bySec[x.teacher_id + '|' + vSec[x.version_id]] = 1; } });
    const busy = new Set(slots.filter(x => x.teacher_id && x.subject_id).map(x => x.teacher_id + '|' + x.day + '|' + x.period));
    const memOf = t => (S.memberships || []).filter(m => m.staff_id === t).map(m => m.section_id);
    // انتماء المعلم لقسم: إسناد صريح من الإعدادات، وإلا عضويته أو حصصه في جدول القسم
    const inSec = (t, sid) => { const a = cfg.pool.assign[t]; return Array.isArray(a) ? a.includes(sid) : (memOf(t).includes(sid) || !!bySec[t + '|' + sid]); };
    const fem = x => !own && cfg.pool.noF && x.gender === 'f';
    const base = (S.staff || []).filter(x => x.active !== false && !x.is_owner && !fem(x));
    const P = poolSecs(sec, cfg), OK = own ? [sec.id] : okSecs(cfg).map(s => s.id), byName = (a, b) => pn(a).localeCompare(pn(b), 'ar');
    // من ينتمي فقط لأقسام مستبعدة (البنات) لا يظهر أبداً إلا بإسناد صريح
    const T = base.filter(x => P.some(sid => inSec(x.id, sid))).map(x => x.id).sort(byName);
    const all = base.filter(x => OK.some(sid => inSec(x.id, sid)) || Array.isArray(cfg.pool.assign[x.id])).map(x => x.id).sort(byName);
    const dayLoad = {}; slots.forEach(x => { if (x.teacher_id && x.subject_id) dayLoad[x.teacher_id + '|' + x.day] = (dayLoad[x.teacher_id + '|' + x.day] || 0) + 1; });
    // التكليفات المعتمدة في الأقسام الأخرى المسموحة (لمنع التعارض واحتسابها في العدالة)
    const ext = [], extCnt = {};
    if (!own) OK.filter(id => id !== sec.id).forEach(id => { const s2 = allSecs().find(x => x.id === id); if (!s2 || !s2.duty) return; const c2 = liveOf(cfgOf(s2, true));
      c2.slots.filter(sl => !sl.dated).forEach(sl => slotDays(sl, s2).forEach(d => { const tm = dayT(sl, s2, d); sl.places.forEach((pl, pi) => (c2.roster[key(sl, d, pi)] || []).filter(Boolean).forEach(t => { ext.push({ t, d, tm, sec: id, n: sl.name }); extCnt[t] = (extCnt[t] || 0) + 1; })); })); });
    CACHE = { sec: sec.id, sig, at: Date.now(), load: loadN, busy, T, all, dayLoad, ext, extCnt, inSec, P, OK }; return CACHE;
  }
  const extHit = (C, t, d, tm) => (C.ext || []).find(e => e.t === t && e.d === d && overlap(e.tm, tm));
  const overlap = (a, b) => a && b && a.from < b.to && b.from < a.to;

  // سبب عدم أهلية شخص لخانة (أو '' إن كان مؤهلاً) — يُستخدم في التوزيع والقوائم اليدوية
  function why(cfg, sec, C, t, sl, d) {
    if (cfg.excl.includes(t)) return 'مستثنى';
    if (titleOut(cfg, t)) return 'مستثنى بالوظيفة';
    const r = ruleOf(cfg, C, t); if (r.excl) return 'مستثنى بقاعدة النصاب';
    if (r.cats && !r.cats.includes(sl.cat)) return 'لا يُكلَّف ' + CATS[sl.cat] + ' (قاعدة النصاب)';
    const p = pOf(cfg, t);
    if (p.days && p.days.length && !p.days.includes(d)) return 'غير متاح هذا اليوم';
    if (!p.cats.includes(sl.cat)) return 'لا يُكلَّف ' + CATS[sl.cat];
    if (sl.kind === 'period' && C.busy.has(t + '|' + d + '|' + sl.ref)) return 'لديه حصة';
    if (cfg.pool.cross && !sl.dated) { const e = extHit(C, t, d, dayT(sl, sec, d)); if (e) return 'مكلَّف في ' + secNm(e.sec) + ' بالوقت نفسه'; }
    return '';
  }
  // درجة ملاءمة (الأقل أفضل) — تعتمد على جدول المعلم الفعلي
  function score(cfg, sec, C, t, sl, d, st) {
    const sm = cfg.smart, P = sec.periods || 7, p = pOf(cfg, t), rp = ruleOf(cfg, C, t).prio, pr = p.prio !== 1 ? p.prio : rp != null ? rp : 1; let v = (st.cnt[t] || 0) * 10;
    if (pr === 0) v += 6; if (pr === 2) v -= 4;
    if (sm.byLoad) v += (C.load[t] || 0) * 0.35;
    const b = per => C.busy.has(t + '|' + d + '|' + per);
    if (sm.prefFree) {
      if (sl.kind === 'break') { const br = (bellCtx(sec).s.breaks || []).find(x => x.id === sl.ref); const a = br ? +br.after : 3; v += (b(a - 1) ? 1.5 : -1) + (b(a) ? 2 : -1.5); }
      if (sl.kind === 'start') v += b(0) ? 2.5 : -1.5;
      if (sl.kind === 'end') v += b(P - 1) ? -1 : 1;
    }
    const dl = C.dayLoad[t + '|' + d] || 0; if (sm.avoidHeavy && dl >= +sm.heavy) v += 5 + (dl - sm.heavy) * 2;
    if (sm.spread) v += (st.same[t + '|' + sl.id] || 0) * 2.5 + (st.dayCnt[t + '|' + d] || 0) * 4;
    return v + Math.random() * 0.6;
  }
  function generate(cfg, sec, C) {
    const R = {}, st = { cnt: cfg.pool.fairX ? Object.assign({}, C.extCnt || {}) : {}, dayCnt: {}, same: {} }, miss = [];
    const times = Object.fromEntries(cfg.slots.map(sl => [sl.id, slotTime(sl, sec)]));
    const takenAt = {}; if (cfg.pool.cross) (C.ext || []).forEach(e => { if (e.tm) (takenAt[e.t + '|' + e.d] = takenAt[e.t + '|' + e.d] || []).push(e.tm); (st.dayCnt[e.t + '|' + e.d] = (st.dayCnt[e.t + '|' + e.d] || 0) + 1); });
    const order = [];
    daysOf(sec).forEach(d => cfg.slots.forEach(sl => { if (sl.dated || !slotDays(sl, sec).includes(d)) return; sl.places.forEach((pl, pi) => { for (let k = 0; k < needOf(pl, d); k++) order.push({ sl, d, pi, k }); }); }));
    // الأصعب أولاً: الخانات التي مؤهلوها أقل
    const elig0 = o => C.T.filter(t => !why(cfg, sec, C, t, o.sl, o.d)).length;
    order.forEach(o => o.e = elig0(o)); order.sort((a, b) => a.e - b.e || a.d - b.d);
    const cap = t => { const p = pOf(cfg, t), a = [+p.max || +cfg.maxWeek || 0, ruleOf(cfg, C, t).cap || 0].filter(Boolean); return a.length ? Math.min(...a) : 0; };
    const pdOf = t => ruleOf(cfg, C, t).perDay || +cfg.perDay || 1;
    const free = (t, d, tm) => !(takenAt[t + '|' + d] || []).some(r => overlap(r, tm));
    order.forEach(({ sl, d, pi }) => {
      const kk = key(sl, d, pi); R[kk] = R[kk] || []; const tm = times[sl.id];
      const ok = t => !R[kk].includes(t) && !why(cfg, sec, C, t, sl, d) && (st.dayCnt[t + '|' + d] || 0) < pdOf(t) && (!cap(t) || (st.cnt[t] || 0) < cap(t)) && free(t, d, tm);
      const c = C.T.filter(ok).map(t => [t, score(cfg, sec, C, t, sl, d, st)]).sort((a, b) => a[1] - b[1]);
      if (!c.length) { miss.push(`${DAYS[d]} · ${sl.name} · ${sl.places[pi].n || 'موقع'}`); return; }
      const t = c[0][0]; R[kk].push(t); st.cnt[t] = (st.cnt[t] || 0) + 1; st.dayCnt[t + '|' + d] = (st.dayCnt[t + '|' + d] || 0) + 1; st.same[t + '|' + sl.id] = (st.same[t + '|' + sl.id] || 0) + 1; (takenAt[t + '|' + d] = takenAt[t + '|' + d] || []).push(tm);
    });
    // الاحتياط: من غير المكلَّفين في الوقت نفسه، يُفضَّل من لا حصة له في الفترة المجاورة
    daysOf(sec).forEach(d => cfg.slots.forEach(sl => { if (sl.dated || !sl.reserve || !slotDays(sl, sec).includes(d)) return; const tm = times[sl.id], rk = rkey(sl, d); R[rk] = [];
      for (let k = 0; k < sl.reserve; k++) { const c = C.T.filter(t => !R[rk].includes(t) && !why(cfg, sec, C, t, sl, d) && free(t, d, tm)).map(t => [t, score(cfg, sec, C, t, sl, d, st) + (st.res && st.res[t] || 0) * 6]).sort((a, b) => a[1] - b[1]); if (!c.length) break; const t = c[0][0]; R[rk].push(t); st.res = st.res || {}; st.res[t] = (st.res[t] || 0) + 1; } }));
    return { roster: R, miss };
  }
  const saveCfg = async (sec, cfg) => { const r = await api.rpc('save_duty', { p_section: sec.id, p_duty: cfg }); sec.duty = r || cfg; return sec.duty; };
  // ---------- المسودة والاعتماد ----------
  const fmtD = iso => { try { return A.fmtDT ? A.fmtDT(iso) : new Date(iso).toLocaleString('ar-SA', { timeZone: 'Asia/Riyadh' }); } catch (_) { return ''; } };
  async function approve(sec, cfg) {
    if (!canAppr(cfg)) throw new Error('الاعتماد غير متاح لحسابك');
    cfg.pub = Object.assign(snap(cfg), { at: new Date().toISOString(), by: S.me.id }); await saveCfg(sec, cfg);
    A.LS.set('dudue_' + sec.id + '_' + today(), ''); A.dutySyncDue(sec); if (cfg.show.board) publishBoard(sec, today()).catch(() => { });
  }
  function apprBar(B, sec, cfg, redo) {
    if (!cfg.appr.on) return; const dr = isDraft(cfg), p = cfg.pub, el = document.createElement('div');
    el.className = 'du-ap ' + (dr ? 'dr' : 'ok');
    el.innerHTML = dr ? `<div><b>📝 مسودة غير معتمدة</b><br><span class="small">${p ? 'التعديلات الحالية لا تظهر لأحد؛ المعلمون والشاشة والمتابعة يرون النسخة المعتمدة السابقة حتى تعتمد.' : 'التوزيع لا يظهر لأي أحد (المعلمين، الشاشة، المتابعة) حتى يُعتمد.'}</span></div>
        <div class="row" style="gap:6px;flex-wrap:wrap">${canAppr(cfg) ? `<button class="btn ok sm" data-ap="go">✓ اعتماد ونشر</button>` : '<span class="small muted">بانتظار الاعتماد</span>'}${p ? '<button class="btn ghost sm" data-ap="back">تجاهل التعديلات والعودة للمعتمد</button>' : ''}</div>`
      : `<div><b>✓ معتمد ومنشور</b> <span class="small muted">${p && p.at ? '— ' + esc(fmtD(p.at)) : ''}${p && p.by ? ' · ' + esc(pn(p.by)) : ''}</span><br><span class="small muted">أي تعديل جديد يصبح مسودة ولا يظهر إلا بعد اعتماده.</span></div>`;
    B.insertBefore(el, B.firstChild);
    const go = $('[data-ap=go]', el); if (go) go.onclick = e => A.run(e.currentTarget, async () => { if (!(await A.confirmBox('اعتماد التوزيع الحالي ونشره؟ سيظهر للمعلمين (حسب إعدادات الظهور) وعلى الشاشة والمتابعة اللحظية.', 'اعتماد ونشر'))) return; await approve(sec, cfg); A.toast('اعتُمد ونُشر', 'ok'); redo(); });
    const bk = $('[data-ap=back]', el); if (bk) bk.onclick = e => A.run(e.currentTarget, async () => { if (!(await A.confirmBox('تجاهل كل التعديلات غير المعتمدة والعودة إلى النسخة المعتمدة؟', 'تجاهل', true))) return; Object.assign(cfg, JSON.parse(JSON.stringify(snap(cfg.pub)))); cfg.slots.forEach(normSlot); await saveCfg(sec, cfg); A.toast('عادت النسخة المعتمدة', 'ok'); redo(); });
  }
  const ERR = m => ({ 'no permission': 'ليست لديك صلاحية — المالك أو صلاحية الجداول أو الإشراف أو الحضور', 'future day': 'لا يمكن التسجيل ليوم قادم', 'no late mark': 'سجّل التأخر أولاً ثم «حضر الآن»' })[m] || m;

  // تكليفات يوم معيّن (مرتّبة بالوقت)
  function dayList(sec, iso, cfg, noOff) {
    cfg = cfg || cfgLive(sec); const d = dowOf(iso), out = []; if (!noOff && cfg.off && cfg.off[iso]) return out;
    cfg.slots.forEach(sl => { if (!slotDays(sl, sec).includes(d)) return; const tm = slotTime(sl, sec, iso); if (sl.dated) { sl.places.forEach((pl, pi) => (cfg.dated[iso + '|' + sl.id + '|' + pi] || []).filter(Boolean).forEach(t => out.push({ sl, pl, pi, t, tm }))); return; } sl.places.forEach((pl, pi) => (cfg.roster[key(sl, d, pi)] || []).filter(Boolean).forEach(t => out.push({ sl, pl, pi, t, tm }))); });
    return out.sort((a, b) => ((a.tm || {}).from || 0) - ((b.tm || {}).from || 0));
  }
  A.dutyDay = dayList;
  const stOf = (tm, iso) => { if (!tm) return ''; if (iso < today()) return 'done'; if (iso > today()) return 'next'; const n = nowMin(); return n >= tm.to ? 'done' : n >= tm.from ? 'now' : n >= tm.from - 15 ? 'soon' : 'next'; };
  const ST = { now: ['جارية الآن', 'ok'], soon: ['تبدأ قريباً', 'warn'], next: ['لاحقاً', ''], done: ['انتهت', 'faint'] };
  const LG = { present: ['في موقعه', 'st-approved'], late: ['متأخر', 'st-returned'], absent: ['غائب', 'st-returned'], swap: ['بديل', 'st-submitted'] };

  // ---------- الصفحة ----------
  V.duty = async function (root) {
    if (!can()) { root.innerHTML = `<div class="card">${A.emptyBox('غير متاح لحسابك')}</div>`; return; }
    const sec = A.section(); let tab = A.LS.get('du_t') || (cfgOf(sec).slots.length ? 'today' : 'setup');
    root.innerHTML = `<div class="card"><div class="head"><div class="grow"><h2 style="margin:0">الإشراف والمناوبة — ${esc(sec.name)}</h2><p class="sub" style="margin:2px 0 0">الأوقات مرتبطة بالجدول الزمني النشط لكل يوم؛ إذا تغيّر الجدول الزمني تتغير أوقات المناوبة تلقائياً.</p></div></div>
      <div class="kpick" id="duT"><button data-t="today">اليوم — المتابعة اللحظية</button><button data-t="roster">الإشراف الأسبوعي</button><button data-t="dated">المناوبة بالتواريخ</button><button data-t="setup">الفترات والأماكن</button><button data-t="smart">المعلمون والإعدادات الذكية</button><button data-t="names">الأسماء والاستبدال</button><button data-t="stats">العدالة والالتزام</button><button data-t="ctrl">التحكم والطباعة</button></div><div id="duB" style="margin-top:10px"><div class="spinner"></div></div></div>`;
    $$('#duT button', root).forEach(b => { b.classList.toggle('on', b.dataset.t === tab); b.onclick = () => { A.LS.set('du_t', b.dataset.t); V.duty(root); }; });
    const B = $('#duB', root); let C; try { C = await load(sec); } catch (e) { B.innerHTML = A.emptyBox('تعذّر التحميل', esc(e.message)); return; }
    C = withGuests(C, cfgOf(sec)); A.dutySyncDue(sec); if (cfgOf(sec).show.board && can()) publishBoard(sec, today()).catch(() => { });
    ({ today: tToday, roster: tRoster, dated: tDated, setup: tSetup, smart: tSmart, names: tNames, stats: tStats, ctrl: tCtrl }[tab] || tToday)(B, sec, C, root);
  };

  const PL_DEF = ['البوابة الرئيسية', 'الساحة', 'الساحة والطابور', 'الممرات', 'الدور الأول', 'الدور الثاني', 'المقصف', 'دورات المياه', 'الملعب', 'المصلى', 'منطقة انتظار الطلاب', 'مواقف الحافلات', 'المكتبة'];
  const placesAll = cfg => [...new Set([...(cfg.places || []).map(x => x.n || x), ...PL_DEF, ...cfg.slots.flatMap(sl => sl.places.map(p => p.n))].filter(Boolean))];

  // ---------- النسخ من قسم آخر (توزيع الأهلي والعالمي متقارب) ----------
  function copyDialog(sec, cfg, after) {
    const src = allSecs().filter(s => s.id !== sec.id && s.duty && (s.duty.slots || []).length);
    if (!src.length) return A.toast('لا يوجد قسم آخر فيه إعدادات إشراف ومناوبة للنسخ منه', 'err');
    const O = [['slots', 'الفترات والمواقع والأعداد والأيام', true], ['smart', 'الإعدادات الذكية وقواعد الاستثناء والحدود', true], ['notes', 'التعليمات والكروكي وقائمة الأماكن وإعدادات الطباعة', true], ['roster', 'التوزيع الأسبوعي (الأسماء)', false], ['dated', 'المناوبة بالتواريخ (الأسماء والإجازات والنطاق)', false]];
    const m = A.modal(`<h3>نسخ من قسم آخر إلى ${esc(sec.name)}</h3>
      <div class="grid g2"><div class="field"><label for="cpS">القسم المصدر</label><select class="in" id="cpS">${src.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="cpV">النسخة</label><select class="in" id="cpV"><option value="pub">المعتمدة</option><option value="draft">آخر تعديل (المسودة)</option></select></div></div>
      <div class="du-sm">${O.map(([k, n, on]) => `<label class="du-op chk"><input type="checkbox" data-cp="${k}" ${on ? 'checked' : ''}><span><b>${n}</b></span></label>`).join('')}</div>
      <p class="small muted" style="margin:6px 0 0">الأسماء المنسوخة التي لا تنتمي لهذا القسم تظهر «خارج القائمة» ويمكن استبدالها، والنتيجة تُحفظ ${cfg.appr.on ? '<b>مسودة</b> لا تظهر لأحد حتى تعتمدها' : 'مباشرة'}. نسخ الأسماء يتطلب نسخ الفترات.</p>
      <div class="acts"><button class="btn ok" id="cpGo">نسخ</button></div>`, { cls: 'wide' });
    const q = s => m.el.querySelector(s);
    q('#cpGo').onclick = e => A.run(e.currentTarget, async () => {
      const s2 = src.find(x => x.id === q('#cpS').value), c0 = cfgOf(s2, true), c2 = q('#cpV').value === 'pub' && c0.pub ? liveOf(c0) : c0, on = k => q(`[data-cp=${k}]`).checked, cl = v => JSON.parse(JSON.stringify(v));
      if ((on('roster') || on('dated')) && !on('slots')) throw new Error('نسخ الأسماء يتطلب نسخ الفترات');
      if (on('slots')) { cfg.slots = cl(c2.slots); cfg.roster = {}; }
      if (on('smart')) Object.assign(cfg, cl({ smart: c2.smart, perDay: c2.perDay, maxWeek: c2.maxWeek, rules: c2.rules, exTitles: c2.exTitles }));
      if (on('notes')) Object.assign(cfg, cl({ notes: c2.notes, map: c2.map, places: c2.places, exp: Object.assign({}, c2.exp, { sub: '' }) }));
      const bad = new Set(neverOf(cfg).includes(s2.id) && !selfNever(sec, cfg) ? Object.values(c2.roster).flat() : []);
      if (on('roster')) cfg.roster = Object.fromEntries(Object.entries(cl(c2.roster)).map(([k, l]) => [k, (l || []).map(t => bad.has(t) ? null : t)]));
      if (on('dated')) Object.assign(cfg, cl({ dated: c2.dated, off: c2.off, drange: c2.drange }));
      cfg.guests = [...(cfg.guests || []), ...cl((c2.guests || []).filter(g => !(cfg.guests || []).some(x => x.id === g.id)))];
      await saveCfg(sec, cfg); m.close && m.close(); A.toast('نُسخ من ' + s2.name + (cfg.appr.on ? ' — راجع ثم اعتمد' : ''), 'ok'); after();
    });
  }

  // ---------- الفترات والأماكن ----------
  function tSetup(B, sec, C, root) {
    const cfg = cfgOf(sec); const { s, P } = bellCtx(sec);
    const draw = () => {
      B.innerHTML = `<div class="notice info" style="display:block">الجدول الزمني النشط اليوم: <b>${esc(s.name)}</b> — يبدأ ${fmtT(A.bell.timeline(s, P, null).start, sec)}. عدّل الفسحات وأوقات الحصص من «استوديو الجداول ← اليوم الدراسي والجدول الزمني».</div>
        ${cfg.slots.length ? '' : `<div class="card" style="text-align:center;padding:18px"><p>لا توجد فترات بعد.</p><button class="btn ok" id="duDef">إنشاء الفترات تلقائياً من الجدول الزمني</button></div>`}
        <div class="du-sl">${cfg.slots.map((sl, i) => { const tm = slotTime(sl, sec); return `<div class="sec-box du-c"><div class="row" style="gap:6px;flex-wrap:wrap">
            <input class="in" data-f="${i}|name" value="${esc(sl.name)}" aria-label="اسم الفترة" style="flex:1 1 180px;font-weight:700">
            <select class="in" data-f="${i}|kind" aria-label="الارتباط بالوقت" style="width:auto">${KINDS.map(([k, n]) => `<option value="${k}" ${sl.kind === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
            ${sl.kind === 'break' ? `<select class="in" data-f="${i}|ref" style="width:auto" aria-label="الفسحة">${(s.breaks || []).map(br => `<option value="${br.id}" ${sl.ref === br.id ? 'selected' : ''}>${esc(br.label || 'الفسحة')} — بعد الحصة ${AR(br.after)}${(br.classes || []).length ? ' (صفوف محددة)' : ''}</option>`).join('') || '<option>لا توجد فسحات</option>'}</select>` : ''}
            ${sl.kind === 'period' ? `<select class="in" data-f="${i}|ref" style="width:auto" aria-label="الحصة">${Array.from({ length: P }, (_, p) => `<option value="${p}" ${+sl.ref === p ? 'selected' : ''}>الحصة ${PER[p] || AR(p + 1)}</option>`).join('')}</select>` : ''}
            ${sl.kind === 'start' || sl.kind === 'end' ? `<label class="small">${sl.kind === 'start' ? 'قبل البداية بـ' : 'بعد النهاية لمدة'} <input class="in" type="number" min="0" max="120" data-f="${i}|lead" value="${+sl.lead || 20}" style="width:70px"> د</label>` : ''}
            ${sl.kind === 'custom' ? `<input class="in" type="time" data-f="${i}|from" value="${esc(sl.from || '07:00')}" style="width:auto" aria-label="من"><input class="in" type="time" data-f="${i}|to" value="${esc(sl.to || '07:20')}" style="width:auto" aria-label="إلى">` : ''}
            <select class="in" data-f="${i}|cat" aria-label="التصنيف" style="width:auto">${Object.entries(CATS).map(([k, n]) => `<option value="${k}" ${sl.cat === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
            <label class="small" style="white-space:nowrap"><input type="checkbox" data-dt="${i}" ${sl.dated ? 'checked' : ''}> جدول بالتواريخ</label>
            <label class="small" style="white-space:nowrap">احتياط <input class="in" type="number" min="0" max="5" data-f="${i}|reserve" value="${+sl.reserve || 0}" style="width:60px"></label>
            <span class="pill st-submitted">${range(tm, sec)}</span>
            <button class="btn bad sm" data-rm="${i}" aria-label="حذف الفترة">×</button></div>
          <div class="row small" style="gap:8px;margin-top:6px;flex-wrap:wrap"><span class="muted">الأيام:</span>${daysOf(sec).map(d => `<label class="chk"><input type="checkbox" data-dy="${i}|${d}" ${slotDays(sl, sec).includes(d) ? 'checked' : ''}> ${DAYS[d]}</label>`).join('')}</div>
          <div style="margin-top:6px">${sl.places.map((pl, j) => `<div class="row" style="gap:6px;margin-top:4px;flex-wrap:nowrap"><input class="in" data-pl="${i}|${j}|n" value="${esc(pl.n)}" placeholder="الموقع" list="duPlL"><label class="small" style="white-space:nowrap">العدد <input class="in" type="number" min="1" max="8" data-pl="${i}|${j}|need" value="${+pl.need || 1}" style="width:60px"></label><button class="btn ghost sm" data-prm="${i}|${j}" aria-label="حذف الموقع">×</button></div>`).join('')}
            ${ndB(sec, sl, i)}<button class="btn ghost sm" data-pa="${i}" style="margin-top:6px">${I.plus || '+'} موقع</button></div></div>`; }).join('')}</div>
        <div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap"><button class="btn ghost" id="duAdd">${I.plus || '+'} فترة</button><button class="btn ok" id="duSv">حفظ</button><button class="btn ghost" id="duCp">نسخ الإعدادات والتوزيع من قسم آخر</button></div>
        <datalist id="duPlL">${placesAll(cfg).map(n => `<option value="${esc(n)}">`).join('')}</datalist>
        <p class="small muted" style="margin-top:8px">الإعدادات الذكية وتوفر المعلمين وقائمة الأماكن والتعليمات في تبويب «المعلمون والإعدادات الذكية».</p>`;
      const dd = $('#duDef', B); if (dd) dd.onclick = () => { cfg.slots = defaults(sec); draw(); };
      $$('[data-f]', B).forEach(c => c.onchange = () => { const [i, f] = c.dataset.f.split('|'); cfg.slots[+i][f] = f === 'reserve' ? Math.max(0, +c.value || 0) : c.value; if (f === 'kind') { const sl = cfg.slots[+i]; if (sl.kind === 'break') sl.ref = ((s.breaks || [])[0] || {}).id; if (sl.kind === 'period') sl.ref = 0; sl.cat = catDef(sl.kind); } draw(); });
      $$('[data-dy]', B).forEach(c => c.onchange = () => { const [i, d] = c.dataset.dy.split('|').map(Number); const sl = cfg.slots[i]; const cur = slotDays(sl, sec).filter(x => x !== d); if (c.checked) cur.push(d); sl.days = cur.length === daysOf(sec).length ? null : cur.sort(); });
      $$('[data-pl]', B).forEach(c => c.onchange = () => { const [i, j, f] = c.dataset.pl.split('|'); cfg.slots[+i].places[+j][f] = f === 'need' ? Math.max(1, +c.value || 1) : c.value; });
      $$('[data-nd]', B).forEach(c => c.onchange = () => { const [i, j, d] = c.dataset.nd.split('|').map(Number), pl = cfg.slots[i].places[j]; pl.nd = pl.nd || {}; if (c.value === '') delete pl.nd[d]; else pl.nd[d] = Math.max(0, +c.value || 0); });
      $$('[data-dt]', B).forEach(c => c.onchange = () => { cfg.slots[+c.dataset.dt].dated = c.checked; draw(); });
      $$('[data-pa]', B).forEach(b => b.onclick = () => { cfg.slots[+b.dataset.pa].places.push({ n: '', need: 1 }); draw(); });
      $$('[data-prm]', B).forEach(b => b.onclick = () => { const [i, j] = b.dataset.prm.split('|').map(Number); dropPlace(cfg, cfg.slots[i], j); if (!cfg.slots[i].places.length) cfg.slots[i].places.push({ n: '', need: 1 }); draw(); });
      $$('[data-rm]', B).forEach(b => b.onclick = async () => { if (!(await A.confirmBox('حذف هذه الفترة وتكليفاتها؟', 'حذف', true))) return; const sl = cfg.slots.splice(+b.dataset.rm, 1)[0]; Object.keys(cfg.roster).forEach(k => k.startsWith(sl.id + '|') && delete cfg.roster[k]); draw(); });
      $('#duAdd', B).onclick = () => { cfg.slots.push({ id: uid(), name: 'فترة إشراف', kind: 'custom', cat: 'sup', reserve: 0, from: '07:00', to: '07:20', places: [{ n: '', need: 1 }] }); draw(); };
      $('#duSv', B).onclick = e => A.run(e.currentTarget, async () => { if (cfg.slots.some(sl => !sl.name.trim())) throw new Error('اكتب اسم كل فترة'); await saveCfg(sec, cfg); A.toast(cfg.appr.on ? 'حُفظت الفترات كمسودة — وزّع ثم اعتمد من «الإشراف الأسبوعي»' : 'حُفظت الفترات — انتقل إلى «الجدول الأسبوعي» للتوزيع', 'ok'); draw(); });
      $('#duCp', B).onclick = () => copyDialog(sec, cfg, () => V.duty(root));
      apprBar(B, sec, cfg, draw);
    };
    draw();
  }

  // ---------- المعلمون والإعدادات الذكية ----------
  function tSmart(B, sec, C, root) {
    const cfg = cfgOf(sec), days = daysOf(sec), sm = cfg.smart, own = selfNever(sec, cfg), assign0 = stable(cfg.pool.assign);
    const OKs = () => own ? [sec] : okSecs(cfg), others = () => okSecs(cfg).filter(s => s.id !== sec.id);
    const secsOf = t => OKs().filter(s => C.inSec ? (Array.isArray(cfg.pool.assign[t]) ? cfg.pool.assign[t].includes(s.id) : C.inSec(t, s.id)) : s.id === sec.id).map(s => s.id);
    const titles = [...new Set((C.all || C.T).map(t => ((stf(t) || {}).title || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar'));
    const inRule = r => (C.all || C.T).filter(t => { const n = C.load[t] || 0, lo = +r.from || 0, hi = r.to === '' || r.to == null ? 999 : +r.to; return n >= lo && n <= hi; }).length;
    const tag = t => { const r = ruleOf(cfg, C, t), o = []; if (titleOut(cfg, t)) o.push('مستثنى بالوظيفة'); if (r.excl) o.push('مستثنى بقاعدة'); if (r.cap) o.push('حد ' + AR(r.cap) + '/أسبوع'); if (r.perDay) o.push('حد ' + AR(r.perDay) + '/يوم'); if (r.cats) o.push(CATS[r.cats[0]] + ' فقط'); if (r.prio === 2) o.push('أولوية أعلى'); if (r.prio === 0) o.push('أولوية أقل'); if ((C.extCnt || {})[t]) o.push('له ' + AR(C.extCnt[t]) + ' في قسم آخر'); return o.length ? `<div class="small" style="color:#7A5200">${o.map(esc).join(' · ')}</div>` : ''; };
    const poolH = () => `<details class="dz-det" open><summary><b>نطاق المعلمين والأقسام</b> <span class="small muted">— من يدخل توزيع ${esc(sec.name)}: ${AR(C.T.length)} معلم</span></summary>
        ${own ? `<p class="small" style="margin:8px 0">هذا القسم مستقل: التوزيع على معلمي هذا القسم فقط، ولا يدخل معلموه في توزيع الأقسام الأخرى.</p>` : `
        <div class="du-sm" style="margin-top:8px"><label class="du-op chk"><input type="radio" name="duPM" value="sec" ${cfg.pool.mode !== 'merge' ? 'checked' : ''}><span><b>معلمو هذا القسم فقط</b><br><span class="small muted">من أُسند لهذا القسم (أو له عضوية/حصص فيه).</span></span></label>
          <div class="du-op"><label class="chk"><input type="radio" name="duPM" value="merge" ${cfg.pool.mode === 'merge' ? 'checked' : ''}> <b>دمج معلمي أقسام أخرى</b></label><div class="small" style="margin-top:4px">${others().map(s => `<label class="chk" style="margin-inline-end:10px"><input type="checkbox" data-ps="${s.id}" ${cfg.pool.secs.includes(s.id) ? 'checked' : ''}> ${esc(s.name)}</label>`).join('') || '<span class="muted">لا توجد أقسام أخرى مسموحة</span>'}</div></div></div>
        <div class="du-sm">${[['noF', 'استبعاد المعلمات دائماً', 'لا تدخل أي معلمة في التوزيع حتى لو أُسندت خطأً.'], ['cross', 'منع التعارض مع الأقسام الأخرى', 'المعلم المكلَّف في قسم آخر في الوقت نفسه لا يُكلَّف هنا، ويُحترم الحد اليومي بين القسمين.'], ['fairX', 'العدالة بين الأقسام', 'تُحتسب تكليفات المعلم المعتمدة في القسم الآخر عند التوزيع العادل وعند الحد الأسبوعي.']].map(([k, n, d]) => `<label class="du-op chk"><input type="checkbox" data-po="${k}" ${cfg.pool[k] ? 'checked' : ''}><span><b>${n}</b><br><span class="small muted">${d}</span></span></label>`).join('')}</div>
        <div class="small" style="margin-top:8px"><b>أقسام لا يدخل معلموها أي توزيع:</b> ${allSecs().filter(s => s.id !== sec.id).map(s => `<label class="chk" style="margin-inline-end:10px"><input type="checkbox" data-nv="${s.id}" ${neverOf(cfg).includes(s.id) ? 'checked' : ''}> ${esc(s.name)}</label>`).join('') || '—'} <span class="muted">(قسم البنات مستبعد افتراضياً)</span></div>`}
        <b class="small" style="display:block;margin-top:10px">إسناد المعلمين للأقسام</b><span class="small muted">حدّد قسم كل معلم أو اجعله في القسمين؛ الإسناد مشترك بين الأقسام ويُحفظ فيها كلها.</span>
        <div class="scroll" style="max-height:340px;margin-top:6px"><table class="tbl"><thead><tr><th>المعلم</th><th>النصاب</th>${OKs().map(s => `<th>${esc(s.short_name || s.name)}</th>`).join('')}<th>في هذا التوزيع</th></tr></thead><tbody>${(C.all || C.T).filter(t => !G[t]).map(t => { const ss = secsOf(t), inP = poolSecs(sec, cfg).some(id => ss.includes(id)); return `<tr class="${inP ? '' : 'faint'}"><td style="text-align:start"><b>${esc(pn(t))}</b>${(stf(t) || {}).title ? `<div class="small muted">${esc(stf(t).title)}</div>` : ''}</td><td>${AR(C.load[t] || 0)}</td>${OKs().map(s => `<td><input type="checkbox" data-as="${t}|${s.id}" ${ss.includes(s.id) ? 'checked' : ''} aria-label="${esc(pn(t) + ' — ' + s.name)}"></td>`).join('')}<td>${inP ? '✓' : '—'}</td></tr>`; }).join('') || `<tr><td colspan="${OKs().length + 3}" class="muted small">لا يوجد معلمون</td></tr>`}</tbody></table></div>
        <div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap">${OKs().length > 1 ? `<button class="btn ghost sm" id="duAsB">جعل الجميع في كل الأقسام</button><button class="btn ghost sm" id="duAsR">العودة للإسناد التلقائي (العضوية والجدول)</button>` : ''}</div></details>`;
    const rulesH = () => `<details class="dz-det" open style="margin-top:10px"><summary><b>الاستثناءات الذكية</b> <span class="small muted">— حسب النصاب والوظيفة، تُطبَّق في كل توزيع وفي القوائم اليدوية</span></summary>
        <div style="margin-top:8px">${cfg.rules.map((r, i) => `<div class="row du-rl" style="gap:6px;margin-top:4px;flex-wrap:wrap;align-items:center"><label class="chk"><input type="checkbox" data-rl="${i}|on" ${r.off ? '' : 'checked'} aria-label="تفعيل القاعدة"></label><span class="small">إذا كان النصاب من</span><input class="in" type="number" min="0" max="40" data-rl="${i}|from" value="${esc(r.from ?? 0)}" style="width:64px" aria-label="من"><span class="small">إلى</span><input class="in" type="number" min="0" max="40" data-rl="${i}|to" value="${esc(r.to ?? '')}" placeholder="∞" style="width:64px" aria-label="إلى"><span class="small">حصة ←</span><select class="in" data-rl="${i}|act" style="width:auto" aria-label="الإجراء">${RACT.map(([k, n]) => `<option value="${k}" ${r.act === k ? 'selected' : ''}>${n}</option>`).join('')}</select>${r.act === 'cap' || r.act === 'perDay' ? `<input class="in" type="number" min="0" max="20" data-rl="${i}|val" value="${esc(r.val ?? 1)}" style="width:60px" aria-label="العدد">` : ''}<span class="pill st-empty">يشمل ${AR(inRule(r))}</span><button class="btn ghost sm" data-rx="${i}" aria-label="حذف القاعدة">×</button></div>`).join('') || '<p class="small muted" style="margin:0">لا قواعد بعد — أضف قاعدة أو اختر جاهزة.</p>'}
          <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><button class="btn ghost sm" id="duRA">${I.plus || '+'} قاعدة</button><span class="small muted">جاهزة:</span><button class="btn ghost sm" data-rp="22||excl">نصاب ٢٢ فأكثر: استثناء</button><button class="btn ghost sm" data-rp="18|21|cap|1">١٨–٢١: تكليف واحد أسبوعياً</button><button class="btn ghost sm" data-rp="0|12|prio2">١٢ فأقل: أولوية أعلى</button></div>
          ${titles.length ? `<div class="small" style="margin-top:10px"><b>استثناء حسب الوظيفة/المسمى:</b> ${titles.map(x => `<label class="chk" style="margin-inline-end:10px"><input type="checkbox" data-tt="${esc(x)}" ${cfg.exTitles.includes(x) ? 'checked' : ''}> ${esc(x)}</label>`).join('')}</div>` : ''}
          <p class="small muted" style="margin:6px 0 0">الترتيب: الاستثناء الفردي في الجدول أدناه ← الوظيفة ← القواعد. الحد الأقل هو المطبَّق، والأولوية الفردية تتقدم على القاعدة.</p></div></details>`;
    const draw = () => {
      B.innerHTML = `${poolH()}${rulesH()}<details class="dz-det" style="margin-top:10px" open><summary><b>الإعدادات الذكية للتوزيع</b></summary>
          <div class="grid g3" style="margin-top:8px"><div class="field"><label for="duPD">أقصى تكليف للشخص في اليوم</label><input class="in" type="number" min="1" max="5" id="duPD" value="${+cfg.perDay || 1}"></div>
            <div class="field"><label for="duMW">أقصى تكليف في الأسبوع (٠ = بلا حد)</label><input class="in" type="number" min="0" max="30" id="duMW" value="${+cfg.maxWeek || 0}"></div>
            <div class="field"><label for="duHv">اليوم المزدحم = حصص المعلم في اليوم ≥</label><input class="in" type="number" min="3" max="9" id="duHv" value="${+sm.heavy || 6}"></div></div>
          <div class="du-sm">${[['byLoad', 'العدالة حسب النصاب', 'الأقل نصاباً يأخذ تكليفات أكثر.'], ['prefFree', 'الاختيار من جدول المعلم', 'لإشراف الفسحة: يُفضَّل من لا حصة له قبل الفسحة أو بعدها مباشرة. للمناوبة الصباحية: من لا حصة له أولاً.'], ['avoidHeavy', 'تجنّب الأيام المزدحمة', 'لا يُكلَّف المعلم في يوم كثرت فيه حصصه إلا عند الحاجة.'], ['spread', 'التوزيع على الأيام والمواقع', 'لا يتكرر الشخص في الفترة نفسها كل يوم، ويتوزع على أيام مختلفة.'], ['reserveFree', 'احتياط تلقائي', 'لكل فترة احتياط من غير المكلَّفين في الوقت نفسه، يظهر أولاً عند الغياب.']].map(([k, n, d]) => `<label class="chk du-op"><input type="checkbox" data-sm="${k}" ${sm[k] ? 'checked' : ''}><span><b>${n}</b><br><span class="small muted">${d}</span></span></label>`).join('')}</div></details>

        <details class="dz-det" open style="margin-top:10px"><summary><b>المعلمون: التوفر والتصنيف</b> <span class="small muted">— ${AR(C.T.filter(t => !cfg.excl.includes(t)).length)} مشارك من ${AR(C.T.length)}</span></summary>
          <div class="row" style="gap:6px;margin:8px 0;flex-wrap:wrap"><button class="btn ghost sm" id="duPA">تفعيل الكل</button><button class="btn ghost sm" id="duPN">استثناء من نصابه ≥ <input class="in" type="number" id="duPNv" value="22" min="1" max="40" style="width:56px;display:inline-block"></button></div>
          <div class="scroll"><table class="tbl du-pp"><thead><tr><th>مشارك</th><th>المعلم</th><th>النصاب</th>${days.map(d => `<th>${DAYS[d]}</th>`).join('')}<th>إشراف</th><th>مناوبة</th><th>حد أسبوعي</th><th>الأولوية</th></tr></thead><tbody>${C.T.map(t => { const p = pOf(cfg, t), off = cfg.excl.includes(t); return `<tr class="${off ? 'faint' : ''}"><td><input type="checkbox" data-in="${t}" ${off ? '' : 'checked'} aria-label="مشارك"></td><td style="text-align:start"><b>${esc(pn(t))}</b>${tag(t)}</td><td>${AR(C.load[t] || 0)}</td>${days.map(d => { const n = C.dayLoad[t + '|' + d] || 0; return `<td><label class="du-dy ${n >= sm.heavy ? 'hv' : ''}" title="${AR(n)} حصة"><input type="checkbox" data-pd="${t}|${d}" ${!p.days || p.days.includes(d) ? 'checked' : ''}> <span class="small">${AR(n)}</span></label></td>`; }).join('')}
            <td><input type="checkbox" data-pc="${t}|sup" ${p.cats.includes('sup') ? 'checked' : ''} aria-label="إشراف"></td><td><input type="checkbox" data-pc="${t}|duty" ${p.cats.includes('duty') ? 'checked' : ''} aria-label="مناوبة"></td>
            <td><input class="in" type="number" min="0" max="20" data-pm="${t}" value="${+p.max || 0}" style="width:56px" aria-label="حد أسبوعي"></td><td><select class="in" data-pr="${t}" style="width:auto" aria-label="الأولوية"><option value="0" ${p.prio === 0 ? 'selected' : ''}>أقل</option><option value="1" ${p.prio === 1 ? 'selected' : ''}>عادية</option><option value="2" ${p.prio === 2 ? 'selected' : ''}>أعلى</option></select></td></tr>`; }).join('') || `<tr><td colspan="${days.length + 7}" class="muted small">لا يوجد منسوبون مرتبطون بالقسم</td></tr>`}</tbody></table></div>
          <p class="small muted">الرقم تحت كل يوم = عدد حصص المعلم فيه من الجدول المعتمد (الأحمر يوم مزدحم). ألغِ اليوم إن لم يكن المعلم متاحاً فيه. الحد الأسبوعي ٠ = يتبع الحد العام.</p></details>

        <details class="dz-det" style="margin-top:10px"><summary><b>الأماكن</b> <span class="small muted">— قائمة المدرسة تظهر عند كتابة موقع أي فترة</span></summary>
          <div style="margin-top:8px">${(cfg.places || []).map((x, i) => `<div class="row" style="gap:6px;margin-top:4px;flex-wrap:nowrap"><input class="in" data-plc="${i}|n" value="${esc(x.n || x)}" placeholder="اسم الموقع"><input class="in" data-plc="${i}|d" value="${esc(x.d || '')}" placeholder="وصف أو رمز على الكروكي (اختياري)"><button class="btn ghost sm" data-plx="${i}" aria-label="حذف">×</button></div>`).join('')}
          <button class="btn ghost sm" id="duPlA" style="margin-top:6px">${I.plus || '+'} موقع</button> <button class="btn ghost sm" id="duPlD" style="margin-top:6px">إضافة الأماكن الشائعة</button></div></details>

        <details class="dz-det" style="margin-top:10px"><summary><b>التعليمات</b> <span class="small muted">— تُطبع مع الجدول وتظهر للمناوب</span></summary>
          <div class="grid g2" style="margin-top:8px">${Object.entries(CATS).map(([k, n]) => `<div class="field"><label for="duN_${k}">تعليمات ${n}</label><textarea class="in" id="duN_${k}" rows="6" data-nt="${k}">${esc(cfg.notes[k] || '')}</textarea><button class="btn ghost sm" data-nr="${k}" type="button">استعادة النص الافتراضي</button></div>`).join('')}</div></details>

        <details class="dz-det" style="margin-top:10px"><summary><b>كروكي المدرسة</b> <span class="small muted">— صورة توضح مواقع الإشراف (اختياري)</span></summary>
          <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap;align-items:flex-start">${cfg.map && cfg.map.url ? `<img src="${esc(cfg.map.url)}" alt="${esc(cfg.map.name || 'كروكي المدرسة')}" style="max-width:260px;max-height:200px;border:1px solid #D5E1F0;border-radius:10px">` : '<span class="small muted">لم تُرفع صورة بعد.</span>'}
            <div class="field" style="margin:0;min-width:220px"><label for="duMN">مسمى الكروكي</label><input class="in" id="duMN" value="${esc((cfg.map || {}).name || 'كروكي مواقع الإشراف والمناوبة')}"><button class="btn sm" id="duMD" type="button" style="margin-top:6px">${cfg.map && cfg.map.shapes ? 'تعديل الرسم' : 'رسم الكروكي'}</button> <label class="btn ghost sm" style="margin-top:6px">رفع صورة<input type="file" id="duMF" accept="image/*" hidden></label>${cfg.map && cfg.map.url ? ' <button class="btn ghost sm" id="duMX">إزالة</button>' : ''}</div></div></details>

        <div class="row" style="gap:6px;margin-top:12px"><button class="btn ok" id="duSv2">حفظ الإعدادات</button><button class="btn ghost" id="duGo2">حفظ وإعادة التوزيع الذكي</button></div>`;
      const P = t => (cfg.people[t] = Object.assign(pOf(cfg, t), cfg.people[t] || {}));
      $$('[name=duPM]', B).forEach(c => c.onchange = () => { cfg.pool.mode = c.value; });
      $$('[data-ps]', B).forEach(c => c.onchange = () => { cfg.pool.secs = cfg.pool.secs.filter(x => x !== c.dataset.ps); if (c.checked) { cfg.pool.secs.push(c.dataset.ps); cfg.pool.mode = 'merge'; const r = $('[name=duPM][value=merge]', B); if (r) r.checked = true; } });
      $$('[data-po]', B).forEach(c => c.onchange = () => { cfg.pool[c.dataset.po] = c.checked; });
      $$('[data-nv]', B).forEach(c => c.onchange = () => { const l = neverOf(cfg).filter(x => x !== c.dataset.nv); if (c.checked) l.push(c.dataset.nv); cfg.pool.never = l; cfg.pool.secs = cfg.pool.secs.filter(x => !l.includes(x)); draw(); });
      $$('[data-as]', B).forEach(c => c.onchange = () => { const [t, sid] = c.dataset.as.split('|'); const l = secsOf(t).filter(x => x !== sid); if (c.checked) l.push(sid); cfg.pool.assign[t] = l; });
      const ab = $('#duAsB', B); if (ab) ab.onclick = () => { (C.all || C.T).filter(t => !G[t]).forEach(t => { cfg.pool.assign[t] = OKs().map(s => s.id); }); draw(); };
      const ar = $('#duAsR', B); if (ar) ar.onclick = () => { cfg.pool.assign = {}; draw(); };
      $$('[data-rl]', B).forEach(c => c.onchange = () => { const [i, f] = c.dataset.rl.split('|'), r = cfg.rules[+i]; if (f === 'on') r.off = !c.checked; else r[f] = f === 'act' ? c.value : c.value === '' ? '' : Math.max(0, +c.value || 0); draw(); });
      $$('[data-rx]', B).forEach(b => b.onclick = () => { cfg.rules.splice(+b.dataset.rx, 1); draw(); });
      $('#duRA', B).onclick = () => { cfg.rules.push({ id: uid(), from: 0, to: '', act: 'cap', val: 1 }); draw(); };
      $$('[data-rp]', B).forEach(b => b.onclick = () => { const [f, t, a, v] = b.dataset.rp.split('|'); cfg.rules.push({ id: uid(), from: +f, to: t === '' ? '' : +t, act: a, val: v ? +v : 1 }); draw(); });
      $$('[data-tt]', B).forEach(c => c.onchange = () => { cfg.exTitles = cfg.exTitles.filter(x => x !== c.dataset.tt); if (c.checked) cfg.exTitles.push(c.dataset.tt); });
      $$('[data-sm]', B).forEach(c => c.onchange = () => { sm[c.dataset.sm] = c.checked; });
      $$('[data-in]', B).forEach(c => c.onchange = () => { const t = c.dataset.in; cfg.excl = cfg.excl.filter(x => x !== t); if (!c.checked) cfg.excl.push(t); c.closest('tr').classList.toggle('faint', !c.checked); });
      $$('[data-pd]', B).forEach(c => c.onchange = () => { const [t, d] = c.dataset.pd.split('|'); const p = P(t); let l = p.days || days.slice(); l = l.filter(x => x !== +d); if (c.checked) l.push(+d); p.days = l.length === days.length ? null : l.sort(); });
      $$('[data-pc]', B).forEach(c => c.onchange = () => { const [t, k] = c.dataset.pc.split('|'); const p = P(t); p.cats = p.cats.filter(x => x !== k); if (c.checked) p.cats.push(k); });
      $$('[data-pm]', B).forEach(c => c.onchange = () => { P(c.dataset.pm).max = Math.max(0, +c.value || 0); });
      $$('[data-pr]', B).forEach(c => c.onchange = () => { P(c.dataset.pr).prio = +c.value; });
      $('#duPA', B).onclick = () => { cfg.excl = []; draw(); };
      $('#duPN', B).onclick = e => { if (e.target.id === 'duPNv') return; const n = +$('#duPNv', B).value || 22; C.T.forEach(t => { if ((C.load[t] || 0) >= n && !cfg.excl.includes(t)) cfg.excl.push(t); }); draw(); };
      $$('[data-plc]', B).forEach(c => c.onchange = () => { const [i, f] = c.dataset.plc.split('|'); const x = cfg.places[+i]; cfg.places[+i] = typeof x === 'string' ? { n: x } : x; cfg.places[+i][f] = c.value; });
      $$('[data-plx]', B).forEach(b => b.onclick = () => { cfg.places.splice(+b.dataset.plx, 1); draw(); });
      $('#duPlA', B).onclick = () => { cfg.places.push({ n: '', d: '' }); draw(); };
      $('#duPlD', B).onclick = () => { const have = new Set(cfg.places.map(x => x.n || x)); PL_DEF.forEach(n => { if (!have.has(n)) cfg.places.push({ n, d: '' }); }); draw(); };
      $$('[data-nt]', B).forEach(c => c.oninput = () => { cfg.notes[c.dataset.nt] = c.value; });
      $$('[data-nr]', B).forEach(b => b.onclick = () => { cfg.notes[b.dataset.nr] = NOTES_DEF[b.dataset.nr]; draw(); });
      $('#duMN', B).oninput = e => { cfg.map = Object.assign({}, cfg.map || {}, { name: e.target.value }); };
      $('#duMF', B).onchange = e => A.run(null, async () => { const f = e.target.files[0]; if (!f) return; if (f.size > 6e6) throw new Error('الصورة أكبر من ٦ ميجابايت'); const url = await api.uploadAsset(f); cfg.map = Object.assign({}, cfg.map || {}, { url, name: $('#duMN', B).value }); draw(); A.toast('رُفعت الصورة — اضغط «حفظ الإعدادات»', 'ok'); });
      const md = $('#duMD', B); if (md) md.onclick = () => A.sketchEditor && A.sketchEditor((cfg.map || {}).shapes, placesAll(cfg), async (file, shapes) => { const url = await api.uploadAsset(file); cfg.map = Object.assign({}, cfg.map || {}, { url, shapes, name: $('#duMN', B).value }); await saveCfg(sec, cfg); draw(); A.toast('حُفظ الكروكي', 'ok'); });
      const mx = $('#duMX', B); if (mx) mx.onclick = () => { cfg.map = Object.assign({}, cfg.map, { url: '' }); draw(); };
      // الإسناد للأقسام مشترك: يُحفظ في كل الأقسام المسموحة
      const saveAll = async () => { await saveCfg(sec, cfg); if (stable(cfg.pool.assign) === assign0) return; const fail = []; for (const s2 of okSecs(cfg).filter(s => s.id !== sec.id)) { try { const d2 = JSON.parse(JSON.stringify(s2.duty || {})); d2.pool = Object.assign({}, d2.pool || {}, { assign: cfg.pool.assign }); const r = await api.rpc('save_duty', { p_section: s2.id, p_duty: d2 }); s2.duty = r || d2; } catch (_) { fail.push(s2.name); } } CACHE = null; if (fail.length) A.toast('حُفظ هنا، وتعذّر تحديث الإسناد في: ' + fail.join('، '), 'err'); };
      const read = () => { cfg.perDay = Math.max(1, +$('#duPD', B).value || 1); cfg.maxWeek = Math.max(0, +$('#duMW', B).value || 0); sm.heavy = Math.max(3, +$('#duHv', B).value || 6); cfg.places = cfg.places.filter(x => (x.n || x || '').trim()); };
      $('#duSv2', B).onclick = e => A.run(e.currentTarget, async () => { read(); await saveAll(); A.toast('حُفظت الإعدادات', 'ok'); V.duty(root); });
      $('#duGo2', B).onclick = e => A.run(e.currentTarget, async () => { read(); if (!cfg.slots.length) throw new Error('أضف الفترات أولاً'); if (Object.keys(cfg.roster).length && !(await A.confirmBox('حفظ الإعدادات وإعادة توزيع الجدول بالكامل؟ التعديلات اليدوية تُستبدل.' + (cfg.appr.on ? ' (النتيجة مسودة حتى تعتمدها)' : ''), 'توزيع'))) return; await saveAll(); CACHE = null; C = withGuests(await load(sec), cfg); const r = generate(cfg, sec, C); cfg.roster = r.roster; cfg.gen = new Date().toISOString(); await saveCfg(sec, cfg); A.toast(r.miss.length ? `بقيت ${AR(r.miss.length)} خانة بلا مؤهل — وسّع التوفر أو الحدود` : 'وُزّع توزيعاً ذكياً عادلاً بلا تعارض', r.miss.length ? 'err' : 'ok'); A.LS.set('du_t', 'roster'); V.duty(root); });
    };
    draw();
  }

  // ---------- التصدير بهوية دينا ----------
  function exportDialog(sec, cfg, scope0) {
    const ex = cfg.exp, days = daysOf(sec);
    const m = A.modal(`<h3>تصدير جدول الإشراف والمناوبة بهوية دينا</h3>
      <div class="grid g2"><div class="field"><label for="exT">العنوان</label><input class="in" id="exT" value="${esc(ex.title)}"></div>
        <div class="field"><label for="exS">النطاق</label><select class="in" id="exS"><option value="all">كامل (الإشراف والمناوبة)</option><option value="sup">الإشراف فقط</option><option value="duty">المناوبة فقط</option><option value="sep">كامل — كل قسم في صفحة</option></select></div>
        <div class="field"><label for="exB">الترتيب</label><select class="in" id="exB"><option value="slot" ${ex.by === 'slot' ? 'selected' : ''}>الفترات صفوفاً والأيام أعمدة</option><option value="day" ${ex.by === 'day' ? 'selected' : ''}>صفحة لكل يوم</option><option value="person">تكليف لكل منسوب</option></select></div>
        <div class="field"><label for="exSub">سطر فرعي</label><input class="in" id="exSub" value="${esc(ex.sub || sec.name + ' — ' + (S.school.name || ''))}"></div></div>
      <div class="row" style="gap:12px;flex-wrap:wrap">${[['time', 'عمود التوقيت'], ['res', 'الاحتياط'], ['notes', 'التعليمات'], ['map', 'الكروكي'], ['sign', 'خانات التوقيع والاعتماد']].map(([k, n]) => `<label class="chk"><input type="checkbox" data-eo="${k}" ${ex[k] !== false ? 'checked' : ''}> ${n}</label>`).join('')}</div>
      <div class="field"><label for="exSg">أسماء التوقيع (سطر لكل اسم)</label><textarea class="in" id="exSg" rows="2">${esc(ex.signs || 'وكيل شؤون الطلاب\nقائد المدرسة')}</textarea></div>
      <div class="acts"><button class="btn ghost" id="exX">Excel</button><button class="btn ok" id="exP">${I.print || ''} طباعة / PDF</button></div>`, { cls: 'wide' });
    const q = s => m.el.querySelector(s); if (scope0) q('#exS').value = scope0; if (isDraft(cfg)) m.el.querySelector('h3').insertAdjacentHTML('afterend', '<div class="notice warn" style="display:block">هذا التصدير من <b>المسودة غير المعتمدة</b>.</div>');
    const read = () => { ex.title = q('#exT').value.trim() || 'جدول الإشراف والمناوبة'; ex.sub = q('#exSub').value; ex.by = q('#exB').value; ex.signs = q('#exSg').value; $$('[data-eo]', m.el).forEach(c => ex[c.dataset.eo] = c.checked); saveCfg(sec, cfg).catch(() => { }); return q('#exS').value; };
    const slotsOf = sc => cfg.slots.filter(sl => sc === 'all' || sc === 'sep' || sl.cat === sc);
    const names = l => (l || []).filter(Boolean).map(t => esc(pn(t))).join('<br>') || '—';
    const notesH = cats => ex.notes ? cats.map(k => (cfg.notes[k] || '').trim() ? `<div style="break-inside:avoid;margin-top:12px;border:1px solid #84B7E3;border-radius:12px;padding:8px 12px"><b style="color:#005499">تعليمات ${CATS[k]}</b><ol style="margin:4px 0 0;padding-inline-start:20px;font-size:12px">${cfg.notes[k].split(/\n+/).filter(x => x.trim()).map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>` : '').join('') : '';
    const mapH = () => ex.map && cfg.map && cfg.map.url ? `<div style="break-inside:avoid;margin-top:12px;text-align:center"><b style="color:#005499">${esc(cfg.map.name || 'كروكي المدرسة')}</b><br><img src="${esc(cfg.map.url)}" style="max-width:100%;max-height:150mm;margin-top:6px;border:1px solid #84B7E3;border-radius:10px"></div>` : '';
    const signH = () => ex.sign ? `<div style="display:flex;justify-content:space-around;margin-top:22px;font-size:12px">${(ex.signs || '').split(/\n+/).filter(Boolean).map(n => `<div style="text-align:center"><b>${esc(n)}</b><br><br>..............................</div>`).join('')}</div>` : '';
    const SCB = ['#3AB1DB', '#E0A526', '#2E8B57', '#8A5CC2'], SCF = ['#E3F2FA', '#FFF1D6', '#E8F5EC', '#F1E8F8'], sci = sl => Math.max(0, cfg.slots.filter(x => !x.dated).indexOf(sl)) % 4;
    const bySlot0 = sls => `<table><tr><th>الفترة</th><th>الموقع</th>${ex.time ? '<th>التوقيت</th>' : ''}${days.map(d => `<th>${DAYS[d]}</th>`).join('')}</tr>${sls.map(sl => sl.places.map((pl, pi) => `<tr><td style="background:${SCF[sci(sl)]};border-inline-start:4px solid ${SCB[sci(sl)]}"><b>${esc(sl.name)}</b></td><td style="background:${SCF[sci(sl)]}">${esc(pl.n || '')}</td>${ex.time ? `<td style="white-space:nowrap">${esc(rangeTxt(slotTime(sl, sec), sec))}${spHTML(sl, sec)}</td>` : ''}${days.map(d => `<td>${slotDays(sl, sec).includes(d) ? names(cfg.roster[key(sl, d, pi)]) : '—'}</td>`).join('')}</tr>`).join('') + (ex.res && sl.reserve ? `<tr><td><b>${esc(sl.name)}</b></td><td style="color:#B7791F">احتياط</td>${ex.time ? '<td></td>' : ''}${days.map(d => `<td style="color:#B7791F">${slotDays(sl, sec).includes(d) ? names(cfg.roster[rkey(sl, d)]) : '—'}</td>`).join('')}</tr>` : '')).join('')}</table>`;
    const bySlot = sls => { const w = sls.filter(sl => !sl.dated); return w.length ? bySlot0(w) : ''; };
    const byDay = sls => days.map((d, i) => `<div style="${i ? 'break-before:page;' : ''}"><h2 style="margin:0 0 6px;color:#005499">يوم ${DAYS[d]}</h2><table><tr><th>الفترة</th>${ex.time ? '<th>التوقيت</th>' : ''}<th>الموقع</th><th>المكلَّف</th>${ex.res ? '<th>الاحتياط</th>' : ''}<th>التوقيع</th></tr>${sls.filter(sl => !sl.dated && slotDays(sl, sec).includes(d)).map(sl => sl.places.map((pl, pi) => `<tr><td><b>${esc(sl.name)}</b></td>${ex.time ? `<td style="white-space:nowrap">${esc(rangeTxt(dayT(sl, sec, d), sec))}</td>` : ''}<td>${esc(pl.n || '')}</td><td>${names(cfg.roster[key(sl, d, pi)])}</td>${ex.res ? `<td>${pi === 0 ? names(cfg.roster[rkey(sl, d)]) : ''}</td>` : ''}<td style="width:80px"></td></tr>`).join('')).join('')}</table></div>`).join('');
    const byPerson = sls => { const per = {}; days.forEach(d => dayList(sec, isoForDow(d), cfg).filter(x => !x.sl.dated && sls.includes(x.sl)).forEach(x => (per[x.t] = per[x.t] || []).push({ d, ...x }))); return Object.keys(per).sort((a, b) => pn(a).localeCompare(pn(b), 'ar')).map(t => `<div style="break-inside:avoid;margin-bottom:14px"><h3 style="margin:0 0 4px">${esc(pn(t))} <small>(${AR(per[t].length)} تكليف)</small></h3><table><tr><th>اليوم</th><th>الفترة</th><th>الموقع</th>${ex.time ? '<th>التوقيت</th>' : ''}</tr>${per[t].map(x => `<tr><td>${DAYS[x.d]}</td><td>${esc(x.sl.name)}</td><td>${esc(x.pl.n || '')}</td>${ex.time ? `<td>${esc(rangeTxt(x.tm, sec))}</td>` : ''}</tr>`).join('')}</table><p style="font-size:12px;margin:4px 0 0">التوقيع بالعلم: ..............................</p></div>`).join(''); };
    const datedH = sls => cfg.drange ? sls.filter(sl => sl.dated).map(sl => datedTable(cfg, sec, sl, days, ex)).join('') : '';
    q('#exP').onclick = () => { const sc = read(); const parts = sc === 'sep' ? ['sup', 'duty'].filter(k => cfg.slots.some(sl => sl.cat === k)) : [sc]; const body = ex.by === 'day' ? byDay : ex.by === 'person' ? byPerson : bySlot;
      const html = parts.map((k, i) => { const sls = slotsOf(k), cats = k === 'all' ? Object.keys(CATS).filter(c => sls.some(sl => sl.cat === c)) : [k]; return `<div style="${i ? 'break-before:page;' : ''}">${parts.length > 1 ? `<h2 style="margin:0 0 6px;color:#005499">جدول ${CATS[k]}</h2>` : ''}${sls.some(sl => !sl.dated) ? body(sls) : ''}${datedH(sls)}${notesH(cats)}${signH()}</div>`; }).join('') + mapH();
      A.printDoc(sc === 'sup' ? ex.title.replace('الإشراف والمناوبة', 'الإشراف') : sc === 'duty' ? ex.title.replace('الإشراف والمناوبة', 'المناوبة') : ex.title, ex.sub, html, ex.by !== 'day' && ex.by !== 'person'); };
    q('#exX').onclick = () => { const sc = read(); const wb = XLSX.utils.book_new(); (sc === 'sep' ? ['sup', 'duty'] : [sc]).forEach(k => { const rows = []; slotsOf(k).filter(sl => !sl.dated).forEach(sl => { sl.places.forEach((pl, pi) => { const o = { 'الفترة': sl.name, 'التصنيف': CATS[sl.cat], 'الموقع': pl.n }; if (ex.time) o['التوقيت'] = [rangeTxt(slotTime(sl, sec), sec), spTxt(sl, sec)].filter(Boolean).join(' · '); days.forEach(d => o[DAYS[d]] = (cfg.roster[key(sl, d, pi)] || []).filter(Boolean).map(pn).join('، ')); rows.push(o); }); if (ex.res && sl.reserve) { const o = { 'الفترة': sl.name, 'التصنيف': CATS[sl.cat], 'الموقع': 'احتياط' }; if (ex.time) o['التوقيت'] = ''; days.forEach(d => o[DAYS[d]] = (cfg.roster[rkey(sl, d)] || []).filter(Boolean).map(pn).join('، ')); rows.push(o); } }); const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{}]); ws['!views'] = [{ RTL: true }]; if (rows.length) XLSX.utils.book_append_sheet(wb, ws, k === 'all' ? 'الإشراف والمناوبة' : CATS[k]); }); { const dr = []; cfg.slots.filter(sl => sl.dated && (sc === 'all' || sc === 'sep' || sl.cat === sc)).forEach(sl => datesOf(cfg).forEach(iso => { if (dowOf(iso) >= (sec.days || 5) || !inRange(cfg, iso)) return; if (cfg.off[iso]) { dr.push({ 'التاريخ': iso, 'اليوم': DAYS[dowOf(iso)], 'الفترة': sl.name, 'الموقع': '', 'المكلَّف': cfg.off[iso] }); return; } sl.places.forEach((pl, pi) => dr.push({ 'التاريخ': iso, 'اليوم': DAYS[dowOf(iso)], 'الفترة': sl.name, 'الموقع': pl.n, 'المكلَّف': (cfg.dated[iso + '|' + sl.id + '|' + pi] || []).filter(Boolean).map(pn).join('، ') })); })); if (dr.length) { const w2 = XLSX.utils.json_to_sheet(dr); w2['!views'] = [{ RTL: true }]; XLSX.utils.book_append_sheet(wb, w2, 'المناوبة بالتواريخ'); } } XLSX.writeFile(wb, `${ex.title} - ${sec.name}.xlsx`); };
  }

  // ---------- الجدول الأسبوعي ----------
  function tRoster(B, sec, C, root) {
    const cfg = cfgOf(sec); refreshT(C, cfg); if (!cfg.slots.length) { B.innerHTML = A.emptyBox('أضف الفترات أولاً', 'من تبويب «الفترات والأماكن».'); return; }
    const days = daysOf(sec), cnt = {}; Object.entries(cfg.roster).forEach(([k, l]) => { if (k.endsWith('|r')) return; (l || []).forEach(t => { if (t) cnt[t] = (cnt[t] || 0) + 1; }); });
    const clashes = new Set(); days.forEach(d => { const L = dayList(sec, isoForDow(d), cfg, true).filter(x => !x.sl.dated); L.forEach((a, i) => L.slice(i + 1).forEach(b => { if (a.t === b.t && overlap(a.tm, b.tm)) { clashes.add(key(a.sl, d, a.pi) + a.t); clashes.add(key(b.sl, d, b.pi) + b.t); } })); });
    const opts = (sel, sl, d) => `<option value="">—</option>` + (sel && !C.T.includes(sel) ? `<option value="${sel}" selected>${esc(pn(sel))} — (خارج القائمة)</option>` : '') + C.T.map(t => { const w = why(cfg, sec, C, t, sl, d); return `<option value="${t}" ${t === sel ? 'selected' : ''} ${w && t !== sel ? 'disabled' : ''}>${esc(pn(t))} (${AR(cnt[t] || 0)})${w ? ' — ' + w : ''}</option>`; }).join('');
    const cell = (kk, n, sl, d, cls) => { const len = Math.max(n, (cfg.roster[kk] || []).length); return Array.from({ length: len }, (_, k) => { const t = (cfg.roster[kk] || [])[k] || ''; return `<span class="du-sw"><select class="in du-s ${cls || ''} ${t && clashes.has(kk + t) ? 'bad' : ''}" data-k="${kk}|${k}" aria-label="${esc(sl.name + ' ' + DAYS[d])}">${opts(t, sl, d)}</select>${t || k >= n ? `<button type="button" class="du-x" data-rm="${kk}|${k}|${k >= n ? 1 : 0}" title="${k >= n ? 'حذف هذه الخانة الإضافية' : 'إزالة المعلم من هذا الموقع'}" aria-label="${k >= n ? 'حذف الخانة الإضافية' : 'إزالة ' + esc(pn(t))}">✕</button>` : ''}</span>`; }).join('') + `<button type="button" class="du-ad" data-ad="${kk}" title="إضافة معلم آخر في هذا الموقع" aria-label="إضافة معلم في ${esc(sl.name + ' ' + DAYS[d])}">＋</button>`; };
    const slI = sl => Math.max(0, cfg.slots.filter(x => !x.dated).indexOf(sl)) % 4;
    const cats = Object.keys(CATS).filter(k => cfg.slots.some(sl => sl.cat === k && !sl.dated));
    const unfilled = cfg.slots.filter(sl => !sl.dated).reduce((a, sl) => a + days.filter(d => slotDays(sl, sec).includes(d)).reduce((b, d) => b + sl.places.reduce((c, pl, pi) => c + Math.max(0, needOf(pl, d) - (cfg.roster[key(sl, d, pi)] || []).filter(Boolean).length), 0), 0), 0);
    const vals = C.T.filter(t => !cfg.excl.includes(t)).map(t => cnt[t] || 0);
    B.innerHTML = `<div class="row" style="gap:6px;margin-bottom:10px;flex-wrap:wrap"><button class="btn ok" id="duGen">${Object.keys(cfg.roster).length ? 'إعادة التوزيع الذكي' : 'توزيع ذكي تلقائي'}</button><button class="btn" id="duEx">${I.print || ''} تصدير بهوية دينا</button><button class="btn ghost" id="duSm">الإعدادات الذكية</button>${cfg.gen ? `<span class="small muted">آخر توزيع: ${esc(A.fmtDT ? A.fmtDT(cfg.gen) : cfg.gen)}</span>` : ''}</div>
      <div class="pal-k" style="margin-bottom:10px"><div class="k ${unfilled ? 'warn' : 'ok'}"><b>${AR(unfilled)}</b>خانة غير مسندة</div><div class="k ${clashes.size ? 'bad' : 'ok'}"><b>${AR(clashes.size / 2)}</b>تعارض</div><div class="k info"><b>${vals.length ? AR(Math.min(...vals)) + ' – ' + AR(Math.max(...vals)) : '—'}</b>أقل وأعلى تكليف للشخص</div><div class="k"><b>${AR(vals.length)}</b>مشارك</div></div>
      <div class="scroll"><table class="tbl du-g"><thead><tr><th>الفترة / الموقع</th><th>التوقيت</th>${days.map(d => `<th>${DAYS[d]}</th>`).join('')}</tr></thead><tbody>${cats.map(c => `<tr class="du-cat"><th colspan="${days.length + 2}">${CATS[c]}</th></tr>` + cfg.slots.filter(sl => sl.cat === c && !sl.dated).map(sl => sl.places.map((pl, pi) => `<tr class="du-c${slI(sl)}"><th style="text-align:start"><b>${esc(sl.name)}</b><div class="small">${esc(pl.n || '—')}</div></th><td class="small" style="white-space:nowrap">${range(slotTime(sl, sec), sec)}${spHTML(sl, sec)}</td>${days.map(d => !slotDays(sl, sec).includes(d) ? '<td class="faint">—</td>' : `<td>${cell(key(sl, d, pi), needOf(pl, d), sl, d)}</td>`).join('')}</tr>`).join('') + (sl.reserve ? `<tr class="du-res du-c${slI(sl)}"><th style="text-align:start"><b>${esc(sl.name)}</b><div class="small">احتياط</div></th><td></td>${days.map(d => !slotDays(sl, sec).includes(d) ? '<td class="faint">—</td>' : `<td>${cell(rkey(sl, d), sl.reserve, sl, d, 'res')}</td>`).join('')}</tr>` : '')).join('')).join('')}</tbody></table></div>
      <p class="small muted">الرقم بجانب الاسم = عدد تكليفاته في الأسبوع، والأسماء المعطّلة غير مؤهلة لتلك الخانة مع السبب. التعديل اليدوي يُحفظ فوراً.</p>`;
    apprBar(B, sec, cfg, () => tRoster(B, sec, C, root));
    { const iss = analyzeWeekly(cfg, sec, C, cnt), ib = document.createElement('div'); ib.innerHTML = renderIssues(iss, 'الأسبوعي (الفسحات)'); const sc = B.querySelector('.scroll'); if (sc) B.insertBefore(ib, sc); bindIssues(ib, iss, cfg, sec, () => tRoster(B, sec, C, root)); }
    $$('[data-rm]', B).forEach(b => b.onclick = () => A.run(null, async () => { const p = b.dataset.rm.split('|'), ex = p.pop() === '1', k = +p.pop(), kk = p.join('|'), a = cfg.roster[kk] || []; if (ex) a.splice(k, 1); else a[k] = null; cfg.roster[kk] = a; await saveCfg(sec, cfg); A.toast(ex ? 'حُذفت الخانة' : 'أُزيل المعلم من الموقع', 'ok'); tRoster(B, sec, C, root); }));
    $$('[data-ad]', B).forEach(b => b.onclick = () => A.run(null, async () => { const kk = b.dataset.ad; cfg.roster[kk] = cfg.roster[kk] || []; const need = (() => { const q = kk.split('|'), sl = cfg.slots.find(x => x.id === q[0]), pl = sl && sl.places[+q[2]]; return pl ? needOf(pl, +q[1]) : 1; })(); while (cfg.roster[kk].length < need) cfg.roster[kk].push(null); cfg.roster[kk].push(null); await saveCfg(sec, cfg); tRoster(B, sec, C, root); }));
    $$('[data-k]', B).forEach(sel => sel.onchange = () => A.run(null, async () => { const p = sel.dataset.k.split('|'), k = +p.pop(), kk = p.join('|'); cfg.roster[kk] = cfg.roster[kk] || []; cfg.roster[kk][k] = sel.value || null; await saveCfg(sec, cfg); tRoster(B, sec, C, root); A.toast('حُفظ', 'ok'); }));
    $('#duGen', B).onclick = e => A.run(e.currentTarget, async () => { if (Object.keys(cfg.roster).length && !(await A.confirmBox('إعادة توزيع جدول الإشراف والمناوبة بالكامل؟ التعديلات اليدوية الحالية تُستبدل.', 'توزيع'))) return; const r = generate(cfg, sec, C); cfg.roster = r.roster; cfg.gen = new Date().toISOString(); await saveCfg(sec, cfg); A.toast(r.miss.length ? `بقيت ${AR(r.miss.length)} خانة بلا مؤهل — وسّع التوفر أو زِد «أقصى تكليف في اليوم» من الإعدادات الذكية` : 'وُزّع توزيعاً ذكياً عادلاً بلا تعارض', r.miss.length ? 'err' : 'ok'); tRoster(B, sec, C, root); });
    $('#duEx', B).onclick = () => exportDialog(sec, cfg);
    $('#duSm', B).onclick = () => { A.LS.set('du_t', 'smart'); V.duty(root); };
  }
  // تاريخ يقع في هذا اليوم من الأسبوع الحالي (للأوقات)
  function isoForDow(d) { const t = A.parseDate(today()); t.setDate(t.getDate() + (d - t.getDay())); return A.isoDate(t); }

  // ---------- اليوم — المتابعة اللحظية ----------
  let liveT = null;
  // حالة التسجيل بوقته: «متأخر منذ…» حتى يُضغط «حضر الآن» ثم وقت الحضور وإجمالي التأخر
  const tm = iso => { try { return new Date(iso).toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Riyadh' }); } catch (_) { return ''; } };
  function lateInfo(r) {
    if (r.status === 'late' && r.marked_at && !r.arrived_at) { const m = Math.max(0, Math.floor((Date.now() - new Date(r.due_at || r.marked_at)) / 6e4)); return `<span class="pill st-returned du-wait">متأخر — لم يحضر بعد</span><span class="small">رُصد ${esc(tm(r.marked_at))} · <b style="color:var(--bad)">${AR(m)} د حتى الآن</b></span>`; }
    if (r.status === 'late' && r.arrived_at) return `<span class="pill st-returned">حضر متأخراً</span><span class="small">حضر ${esc(tm(r.arrived_at))}${r.marked_at ? ` · رُصد ${esc(tm(r.marked_at))}` : ''} · <b style="color:var(--bad)">إجمالي التأخر ${AR(r.late_min || 0)} د</b></span>`;
    return `<span class="pill ${LG[r.status][1]}">${LG[r.status][0]}${r.status === 'late' && r.late_min > 0 ? ' ' + AR(r.late_min) + ' د' : ''}</span><span class="faint small">${esc(tm(r.at))}</span>`;
  }
  async function tToday(B, sec, C, root) {
    let day = A.LS.get('du_day') || today(); if (day > today()) day = today();
    const draw = async () => {
      if (!document.body.contains(B)) { clearInterval(liveT); return; }
      const cfg = cfgLive(sec), L = dayList(sec, day, cfg);
      const logs = await api.list('duty_log', { section_id: sec.id, day }).catch(() => []);
      const lg = (x) => logs.find(r => r.slot === x.sl.id && r.place === String(x.pi) && r.staff_id === x.t);
      const live = L.filter(x => stOf(x.tm, day) === 'now'), started = L.filter(x => ['now', 'done'].includes(stOf(x.tm, day)));
      const notIn = started.filter(x => !lg(x)), abs = logs.filter(r => r.status === 'absent' || r.status === 'swap');
      const comp = started.length ? Math.round(100 * started.filter(x => { const r = lg(x); return r && (r.status === 'present' || r.status === 'late' || r.status === 'swap'); }).length / started.length) : null;
      const groups = []; L.forEach(x => { let g = groups.find(g => g.sl.id === x.sl.id); if (!g) groups.push(g = { sl: x.sl, tm: x.tm, items: [] }); g.items.push(x); });
      const dw = dowOf(day);
      const sub = (id, sl, x) => subSel(cfg, sec, C, day, id, x, logs); const sub0 = (id, sl) => { const rs = ((cfg.roster[rkey(sl, dw)] || []).filter(Boolean)); return `<select class="in" data-sub="${id}" style="width:auto" aria-label="البديل"><option value="">البديل…</option>${rs.length ? `<optgroup label="الاحتياط">${rs.map(t => `<option value="${t}">★ ${esc(pn(t))}</option>`).join('')}</optgroup>` : ''}<optgroup label="الجميع">${C.T.filter(t => !rs.includes(t)).map(t => `<option value="${t}">${esc(pn(t))}</option>`).join('')}</optgroup></select>`; };
      B.innerHTML = `<div class="row" style="gap:8px;margin-bottom:10px;flex-wrap:wrap"><input type="date" class="in" id="duD" value="${day}" max="${today()}" style="width:auto"><span class="small muted">${DAYS[dowOf(day)]}</span>${day === today() ? '<span class="rec-st ok" role="status">لحظي · يتحدّث كل دقيقة</span>' : ''}<button class="btn ghost sm" id="duPD2">${I.print || ''} طباعة اليوم</button></div>
        <div class="pal-k"><div class="k info"><b>${AR(live.length)}</b>مناوب في موقعه الآن (حسب الجدول)</div><div class="k ${comp != null && comp < 90 ? 'bad' : 'ok'}"><b>${comp == null ? '—' : AR(comp) + '٪'}</b>الالتزام في الفترات التي بدأت</div><div class="k warn"><b>${AR(notIn.length)}</b>لم يُسجَّل تواجده</div><div class="k bad"><b>${AR(abs.length)}</b>غياب / تبديل</div><div class="k"><b>${AR(L.length)}</b>تكليف اليوم</div></div>
        ${!L.length ? `<div style="margin-top:12px">${A.emptyBox('لا توجد تكليفات لهذا اليوم', cfg.slots.length ? 'وزّع الجدول من «الجدول الأسبوعي».' : 'ابدأ من «الفترات والأماكن».')}</div>` : ''}
        <div class="du-day">${groups.map(g => { const st = stOf(g.tm, day); return `<div class="sec-box du-c ${st === 'now' ? 'du-now' : ''}"><div class="row" style="justify-content:space-between;gap:6px"><span><b>${esc(g.sl.name)}</b> <span class="small muted">${CATS[g.sl.cat] || ''}</span>${(cfg.roster[rkey(g.sl, dowOf(day))] || []).filter(Boolean).length ? `<div class="small">الاحتياط: <b>${(cfg.roster[rkey(g.sl, dowOf(day))] || []).filter(Boolean).map(t => esc(pn(t))).join('، ')}</b></div>` : ''}</span><span class="row" style="gap:6px"><span class="pill st-submitted">${range(g.tm, sec)}</span>${ST[st] ? `<span class="pill ${ST[st][1] === 'ok' ? 'st-approved' : ST[st][1] === 'warn' ? 'st-returned' : 'st-empty'}">${ST[st][0]}</span>` : ''}</span></div>
          <div class="du-items">${g.items.map(x => { const r = lg(x), id = [x.sl.id, x.pi, x.t].join('|'); return `<div class="du-it"><div class="du-ih"><span class="small muted">${esc(x.pl.n || '—')}</span><b>${esc(pn(x.t))}</b>${r && r.status === 'swap' && r.sub_staff ? `<span class="small">← البديل: <b>${esc(pn(r.sub_staff))}</b></span>` : ''}
            ${r ? lateInfo(r) : st === 'now' || st === 'done' ? '<span class="pill st-returned">لم يُسجَّل</span>' : ''}</div>
            <div class="du-ia">${['present', 'late', 'absent'].map(k => `<button class="btn ${r && r.status === k ? '' : 'ghost'} sm" data-ck="${id}|${k}" aria-pressed="${r && r.status === k ? 'true' : 'false'}">${LG[k][0]}</button>`).join('')}${r && r.status === 'late' && r.marked_at && !r.arrived_at ? `<button class="btn ok sm du-arr" data-ck="${id}|arrived">✓ حضر الآن</button>` : ''}${sub(id, x.sl, x)}${r ? `<button class="btn ghost sm" data-ck="${id}|clear" aria-label="مسح التسجيل">↺</button>` : ''}${r && (r.status === 'late' || r.status === 'absent') && A.acctRaise ? `<button class="btn ghost sm du-raise" data-raise="${id}" title="رفع مساءلة أو مخالفة أو اقتراح للمدير الأكاديمي">⬆ رفع مساءلة</button>` : ''}</div>${r && r.status === 'absent' && !r.sub_staff ? suggestH(cfg, sec, C, day, id, x, logs) : ''}</div>`; }).join('')}</div></div>`; }).join('')}</div>`;
      $('#duD', B).onchange = e => { day = e.target.value || today(); A.LS.set('du_day', day); draw(); };
      const ck = (id, status, subId) => A.run(null, async () => { const [slot, pi, t] = id.split('|'); try { await api.rpc('duty_check', { p_section: sec.id, p_day: day, p_slot: slot, p_place: pi, p_staff: t, p_status: status, p_sub: subId || null, p_note: '' }); } catch (e) { throw new Error(ERR(e.message)); } draw(); });
      $$('[data-ck]', B).forEach(b => b.onclick = () => { const p = b.dataset.ck.split('|'); ck(p.slice(0, 3).join('|'), p[3], p[4]); });
      $$('[data-sub]', B).forEach(s => s.onchange = () => s.value && ck(s.dataset.sub, 'swap', s.value));
      $$('[data-raise]', B).forEach(b => b.onclick = () => { const [slot, pi, t] = b.dataset.raise.split('|'), x = L.find(q => q.sl.id === slot && String(q.pi) === pi && q.t === t), r = x && lg(x); if (!x || !r) return;
        const what = r.status === 'absent' ? 'الغياب عن' : 'التأخر عن', when = `${DAYS[dowOf(day)]} ${A.dmy(A.parseDate(day))}`;
        const item = `${what} ${x.sl.name}${x.pl.n ? ' (' + x.pl.n + ')' : ''} يوم ${when}${r.status === 'late' ? (r.arrived_at ? ` — حضر ${tm(r.arrived_at)} بتأخر ${r.late_min || 0} دقيقة` : ` — رُصد ${tm(r.marked_at || r.at)} ولم يحضر`) : ''}`;
        A.acctRaise({ staff_id: t, section_id: sec.id, incident_date: day, items: [item], source: { kind: 'duty', day, slot, place: pi, late_min: r.late_min || 0, status: r.status } }); });
      $('#duPD2', B).onclick = () => A.printDoc(`الإشراف والمناوبة — ${DAYS[dowOf(day)]} ${A.dmy(A.parseDate(day))}`, sec.name, `<table><tr><th>الفترة</th><th>الوقت</th><th>الموقع</th><th>المناوب</th><th>الحالة</th><th>التوقيع</th></tr>${L.map(x => { const r = lg(x); return `<tr><td>${esc(x.sl.name)}</td><td style="white-space:nowrap">${esc(rangeTxt(x.tm, sec))}</td><td>${esc(x.pl.n || '')}</td><td>${esc(pn(x.t))}${r && r.sub_staff ? ' ← ' + esc(pn(r.sub_staff)) : ''}</td><td>${r ? LG[r.status][0] : ''}</td><td style="width:90px"></td></tr>`; }).join('')}</table>`, false);
    };
    await draw(); clearInterval(liveT); liveT = setInterval(() => { if (!document.hidden && day === today()) draw().catch(() => { }); }, 60000);
  }

  // ---------- العدالة والالتزام ----------
  async function tStats(B, sec, C) {
    const cfg = cfgLive(sec), cnt = {}, mins = {};
    daysOf(sec).forEach(d => dayList(sec, isoForDow(d), cfg).forEach(x => { cnt[x.t] = (cnt[x.t] || 0) + 1; mins[x.t] = (mins[x.t] || 0) + (x.tm ? x.tm.to - x.tm.from : 0); }));
    let from = A.LS.get('du_sf') || A.isoDate(new Date(A.parseDate(today()).getTime() - 30 * 864e5)), to = today();
    const draw = async () => {
      const logs = (await api.list('duty_log', { section_id: sec.id }, { gte: { day: from } }).catch(() => [])).filter(r => r.day <= to);
      const by = {}; logs.forEach(r => { const o = by[r.staff_id] = by[r.staff_id] || { present: 0, late: 0, absent: 0, swap: 0, cover: 0 }; o[r.status]++; if (r.sub_staff) { const s2 = by[r.sub_staff] = by[r.sub_staff] || { present: 0, late: 0, absent: 0, swap: 0, cover: 0 }; s2.cover++; } });
      const T = C.T.filter(t => cnt[t] || by[t]).sort((a, b) => (cnt[b] || 0) - (cnt[a] || 0));
      const vals = C.T.filter(t => !cfg.excl.includes(t)).map(t => cnt[t] || 0), mx = Math.max(0, ...vals), mn = vals.length ? Math.min(...vals) : 0;
      B.innerHTML = `<div class="pal-k"><div class="k info"><b>${AR(Object.values(cnt).reduce((a, b) => a + b, 0))}</b>تكليف أسبوعي</div><div class="k ${mx - mn > 1 ? 'warn' : 'ok'}"><b>${AR(mn)} – ${AR(mx)}</b>أقل وأعلى تكليف للشخص</div><div class="k"><b>${AR(logs.length)}</b>تسجيل في الفترة</div><div class="k bad"><b>${AR(logs.filter(r => r.status === 'absent' || r.status === 'swap').length)}</b>غياب / تبديل</div></div>
        <div class="row" style="gap:8px;margin:10px 0;flex-wrap:wrap"><label class="small">من <input type="date" class="in" id="duF" value="${from}" style="width:auto"></label><label class="small">إلى <input type="date" class="in" id="duTo" value="${to}" style="width:auto"></label><button class="btn ghost sm" id="duSP">${I.print || ''} طباعة</button></div>
        <div class="scroll"><table class="tbl" id="duST"><thead><tr><th>المنسوب</th><th>النصاب</th><th>تكليفات الأسبوع</th><th>دقائق أسبوعياً</th><th>في موقعه</th><th>متأخر</th><th>غائب</th><th>أُبدل</th><th>غطّى عن زميل</th><th>الالتزام</th></tr></thead><tbody>${T.map(t => { const o = by[t] || { present: 0, late: 0, absent: 0, swap: 0, cover: 0 }, n = o.present + o.late + o.absent + o.swap, c = n ? Math.round(100 * (o.present + o.late * 0.5) / n) : null; return `<tr><td><b>${esc(pn(t))}</b></td><td>${AR(C.load[t] || 0)}</td><td>${AR(cnt[t] || 0)}</td><td>${AR(mins[t] || 0)}</td><td>${AR(o.present)}</td><td>${AR(o.late)}</td><td>${AR(o.absent)}</td><td>${AR(o.swap)}</td><td>${AR(o.cover)}</td><td>${c == null ? '—' : `<b style="color:${c < 80 ? 'var(--bad)' : 'var(--ok)'}">${AR(c)}٪</b>`}</td></tr>`; }).join('') || '<tr><td colspan="10" class="muted small">لا توجد بيانات</td></tr>'}</tbody></table></div>`;
      if (cfg.track.on && can()) { const du = (await api.list('duty_due', { section_id: sec.id }, { gte: { day: from } }).catch(() => [])).filter(r => r.day <= to), lg = new Set(logs.filter(r => r.status !== 'absent').map(r => [r.day, r.slot, r.place, r.staff_id].join('|'))), ms = du.filter(r => r.miss_at && !lg.has([r.day, r.slot, r.place, r.staff_id].join('|'))), lt = logs.filter(r => r.late_min > 0);
        const mk = (r, why) => `<tr><td>${esc(pn(r.staff_id))}</td><td>${AR(A.dmy(A.parseDate(r.day)))}</td><td>${esc(r.label || r.slot)}</td><td>${why}</td><td><button class="btn ghost sm" data-ac="${r.staff_id}|${r.day}|${esc(r.label || r.slot)}|${esc(why)}">إعداد مساءلة</button></td></tr>`;
        const bx = document.createElement('div'); bx.className = 'sec-box'; bx.style.marginTop = '12px'; bx.innerHTML = `<b>المتأخرون ومن لم يسجّل التزامه (${AR(lt.length + ms.length)})</b><div class="scroll"><table class="tbl"><thead><tr><th>المعلم</th><th>التاريخ</th><th>الفترة</th><th>الحالة</th><th></th></tr></thead><tbody>${lt.map(r => mk({ staff_id: r.staff_id, day: r.day, label: ((du.find(q => q.day === r.day && q.slot === r.slot && q.place === r.place && q.staff_id === r.staff_id) || {}).label) || r.slot, slot: r.slot }, 'تأخر ' + AR(r.late_min) + ' د')).join('')}${ms.map(r => mk(r, 'لم يسجّل التزامه')).join('') || (lt.length ? '' : '<tr><td colspan="5" class="muted small">لا يوجد</td></tr>')}</tbody></table></div>`; B.appendChild(bx);
        $$('[data-ac]', bx).forEach(b => b.onclick = () => { const [st, day, lb, why] = b.dataset.ac.split('|'), sp = A.personName(st); A.acctNew({ staff_id: st, incident_date: day, items: [`${why} عن ${lb} بتاريخ ${A.dmy(A.parseDate(day))}.`], source: { kind: 'duty', day, label: lb } }); }); }
      $('#duF', B).onchange = e => { from = e.target.value; A.LS.set('du_sf', from); draw(); }; $('#duTo', B).onchange = e => { to = e.target.value || today(); draw(); };
      $('#duSP', B).onclick = () => A.printDoc('تقرير العدالة والالتزام — الإشراف والمناوبة', `${sec.name} · ${A.dmy(A.parseDate(from))} – ${A.dmy(A.parseDate(to))}`, $('#duST', B).outerHTML, true);
    };
    draw();
  }

  // ======================================================================
  // ملحق (2026-11-30): جدول بالتواريخ (المناوبة المسائية)، الأسماء الخارجية والاستبدال،
  // التعارضات والاقتراحات، البديل المنظَّم عند الغياب، التحكم في الظهور، والطباعة الموحّدة
  // ======================================================================
  if (!document.getElementById('du2css')) { const st = document.createElement('style'); st.id = 'du2css'; st.textContent = `
.du-ap{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;border-radius:12px;padding:10px 12px;margin-bottom:10px;border:1px solid}.du-ap.dr{background:#FFF6E0;border-color:#E9C46A;color:#5C4300}.du-ap.ok{background:#EAF6EE;border-color:#A8D5B5;color:#1E5E39}
.du-sw{display:flex;align-items:center;gap:2px;margin-bottom:3px}.du-sw .du-s{flex:1;min-width:0}.du-x,.du-ad{border:1px solid #D3DCE8;background:#fff;color:#5A6B82;border-radius:7px;min-width:22px;min-height:22px;padding:0 4px;cursor:pointer;font-size:11px;line-height:1}.du-sw .du-s{padding-inline:6px;font-size:12px}.du-x:hover{background:#FDECEC;color:#B3261E;border-color:#F0B8B4}.du-ad{width:100%;margin-top:1px;color:#005499}.du-ad:hover{background:#EAF3FB}.du-g tr.du-c0>th:first-child{border-inline-start:5px solid #3AB1DB;background:#E3F2FA}.du-g tr.du-c1>th:first-child{border-inline-start:5px solid #E0A526;background:#FFF1D6}.du-g tr.du-c2>th:first-child{border-inline-start:5px solid #2E8B57;background:#E8F5EC}.du-g tr.du-c3>th:first-child{border-inline-start:5px solid #8A5CC2;background:#F1E8F8}.du-g tr.du-c0>td{background:#F5FBFE}.du-g tr.du-c1>td{background:#FFFAEE}.du-g tr.du-c2>td{background:#F3FAF5}.du-g tr.du-c3>td{background:#F8F3FC}.du-iss{margin:0 0 10px;border:1.5px solid #F3D9A4;background:#FFFBF0;border-radius:14px;padding:8px 12px}.du-iss.ok{border-color:#BFE3CC;background:#F4FBF6}
.du-iss ul{margin:6px 0 0;padding:0;list-style:none;display:grid;gap:6px}.du-iss li{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:13px;border-bottom:1px dashed #E8D9B5;padding-bottom:6px}
.du-iss li.bad b.t{color:#B03A2E}.du-iss li.warn b.t{color:#9A6A00}
.du-wk{border:1.5px solid #DCE7F3;border-radius:14px;margin-bottom:10px;background:#fff}.du-wk>summary{cursor:pointer;padding:10px 14px;font-weight:800;color:#082B5A}
.du-wk .scroll{padding:0 10px 10px}.du-offc{background:#FDECEA;color:#B03A2E;font-weight:700;text-align:center;font-size:12.5px}
.du-g td .du-s{min-width:128px}.du-ofin{min-width:110px}
.du-pill{display:inline-block;border-radius:20px;padding:2px 10px;font-size:12px;font-weight:700;background:#EEF1F5;color:#40526a}.du-pill.g{background:#E3F2FA;color:#005499}
`; document.head.appendChild(st); }

  const wkStart = iso => { const d = A.parseDate(iso); d.setDate(d.getDate() - d.getDay()); return A.isoDate(d); };
  const addD = (iso, n) => { const d = A.parseDate(iso); d.setDate(d.getDate() + n); return A.isoDate(d); };
  const datesOf = cfg => { const r = cfg.drange; if (!r || !r.from || !r.to) return []; const out = []; for (let d = wkStart(r.from); d <= r.to; d = addD(d, 1)) out.push(d); return out; };
  const dm = iso => { const p = String(iso).split('-'); return AR((+p[2]) + '/' + (+p[1])); };
  const inRange = (cfg, iso) => cfg.drange && iso >= cfg.drange.from && iso <= cfg.drange.to;
  const weeksOf = cfg => { const W = []; datesOf(cfg).forEach(iso => { const w = wkStart(iso); if ((cfg.skipW || []).includes(w)) return; let o = W[W.length - 1]; if (!o || o.w !== w) W.push(o = { w, days: {} }); o.days[dowOf(iso)] = iso; }); return W; };
  const guestIds = cfg => (cfg.guests || []).filter(g => g.active !== false).map(g => g.id);
  const refreshT = (C, cfg) => { C.T = [...new Set([...(C.T0 || C.T), ...guestIds(cfg)])].sort((a, b) => pn(a).localeCompare(pn(b), 'ar')); return C; };
  const withGuests = (C, cfg) => refreshT(Object.assign({}, C, { T0: C.T0 || C.T }), cfg);
  const usedIds = cfg => { const s = new Set(); Object.values(cfg.roster).forEach(l => (l || []).forEach(t => t && s.add(t))); Object.values(cfg.dated).forEach(l => (l || []).forEach(t => t && s.add(t))); (cfg.guests || []).forEach(g => s.add(g.id)); return [...s]; };
  const usage = (cfg, t) => { let w = 0, d = 0; Object.entries(cfg.roster).forEach(([k, l]) => { if (!k.endsWith('|r')) (l || []).forEach(x => x === t && w++); }); Object.values(cfg.dated).forEach(l => (l || []).forEach(x => x === t && d++)); return { w, d }; };
  const optsFor = (C, sel, test) => (sel && !C.T.includes(sel) ? `<option value="${sel}" selected>${esc(pn(sel))} — (خارج القائمة)</option>` : '') + C.T.map(t => { const w = test ? test(t) : ''; return `<option value="${t}" ${t === sel ? 'selected' : ''} ${w && t !== sel ? 'disabled' : ''}>${esc(pn(t))}${w ? ' — ' + w : ''}</option>`; }).join('');

  // ---------- التعارضات والاقتراحات ----------
  function analyzeWeekly(cfg, sec, C, cnt) {
    const out = [], days = daysOf(sec), pd = +cfg.perDay || 1;
    days.forEach(d => {
      const per = {}, unf = [], slots = cfg.slots.filter(sl => !sl.dated && slotDays(sl, sec).includes(d));
      slots.forEach(sl => { const tm = slotTime(sl, sec); sl.places.forEach((pl, pi) => { const kk = key(sl, d, pi), arr = cfg.roster[kk] || [];
        arr.forEach((t, k) => { if (t) (per[t] = per[t] || []).push({ sl, pl, pi, k, kk, tm }); });
        for (let k = 0; k < needOf(pl, d); k++) if (!arr[k]) unf.push({ sl, pl, kk, k });
      }); });
      unf.forEach(u => out.push({ lv: 'warn', text: `${DAYS[d]} · ${u.sl.name} · ${u.pl.n || 'موقع'}: خانة غير مسندة`, store: 'roster', kk: u.kk, k: u.k, sl: u.sl, d, sug: sugg(cfg, sec, C, u.sl, d, null, cnt, per) }));
      slots.forEach(sl => sl.places.forEach((pl, pi) => (cfg.roster[key(sl, d, pi)] || []).forEach((t, k) => { if (!t) return; const w = why(cfg, sec, C, t, sl, d); if (w) out.push({ lv: 'bad', text: `${DAYS[d]} · ${sl.name} · ${pl.n || 'موقع'}: ${pn(t)} — ${w}`, store: 'roster', kk: key(sl, d, pi), k, sl, d, sug: sugg(cfg, sec, C, sl, d, t, cnt, per) }); })));
      Object.entries(per).forEach(([t, L]) => { if (L.length <= pd) return; const clash = L.some((a, i) => L.slice(i + 1).some(b => overlap(a.tm, b.tm))), x = L[L.length - 1];
        out.push({ lv: clash ? 'bad' : 'warn', text: `${DAYS[d]}: ${pn(t)} مكلَّف بـ${AR(L.length)} تكليفات (${L.map(y => y.sl.name + ' — ' + (y.pl.n || '')).join(' + ')})${clash ? ' وبينها تداخل زمني' : ''}`, store: 'roster', kk: x.kk, k: x.k, sl: x.sl, d, sug: sugg(cfg, sec, C, x.sl, d, t, cnt, per) }); });
    });
    return out;
  }
  function analyzeDated(cfg, sec, C, cnt) {
    const out = [], pd = +cfg.perDay || 1;
    datesOf(cfg).forEach(iso => { const d = dowOf(iso); if (d >= (sec.days || 5) || !inRange(cfg, iso)) return;
      const sls = cfg.slots.filter(sl => sl.dated && slotDays(sl, sec).includes(d));
      if (cfg.off[iso]) { sls.forEach(sl => sl.places.forEach((pl, pi) => { if ((cfg.dated[iso + '|' + sl.id + '|' + pi] || []).filter(Boolean).length) out.push({ lv: 'warn', text: `${DAYS[d]} ${dm(iso)}: يوم «${cfg.off[iso]}» وفيه تكليف مسجّل (${pl.n || ''})` }); })); return; }
      const L = dayList(sec, iso, cfg).filter(x => x.sl.dated), per = {}; L.forEach(x => (per[x.t] = per[x.t] || []).push(x));
      sls.forEach(sl => sl.places.forEach((pl, pi) => { const kk = iso + '|' + sl.id + '|' + pi, arr = cfg.dated[kk] || [];
        for (let k = 0; k < needOf(pl, d); k++) if (!arr[k]) out.push({ lv: 'warn', text: `${DAYS[d]} ${dm(iso)} · ${pl.n || 'موقع'}: غير مسند`, store: 'dated', kk, k, sl, d, sug: sugg(cfg, sec, C, sl, d, null, cnt, per) });
        arr.forEach((t, k) => { if (!t) return; const w = why(cfg, sec, C, t, sl, d); if (w) out.push({ lv: 'bad', text: `${DAYS[d]} ${dm(iso)} · ${pl.n || 'موقع'}: ${pn(t)} — ${w}`, store: 'dated', kk, k, sl, d, sug: sugg(cfg, sec, C, sl, d, t, cnt, per) }); });
      }));
      Object.entries(per).forEach(([t, l]) => { if (l.length <= pd) return; const mine = l.filter(x => x.sl.dated), x = mine[mine.length - 1] || l[l.length - 1]; const clash = l.some((a, i) => l.slice(i + 1).some(b => overlap(a.tm, b.tm)));
        out.push({ lv: clash ? 'bad' : 'warn', text: `${DAYS[d]} ${dm(iso)}: ${pn(t)} له ${AR(l.length)} تكليفات (${l.map(y => y.sl.name + (y.pl.n ? ' — ' + y.pl.n : '')).join(' + ')})`, store: x.sl.dated ? 'dated' : null, kk: iso + '|' + x.sl.id + '|' + x.pi, k: (cfg.dated[iso + '|' + x.sl.id + '|' + x.pi] || []).indexOf(t), sl: x.sl, d, sug: x.sl.dated ? sugg(cfg, sec, C, x.sl, d, t, cnt, per) : [] }); });
    });
    return out;
  }
  // أفضل ٣ بدلاء: مؤهل، بلا تكليف آخر في اليوم، الأقل تكليفاً
  function sugg(cfg, sec, C, sl, d, cur, cnt, per) {
    const pd = +cfg.perDay || 1;
    return C.T.filter(t => t !== cur && !why(cfg, sec, C, t, sl, d) && ((per && per[t]) || []).length < pd).sort((a, b) => ((cnt || {})[a] || 0) - ((cnt || {})[b] || 0) || pn(a).localeCompare(pn(b), 'ar')).slice(0, 3);
  }
  function renderIssues(iss, label) {
    if (!iss.length) return `<div class="du-iss ok"><b>✓ لا تعارضات ولا خانات ناقصة في الجدول ${label}.</b></div>`;
    const nb = iss.filter(x => x.lv === 'bad').length;
    return `<details class="du-iss" ${nb ? 'open' : ''}><summary><b>${AR(nb)} تعارض · ${AR(iss.length - nb)} ملاحظة</b> <span class="small muted">— الجدول ${label}، مع اقتراحات للحل</span></summary><ul>${iss.map((x, i) => `<li class="${x.lv}"><b class="t">${x.lv === 'bad' ? 'تعارض' : 'تنبيه'}</b><span>${esc(x.text)}</span>${x.store && (x.sug || []).length ? `<span class="small muted">الاقتراح:</span>${x.sug.map(t => `<button class="btn ghost sm" data-fx="${i}|${t}">${esc(pn(t))}</button>`).join('')}` : ''}</li>`).join('')}</ul></details>`;
  }
  function bindIssues(el, iss, cfg, sec, after) {
    $$('[data-fx]', el).forEach(b => b.onclick = () => A.run(b, async () => { const [i, t] = [+b.dataset.fx.split('|')[0], b.dataset.fx.split('|')[1]], x = iss[i]; if (!x || !x.store) return; const m = cfg[x.store]; m[x.kk] = m[x.kk] || []; m[x.kk][x.k < 0 ? m[x.kk].length : x.k] = t; await saveCfg(sec, cfg); A.toast('طُبِّق الاقتراح', 'ok'); after(); }));
  }

  // ---------- المناوبة بالتواريخ ----------
  function tDated(B, sec, C, root) {
    const cfg = cfgOf(sec), sls = cfg.slots.filter(sl => sl.dated), days = daysOf(sec); refreshT(C, cfg);
    const redo = () => tDated(B, sec, C, root);
    if (!sls.length) {
      B.innerHTML = `<div class="card" style="text-align:center;padding:18px"><p>«المناوبة بالتواريخ» جدول دوري بأسماء لكل يوم من أيام الفصل (كالمناوبة المسائية). لم يُنشأ بعد.</p><button class="btn ok" id="dtMk">إنشاء «المناوبة المسائية»</button></div>`;
      $('#dtMk', B).onclick = e => A.run(e.currentTarget, async () => { cfg.slots.push({ id: uid(), name: 'المناوبة المسائية', kind: 'end', cat: 'duty', dated: true, reserve: 0, lead: 30, places: [{ n: 'بوابة القسم الابتدائي', need: 1 }, { n: 'بوابة القسم المتوسط والثانوي', need: 1 }] }); await saveCfg(sec, cfg); redo(); });
      return;
    }
    const cnt = {}; Object.values(cfg.dated).forEach(l => (l || []).forEach(t => t && (cnt[t] = (cnt[t] || 0) + 1)));
    const W = weeksOf(cfg), td = today(), curW = wkStart(td), iss = analyzeDated(cfg, sec, C, cnt);
    const cellH = (iso, sl, pl, pi, d) => Array.from({ length: needOf(pl, d) }, (_, k) => { const t = (cfg.dated[iso + '|' + sl.id + '|' + pi] || [])[k] || ''; const bad = t && why(cfg, sec, C, t, sl, d); return `<select class="in du-s ${bad ? 'bad' : ''}" data-dk="${iso}|${sl.id}|${pi}|${k}" aria-label="${esc(pl.n + ' ' + dm(iso))}"><option value="">—</option>${optsFor(C, t, x => why(cfg, sec, C, x, sl, d))}</select>`; }).join('');
    B.innerHTML = `<div class="row" style="gap:8px;margin-bottom:10px;flex-wrap:wrap;align-items:end">
        <label class="small">من <input type="date" class="in" id="dtF" value="${(cfg.drange || {}).from || ''}" style="width:auto"></label><label class="small">إلى <input type="date" class="in" id="dtT" value="${(cfg.drange || {}).to || ''}" style="width:auto"></label>
        <button class="btn ghost sm" id="dtR">تحديث النطاق</button><button class="btn ok" id="dtFill">تعبئة الخانات الفارغة دورياً</button><button class="btn" id="dtEx">${I.print || ''} طباعة / تصدير</button><button class="btn ghost" id="dtRep">استبدال اسم</button></div>
      <div id="dtIss">${renderIssues(iss, 'المسائي')}</div>
      ${!W.length ? A.emptyBox('حدّد نطاق التواريخ أولاً', 'مثال: من أول يوم دراسي إلى آخر يوم في الفصل، ثم «تحديث النطاق».') : W.map((o, wi) => `<details class="du-wk" ${o.w === curW || (!W.some(x => x.w === curW) && wi === 0) ? 'open' : ''}><summary>الأسبوع ${AR(wi + 1)} — ${dm(o.days[0] || o.w)} إلى ${dm(o.days[days[days.length - 1]] || addD(o.w, days.length - 1))}</summary><div class="scroll"><table class="tbl du-g"><thead><tr><th>الفترة / الموقع</th>${days.map(d => `<th>${DAYS[d]}<div class="small">${o.days[d] ? dm(o.days[d]) : ''}</div></th>`).join('')}</tr></thead><tbody>
        <tr><th style="text-align:start" class="small">إجازة / ملاحظة</th>${days.map(d => { const iso = o.days[d]; return iso && inRange(cfg, iso) ? `<td><input class="in du-ofin" data-off="${iso}" value="${esc(cfg.off[iso] || '')}" placeholder="مثال: اليوم الوطني"></td>` : '<td class="faint">—</td>'; }).join('')}</tr>
        ${sls.map(sl => sl.places.map((pl, pi) => `<tr><th style="text-align:start"><b>${esc(sl.name)}</b><div class="small">${esc(pl.n || '—')}</div></th>${days.map(d => { const iso = o.days[d]; if (!iso || !inRange(cfg, iso) || !slotDays(sl, sec).includes(d)) return '<td class="faint">—</td>'; return cfg.off[iso] ? `<td class="du-offc">${esc(cfg.off[iso])}</td>` : `<td>${cellH(iso, sl, pl, pi, d)}</td>`; }).join('')}</tr>`).join('')).join('')}
        </tbody></table></div></details>`).join('')}
      <p class="small muted">الرقم الإجمالي لتكليفات كل شخص في تبويب «الأسماء والاستبدال». أي تعديل يُحفظ فوراً ويظهر التعارض مباشرة أعلى الصفحة.</p>`;
    bindIssues($('#dtIss', B), iss, cfg, sec, redo); apprBar(B, sec, cfg, redo);
    $$('[data-dk]', B).forEach(s => s.onchange = () => A.run(null, async () => { const p = s.dataset.dk.split('|'), k = +p.pop(), kk = p.join('|'); cfg.dated[kk] = cfg.dated[kk] || []; cfg.dated[kk][k] = s.value || null; await saveCfg(sec, cfg); redo(); }));
    $$('[data-off]', B).forEach(i => i.onchange = () => A.run(null, async () => { const v = i.value.trim(); if (v) cfg.off[i.dataset.off] = v; else delete cfg.off[i.dataset.off]; await saveCfg(sec, cfg); redo(); }));
    $('#dtR', B).onclick = e => A.run(e.currentTarget, async () => { const f = $('#dtF', B).value, t = $('#dtT', B).value; if (!f || !t || t < f) throw new Error('حدّد تاريخ بداية ونهاية صحيحين'); cfg.drange = { from: f, to: t }; await saveCfg(sec, cfg); redo(); });
    $('#dtFill', B).onclick = e => A.run(e.currentTarget, async () => {
      const c0 = Object.assign({}, cnt), last = {}; let filled = 0, miss = 0;
      datesOf(cfg).forEach(iso => { const d = dowOf(iso); if (d >= (sec.days || 5) || !inRange(cfg, iso) || cfg.off[iso]) return;
        sls.forEach(sl => { if (!slotDays(sl, sec).includes(d)) return; sl.places.forEach((pl, pi) => { const kk = iso + '|' + sl.id + '|' + pi; cfg.dated[kk] = cfg.dated[kk] || [];
          for (let k = 0; k < needOf(pl, d); k++) { if (cfg.dated[kk][k]) continue; const per = {}; dayList(sec, iso, cfg).filter(x => x.sl.dated).forEach(x => (per[x.t] = per[x.t] || []).push(x));
            const c = C.T.filter(t => !why(cfg, sec, C, t, sl, d) && (per[t] || []).length < (+cfg.perDay || 1)).sort((a, b) => (c0[a] || 0) - (c0[b] || 0) || (last[a] || '').localeCompare(last[b] || '') || pn(a).localeCompare(pn(b), 'ar'));
            if (!c.length) { miss++; continue; } cfg.dated[kk][k] = c[0]; c0[c[0]] = (c0[c[0]] || 0) + 1; last[c[0]] = iso; filled++; } }); }); });
      await saveCfg(sec, cfg); A.toast(`عُبّئت ${AR(filled)} خانة${miss ? ' — وبقيت ' + AR(miss) + ' بلا مؤهل' : ''}`, miss ? 'err' : 'ok'); redo(); });
    $('#dtEx', B).onclick = () => exportDialog(sec, cfg);
    $('#dtRep', B).onclick = () => replaceDialog(sec, cfg, C, '', redo);
  }

  // ---------- الأسماء والاستبدال والأماكن ----------
  function replaceIds(cfg, from, to, scope, fromDate) {
    let n = 0; const rep = l => (l || []).map(t => { if (t === from) { n++; return to; } return t; });
    if (scope !== 'dated') Object.keys(cfg.roster).forEach(k => { cfg.roster[k] = rep(cfg.roster[k]); });
    if (scope !== 'weekly') Object.keys(cfg.dated).forEach(k => { if (fromDate && k.split('|')[0] < fromDate) return; cfg.dated[k] = rep(cfg.dated[k]); });
    if (cfg.people && cfg.people[from] && !cfg.people[to]) cfg.people[to] = cfg.people[from];
    return n;
  }
  function replaceDialog(sec, cfg, C, from, after) {
    const ids = usedIds(cfg).sort((a, b) => pn(a).localeCompare(pn(b), 'ar'));
    const m = A.modal(`<h3>استبدال اسم في الجدول</h3><p class="sub">يغيّر الاسم في كل التكليفات (الإشراف والمناوبة بالتواريخ). مفيد إذا غادر أحد المعلمين أو تغيّر المكلَّف.</p>
      <div class="grid g2"><div class="field"><label for="rpF">الاسم الحالي</label><select class="in" id="rpF"><option value="">— اختر —</option>${ids.map(t => `<option value="${t}" ${t === from ? 'selected' : ''}>${esc(pn(t))} (${AR(usage(cfg, t).w + usage(cfg, t).d)})</option>`).join('')}</select></div>
        <div class="field"><label for="rpT">يُستبدل بـ</label><select class="in" id="rpT"><option value="">— اختر —</option><option value="__new">+ اسم جديد (خارجي / القسم العالمي)…</option>${C.T.map(t => `<option value="${t}">${esc(pn(t))}</option>`).join('')}</select></div>
        <div class="field" id="rpNw" style="display:none"><label for="rpN">الاسم الجديد</label><input class="in" id="rpN" placeholder="الاسم كما يظهر في الجدول"></div>
        <div class="field"><label for="rpS">النطاق</label><select class="in" id="rpS"><option value="all">الإشراف والمناوبة معاً</option><option value="weekly">الإشراف الأسبوعي فقط</option><option value="dated">المناوبة بالتواريخ فقط</option></select></div>
        <div class="field"><label for="rpD">من تاريخ (للمناوبة بالتواريخ، اختياري)</label><input class="in" type="date" id="rpD"></div></div>
      <div class="acts"><button class="btn ok" id="rpGo">استبدال</button></div>`, { cls: 'wide' });
    const q = s => m.el.querySelector(s);
    q('#rpT').onchange = () => { q('#rpNw').style.display = q('#rpT').value === '__new' ? '' : 'none'; };
    q('#rpGo').onclick = e => A.run(e.currentTarget, async () => {
      const f = q('#rpF').value; let t = q('#rpT').value; if (!f || !t) throw new Error('اختر الاسم الحالي والبديل');
      if (t === '__new') { const nm = q('#rpN').value.trim(); if (!nm) throw new Error('اكتب الاسم الجديد'); const g = { id: (crypto.randomUUID ? crypto.randomUUID() : uid() + uid()), name: nm, dept: 'القسم العالمي', active: true }; cfg.guests.push(g); G[g.id] = g; refreshT(C, cfg); t = g.id; }
      if (t === f) throw new Error('الاسمان متطابقان');
      const n = replaceIds(cfg, f, t, q('#rpS').value, q('#rpD').value); await saveCfg(sec, cfg); m.close(); A.toast(`استُبدل في ${AR(n)} تكليف`, 'ok'); after();
    });
  }
  function tNames(B, sec, C, root) {
    const cfg = cfgOf(sec), redo = () => tNames(B, sec, C, root); refreshT(C, cfg);
    const ids = usedIds(cfg).sort((a, b) => pn(a).localeCompare(pn(b), 'ar'));
    const kind = t => G[t] ? `<span class="du-pill g">${esc(G[t].dept || 'خارجي')}</span>` : ((S.staff || []).find(x => x.id === t) || {}).active === false ? '<span class="du-pill">غير نشط في المنصة</span>' : '<span class="du-pill">معلم في المنصة</span>';
    const places = {}; cfg.slots.forEach(sl => sl.places.forEach(p => { if (p.n) places[p.n] = (places[p.n] || 0) + 1; }));
    B.innerHTML = `<div class="sec-box"><b>إضافة اسم غير موجود في المنصة</b> <span class="small muted">(مثل معلمي القسم العالمي) — يظهر في القوائم والجداول والطباعة ويمكن تعديله أو حذفه لاحقاً</span>
        <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><input class="in" id="nmN" placeholder="الاسم" style="flex:1 1 200px"><input class="in" id="nmD" value="القسم العالمي" placeholder="القسم / الجهة" style="flex:1 1 160px"><button class="btn ok" id="nmAdd">إضافة</button></div></div>
      <div class="sec-box" style="margin-top:10px"><b>الأسماء الواردة في الجداول</b> <span class="small muted">— الأرقام: تكليفات الإشراف الأسبوعية | تكليفات المناوبة بالتواريخ</span>
        <div class="scroll"><table class="tbl"><thead><tr><th>الاسم</th><th>النوع</th><th>إشراف</th><th>مناوبة</th><th></th></tr></thead><tbody>${ids.map(t => { const u = usage(cfg, t), g = G[t]; return `<tr><td>${g ? `<input class="in" data-gn="${t}" value="${esc(g.name)}" aria-label="الاسم">` : `<b>${esc(pn(t))}</b>`}</td><td>${kind(t)}${g ? `<input class="in" data-gd="${t}" value="${esc(g.dept || '')}" style="width:130px;margin-inline-start:6px" aria-label="القسم">` : ''}</td><td>${AR(u.w)}</td><td>${AR(u.d)}</td><td style="white-space:nowrap"><button class="btn ghost sm" data-rp="${t}">استبدال</button>${g ? ` <button class="btn bad sm" data-gx="${t}" aria-label="حذف الاسم">×</button>` : ''}</td></tr>`; }).join('') || '<tr><td colspan="5" class="faint">لا أسماء بعد</td></tr>'}</tbody></table></div></div>
      <div class="sec-box" style="margin-top:10px"><b>أسماء الأماكن</b> <span class="small muted">— تعديل الاسم يسري على كل الفترات والجداول المطبوعة</span>
        <div class="scroll"><table class="tbl"><thead><tr><th>المكان</th><th>الفترات</th><th></th></tr></thead><tbody>${Object.entries(places).map(([n, c]) => `<tr><td><input class="in" data-pn="${esc(n)}" value="${esc(n)}" aria-label="اسم المكان"></td><td>${AR(c)}</td><td><button class="btn bad sm" data-px="${esc(n)}" aria-label="حذف المكان">×</button></td></tr>`).join('')}</tbody></table></div>
        <p class="small muted">لإضافة مكان جديد أو تغيير عدد المشرفين: تبويب «الفترات والأماكن».</p></div>`;
    $('#nmAdd', B).onclick = e => A.run(e.currentTarget, async () => { const n = $('#nmN', B).value.trim(); if (!n) throw new Error('اكتب الاسم'); cfg.guests.push({ id: crypto.randomUUID ? crypto.randomUUID() : uid() + uid(), name: n, dept: $('#nmD', B).value.trim(), active: true }); await saveCfg(sec, cfg); A.toast('أُضيف الاسم', 'ok'); redo(); });
    $$('[data-gn]', B).forEach(i => i.onchange = () => A.run(null, async () => { const g = cfg.guests.find(x => x.id === i.dataset.gn); if (!i.value.trim()) throw new Error('الاسم فارغ'); g.name = i.value.trim(); await saveCfg(sec, cfg); A.toast('حُفظ', 'ok'); }));
    $$('[data-gd]', B).forEach(i => i.onchange = () => A.run(null, async () => { cfg.guests.find(x => x.id === i.dataset.gd).dept = i.value.trim(); await saveCfg(sec, cfg); A.toast('حُفظ', 'ok'); redo(); }));
    $$('[data-rp]', B).forEach(b => b.onclick = () => replaceDialog(sec, cfg, C, b.dataset.rp, redo));
    $$('[data-gx]', B).forEach(b => b.onclick = async () => { const t = b.dataset.gx, u = usage(cfg, t); if (!(await A.confirmBox(u.w + u.d ? `هذا الاسم مكلَّف بـ${AR(u.w + u.d)} تكليفاً؛ سيُترك مكانها فارغاً. حذفه؟` : 'حذف هذا الاسم؟', 'حذف', true))) return; Object.keys(cfg.roster).forEach(k => { cfg.roster[k] = (cfg.roster[k] || []).map(x => x === t ? null : x); }); Object.keys(cfg.dated).forEach(k => { cfg.dated[k] = (cfg.dated[k] || []).map(x => x === t ? null : x); }); cfg.guests = cfg.guests.filter(g => g.id !== t); delete G[t]; await saveCfg(sec, cfg); redo(); });
    $$('[data-pn]', B).forEach(i => i.onchange = () => A.run(null, async () => { const o = i.dataset.pn, n = i.value.trim(); if (!n) throw new Error('اسم المكان فارغ'); cfg.slots.forEach(sl => sl.places.forEach(p => { if (p.n === o) p.n = n; })); (cfg.places || []).forEach(p => { if (p && p.n === o) p.n = n; }); await saveCfg(sec, cfg); A.toast('غُيّر اسم المكان في كل الفترات', 'ok'); redo(); }));
    $$('[data-px]', B).forEach(b => b.onclick = async () => { const o = b.dataset.px; if (!(await A.confirmBox(`حذف المكان «${esc(o)}» من كل الفترات؟ تُحذف تكليفاته.`, 'حذف', true))) return; cfg.slots.forEach(sl => { for (let j = sl.places.length - 1; j >= 0; j--) if (sl.places[j].n === o) dropPlace(cfg, sl, j); if (!sl.places.length) sl.places.push({ n: '', need: 1 }); }); await saveCfg(sec, cfg); redo(); });
  }

  // حذف مكان مع إعادة فهرسة التكليفات حتى لا تنزاح الأسماء
  function dropPlace(cfg, sl, j) {
    const shift = (store, posOf) => { const out = {}; Object.keys(store).forEach(k => { const p = k.split('|'), pos = posOf(p), pi = pos == null ? NaN : +p[pos]; if (isNaN(pi)) { out[k] = store[k]; return; } if (pi === j) return; if (pi > j) p[pos] = pi - 1; out[p.join('|')] = store[k]; }); return out; };
    cfg.roster = shift(cfg.roster, p => p[0] === sl.id ? 2 : null); cfg.dated = shift(cfg.dated, p => p[1] === sl.id ? 2 : null); sl.places.splice(j, 1);
  }
  const ndB = (sec, sl, i) => sl.places.some(p => p.n) ? `<details style="margin-top:6px"><summary class="small">العدد حسب اليوم (اختياري — يتجاوز العدد العام لمكان معيّن في يوم معيّن)</summary>${sl.places.map((pl, j) => `<div class="row small" style="gap:6px;flex-wrap:wrap;margin-top:4px"><b style="min-width:120px">${esc(pl.n || '—')}</b>${daysOf(sec).map(d => `<label>${DAYS[d]} <input class="in" type="number" min="0" max="8" data-nd="${i}|${j}|${d}" value="${pl.nd && pl.nd[d] != null && pl.nd[d] !== '' ? pl.nd[d] : ''}" placeholder="${+pl.need || 1}" style="width:54px"></label>`).join('')}</div>`).join('')}</details>` : '';

  // ---------- طباعة المناوبة بالتواريخ ----------
  function datedTable(cfg, sec, sl, days, ex) {
    const W = weeksOf(cfg); if (!W.length) return '';
    const nm = l => (l || []).filter(Boolean).map(t => esc(pn(t))).join('، ') || '—', tm = ex.time ? [rangeTxt(slotTime(sl, sec), sec), spTxt(sl, sec)].filter(Boolean).join(' · ') : '';
    const rows = W.map((o, wi) => `<tr><td><b>${AR(wi + 1)}</b></td>${days.map(d => { const iso = o.days[d]; if (!iso || !inRange(cfg, iso) || !slotDays(sl, sec).includes(d)) return '<td>—</td>'; if (cfg.off[iso]) return `<td style="background:#FDECEA;color:#B03A2E;text-align:center"><small>${dm(iso)}</small><br><b>${esc(cfg.off[iso])}</b></td>`; return `<td style="break-inside:avoid"><small style="color:#005499;font-weight:700">${dm(iso)}</small>${sl.places.map((pl, pi) => `<div><b>${esc(pl.n || '')}:</b> ${nm(cfg.dated[iso + '|' + sl.id + '|' + pi])}</div>`).join('')}</td>`; }).join('')}</tr>`).join('');
    return `<div style="margin-top:10px"><h3 style="margin:0 0 6px;color:#005499">${esc(sl.name)}${tm ? ' — ' + esc(tm) : ''}</h3><table><tr><th>الأسبوع</th>${days.map(d => `<th>${DAYS[d]}</th>`).join('')}</tr>${rows}</table></div>`;
  }

  // ---------- البديل المنظَّم عند الغياب ----------
  function subPool(cfg, sec, C, iso, x, logs) {
    const d = dowOf(iso), L = dayList(sec, iso, cfg), cnt = {}; L.forEach(y => { cnt[y.t] = (cnt[y.t] || 0) + 1; });
    const busyT = new Set(L.filter(y => y.t !== x.t && overlap(y.tm, x.tm)).map(y => y.t)), absT = new Set((logs || []).filter(r => r.status === 'absent').map(r => r.staff_id)), res = (cfg.roster[rkey(x.sl, d)] || []).filter(Boolean);
    return C.T.filter(t => t !== x.t).map(t => { let w = why(cfg, sec, C, t, x.sl, d); if (!w && busyT.has(t)) w = 'لديه تكليف في الوقت نفسه'; if (!w && absT.has(t)) w = 'مسجَّل غائباً اليوم'; return { t, why: w, res: res.includes(t), n: cnt[t] || 0 }; })
      .sort((a, b) => (a.why ? 1 : 0) - (b.why ? 1 : 0) || (b.res ? 1 : 0) - (a.res ? 1 : 0) || a.n - b.n || pn(a.t).localeCompare(pn(b.t), 'ar'));
  }
  function subSel(cfg, sec, C, iso, id, x, logs) {
    const P = subPool(cfg, sec, C, iso, x, logs), ok = P.filter(p => !p.why), no = P.filter(p => p.why);
    return `<select class="in" data-sub="${id}" style="width:auto" aria-label="البديل"><option value="">البديل…</option>${ok.length ? `<optgroup label="متاحون (الاحتياط أولاً)">${ok.map(p => `<option value="${p.t}">${p.res ? '★ ' : ''}${esc(pn(p.t))}${p.n ? ' — لديه ' + AR(p.n) + ' اليوم' : ''}</option>`).join('')}</optgroup>` : ''}${no.length ? `<optgroup label="غير متاحين">${no.map(p => `<option value="${p.t}" disabled>${esc(pn(p.t))} — ${esc(p.why)}</option>`).join('')}</optgroup>` : ''}</select>`;
  }
  function suggestH(cfg, sec, C, iso, id, x, logs) {
    const top = subPool(cfg, sec, C, iso, x, logs).filter(p => !p.why).slice(0, 3);
    return top.length ? `<div class="du-ia small" style="margin-top:4px;flex-wrap:wrap"><span class="muted">بدلاء مقترحون (بضغطة):</span>${top.map(p => `<button class="btn sm" data-ck="${id}|swap|${p.t}">${p.res ? '★ ' : ''}${esc(pn(p.t))}</button>`).join('')}</div>` : '<div class="small muted" style="margin-top:4px">لا يوجد بديل متاح — راجع «الإشراف الأسبوعي».</div>';
  }
  const covBox = (el, cov, sec) => { if (!cov.length) return; const box = el.querySelector('.du-me'); if (!box) return; const cf = cfgLive(sec); box.insertAdjacentHTML('beforeend', cov.map(r => { const sl = cf.slots.find(s => s.id === r.slot), pl = sl && sl.places[+r.place]; return `<div class="small" style="margin-top:6px;border-top:1px dashed #D5E1F0;padding-top:6px">🔄 أنت <b>بديل</b> اليوم${sl ? ' في ' + esc(sl.name) + (pl && pl.n ? ' — ' + esc(pl.n) : '') : ''} عن <b>${esc(pn(r.staff_id))}</b></div>`; }).join('')); };

  // ---------- النشر على اللوحة اليومية ----------
  A.dutyAutoBoard = (sec, day, D) => {
    const cf = cfgLive(sec); if (!cf.show.board || D.dutyAuto === false) return false; D.duty = D.duty || []; if (D.duty.length && !D.dutyAuto) return false;
    const L = dayList(sec, day, cf), f = m => A.bell.fmt(m, A.bell.activeSched(A.bell.bellOf(sec), day));
    const nd = L.map(x => ({ place: `${x.sl.name}${x.pl.n ? ' — ' + x.pl.n : ''}${x.tm ? ` (${f(x.tm.from)} – ${f(x.tm.to)})` : ''}`, staff: x.t, name: pn(x.t) }));
    if (JSON.stringify(nd) === JSON.stringify(D.duty) && D.dutyAuto) return false; D.duty = nd; D.dutyAuto = true; return true;
  };
  async function publishBoard(sec, iso) {
    const row = (await api.list('daily_boards', { section_id: sec.id, day: iso }))[0], D = JSON.parse(JSON.stringify((row && row.data) || {}));
    if (!A.dutyAutoBoard(sec, iso, D)) return false;
    await api.ups('daily_boards', [{ school_id: S.school.id, section_id: sec.id, day: iso, data: D, updated_at: new Date().toISOString() }], 'section_id,day'); return true;
  }

  // ---------- التحكم والطباعة ----------
  function tCtrl(B, sec, C, root) {
    const cfg = cfgOf(sec), own = !!(S.me && S.me.is_owner), redo = () => tCtrl(B, sec, C, root);
    const tf = ((S.school.settings || {}).tfeat || {}).duty, tfTxt = tf === true ? 'ظاهر لجميع المعلمين' : tf === 'some' ? 'ظاهر لمعلمين محددين' : 'مخفي عن المعلمين';
    const sw = (k, t, d) => `<label class="du-op chk"><input type="checkbox" data-sh="${k}" ${cfg.show[k] ? 'checked' : ''}><span><b>${t}</b><br><span class="small muted">${d}</span></span></label>`;
    B.innerHTML = `<div class="sec-box"><b>التحكم في ظهور الإشراف والمناوبة</b>${own ? `
        <div class="du-sm" style="margin-top:8px">${sw('live', 'المتابعة اللحظية', 'يظهر صندوق «الإشراف والمناوبة الآن» في تبويب المتابعة اللحظية (للإدارة).')}${sw('board', 'اللوحة اليومية وشاشة المدرسة', 'تُنشر مناوبة اليوم تلقائياً في «بيانات اليوم» وعلى الشاشة (يمكن تعديلها يدوياً بعد النشر).')}</div>
        <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap;align-items:center"><span class="small">صفحة المعلم (تنبيه «عندك إشراف أو مناوبة اليوم» + البديل): <b>${tfTxt}</b></span>
          <select class="in" id="ctTf" style="width:auto" aria-label="ظهور صفحة المعلم"><option value="off" ${tf !== true ? 'selected' : ''}>مخفي</option><option value="all" ${tf === true ? 'selected' : ''}>ظاهر للجميع</option></select><span class="small muted">ولمعلمين محددين: «إدارة النظام ← تخصيص صفحة المعلم».</span></div>
        <div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap"><button class="btn ghost" id="ctPub">نشر مناوبة اليوم على الشاشة الآن</button></div>` : '<p class="small muted" style="margin:6px 0 0">التحكم في الظهور من حساب المالك.</p>'}</div>
${own ? `<div class="sec-box" style="margin-top:10px"><b>الاعتماد قبل الظهور (المسودة)</b><p class="small muted" style="margin:4px 0 8px">عند التفعيل يكون كل توزيع أو تعديل مسودة لا تظهر للمعلمين ولا على الشاشة ولا في المتابعة اللحظية حتى يُعتمد، وتبقى النسخة المعتمدة السابقة ظاهرة إلى ذلك الحين.</p>
        <label class="du-op chk"><input type="checkbox" id="apOn" ${cfg.appr.on ? 'checked' : ''}><span><b>تفعيل الاعتماد</b><br><span class="small muted">الحالة الآن: ${!cfg.appr.on ? 'كل تعديل يظهر فوراً' : isDraft(cfg) ? 'توجد مسودة بانتظار الاعتماد' : cfg.pub ? 'معتمد ومنشور' : 'لا يوجد توزيع معتمد'}.</span></span></label>
        <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap;align-items:center"><label class="small" for="apWho">صلاحية الاعتماد</label><select class="in" id="apWho" style="width:auto"><option value="owner" ${cfg.appr.who === 'owner' ? 'selected' : ''}>حسابي فقط</option><option value="managers" ${cfg.appr.who !== 'owner' ? 'selected' : ''}>كل من يدير الإشراف والمناوبة</option></select>${cfg.appr.on && isDraft(cfg) ? '<button class="btn ok sm" id="apGo">✓ اعتماد ونشر المسودة الآن</button>' : ''}</div></div>` : ''}
${own ? `<div class="sec-box" style="margin-top:10px"><b>تتبع التواجد والالتزام (وقت التسجيل والتأخر والإشعارات)</b><p class="small muted" style="margin:4px 0 8px">يسجّل المعلم تواجده من صفحته فيُحفظ الوقت بدقة وتُحسب دقائق التأخر عن موعد الإشراف أو المناوبة، ويصله إشعار، وتصل الإدارة إشعارات التأخر وعدم التسجيل، ثم يُعدّ المسؤول نموذج مساءلة.</p>
        <label class="du-op chk"><input type="checkbox" id="trOn" ${cfg.track.on ? 'checked' : ''}><span><b>تفعيل التتبع</b><br><span class="small muted">يشمل كل فترات الإشراف والمناوبة المعرّفة (أي فترة جديدة تُضاف تدخل تلقائياً).</span></span></label>
        <div class="row" style="gap:12px;flex-wrap:wrap;margin-top:8px"><label class="small">مهلة السماح (دقائق) <input type="number" class="in" id="trGr" min="0" max="60" value="${cfg.track.grace}" style="width:90px"></label><label class="small">تذكير قبل الموعد بـ (دقائق، 0 = بلا) <input type="number" class="in" id="trRm" min="0" max="60" value="${cfg.track.remind}" style="width:90px"></label></div>
        <div class="du-sm" style="margin-top:8px"><label class="du-op chk"><input type="checkbox" data-tk="notifyRemind" ${cfg.track.notifyRemind ? 'checked' : ''}><span><b>تذكير المعلم قبل الموعد</b></span></label><label class="du-op chk"><input type="checkbox" data-tk="notifyLate" ${cfg.track.notifyLate ? 'checked' : ''}><span><b>إشعار التأخر</b><br><span class="small muted">للمعلم وللإدارة عند التأخر أو تجاوز المهلة دون تسجيل.</span></span></label><label class="du-op chk"><input type="checkbox" data-tk="notifyMiss" ${cfg.track.notifyMiss ? 'checked' : ''}><span><b>إشعار عدم التسجيل</b><br><span class="small muted">عند انتهاء الوقت دون تسجيل التزامه.</span></span></label></div>
        <div class="field" style="margin-top:8px"><label>إشعارات الإدارة تصل أيضاً إلى (المالك يصله دائماً)</label><select class="in" id="trNt" multiple size="5">${C.T.concat((S.staff || []).filter(x => x.active !== false).map(x => x.id)).filter((v, i, a) => a.indexOf(v) === i && !G[v]).map(t => `<option value="${t}" ${cfg.track.notify.includes(t) ? 'selected' : ''}>${esc(pn(t))}</option>`).join('')}</select><span class="small muted">اضغط Ctrl أو اللمس المطوّل لاختيار أكثر من اسم.</span></div>
        <div class="row" style="gap:6px;margin-top:8px"><button class="btn" id="trSave">حفظ إعدادات التتبع</button><a class="btn ghost" href="#/accountability">نماذج المساءلة</a></div></div>` : ''}
      <div class="sec-box" style="margin-top:10px"><b>الطباعة والتصدير</b><p class="small muted" style="margin:4px 0 8px">تقرير واحد فيه الإشراف والمناوبة معاً، أو أحدهما، بهوية المدرسة وأسماء الأماكن كما عدّلتها.</p>
        <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn" data-ex="all">${I.print || ''} تقرير موحّد (الإشراف + المناوبة)</button><button class="btn ghost" data-ex="sup">${I.print || ''} الإشراف فقط</button><button class="btn ghost" data-ex="duty">${I.print || ''} المناوبة فقط</button></div></div>`;
    $$('[data-sh]', B).forEach(c => c.onchange = () => A.run(null, async () => { cfg.show[c.dataset.sh] = c.checked; await saveCfg(sec, cfg); A.toast(c.checked ? 'فُعّل الظهور' : 'أُخفي', 'ok'); }));
    const tfs = $('#ctTf', B); if (tfs) tfs.onchange = () => A.run(null, async () => { const old = S.school.settings || {}, settings = { ...old, tfeat: { ...(old.tfeat || {}), duty: tfs.value === 'all' ? true : false } }; const res = await api.updateSchool(S.school.id, { settings }); S.school.settings = (res && res.settings) || settings; A.toast(tfs.value === 'all' ? 'ظهرت لجميع المعلمين' : 'أُخفيت عن المعلمين', 'ok'); redo(); });
    const ts = $('#trSave', B); if (ts) ts.onclick = e => A.run(e.currentTarget, async () => { cfg.track = { on: $('#trOn', B).checked, grace: Math.max(0, +$('#trGr', B).value || 0), remind: Math.max(0, +$('#trRm', B).value || 0), notifyRemind: $('[data-tk=notifyRemind]', B).checked, notifyLate: $('[data-tk=notifyLate]', B).checked, notifyMiss: $('[data-tk=notifyMiss]', B).checked, notify: [...$('#trNt', B).selectedOptions].map(o => o.value) }; await saveCfg(sec, cfg); A.LS.set('dudue_' + sec.id + '_' + today(), ''); A.toast(cfg.track.on ? 'حُفظ وفُعّل التتبع' : 'حُفظ (التتبع مُعطّل)', 'ok'); redo(); });
    const pb = $('#ctPub', B); if (pb) pb.onclick = e => A.run(e.currentTarget, async () => { if (!cfg.show.board) throw new Error('فعّل «اللوحة اليومية وشاشة المدرسة» أولاً'); const r = await publishBoard(sec, today()); A.toast(r ? 'نُشرت مناوبة اليوم على الشاشة' : 'لا تغيير (أو أن اللوحة فيها قائمة يدوية)', 'ok'); });
    $$('[data-ex]', B).forEach(b => b.onclick = () => exportDialog(sec, cfg, b.dataset.ex));
    const ao = $('#apOn', B); if (ao) ao.onchange = () => A.run(null, async () => { cfg.appr.on = ao.checked; if (ao.checked && !cfg.pub && cfg.slots.length && await A.confirmBox('هل التوزيع الحالي معتمد ويبقى ظاهراً؟ (اختر «إلغاء» لجعله مسودة لا تظهر حتى تعتمدها)', 'نعم، يبقى ظاهراً')) cfg.pub = Object.assign(snap(cfg), { at: new Date().toISOString(), by: S.me.id }); await saveCfg(sec, cfg); A.toast(ao.checked ? 'فُعّل الاعتماد' : 'أُلغي الاعتماد — كل تعديل يظهر فوراً', 'ok'); redo(); });
    const aw = $('#apWho', B); if (aw) aw.onchange = () => A.run(null, async () => { cfg.appr.who = aw.value; await saveCfg(sec, cfg); A.toast('حُفظ', 'ok'); });
    const ag = $('#apGo', B); if (ag) ag.onclick = e => A.run(e.currentTarget, async () => { await approve(sec, cfg); A.toast('اعتُمد ونُشر', 'ok'); redo(); });
    apprBar(B, sec, cfg, redo);
  }


  // ---------- تتبع التواجد: وقت التسجيل والتأخر ----------
  const fmtAt = iso => { try { return new Date(iso).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Riyadh' }); } catch (_) { return ''; } };
  const hm = m => AR(String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'));
  A.dutySyncDue = async function (sec) {
    try {
      sec = sec || A.section(); if (!sec) return; const cfg = cfgLive(sec); if (!cfg.track.on) return; const day = today(), k = 'dudue_' + sec.id + '_' + day;
      const rows = dayList(sec, day, cfg).filter(x => x.t && x.tm).map(x => ({ slot: x.sl.id, place: String(x.pi), staff: x.t, label: x.sl.name + (x.pl && x.pl.n ? ' · ' + x.pl.n : ''), cat: x.sl.cat, from: x.tm.from, to: x.tm.to }));
      const sig = 'v' + rows.length + ':' + rows.map(r => r.slot + r.staff.slice(0, 4) + r.from + '-' + r.to).join(',');
      if (!rows.length || A.LS.get(k) === sig) return; await api.rpc('duty_due_sync', { p_section: sec.id, p_day: day, p_rows: rows }); A.LS.set(k, sig);
    } catch (_) { }
  };

  // ---------- مناوبتي (لوحة المعلم) ----------
  A.myDuty = async function (el) {
    if (!el || !S.me) return; if (A.section()) A.dutySyncDue(A.section()); if (!A.tfeat || !A.tfeat('duty')) { el.innerHTML = ''; return; } const sec = A.section(); if (!sec || !(sec.duty && (sec.duty.slots || []).length)) { el.innerHTML = ''; return; }
    const day = today(), L = dayList(sec, day).filter(x => x.t === S.me.id);
    const wk = daysOf(sec).flatMap(d => dayList(sec, isoForDow(d)).filter(x => x.t === S.me.id).map(x => ({ d, ...x })));
    const cov = await api.list('duty_log', { section_id: sec.id, day, sub_staff: S.me.id }).catch(() => []);
    if (!wk.length && !cov.length) { el.innerHTML = ''; return; }
    const logs = L.length ? await api.list('duty_log', { section_id: sec.id, day, staff_id: S.me.id }).catch(() => []) : [];
    el.innerHTML = `<div class="sec-box du-me"><div class="row" style="justify-content:space-between"><b>${A.I.duty} الإشراف والمناوبة</b><span class="small muted">${AR(wk.length)} تكليف هذا الأسبوع</span></div>
      ${L.length ? L.map(x => { const st = stOf(x.tm, day), r = logs.find(l => l.slot === x.sl.id && l.place === String(x.pi)), tr = cfgOf(sec).track.on, nm = nowMin(), lateNow = !r && tr && x.tm && nm > x.tm.from + cfgOf(sec).track.grace; return `<div class="row du-mi ${st === 'now' ? 'du-now' : ''}" style="justify-content:space-between;gap:6px;margin-top:6px"><span><b>${esc(x.sl.name)}</b> · ${esc(x.pl.n || '')} · ${range(x.tm, sec)} ${ST[st] ? `<span class="pill ${st === 'now' ? 'st-approved' : st === 'soon' ? 'st-returned' : 'st-empty'}">${ST[st][0]}</span>` : ''}${tr && x.tm ? `<br><span class="small muted">الموعد ${hm(x.tm.from)}${lateNow ? ` · <b style="color:var(--bad)">متأخر ${AR(nm - x.tm.from)} د</b>` : ''}</span>` : ''}</span>${r ? `<span><span class="pill ${LG[r.status][1]}">${LG[r.status][0]}${r.late_min > 0 ? ' ' + AR(r.late_min) + ' د' : ''}</span>${tr ? `<br><span class="small muted">سُجّل ${fmtAt(r.at)}</span>` : ''}</span>` : st === 'now' || st === 'soon' || (tr && st === 'done') ? `<button class="btn ${st === 'done' || lateNow ? 'warn' : 'ok'} sm" data-me="${x.sl.id}|${x.pi}">${st === 'done' || lateNow ? 'سجّل تواجدي (متأخر)' : 'أنا في موقعي'}</button>` : ''}</div>`; }).join('') : '<p class="small muted" style="margin:6px 0 0">لا مناوبة لك اليوم.</p>'}
      ${(() => { const cf = cfgOf(sec), cs = [...new Set(wk.map(x => x.sl.cat))]; return cs.map(k => (cf.notes[k] || '').trim() ? `<details style="margin-top:6px"><summary class="small">تعليمات ${CATS[k]}</summary><ol class="small" style="margin:4px 0 0;padding-inline-start:18px">${cf.notes[k].split(/\n+/).filter(x => x.trim()).map(x => `<li>${esc(x)}</li>`).join('')}</ol></details>` : '').join(''); })()}<details style="margin-top:6px"><summary class="small">تكليفاتي هذا الأسبوع</summary><ul class="small" style="margin:4px 0 0;padding-inline-start:18px">${wk.map(x => `<li>${DAYS[x.d]} · ${esc(x.sl.name)} · ${esc(x.pl.n || '')} · ${esc(rangeTxt(slotTime(x.sl, sec, isoForDow(x.d)), sec))}</li>`).join('')}</ul></details></div>`;
    covBox(el, cov, sec);
    $$('[data-me]', el).forEach(b => b.onclick = () => A.run(b, async () => { const [slot, pi] = b.dataset.me.split('|'); const st = stOf(L.find(x => x.sl.id === slot).tm, day); const rr = await api.rpc('duty_check', { p_section: sec.id, p_day: day, p_slot: slot, p_place: pi, p_staff: S.me.id, p_status: 'present', p_sub: null, p_note: '' }).catch(e => { throw new Error(ERR(e.message)); }); const lm = rr && rr.late_min; A.toast(rr && rr.status === 'late' ? `سُجّل تواجدك ${fmtAt(rr.at)} — تأخر ${AR(lm)} دقيقة` : `سُجّل تواجدك ${rr && rr.at ? fmtAt(rr.at) : ''} في الموعد`, rr && rr.status === 'late' ? 'warn' : 'ok'); A.myDuty(el); }));
  };

  // ---------- صندوق «المناوبة الآن» للمتابعة اللحظية في اللوحة اليومية ----------
  A.dutyNowBox = async function (el) {
    if (!el) return; const sec = A.section(); const day = today(); const cf0 = cfgOf(sec); A.dutySyncDue(sec); if (!cf0.show.live) { el.innerHTML = S.me && S.me.is_owner && cf0.slots.length ? '<p class="small muted" style="margin-top:10px">الإشراف والمناوبة مخفي عن المتابعة اللحظية — فعّله من «الإشراف والمناوبة ← التحكم والطباعة».</p>' : ''; return; } const L = dayList(sec, day); if (!L.length) { el.innerHTML = ''; return; }
    const logs = await api.list('duty_log', { section_id: sec.id, day }).catch(() => []);
    const cur = L.filter(x => stOf(x.tm, day) === 'now'), nxt = L.filter(x => stOf(x.tm, day) === 'soon' || stOf(x.tm, day) === 'next').slice(0, 6);
    const lg = x => logs.find(r => r.slot === x.sl.id && r.place === String(x.pi) && r.staff_id === x.t);
    const row = x => { const r = lg(x); return `<li>${esc(x.sl.name)} · ${esc(x.pl.n || '')}: <b>${esc(pn(r && r.sub_staff ? r.sub_staff : x.t))}</b> ${r ? `<span class="pill ${LG[r.status][1]}">${LG[r.status][0]}</span>` : stOf(x.tm, day) === 'now' ? '<span class="pill st-returned">لم يُسجَّل</span>' : `<span class="small muted">${range(x.tm, sec)}</span>`}</li>`; };
    el.innerHTML = `<div class="sec-box" style="margin-top:12px"><div class="row" style="justify-content:space-between"><b>الإشراف والمناوبة الآن</b><a class="small" href="#/duty">التفاصيل</a></div>${cur.length ? `<ul class="small" style="margin:6px 0 0;padding-inline-start:18px">${cur.map(row).join('')}</ul>` : '<p class="small muted" style="margin:6px 0 0">لا توجد فترة إشراف جارية الآن.</p>'}${nxt.length ? `<b class="small" style="display:block;margin-top:8px">التالي</b><ul class="small" style="margin:4px 0 0;padding-inline-start:18px">${nxt.map(row).join('')}</ul>` : ''}</div>`;
  };
})();
