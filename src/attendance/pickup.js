/* منصة دينا — النداء الآلي للاستئذان (V.pcall) — sql/106، بوابة ولي الأمر family.html، شاشة الفصل call.html
   المراحل الموثقة: طلب ← اعتماد ← في الطريق ← نداء (اقتراب ولي الأمر من المدرسة بالموقع أو نداء يدوي) ← خرج من الفصل ← التسليم.
   الإشعارات حسب الأدوار المسندة (المعتمدون، البوابة)، وشاشة الفصل/البوابة برمز سري.
   مخفي عن الجميع حتى يفعّله المالك: لولي الأمر بـ settings.pickup.mode (off|all|some + phones)، وللموظفين بـ tfeat('pcall'). */
(function () {
  const A = window.APP, V = window.VIEWS; if (!A || !V) return;
  /* فصول كل الأقسام — S.classes تخص القسم المفتوح فقط */
  let ALL = [];
  const loadClasses = async () => {
    const secs = A.S.sections || [], pos = x => secs.findIndex(q => q.id === x.section_id);
    try { ALL = (await api.list('classes', { section_id: secs.map(q => q.id) })).filter(x => x.active !== false && !x.is_test); }
    catch (_) { ALL = (A.S.allClasses || A.S.classes || []).filter(x => x.active !== false); }
    ALL.sort((a, b) => pos(a) - pos(b) || (a.sort || 0) - (b.sort || 0) || String(a.name).localeCompare(String(b.name), 'ar'));
    A.__clsAll = ALL;
    return ALL;
  };
  const secShort = id => { const x = (A.S.sections || []).find(q => q.id === id) || {}; return x.short_name || x.name || ''; };
  const { S, api, $, $$, esc, AR } = A;
  A.I.pcall = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
  if (A.NOTIF_KINDS && !A.NOTIF_KINDS.pickup) A.NOTIF_KINDS.pickup = ['النداء والاستئذان', 'طلبات الاستئذان ونداءات أولياء الأمور'];
  const isOwner = () => !!(S.me && S.me.is_owner);
  const cfgRaw = () => ((S.school || {}).settings || {}).pickup || {};
  const inStaff = () => { const c = cfgRaw().staff || {}, id = S.me && S.me.id; return [...(c.approve || []), ...(c.gate || [])].includes(id); };
  const inRole = () => (cfgRaw().roles || []).some(r => (r.staff || []).includes(S.me && S.me.id));
  const isStaff = () => !!(S.me && (isOwner() || inStaff() || inRole() || (A.hasModule && ['attendance', 'deputy', 'counselor'].some(k => A.hasModule(k)))));
  const on = () => !!(S.me && (isOwner() || (A.tfeat && A.tfeat('pcall') && (isStaff() || (A.gatherAllowed && A.gatherAllowed())))));
  if (A.NAV && !A.NAV.some(n => n[0] === 'pcall')) { const i = A.NAV.findIndex(n => n[0] === 'pmsg'); A.NAV.splice(i < 0 ? A.NAV.length : i + 1, 0, ['pcall', 'النداء والاستئذان', () => on()]); }
  const DEF = { mode: 'off', phones: [], approve: true, auto: true, confirm: true, alerts: true, radius: 300, stages: { coming: true, release: true, handover: true }, staff: { approve: [], gate: [] }, from: '06:30', to: '14:00', voice: true, reasons: ['موعد طبي', 'ظرف عائلي', 'وعكة صحية', 'سفر', 'أخرى'] };
  const cfg = () => { const c = cfgRaw(), h = ((S.school || {}).settings || {}).hr || {}; return Object.assign({}, DEF, { lat: h.lat ?? null, lng: h.lng ?? null }, c, { stages: Object.assign({}, DEF.stages, c.stages || {}), staff: Object.assign({}, DEF.staff, c.staff || {}) }); };
  const ST = { requested: ['طلب جديد', '#a85d00', '#fff1d6', '📝'], approved: ['معتمد', '#005499', '#e5f1fb', '✅'], coming: ['في الطريق', '#06648f', '#e5f3fb', '🚗'], called: ['نداء', '#17814a', '#e3f5ea', '📣'], released: ['خرج من الفصل', '#2E8B57', '#eaf6df', '🚶'], handed: ['سُلّم — بانتظار تأكيد ولي الأمر', '#7a4b00', '#fff8e8', '✍️'], done: ['اكتمل', '#40526a', '#eef1f5', '🤝'], rejected: ['مرفوض', '#c62d22', '#fde8e6', '✖'], cancelled: ['ملغى', '#5b6b7f', '#eef1f5', '↺'], seen: ['ظهر على شاشة الفصل', '#06648f', '#e5f3fb', '👁'], late: ['تأخر', '#b03a2e', '#fde8e6', '⏱'] };
  /* المسار الموثّق: كل مرحلة بوقتها والفارق عن السابقة */
  const gap = (a, b) => { const sec = Math.round((new Date(b) - new Date(a)) / 1000); return sec < 60 ? AR(sec) + ' ث' : AR(Math.floor(sec / 60)) + ':' + AR(String(sec % 60).padStart(2, '0')) + ' د'; };
  const tlChips = tr => (tr || []).map((t, i) => `<span class="${t.st === 'late' ? 'late' : ''}" title="${esc(t.name || '')}${t.note ? ' — ' + esc(t.note) : ''}">${(ST[t.st] || [t.st])[3] || ''} ${(ST[t.st] || [t.st])[0]} ${hm(t.at)}${i ? ` <b>+${gap(tr[i - 1].at, t.at)}</b>` : ''}</span>`).join('');
  const hm = s => s ? new Date(s).toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit' }) : '';
  const ERR = { 'no permission': 'ليست لديك صلاحية', CLOSED: 'الطلب منتهٍ', STATE: 'لا يمكن تنفيذ ذلك في هذه المرحلة' };
  const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const base = () => location.href.split('#')[0].split('?')[0].replace(/[^/]*$/, '');

  /* وضع التجربة */
  const DM = { calls: [] };
  A.__pickDemo = DM;
  async function demo(n, a) {
    const nm = (S.me || {}).full_name, stu = await api.list('students', {}), cl = ALL.length ? ALL : await loadClasses();
    const step = (c, st, note) => { c.status = st; c.trail.push({ st, at: new Date().toISOString(), name: nm, note }); if (st === 'called') c.called_at = new Date().toISOString(); };
    if (n === 'pickup_list') return DM.calls.map(c => { const s = stu.find(x => x.id === c.student_id) || {}; return Object.assign({}, c, { student: s.full_name, class: (cl.find(x => x.id === s.class_id) || {}).name, class_id: s.class_id, phone: s.guardian_phone, parent: 'ولي الأمر' }); }).reverse();
    if (n === 'pickup_new') { const c = { id: Math.random().toString(36).slice(2), student_id: a.p_student, reason: a.p_reason, person: a.p_person, day: today(), status: 'requested', trail: [{ st: 'requested', at: new Date().toISOString(), name: nm, note: 'سُجّل من المدرسة' }], at: new Date().toISOString() }; DM.calls.push(c); step(c, 'approved'); if (a.p_call) step(c, 'called'); return { id: c.id, status: c.status }; }
    if (n === 'pickup_act') { const c = DM.calls.find(x => x.id === a.p_id); const st = { approve: 'approved', reject: 'rejected', call: 'called', release: 'released', done: cfg().confirm && c.account && c.status !== 'handed' ? 'handed' : 'done', cancel: 'cancelled' }[a.p_act]; step(c, st, a.p_note); return { ok: true, status: c.status }; }
    return null;
  }
  const rpc = async (n, a) => { if (api.demo) return demo(n, a); try { const r = await api.rpc(n, a); if (r && r.error) throw new Error(ERR[r.error] || r.error); return r; } catch (e) { throw new Error(ERR[e.message] || e.message); } };

  if (!document.getElementById('pccss')) { const st = document.createElement('style'); st.id = 'pccss'; st.textContent = `
.pc-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}
.pc-tabs button{font:inherit;font-weight:800;border:1.5px solid #C9D7EC;background:#fff;color:#005499;border-radius:999px;padding:8px 16px;cursor:pointer;min-height:44px}
.pc-tabs button[aria-selected="true"]{background:#082B5A;color:#fff;border-color:#082B5A}
.pc-board{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px}
.pc-col{border:1px solid #DCE7F3;border-radius:18px;background:linear-gradient(180deg,#F8FBFE,#EEF4FB);padding:10px;min-height:120px}
.pc-col h3{margin:0 0 8px;font-size:15px;display:flex;align-items:center;gap:6px;color:#082B5A}.pc-col h3 .n{margin-inline-start:auto;background:#082B5A;color:#fff;border-radius:99px;font-size:12px;min-width:24px;height:24px;display:inline-grid;place-items:center;padding:0 6px}
.pc-card{background:#fff;border:1px solid #DCE7F3;border-inline-start:5px solid var(--c,#3AB1DB);border-radius:14px;padding:10px 12px;margin-bottom:8px;box-shadow:0 8px 18px -16px rgba(8,43,90,.6)}
.pc-card b{display:block;font-size:15.5px}.pc-card .m{font-size:12.5px;color:#56657f}
.pc-card .acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.pc-card.flash{animation:pcf 1.2s ease-in-out 3}
@keyframes pcf{50%{box-shadow:0 0 0 5px rgba(46,139,87,.35)}}
.pc-trail{display:flex;gap:4px;flex-wrap:wrap;margin-top:6px}.pc-trail span.late{background:#fde8e5;color:#b03a2e}.pc-trail span b{color:#005499;font-variant-numeric:tabular-nums}.pc-trail span.late b{color:#b03a2e}.cl-row{display:grid;grid-template-columns:minmax(120px,1fr) auto;gap:8px;align-items:center;border-bottom:1px solid #EEF2F8;padding:8px 0}.cl-row .qr{width:84px;height:84px}.pc-trail span{font-size:11px;border-radius:99px;padding:1px 8px;background:#EEF4FB;color:#30476b}
.pc-box{border:1px solid #DCE7F3;border-radius:16px;padding:14px;background:linear-gradient(180deg,#fff,#F5F9FD);margin-bottom:12px}
.pc-box h3{margin:0 0 8px;color:#082B5A;font-size:16px}
.pc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px}
.pc-opt{display:flex;gap:10px;align-items:flex-start;border:1px solid #DCE7F3;border-radius:14px;padding:10px 12px;margin-bottom:8px;background:#fff;cursor:pointer}
.pc-opt input{width:20px;height:20px;accent-color:#005499;flex:none;margin-top:3px}
.pc-pick{max-height:240px;overflow:auto;border:1px solid #DCE7F3;border-radius:12px;background:#fff}
.pc-pick label{display:flex;gap:8px;align-items:center;padding:6px 10px;border-bottom:1px solid #EEF2F8;cursor:pointer}
.pc-note{border:1px solid #bfe0f1;background:#eef8fd;color:#0b4f72;border-radius:14px;padding:10px 12px;font-size:13.5px;margin:0 0 12px}
@media (prefers-reduced-motion:reduce){.pc-card.flash{animation:none}}
`; document.head.appendChild(st); }

  let tab = null, timer = null, seen = new Set(), curRoot = null;
  const fullStaff = () => !!(isOwner() || inStaff() || (A.hasModule && ['attendance', 'deputy', 'counselor'].some(k => A.hasModule(k))));
  const canRep = () => isOwner() || fullStaff() || 'stats' in basePerms();
  const TABS = () => [['today', 'لوحة البوابة'], ...(canRep() ? [['rep', '📊 تقرير اليوم']] : []), ...(fullStaff() ? [['log', 'سجل أولياء الأمور']] : []), ...(isOwner() ? [['gset', 'البوابة والأدوار'], ['set', 'أولياء الأمور والشاشات'], ['gath', '🚩 التجمع'], ['scr', 'إعلان ومفاجأة']] : [])];
  let kit = null;
  V.pcall = async function (root) {
    if (!on()) { root.innerHTML = `<div class="card">${A.emptyBox('غير متاح لحسابك')}</div>`; return; }
    curRoot = root;
    tab = tab || 'today'; if (!TABS().some(t => t[0] === tab)) tab = 'today';
    clearInterval(timer); if (kit) { kit.destroy(); kit = null; }
    const c = cfg();
    root.innerHTML = `<div class="card"><div class="head"><div class="grow"><h2 style="margin:0">النداء الآلي والاستئذان</h2><p class="sub" style="margin:2px 0 0">النداء عند الانصراف والاستئذان المبكر — يظهر على شاشة الفصل، وكل مرحلة موثّقة بوقتها ومنفّذها.</p></div>
      ${isOwner() ? `<span class="pill ${c.gate_on ? 'st-approved' : 'st-returned'}">${c.gate_on ? 'البوابة تعمل' : 'البوابة متوقفة'}</span><span class="pill ${c.mode === 'off' ? 'st-returned' : 'st-approved'}">${c.mode === 'off' ? 'متوقف لأولياء الأمور' : c.mode === 'all' ? 'مفعّل للأهالي' : 'مفعّل لـ ' + AR((c.phones || []).length) + ' حساب'}</span>` : ''}</div>
      <div class="pc-tabs" role="tablist">${TABS().map(([k, n]) => `<button role="tab" data-pt="${k}" aria-selected="${k === tab}">${n}</button>`).join('')}</div><div id="pcB"></div></div>`;
    $$('[data-pt]', root).forEach(b => b.onclick = () => { tab = b.dataset.pt; V.pcall(root); });
    const B = $('#pcB', root);
    if (tab === 'today') return board(B, root);
    if (tab === 'log') return log(B);
    if (tab === 'rep') return canRep() ? dayReport(B) : null;
    if (tab === 'gset') return gateSettings(B, root);
    if (tab === 'gath') return isOwner() ? gatherTab(B) : null;
    if (tab === 'scr') return isOwner() ? screenExtras(B) : null;
    return settings(B, root);
  };

  /* ---------- لوحة البوابة (gatekit.js المشترك مع gate.html) ---------- */
  const PERM = [['view', 'عرض قائمة الانتظار'], ['call', 'إرسال النداء'], ['leave', 'طلب استئذان'], ['approve', 'الموافقة على الاستئذان'], ['release', 'تأكيد خروج الطالب من الفصل'], ['handover', 'تأكيد التسليم'], ['delegates', 'إدارة المفوضين'], ['stats', 'الإحصاءات والتقارير'], ['reports', 'متابعة التأخر والملاحظات']];
  const myPerms = () => { const P = basePerms(), sc = !isOwner() && ((cfgRaw().scope || {})[S.me.id] || {}).classes;
    if (sc && sc.length) Object.keys(P).forEach(k => { P[k] = P[k] ? P[k].filter(x => sc.includes(x)) : sc.slice(); }); return P; };
  const basePerms = () => { if (fullStaff()) return Object.fromEntries(PERM.map(([k]) => [k, null])); const P = {}, id = S.me.id;
    (cfgRaw().roles || []).filter(r => (r.staff || []).includes(id)).forEach(r => (r.perms || []).forEach(p => { const sc = (r.classes || []).length ? r.classes : null; P[p] = !(p in P) ? sc : P[p] && sc ? P[p].concat(sc) : null; }));
    /* مسؤولو مكان التجمع: صلاحيات فصول مجموعتهم أثناء التجمع (نفس gate_actor في القاعدة) */
    ((cfgRaw().gather || {}).groups || []).filter(g => (g.staff || []).includes(id) && typeof gState === 'function' && gState(g)).forEach(g => (g.sperms || ['view', 'release', 'handover']).forEach(p => { const sc = g.classes || []; P[p] = !(p in P) ? sc.slice() : P[p] ? P[p].concat(sc) : null; }));
    return P; };
  const DG = { delegates: [], guards: [] };
  /** محاكاة gate_api في وضع التجربة (مطابقة لسلوك sql/134 الأساسي) */
  async function demoGate(op, a) {
    const c = cfg(), me = S.me, P = myPerms(), can = (p, cl) => p in P && (!cl || !P[p] || P[p].includes(cl));
    const cl = await loadClasses(), stu = (await api.list('students', {})).filter(x => x.active !== false);
    const t = () => new Date().toISOString(), step = (r, st, note) => { r.status = st; r.trail.push({ st, at: t(), name: me.full_name, note }); if (st === 'called') r.called_at = r.called_at || t(); if (st === 'released') r.released_at = t(); if (st === 'done') r.done_at = t(); };
    const open = r => !['done', 'rejected', 'cancelled'].includes(r.status);
    if (op === 'boot') return { me: { name: me.full_name, perms: P, owner: !!me.is_owner }, school: (S.school || {}).name, now: t(), on: !!(c.gate_on || c.mode !== 'off'), gates: c.gates || [], reasons: c.reasons || DEF.reasons, late: +c.late || 5, offline: c.offline !== false, direct: !!c.direct, flow: c.flow || {}, rel: (c.stages || {}).release !== false, people: c.people || {}, sections: (S.sections || []).map(x => ({ id: x.id, name: x.name })), classes: cl.slice().sort(A.cmpCls || (() => 0)).map(x => ({ id: x.id, name: x.name, section: x.section_id, stage: x.stage })) };
    if (op === 'lessons') { const tt = (S.tt && S.tt.slots) || [], out = {}; cl.forEach(k => { const sl = {}; tt.filter(q => q.class_id === k.id && q.day === new Date(a.day + 'T00:00:00Z').getUTCDay()).forEach(q => sl[q.period] = { t: A.personName(q.teacher_id) || '', s: A.subjName ? A.subjName(q.subject_id) : '' }); out[k.id] = { section: k.section_id, slots: sl }; }); return { day: a.day, sections: S.sections.map(s => ({ id: s.id, bell: s.bell, periods: s.periods, days: s.days, disp: [] })), classes: out }; }
    if (op === 'roster') return stu.map(x => ({ id: x.id, n: x.full_name, c: x.class_id, f: String(x.guardian_phone || '').slice(-9) || null, i: x.national_id || null, no: x.student_no || null }));
    if (op === 'student') { const x = stu.find(q => q.id === a.id) || {}; return { id: x.id, name: x.full_name, guardian: x.guardian_name, phone: x.guardian_phone, delegates: DG.delegates.filter(d => d.student === a.id && (!d.until || d.until >= new Date().toLocaleDateString('en-CA'))), recent: [...new Set(DM.calls.filter(k => k.student_id === a.id && k.person).map(k => k.person))].slice(0, 3) }; }
    if (op === 'list' || op === 'range') return { now: t(), rows: DM.calls.map(r => { const x = stu.find(q => q.id === r.student_id) || {}, k = cl.find(q => q.id === x.class_id) || {}; return Object.assign({ kind: 'leave', recalls: 0 }, r, { student: x.full_name, class_id: x.class_id, class: k.name, section_id: k.section_id }); }).filter(r => (op === 'list' ? r.day === today() : r.day >= a.from && r.day <= a.to) && can('view', r.class_id)).reverse() };
    if (op === 'call' || op === 'leave') {
      if (!(c.gate_on || c.mode !== 'off')) return { error: 'OFF' };
      return { ok: true, items: a.items.map(it => { let r = DM.calls.find(q => q.student_id === it.student && q.day === today() && open(q)); if (r) return { student: it.student, res: 'open', id: r.id };
        r = { id: Math.random().toString(36).slice(2), cid: it.cid, student_id: it.student, kind: op === 'call' ? 'dismiss' : 'leave', gate: a.gate, reason: a.reason, person: a.person, day: today(), status: 'requested', recalls: 0, trail: [{ st: 'requested', at: t(), name: me.full_name }], at: t() }; DM.calls.push(r);
        if (op === 'call') step(r, 'called'); else if (can('approve') || (c.direct && !((c.flow || {}).need_classes || []).includes((stu.find(q => q.id === it.student) || {}).class_id) && !((c.flow || {}).need_reasons || []).includes(String(a.reason || '').split(' — ')[0]))) { step(r, 'approved'); step(r, 'called'); } return { student: it.student, res: r.status, id: r.id }; }) };
    }
    if (op === 'act') { const r = DM.calls.find(q => (a.id && q.id === a.id) || (a.cid && q.cid === a.cid)); if (!r) return { error: 'NOTFOUND' }; if (!open(r)) return { error: 'CLOSED' };
      if (a.act === 'done' && r.status === 'called' && (c.flow || {}).need_release && (c.stages || {}).release !== false) return { error: 'NEEDREL' };
      if (a.act === 'recall' && (c.flow || {}).urge === false) return { error: 'NOURGE' };
      if (a.act === 'recall' && r.trail.some(q => q.st === 'recall' && Date.now() - new Date(q.at) < ((c.flow || {}).urge_gap || 0) * 1000)) return { error: 'WAIT' };
      if (a.act === 'recall') { r.recalls = (r.recalls || 0) + 1; r.trail.push({ st: 'recall', at: t(), name: me.full_name }); return { ok: true }; }
      if (a.act === 'reject' && !a.note) return { error: 'NOTE' };
      if (a.person) r.person = a.person; step(r, { approve: 'approved', reject: 'rejected', call: 'called', release: 'released', done: 'done', cancel: 'cancelled' }[a.act], a.note); if (a.act === 'approve') step(r, 'called'); return { ok: true, status: r.status }; }
    if (op === 'delegate_save') { [a.student, ...(a.also || [])].forEach(id => DG.delegates.push({ id: Math.random().toString(36).slice(2), student: id, name: a.name, relation: a.relation, phone: a.phone, photo: a.photo, until: a.until })); return { ok: true }; }
    if (op === 'delegate_del') { DG.delegates = DG.delegates.filter(d => d.id !== a.id); return { ok: true }; }
    if (op === 'guards') return DG.guards;
    if (op === 'guard_save') { if (!a.id && !/^\d{4,8}$/.test(a.pin || '')) return { error: 'PINFORM' }; let g = DG.guards.find(x => x.id === a.id); if (!g) { g = { id: Math.random().toString(36).slice(2), token: 'demo' + Math.random().toString(36).slice(2).padEnd(14, 'x'), active: true }; DG.guards.push(g); } Object.assign(g, { name: a.name, gate: a.gate, perms: a.perms, classes: a.classes, active: a.active !== false }); return { ok: true, id: g.id }; }
    if (op === 'guard_del') { DG.guards = DG.guards.filter(x => x.id !== a.id); return { ok: true }; }
    return { error: 'OP' };
  }
  /* محاكاة gate_report في وضع التجربة */
  async function demoRep(op, a) {
    const c = cfg(), P = myPerms(), me = S.me, follow = 'reports' in P || 'approve' in P, rp = c.rep || {};
    if (op === 'cfg') return { on: rp.on !== false, follow, add: 'view' in P || 'call' in P, cats: (rp.cats || []).length ? rp.cats : REPCATS };
    const stu = await api.list('students', {}), cl = await loadClasses(), L = DG.reports || (DG.reports = []);
    if (op === 'list') return { follow, rows: L.filter(x => x.day >= a.from && x.day <= a.to).map(x => { const s = stu.find(q => q.id === x.student_id) || {}; return Object.assign({}, x, { student: s.full_name, class: (cl.find(q => q.id === s.class_id) || {}).name }); }).reverse() };
    if (op === 'add') return { ok: true, items: a.items.map(it => { if (a.kind === 'late' && L.some(x => x.student_id === it.student && x.kind === 'late' && x.day === today())) return { student: it.student, res: 'already' }; L.push({ id: Math.random().toString(36).slice(2), student_id: it.student, kind: a.kind, category: a.category, note: a.note, minutes: a.minutes || null, gate: a.gate, day: today(), at: new Date().toISOString(), by: me.full_name, status: 'new', mine: true }); return { student: it.student, res: 'ok' }; }) };
    const x = L.find(q => q.id === a.id); if (!x) return { error: 'NOTFOUND' };
    if (op === 'done') Object.assign(x, { status: 'done', action: a.action, handled: me.full_name }); else L.splice(L.indexOf(x), 1);
    return { ok: true };
  }
  const REPCATS = ['الزي المدرسي', 'سلوك', 'ولي أمر', 'أمن وسلامة', 'النقل', 'أخرى'];
  const gcall = (op, args) => op.startsWith('rep_') ? (api.demo ? demoRep(op.slice(4), args || {}) : api.rpc('gate_report', { p_op: op.slice(4), p_args: args || {} })) : api.demo ? demoGate(op, args || {}) : api.rpc('gate_api', { p_op: op, p_args: args || {} });
  A.gateCall = gcall;
  function board(B) {
    if (!window.GateKit) { B.innerHTML = A.emptyBox('تعذّر تحميل اللوحة', 'حدّث الصفحة'); return; }
    B.innerHTML = '';
    const box = document.createElement('div'); B.appendChild(box);
    if (A.gatherAllowed && A.gatherAllowed()) gatherBar(B, box);
    if (isOwner()) ownerStrip(B, B.firstChild);
    kit = window.GateKit.mount(box, { key: (S.me.id || '').slice(0, 8), call: gcall, AR, toast: (m, k) => A.toast(m, k || 'ok'), printHtml: (t, sub, html) => A.printDoc(t, sub, html, true) });
  }

  /* ---------- تقرير نهاية اليوم (gate_day_report — sql/163) ---------- */
  const RCSS = '<style id="rpcss">.rp-k{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;margin:10px 0}.rp-k button{font:inherit;text-align:start;border:1.5px solid #DCE7F3;border-radius:14px;padding:10px 12px;background:#fff;cursor:pointer;min-height:64px;color:#082B5A}.rp-k button b{display:block;font-size:24px;line-height:1.2}.rp-k button[aria-pressed="true"]{border-color:#082B5A;box-shadow:0 0 0 2px #082B5A inset}.rp-k .ok b{color:#1F6B43}.rp-k .bad b{color:#C62D22}.rp-k .warn b{color:#a85d00}.rp-k .info b{color:#005499}.rp-sec{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;margin:8px 0 12px}.rp-sc{border:1.5px solid #DCE7F3;border-radius:16px;padding:12px;background:#fff}.rp-sc h4{margin:0 0 6px;color:#082B5A}.rp-sc .m{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:13px}.rp-sc .m span b{font-size:16px}.rp-bar{height:8px;border-radius:99px;background:#eef2f7;overflow:hidden;margin-top:8px}.rp-bar i{display:block;height:100%;background:#2E8B57}.rp-fam{display:grid;gap:6px}.rp-fam div{border:1px solid #DCE7F3;border-radius:12px;padding:8px 10px;background:#F7FAFD}.rp-g{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.rp-g span{border-radius:999px;background:#e5f1fb;color:#082B5A;padding:4px 12px;font-weight:700}.os-strip{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px;margin:0 0 12px}.os-strip .rp-sc{padding:10px}.os-strip .rp-sc h4{font-size:15px}</style>';
  const rpCss = () => { if (!document.getElementById('rpcss')) document.head.insertAdjacentHTML('beforeend', RCSS); };
  /* بيانات التجربة: نفس شكل gate_day_report من بيانات المتصفح */
  async function demoReport(day) {
    const CL = await loadClasses(), st = (await api.list('students', {})).filter(x => x.active !== false), att = {};
    try { (await api.list('attendance', {})).filter(x => String(x.day).slice(0, 10) === day).forEach(x => { att[x.student_id] = [x.status, x.minutes]; }); } catch (_) { }
    const calls = (DM.calls || []).filter(x => !x.day || x.day === day).map(x => ({ s: x.student_id, k: x.kind || 'dismiss', st: x.status, p: x.person, g: x.gate, r: x.reason, at: x.created_at || x.at, ca: x.called_at, ra: x.released_at, da: x.done_at }));
    return { day, owner: isOwner(), sections: SEC().map(x => ({ id: x.id, name: x.name, short: x.short_name })), classes: CL.map(c => ({ id: c.id, name: c.name, section: c.section_id, stage: c.stage })), students: st.map(x => [x.id, x.full_name, x.class_id]), att, calls, late: [] };
  }
  async function loadReport(day, sec) {
    if (api.demo) return demoReport(day);
    const r = await api.rpc('gate_day_report', { p_day: day, p_section: sec || null });
    if (r && r.error) throw new Error(r.error === 'NOPERM' ? 'ليست لديك صلاحية التقرير' : r.error === 'DAY' ? 'اختر يوماً صحيحاً' : r.error);
    return r;
  }
  /** يحسب مؤشرات التقرير لكل طالب */
  function computeReport(R, secId) {
    const cls = {}; (R.classes || []).forEach(c => { cls[c.id] = c; });
    const ST = (R.students || []).map(([id, n, c]) => ({ id, n, c, sec: (cls[c] || {}).section })).filter(x => !secId || x.sec === secId);
    const ids = new Set(ST.map(x => x.id)), att = R.att || {}, calls = (R.calls || []).filter(x => ids.has(x.s)), late = (R.late || []).filter(x => ids.has(x.s));
    const byS = {}; calls.forEach(x => { (byS[x.s] = byS[x.s] || []).push(x); });
    const lateS = new Set(late.map(x => x.s)), live = x => !['cancelled', 'rejected'].includes(x.st), out = x => ['done', 'handed'].includes(x.st);
    const rows = ST.map(x => { const a = att[x.id], L = (byS[x.id] || []).filter(live);
      return { ...x, cls: (cls[x.c] || {}).name || '', att: a ? a[0] : '', late: (a && a[0] === 'late') || lateS.has(x.id), leave: L.find(q => q.k === 'leave'), dis: L.find(q => q.k !== 'leave'), outC: L.find(out) }; });
    const present = rows.filter(r => ['present', 'late', 'early', 'excused'].includes(r.att) || (!r.att && r.outC)), absent = rows.filter(r => r.att === 'absent');
    const noRec = rows.filter(r => !r.att && !r.outC), leaves = rows.filter(r => r.leave), dism = rows.filter(r => r.dis && out(r.dis)), stay = present.filter(r => !r.outC);
    const gates = {}; calls.filter(out).forEach(x => { const k = x.g || 'بلا تحديد'; gates[k] = (gates[k] || 0) + 1; });
    /* العائلات: من استلمهم الشخص نفسه من البوابة نفسها خلال ٥ دقائق */
    const fam = []; calls.filter(out).sort((a, b) => new Date(a.da || a.at) - new Date(b.da || b.at)).forEach(x => {
      const t = new Date(x.da || x.at).getTime(), f = fam.find(q => q.p === (x.p || '') && q.g === (x.g || '') && Math.abs(t - q.t) <= 5 * 60e3);
      if (f) f.s.push(x.s); else fam.push({ p: x.p || '', g: x.g || '', t, s: [x.s] }); });
    return { rows, present, absent, noRec, leaves, dism, stay, late: rows.filter(r => r.late), gates, fam: fam.filter(f => f.s.length > 1), cancelled: calls.filter(x => !live(x)).length, calls };
  }
  /** لوحة المالك المختصرة أعلى لوحة البوابة: كل قسم وإحصاءاته اليوم */
  function ownerStrip(B, before) {
    rpCss(); const box = document.createElement('div'); box.className = 'os-strip'; box.setAttribute('aria-label', 'الأقسام اليوم'); B.insertBefore(box, before || null);
    const go = async () => {
      try { const R = await loadReport(today(), null), secs = R.sections || [];
        box.innerHTML = secs.map(se => { const c = computeReport(R, se.id), n = c.rows.length, pr = c.present.length;
          return `<div class="rp-sc"><h4>${esc(se.name)}</h4><div class="m"><span>الحضور <b>${AR(pr)}</b>/${AR(n)}</span><span>غياب <b>${AR(c.absent.length)}</b></span><span>استئذان <b>${AR(c.leaves.length)}</b></span><span>خرجوا <b>${AR(c.calls.filter(x => ['done', 'handed'].includes(x.st)).length)}</b></span><span>الآن <b>${AR(c.calls.filter(x => ['requested', 'approved', 'coming', 'called', 'released'].includes(x.st)).length)}</b></span></div><div class="rp-bar" aria-hidden="true"><i style="width:${n ? Math.round(100 * pr / n) : 0}%"></i></div></div>`; }).join('')
          + `<button type="button" class="btn ghost sm" data-osr style="min-height:44px;align-self:center">📊 التقرير الكامل</button>`;
        const b = $('[data-osr]', box); if (b) b.onclick = () => { tab = 'rep'; V.pcall(curRoot); };
      } catch (e) { box.remove(); }
    };
    go();
  }
  async function dayReport(B) {
    rpCss();
    const secs = SEC(); let sec = isOwner() ? '' : (S.sectionId || ''), day = today(), R = null, view = 'present';
    B.innerHTML = `<div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end;margin-bottom:6px">
        <label class="small">اليوم<input class="in" type="date" id="rpD" value="${day}" max="${today()}" style="width:auto"></label>
        <label class="small">القسم<select class="in" id="rpS" style="width:auto"><option value="">كل الأقسام</option>${secs.map(x => `<option value="${x.id}" ${x.id === sec ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
        <button class="btn" id="rpGo" style="min-height:44px">تحديث</button><button class="btn ghost" id="rpP" style="min-height:44px">🖨 طباعة</button><button class="btn ghost" id="rpX" style="min-height:44px">⬇ Excel</button></div>
      <p class="small muted" style="margin:0">الأعداد من الطلاب المسجلين في المنصة: الحضور من رصد الحضور، والخروج والاستئذان من النداء، والتأخر من رصد البوابة.</p><div id="rpB"><div class="spinner"></div></div>`;
    const tbl = (L, cols) => L.length ? `<div class="scroll"><table class="tbl"><thead><tr>${cols.map(c => `<th>${c[0]}</th>`).join('')}</tr></thead><tbody>${L.map(r => `<tr>${cols.map(c => `<td style="text-align:start">${c[1](r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<div class="small muted" style="padding:10px">لا أحد</div>`;
    const ctag = r => (A.clsChip ? A.clsChip(r.c, r.cls) + ' ' : '') + esc(r.cls);
    const ATT = { present: 'حاضر', late: 'متأخر', absent: 'غائب', excused: 'معذور', early: 'انصراف مبكر' };
    const VIEWS = c => [
      ['present', 'الحاضرون', c.present, 'ok'], ['absent', 'الغائبون', c.absent, 'bad'], ['noRec', 'لم يُرصد حضورهم', c.noRec, 'warn'], ['late', 'المتأخرون', c.late, 'warn'],
      ['leaves', 'المستأذنون', c.leaves, 'info'], ['dism', 'خرجوا بالنداء', c.dism, 'ok'], ['stay', 'حاضرون لم يُسجَّل خروجهم', c.stay, 'warn']];
    const COLS = {
      leaves: [['الطالب', r => `<b>${esc(r.n)}</b>`], ['الفصل', ctag], ['السبب', r => esc(r.leave.r || '—')], ['المستلم', r => esc(r.leave.p || '—')], ['البوابة', r => esc(r.leave.g || '—')], ['الحالة', r => esc((ST[r.leave.st] || [r.leave.st])[0])], ['الوقت', r => esc(hm(r.leave.da || r.leave.ca || r.leave.at))]],
      dism: [['الطالب', r => `<b>${esc(r.n)}</b>`], ['الفصل', ctag], ['المستلم', r => esc(r.dis.p || '—')], ['البوابة', r => esc(r.dis.g || '—')], ['الخروج', r => esc(hm(r.dis.da || r.dis.ra))]],
      def: [['الطالب', r => `<b>${esc(r.n)}</b>`], ['الفصل', ctag], ['الحضور', r => esc(ATT[r.att] || 'لم يُرصد')], ['الخروج', r => r.outC ? esc((r.outC.k === 'leave' ? 'استئذان' : 'نداء') + (r.outC.g ? ' · ' + r.outC.g : '') + (r.outC.p ? ' · ' + r.outC.p : '')) : '—']]
    };
    const draw = () => {
      const c = computeReport(R, sec), V0 = VIEWS(c), cur = V0.find(v => v[0] === view) || V0[0], nm = id => (c.rows.find(r => r.id === id) || {}).n || '';
      $('#rpB', B).innerHTML = `${!sec && (R.sections || []).length > 1 ? `<div class="rp-sec">${(R.sections || []).map(se => { const k = computeReport(R, se.id), n = k.rows.length; return `<div class="rp-sc"><h4>${esc(se.name)}</h4><div class="m"><span>المسجلون <b>${AR(n)}</b></span><span>حاضر <b>${AR(k.present.length)}</b></span><span>غائب <b>${AR(k.absent.length)}</b></span><span>لم يُرصد <b>${AR(k.noRec.length)}</b></span><span>استئذان <b>${AR(k.leaves.length)}</b></span><span>خرجوا <b>${AR(k.dism.length)}</b></span></div><div class="rp-bar" aria-hidden="true"><i style="width:${n ? Math.round(100 * k.present.length / n) : 0}%"></i></div></div>`; }).join('')}</div>` : ''}
        <div class="rp-k" role="group" aria-label="المؤشرات"><button type="button" disabled><b>${AR(c.rows.length)}</b>المسجلون في المنصة</button>${V0.map(([k, n, L, t]) => `<button type="button" class="${t}" data-rv="${k}" aria-pressed="${k === cur[0]}"><b>${AR(L.length)}</b>${n}</button>`).join('')}</div>
        ${Object.keys(c.gates).length ? `<div class="small"><b>الخروج من كل بوابة:</b></div><div class="rp-g">${Object.entries(c.gates).sort((a, b) => b[1] - a[1]).map(([g, n]) => `<span>🚪 ${esc(g)}: ${AR(n)}</span>`).join('')}</div>` : ''}
        <h3 style="margin:12px 0 6px">${esc(cur[1])} (${AR(cur[2].length)})</h3>${tbl(cur[2], COLS[cur[0]] || COLS.def)}
        ${c.fam.length ? `<details style="margin-top:12px"><summary style="min-height:44px;line-height:44px;cursor:pointer"><b>خرجوا معاً مع مستلم واحد (عائلات): ${AR(c.fam.length)}</b></summary><div class="rp-fam">${c.fam.map(f => `<div><b>${esc(f.p || 'بلا اسم مستلم')}</b> · ${esc(f.g || '—')} · ${esc(hm(new Date(f.t).toISOString()))} — ${AR(f.s.length)} طلاب: ${esc(f.s.map(nm).join('، '))}</div>`).join('')}</div></details>` : ''}
        ${c.cancelled ? `<p class="small muted">طلبات ملغاة أو مرفوضة: ${AR(c.cancelled)}</p>` : ''}`;
      $$('[data-rv]', B).forEach(b => b.onclick = () => { view = b.dataset.rv; draw(); });
    };
    const go = async () => { $('#rpB', B).innerHTML = '<div class="spinner"></div>'; try { R = await loadReport(day, isOwner() ? null : sec || null); draw(); } catch (e) { $('#rpB', B).innerHTML = A.emptyBox('تعذّر تحميل التقرير', esc(e.message)); } };
    $('#rpD', B).onchange = e => { day = e.target.value || today(); go(); };
    $('#rpS', B).onchange = e => { sec = e.target.value; if (R) draw(); };
    $('#rpGo', B).onclick = go;
    $('#rpP', B).onclick = () => { if (!R) return; const c = computeReport(R, sec), secN = sec ? (secs.find(x => x.id === sec) || {}).name : 'كل الأقسام';
      const T = (t, L, cols) => `<h3>${esc(t)} (${AR(L.length)})</h3>${L.length ? `<table><thead><tr>${cols.map(x => `<th>${x[0]}</th>`).join('')}</tr></thead><tbody>${L.map(r => `<tr>${cols.map(x => `<td>${x[1](r)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<p>لا أحد</p>'}`;
      const plain = [['الطالب', r => esc(r.n)], ['الفصل', r => esc(r.cls)]];
      A.printDoc('تقرير نهاية اليوم — البوابة والنداء', `${secN} · ${day}`, `<p>المسجلون ${AR(c.rows.length)} · الحاضرون ${AR(c.present.length)} · الغائبون ${AR(c.absent.length)} · لم يُرصد ${AR(c.noRec.length)} · المتأخرون ${AR(c.late.length)} · المستأذنون ${AR(c.leaves.length)} · خرجوا بالنداء ${AR(c.dism.length)}</p>${Object.keys(c.gates).length ? `<p>البوابات: ${Object.entries(c.gates).map(([g, n]) => esc(g) + ' ' + AR(n)).join(' · ')}</p>` : ''}`
        + T('المستأذنون', c.leaves, [...plain, ['السبب', r => esc(r.leave.r || '')], ['المستلم', r => esc(r.leave.p || '')], ['البوابة', r => esc(r.leave.g || '')], ['الوقت', r => esc(hm(r.leave.da || r.leave.at))]])
        + T('خرجوا بالنداء', c.dism, [...plain, ['المستلم', r => esc(r.dis.p || '')], ['البوابة', r => esc(r.dis.g || '')], ['الخروج', r => esc(hm(r.dis.da || r.dis.ra))]])
        + T('الغائبون', c.absent, plain) + T('لم يُرصد حضورهم', c.noRec, plain) + T('المتأخرون', c.late, plain) + T('حاضرون لم يُسجَّل خروجهم', c.stay, plain));
    };
    $('#rpX', B).onclick = e => A.run(e.currentTarget, async () => { if (!R) return; if (A.needXLSX) await A.needXLSX(); const c = computeReport(R, sec), wb = XLSX.utils.book_new();
      const add = (name, L, f) => { const ws = XLSX.utils.json_to_sheet(L.length ? L.map(f) : [{ 'لا أحد': '' }]); ws['!views'] = [{ RTL: true }]; XLSX.utils.book_append_sheet(wb, ws, name); };
      add('كل الطلاب', c.rows, r => ({ الطالب: r.n, الفصل: r.cls, الحضور: ATT[r.att] || 'لم يُرصد', متأخر: r.late ? 'نعم' : '', استئذان: r.leave ? 'نعم' : '', الخروج: r.outC ? (r.outC.k === 'leave' ? 'استئذان' : 'نداء') : '', المستلم: (r.outC || {}).p || '', البوابة: (r.outC || {}).g || '', 'وقت الخروج': r.outC ? hm(r.outC.da || r.outC.ra) : '' }));
      add('المستأذنون', c.leaves, r => ({ الطالب: r.n, الفصل: r.cls, السبب: r.leave.r || '', المستلم: r.leave.p || '', البوابة: r.leave.g || '', الحالة: (ST[r.leave.st] || [r.leave.st])[0], الوقت: hm(r.leave.da || r.leave.at) }));
      add('الغائبون', c.absent, r => ({ الطالب: r.n, الفصل: r.cls })); add('لم يُرصد', c.noRec, r => ({ الطالب: r.n, الفصل: r.cls }));
      wb.Workbook = { Views: [{ RTL: true }] }; XLSX.writeFile(wb, `تقرير اليوم ${day}.xlsx`); });
    go();
  }

  /* ---------- البوابة والأدوار (المالك) ---------- */
  const EVS = [['requested', 'طلب استئذان ينتظر الموافقة', 'طلب استئذان'], ['called', 'نداء جديد أو استعجال', 'النداء'], ['released', 'خرج من الفصل', 'الخروج'], ['done', 'تم التسليم', 'التسليم'], ['cancelled', 'إلغاء أو رفض', 'الإلغاء'], ['late', 'تأخر الإرسال أو التسليم', 'التأخر'], ['report', 'ملاحظات وتأخر من البوابة', 'ملاحظات البوابة']];
  /** شجرة فصول: القسم ← المرحلة (باختيار المجموعة كاملة) ← الفصول */
  function classTree(k, sel, CL) {
    const G = new Map();
    CL.forEach(c => { const key = [secShort(c.section_id), c.stage || ''].filter(Boolean).join(' · ') || 'الفصول'; if (!G.has(key)) G.set(key, []); G.get(key).push(c); });
    return `<div class="pp-tree">${[...G].map(([n, L]) => { const got = L.filter(c => sel.includes(c.id)).length;
      return `<div class="pp-g"><label class="pp-all"><input type="checkbox" data-tg ${got === L.length ? 'checked' : ''}> <b>${esc(n)}</b> <span class="small muted">(كل المجموعة)</span></label><div class="fw-chips">${L.map(c => `<label><input type="checkbox" data-tc="${k}" value="${c.id}" ${sel.includes(c.id) ? 'checked' : ''}> ${esc(c.name)}</label>`).join('')}</div></div>`; }).join('')}</div>`;
  }
  function bindTree(el) {
    $$('.pp-g', el).forEach(g => { const all = $('[data-tg]', g), L = $$('[data-tc]', g), sync = () => { const n = L.filter(x => x.checked).length; all.checked = n === L.length; all.indeterminate = n > 0 && n < L.length; };
      all.onchange = () => L.forEach(x => x.checked = all.checked); L.forEach(x => x.onchange = sync); sync(); });
  }
  const PRESETS = [['حارس البوابة', ['view', 'call', 'leave', 'handover']], ['وكيل / موجه طلابي', ['view', 'call', 'leave', 'approve', 'release', 'handover', 'delegates', 'stats', 'reports']], ['مراقب دور', ['view', 'release', 'reports']], ['مدير المدرسة', ['view', 'stats', 'reports']], ['معلم محدد', ['view', 'release']], ['متابع الإحصاءات', ['view', 'stats']]];
  const classList = () => ALL;
  const staffList = () => (S.staff || []).filter(x => x.active !== false).sort((a, b) => (a.full_name || '').localeCompare(b.full_name || '', 'ar'));
  const token = () => { const a = new Uint8Array(18); crypto.getRandomValues(a); return [...a].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join(''); };
  const qrSvg = u => { try { const q = window.qrcode(0, 'M'); q.addData(u); q.make(); return q.createSvgTag({ cellSize: 4, margin: 1, scalable: true }); } catch (_) { return ''; } };
  /** حفظ جزئي فوق الإعدادات الحالية — لا يمسّ بقية المفاتيح */
  async function savePickup(patch, extra) {
    const settings = { ...(S.school.settings || {}), ...(extra || {}), pickup: { ...cfgRaw(), ...patch } };
    const r = await api.updateSchool(S.school.id, { settings }); S.school.settings = (r && r.settings) || settings;
  }
  /* ---------- الأقسام: فصول كل قسم ومنسوبوه ---------- */
  const SEC = () => (S.sections || []);
  const secsOfStaff = id => [...new Set((S.memberships || []).filter(m => m.staff_id === id).map(m => m.section_id))];
  const staffItems = L => L.map(x => { const ss = secsOfStaff(x.id); return [x.id, x.full_name, [ss.map(secShort).filter(Boolean).join('، '), x.job_title || ''].filter(Boolean).join(' · '), ss]; });
  const classItems = L => L.map(x => [x.id, x.name, secShort(x.section_id) + (A.clsShort ? ' · ' + A.clsShort(x) + (A.clsGender(x) === 'g' ? ' بنات' : A.clsGender(x) === 'b' ? ' بنين' : '') : ''), [x.section_id]]);
  /** وصف نطاق فصول بالأقسام: «قسم البنين (كل فصوله)» */
  function scopeText(ids, CL) {
    if (!(ids || []).length) return 'كل الأقسام والفصول';
    return SEC().map(s => { const all = CL.filter(c => c.section_id === s.id), got = all.filter(c => ids.includes(c.id)); return !got.length ? '' : got.length === all.length ? s.name + ' (كل فصوله)' : s.name + ': ' + got.map(c => c.name).join('، '); }).filter(Boolean).join(' · ') || '—';
  }
  /** قائمة منبثقة للاختيار المتعدد ببحث — العنصر [id, الاسم, وصف, أقسامه] */
  function chooser(title, items, selected, done, startSec) {
    const sel = new Set(selected), secs = SEC().length > 1 && items.some(i => i[3]) ? SEC() : [];
    const m = A.modal(`<h3>${esc(title)}</h3><input class="in" id="chQ" placeholder="بحث">${secs.length ? `<div class="pc-tabs" style="margin:8px 0 0">${[['', 'كل الأقسام'], ...secs.map(s => [s.id, s.name])].map(([id, n]) => `<button type="button" data-chs="${id}" aria-selected="${id === (startSec || '')}">${esc(n)}</button>`).join('')}</div>` : ''}<div class="row" style="gap:6px;margin:6px 0"><button class="btn ghost sm" id="chA">اختيار الظاهر</button><button class="btn ghost sm" id="chN">إلغاء الكل</button><span class="small muted" id="chC"></span></div><div class="pc-pick" style="max-height:46vh">${items.map(([id, n, sub, ss]) => `<label data-s="${(ss || []).join(' ')}" data-q="${esc(window.GateKit.norm(n + ' ' + (sub || '')))}"><input type="checkbox" value="${id}" ${sel.has(id) ? 'checked' : ''}>${esc(n)}${sub ? ` <span class="small muted">· ${esc(sub)}</span>` : ''}</label>`).join('')}</div><div class="row" style="margin-top:10px"><button class="btn ok" id="chOk">اعتماد</button></div>`);
    const count = () => $('#chC', m.el).textContent = 'المختار: ' + AR($$('.pc-pick input:checked', m.el).length);
    let sec = secs.length ? (startSec || '') : '';
    const filter = () => { const q = window.GateKit.norm($('#chQ', m.el).value); $$('.pc-pick label', m.el).forEach(l => l.style.display = (!q || l.dataset.q.includes(q)) && (!sec || l.dataset.s.includes(sec)) ? '' : 'none'); };
    $('#chQ', m.el).oninput = filter; filter();
    $$('[data-chs]', m.el).forEach(b => b.onclick = () => { sec = b.dataset.chs; $$('[data-chs]', m.el).forEach(x => x.setAttribute('aria-selected', x === b)); filter(); });
    $('#chA', m.el).onclick = () => { $$('.pc-pick label', m.el).filter(l => l.style.display !== 'none').forEach(l => l.querySelector('input').checked = true); count(); };
    $('#chN', m.el).onclick = () => { $$('.pc-pick input', m.el).forEach(i => i.checked = false); count(); };
    $$('.pc-pick input', m.el).forEach(i => i.onchange = count); count();
    $('#chOk', m.el).onclick = () => { const v = $$('.pc-pick input:checked', m.el).map(i => i.value); m.close(); done(v); };
  }
  async function quickStart(root) {
    const m = A.modal(`<h3>🚀 تشغيل للتجربة</h3><p>يفعّل لوحة البوابة وشاشات الفصول فوراً، وينشئ الروابط الناقصة. لا يظهر شيء لأولياء الأمور.</p>
      <label class="pc-opt"><input type="checkbox" id="qsT" checked><span><b>إظهار تنبيه النداء للمعلمين</b><div class="small muted">يظهر للمعلم نداء طلاب فصله أثناء حصته.</div></span></label><div class="row"><button class="btn ok" id="qsGo">تشغيل الآن</button></div>`);
    $('#qsGo', m.el).onclick = e => A.run(e.currentTarget, async () => {
      await loadClasses(); const c = cfgRaw(), ct = Object.assign({}, c.ctokens || {}); classList().forEach(x => { if (!ct[x.id]) ct[x.id] = token(); });
      const extra = $('#qsT', m.el).checked && (S.school.settings || {}).tfeat?.pcls !== true ? { tfeat: { ...((S.school.settings || {}).tfeat || {}), pcls: true } } : {};
      await savePickup({ gate_on: true, gates: (c.gates || []).length ? c.gates : ['البوابة الرئيسية'], ctokens: ct, token: c.token || token(), cls: { alert: 'full', repeat: 20, esc1: 3, esc2: 6, ...(c.cls || {}), on: true, teacher: true } }, extra);
      m.close(); A.toast('البوابة تعمل الآن', 'ok'); V.pcall(root);
    });
  }
  /* ---------- إعلان على شاشات الفصول و«مفاجأة اليوم» ---------- */
  const pickN = (L, n) => { const a = L.slice(), out = []; while (a.length && out.length < n) { const r = new Uint32Array(1); crypto.getRandomValues(r); out.push(a.splice(r[0] % a.length, 1)[0]); } return out; };
  const endOf = mins => { if (mins) return new Date(Date.now() + mins * 60000).toISOString(); const d = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10); return new Date(d + 'T23:59:00+03:00').toISOString(); };
  async function screenExtras(B) {
    B.innerHTML = '<div class="spinner"></div>';
    const CL = await loadClasses(), stu = (await api.list('students', {})).filter(x => x.active !== false);
    const cname = id => (CL.find(c => c.id === id) || {}).name || '';
    const ann = cfgRaw().ann || {}, sh = cfgRaw().show || {}, live = o => o.until && new Date(o.until) > new Date();
    let annCls = ann.classes || [], poolKind = 'all', poolIds = [], showCls = [];
    const md0 = ann.media || {}; let mt = md0.t || '';
    function annFull(a) { if (!a.full && a.secs == null) return 0; return a.secs === 0 ? -1 : [15, 30, 60].includes(+a.secs) ? +a.secs : 30; }
    if (!document.getElementById('ancss')) document.head.insertAdjacentHTML('beforeend', '<style id="ancss">.an-kinds{display:grid;gap:6px;margin-top:4px}.an-k{display:flex;gap:8px;align-items:flex-start;border:1.5px solid #DCE7F3;border-radius:12px;padding:8px 10px;cursor:pointer;background:#fff;min-height:44px}.an-k:has(input:checked){border-color:#3AB1DB;background:#EAF6FC}.an-k small{display:block;color:#4D6A8F;font-size:12px}.an-pv{margin-top:8px}.an-pv img,.an-pv video{max-width:100%;max-height:200px;border-radius:12px;background:#000}.an-pv iframe{width:100%;aspect-ratio:16/9;border:0;border-radius:12px}</style>');
    const TITLES = ['مفاجأة اليوم', 'طالب اليوم', 'نجم الحصة', 'اختيار للنشاط'];
    const dur = (id, def) => `<select class="in" id="${id}">${[[5, '٥ دقائق'], [15, 'ربع ساعة'], [60, 'ساعة'], [0, 'حتى نهاية اليوم']].map(([v, n]) => `<option value="${v}" ${v === def ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    B.innerHTML = `<div class="pc-grid">
      <div class="pc-box"><h3>📢 إعلان على الشاشات — نص وصورة وفيديو وتنبيه</h3>
        <label class="small" style="display:block">نص الإعلان<textarea class="in" id="anT" rows="2" maxlength="300">${esc(ann.text || '')}</textarea></label>
        <div class="small" style="margin-top:8px"><b>نوع الإعلان</b></div>
        <div class="an-kinds" role="radiogroup" aria-label="نوع الإعلان">${[['', '📢 إعلان عادي', 'شريط أصفر هادئ'], ['alert', '⚠️ تنبيه مهم', 'شريط برتقالي مع نغمة'], ['urgent', '🚨 تنبيه عاجل', 'شريط أحمر وامض ونغمة قوية ونافذة كاملة']].map(([k, n, d]) => `<label class="an-k"><input type="radio" name="anK" value="${k}" ${(ann.kind || '') === k ? 'checked' : ''}><span><b>${n}</b><small>${d}</small></span></label>`).join('')}</div>
        <div class="small" style="margin-top:10px"><b>صورة أو فيديو (اختياري)</b></div>
        <div class="row" style="gap:6px;flex-wrap:wrap" role="group" aria-label="نوع الوسائط">${[['', 'بلا'], ['img', '🖼 صورة'], ['video', '🎬 فيديو'], ['yt', '▶ يوتيوب']].map(([k, n]) => `<button type="button" class="btn ghost sm" data-mt="${k}" aria-pressed="${(md0.t || '') === k}" style="min-height:44px">${n}</button>`).join('')}</div>
        <div id="anMx" ${md0.t ? '' : 'hidden'} style="margin-top:8px">
          <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center"><label class="btn ghost sm" id="anUpL" style="min-height:44px;display:inline-flex;align-items:center">⬆ رفع ملف<input type="file" id="anUp" hidden></label><span class="small muted" id="anUpN"></span></div>
          <label class="small" style="display:block;margin-top:6px"><span id="anUL">أو رابط مباشر</span><input class="in" id="anU" dir="ltr" placeholder="https://" value="${esc(md0.url || '')}"></label>
          <div id="anPv" class="an-pv" aria-live="polite"></div></div>
        <label class="small" style="display:block;margin-top:8px">النافذة الكاملة على الشاشة<select class="in" id="anF">${[[0, 'بلا نافذة — الشريط فقط'], [15, 'تظهر ١٥ ثانية'], [30, 'تظهر ٣٠ ثانية'], [60, 'تظهر دقيقة'], [-1, 'تبقى حتى تُغلق']].map(([v, n]) => `<option value="${v}" ${annFull(ann) === v ? 'selected' : ''}>${n}</option>`).join('')}</select><span class="muted">مع الصورة أو الفيديو تظهر النافذة تلقائياً (٣٠ ثانية إن اخترت «بلا»). وصول نداء يغلقها فوراً.</span></label>
        <label class="small" style="display:block;margin-top:8px">مدة الظهور${dur('anD', 0)}</label>
        <button class="btn ghost sm" id="anC" style="min-height:44px;margin-top:8px"></button>
        <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn ok" id="anGo">نشر الإعلان</button><button class="btn ghost" id="anStop" ${live(ann) && ann.text ? '' : 'disabled'}>إيقافه</button></div>
        <p class="small muted" id="anS" aria-live="polite">${live(ann) && ann.text ? 'ظاهر الآن حتى ' + esc(hm(ann.until)) : 'لا إعلان ظاهر'}</p></div>
      <div class="pc-box"><h3>🎉 مفاجأة اليوم — اختيار عشوائي</h3>
        <label class="small" style="display:block">العنوان<input class="in" id="shT" maxlength="40" list="shTs" value="${esc(sh.title || TITLES[0])}"><datalist id="shTs">${TITLES.map(t => `<option value="${t}">`).join('')}</datalist></label>
        <div class="small" style="margin-top:8px"><b>من يدخل السحب؟</b></div>
        <div class="row" style="gap:6px;flex-wrap:wrap" role="group" aria-label="من يدخل السحب">${[['all', 'الكل'], ['sec', 'قسم'], ['cls', 'فصول'], ['stu', 'طلاب محددون']].map(([k, n]) => `<button class="btn ghost sm" data-pk2="${k}" aria-pressed="${k === 'all'}" style="min-height:44px">${n}</button>`).join('')}</div>
        <p class="small muted" id="shN" aria-live="polite"></p>
        <label class="small" style="display:block">عدد الفائزين<input class="in" type="number" min="1" max="5" id="shK" value="1"></label>
        <label class="small" style="display:block;margin-top:8px">مدة العرض${dur('shD', 5)}</label>
        <label class="pc-opt"><input type="checkbox" id="shX" checked><span><b>استبعاد من فاز سابقاً</b></span></label>
        <button class="btn ghost sm" id="shC" style="min-height:44px"></button>
        <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn ok" id="shGo">🎲 اسحب الآن</button><button class="btn ghost" id="shStop">إيقاف العرض</button></div>
        <div id="shR" aria-live="polite" style="margin-top:10px">${live(sh) && (sh.winners || []).length ? `<b>ظاهر الآن: ${esc(sh.winners.join('، '))}</b>` : ''}</div></div>
    </div>`;
    const where = (el, v) => { $(el, B).textContent = v.length ? `يظهر في ${AR(v.length)} فصل — تغيير` : 'يظهر في كل الشاشات — تحديد فصول'; };
    const pool = () => poolKind === 'all' ? stu : poolKind === 'stu' ? stu.filter(x => poolIds.includes(x.id)) : poolKind === 'cls' ? stu.filter(x => poolIds.includes(x.class_id)) : stu.filter(x => poolIds.includes((CL.find(c => c.id === x.class_id) || {}).section_id));
    const count = () => { $('#shN', B).textContent = `في السحب: ${AR(pool().length)} طالباً`; };
    where('#anC', annCls); where('#shC', showCls); count();
    $('#anC', B).onclick = () => chooser('فصول الإعلان (بلا اختيار = الكل)', classItems(CL), annCls, v => { annCls = v; where('#anC', v); });
    $('#shC', B).onclick = () => chooser('شاشات العرض (بلا اختيار = الكل)', classItems(CL), showCls, v => { showCls = v; where('#shC', v); });
    $$('[data-pk2]', B).forEach(b => b.onclick = () => {
      const k = b.dataset.pk2, set = v => { poolKind = k; poolIds = v; $$('[data-pk2]', B).forEach(q => q.setAttribute('aria-pressed', q === b)); count(); };
      if (k === 'all') return set([]);
      const items = k === 'sec' ? SEC().map(s => [s.id, s.name, '', [s.id]]) : k === 'cls' ? classItems(CL) : stu.map(x => { const c = CL.find(q => q.id === x.class_id) || {}; return [x.id, x.full_name, c.name || '', [c.section_id]]; });
      chooser(k === 'sec' ? 'اختر القسم' : k === 'cls' ? 'اختر الفصول' : 'اختر الطلاب', items, poolKind === k ? poolIds : [], set);
    });
    const ytId = u => { const m = String(u || '').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([\w-]{6,})/); return m ? m[1] : ''; };
    const okUrl = u => /^https:\/\//i.test(u) || (api.demo && /^data:(image|video)\//i.test(u));
    const preview = () => {
      const u = $('#anU', B).value.trim(), pv = $('#anPv', B);
      if (!mt || !u) { pv.innerHTML = ''; return; }
      if (!okUrl(u)) { pv.innerHTML = '<p class="small" style="color:#c62d22">الرابط يجب أن يبدأ بـ https://</p>'; return; }
      pv.innerHTML = mt === 'img' ? `<img src="${esc(u)}" alt="معاينة الصورة">` : mt === 'video' ? `<video src="${esc(u)}" muted controls playsinline></video>` : ytId(u) ? `<iframe src="https://www.youtube-nocookie.com/embed/${esc(ytId(u))}" title="معاينة الفيديو" allowfullscreen></iframe>` : '<p class="small" style="color:#c62d22">لم أتعرف على رابط يوتيوب</p>';
    };
    const syncMt = () => {
      $$('[data-mt]', B).forEach(b => b.setAttribute('aria-pressed', b.dataset.mt === mt));
      $('#anMx', B).hidden = !mt; $('#anUpL', B).style.display = mt === 'yt' ? 'none' : 'inline-flex';
      $('#anUp', B).accept = mt === 'img' ? 'image/*' : 'video/mp4,video/webm,video/quicktime';
      $('#anUL', B).textContent = mt === 'yt' ? 'رابط فيديو يوتيوب' : 'أو رابط مباشر للملف';
      preview();
    };
    $$('[data-mt]', B).forEach(b => b.onclick = () => { mt = b.dataset.mt; syncMt(); });
    $('#anU', B).oninput = preview;
    $('#anUp', B).onchange = e => A.run(null, async () => {
      const f = e.target.files[0]; if (!f) return;
      const lim = mt === 'img' ? 8e6 : 40e6; if (f.size > lim) throw new Error(mt === 'img' ? 'الصورة أكبر من ٨ ميجابايت' : 'الفيديو أكبر من ٤٠ ميجابايت — استخدم رابط يوتيوب للفيديو الطويل');
      $('#anUpN', B).textContent = 'جارٍ الرفع… ' + f.name;
      const url = await api.uploadAsset(f, mt === 'img' ? {} : { keep: true });
      $('#anU', B).value = url; $('#anUpN', B).textContent = '✓ رُفع: ' + f.name; preview();
    });
    syncMt();
    $('#anGo', B).onclick = e => A.run(e.currentTarget, async () => {
      const text = $('#anT', B).value.trim(), u = $('#anU', B).value.trim(), kind = ($('[name="anK"]:checked', B) || {}).value || '';
      if (!text && !(mt && u)) return A.toast('اكتب نص الإعلان أو أضف صورة/فيديو', 'err');
      if (mt && !u) return A.toast('أضف الصورة أو الفيديو، أو اختر «بلا»', 'err');
      if (mt && !okUrl(u)) return A.toast('الرابط يجب أن يبدأ بـ https://', 'err');
      if (mt === 'yt' && !ytId(u)) return A.toast('لم أتعرف على رابط يوتيوب', 'err');
      const f = +$('#anF', B).value, until = endOf(+$('#anD', B).value);
      const ann2 = { id: 'a' + Date.now().toString(36), text: text || (mt === 'img' ? 'صورة' : 'فيديو'), until, classes: annCls, kind, media: mt ? { t: mt, url: u } : null, full: f !== 0 || kind === 'urgent', secs: f === -1 ? 0 : f || 30 };
      await savePickup({ ann: ann2 });
      $('#anS', B).textContent = 'ظاهر الآن حتى ' + hm(until); $('#anStop', B).disabled = false; A.toast('نُشر الإعلان — يظهر على الشاشات خلال ثوانٍ', 'ok');
    });
    $('#anStop', B).onclick = e => A.run(e.currentTarget, async () => { await savePickup({ ann: { ...(cfgRaw().ann || {}), until: new Date().toISOString() } }); $('#anS', B).textContent = 'لا إعلان ظاهر'; A.toast('أُوقف الإعلان', 'ok'); });
    $('#shGo', B).onclick = e => A.run(e.currentTarget, async () => {
      const hist = $('#shX', B).checked ? (cfgRaw().show || {}).hist || [] : [];
      let L = pool().filter(x => !hist.includes(x.id)); if (!L.length) L = pool(); if (!L.length) return A.toast('لا طلاب في السحب', 'err');
      const label = x => x.full_name + (cname(x.class_id) ? ' — ' + cname(x.class_id) : ''), W = pickN(L, Math.min(5, Math.max(1, +$('#shK', B).value || 1)));
      await savePickup({ show: { id: 's' + Date.now(), title: $('#shT', B).value.trim() || TITLES[0], winners: W.map(label), pool: pickN(pool(), 30).map(x => x.full_name), until: endOf(+$('#shD', B).value), classes: showCls, hist: [...hist, ...W.map(x => x.id)].slice(-300) } });
      $('#shR', B).innerHTML = `<b>🎉 ${esc(W.map(label).join('، '))}</b><div class="small muted">يظهر على الشاشات خلال ثوانٍ.</div>`;
    });
    $('#shStop', B).onclick = e => A.run(e.currentTarget, async () => { await savePickup({ show: { ...(cfgRaw().show || {}), until: new Date().toISOString() } }); $('#shR', B).textContent = ''; A.toast('أُوقف العرض', 'ok'); });
  }

  const fwBase = () => () => { if (!document.getElementById('fwcss')) document.head.insertAdjacentHTML('beforeend', '<style id="fwcss">.fw-path{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:8px}.fw-path span{background:#e5f1fb;color:#082B5A;border-radius:999px;padding:4px 10px;font-weight:800;font-size:13px}.fw-path i{font-style:normal;color:#005499}.fw-h{margin:12px 0 4px;color:#005499}.fw-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.fw-chips label{display:flex;gap:6px;align-items:center;min-height:44px;border:1px solid #b9cbe0;border-radius:12px;padding:0 10px;font-size:13px}#fwCls{min-height:44px;margin-top:6px}.pp-sec{border-top:1px solid #DCE7F3;padding-top:10px;margin-top:10px}.pp-sec>b{color:#082B5A}.pp-tree{display:grid;gap:8px;margin-top:8px;max-height:300px;overflow:auto}.pp-g{border:1px solid #DCE7F3;border-radius:12px;padding:8px;background:#F6F9FD}.pp-all{display:flex;gap:8px;align-items:center;min-height:36px}[hidden].pp-tree,#ppC[hidden],#ppNC[hidden]{display:none}</style>'); };
  /* ---------- وضع التجمع آخر اليوم (settings.pickup.gather) ---------- */
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const ryd = () => { const d = new Date(Date.now() + 3 * 3600e3), iso = d.toISOString(); return { d: iso.slice(0, 10), hm: iso.slice(11, 16), dw: d.getUTCDay() }; };
  const gGroups = () => JSON.parse(JSON.stringify((cfgRaw().gather || {}).groups || []));
  /* جدول الأسبوع: {يوم: {m:'time'|'bell', from, to, off}} — المجموعات القديمة (days/from/to) تُقرأ كأوقات ثابتة */
  const gWeek = g => { if (g.week && typeof g.week === 'object') return g.week; const w = {}; (g.days || []).forEach(d => { if (g.from) w[d] = { m: 'time', from: g.from, to: g.to || '' }; }); return w; };
  /* نفس منطق الدالة pickup_gather في القاعدة */
  const gState = g => {
    const t = ryd();
    if (g.on === t.d) return 'manual';
    if (!g.auto || g.off === t.d) return '';
    const x = gWeek(g)[t.dw]; if (!x) return '';
    if (x.m === 'time' && x.from && t.hm >= x.from && t.hm < (x.to || '24:00')) return 'auto';
    if (x.m === 'bell' && g.bon === t.d && t.hm < (x.to || '24:00')) return 'bell';
    return '';
  };
  const gSecs = (g, CL) => SEC().filter(s => (CL || []).some(c => c.section_id === s.id && (g.classes || []).includes(c.id)));
  const hm12 = m => { const h = Math.floor(m / 60) % 24; return AR((h % 12 || 12) + ':' + String(m % 60).padStart(2, '0')) + (h < 12 ? ' ص' : ' م'); };
  const isoOf = dw => { const t = ryd(), base = new Date(t.d + 'T00:00:00Z'); base.setUTCDate(base.getUTCDate() + ((dw - t.dw + 7) % 7)); return base.toISOString().slice(0, 10); };
  /* نهاية آخر حصة بالجدول المعتمد لكل قسم في ذلك اليوم (+ التقديم/التأخير) — للعرض فقط؛ الشاشة تحسبها بنفسها */
  const bellText = (g, CL, dw, off) => {
    const iso = isoOf(dw), out = gSecs(g, CL).map(s => {
      let p = null; try { p = A.bell && A.bell.dayPlan ? A.bell.dayPlan(s, iso) : null; } catch (_) { }
      const P = p && (p.items || []).filter(x => x.k === 'p');
      return (s.short_name || s.name) + ': ' + (P && P.length ? hm12(P[P.length - 1].to + (+off || 0)) : 'لا حصص');
    });
    return out.join(' · ') || 'اختر الفصول';
  };
  const gSave = L => savePickup({ gather: { ...(cfgRaw().gather || {}), groups: L } });
  const GSP = [['view', 'عرض النداءات'], ['call', 'إرسال النداء'], ['release', 'تأكيد خروج الطالب'], ['handover', 'تأكيد التسليم'], ['leave', 'طلب استئذان']];
  /* «التجميع الآن» لمن يمنحه المالك (who لكل مجموعة — sql/161): المالك دائماً، وغيره لمجموعاته فقط */
  const canG = g => isOwner() || !!(S.me && (g.who || []).includes(S.me.id));
  const isGStaff = g => !!(S.me && (g.staff || []).includes(S.me.id));
  A.gatherAllowed = () => isOwner() || gGroups().some(g => canG(g) || isGStaff(g));
  async function gToggle(id) {
    const L = gGroups(), g = L.find(x => x.id === id); if (!g) return;
    const t = ryd();
    const start = !gState(g); if (start && !(g.classes || []).length) return A.toast('اختر فصول المجموعة أولاً', 'err');
    if (!api.demo) { const pk = await api.rpc('pickup_gather_toggle', { p_group: id, p_start: start }); if (pk) S.school.settings = { ...(S.school.settings || {}), pickup: pk }; Object.assign(g, (gGroups().find(x => x.id === id) || {})); }
    else { if (!start) { g.on = ''; g.off = t.d; } else { g.on = t.d; g.off = ''; } await gSave(L); } A.toast(gState(g) ? 'بدأ التجمع — كل شاشات المجموعة تعرض كل النداءات خلال ثوانٍ' : 'انتهى التجمع — عادت كل شاشة لفصلها', 'ok');
  }
  const newGroup = (name, classes) => ({ id: 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, classes, screens: [], auto: false, week: { 0: { m: 'bell', off: 0 }, 1: { m: 'bell', off: 0 }, 2: { m: 'bell', off: 0 }, 3: { m: 'bell', off: 0 }, 4: { m: 'bell', off: 0 } }, on: '', off: '' });
  const gCss = () => { if (!document.getElementById('gacss')) document.head.insertAdjacentHTML('beforeend', '<style id="gacss">.ga-bar{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}.ga-bar .btn,.ga-card .btn{min-height:48px}.ga-now{font-size:17px;font-weight:900}.ga-card{border:1px solid #DCE7F3;border-radius:16px;padding:14px;background:#fff;min-width:0}.ga-card.live{border:2px solid #2E8B57;background:#F2FAF5}.ga-card h3{margin:0;color:#082B5A;overflow-wrap:anywhere}.ga-card label.f{display:block;margin-top:8px}.ga-card .pp-tree{max-height:260px}.ga-wk{display:grid;gap:8px;margin-top:8px}.ga-day{border:1px solid #DCE7F3;border-radius:12px;padding:8px;background:#F6F9FD;display:grid;grid-template-columns:76px minmax(0,1fr);gap:6px 8px;align-items:center}.ga-day>b{color:#082B5A}.ga-day .in{min-height:44px}.ga-dx{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px;align-items:end}.ga-dx label{flex:1 1 120px;min-width:0}.ga-pv{grid-column:1/-1;color:#005499;font-weight:800;font-size:13px}.ga-dx[hidden],.ga-pv[hidden]{display:none}.ga-help{border:1px solid #DCE7F3;border-radius:12px;padding:6px 12px;margin-bottom:10px;background:#fff}.ga-help summary{min-height:44px;line-height:44px;cursor:pointer;font-weight:800;color:#005499}.ga-help li{margin:4px 0;line-height:1.8}.ga-hint{grid-column:1/-1;font-size:12px;color:#405670}@media(max-width:480px){.ga-day{grid-template-columns:1fr}}.ga-sum{font-size:13px;color:#405670;margin-top:6px}</style>'); };
  /* «التجميع الآن» لكل قسم/مجموعة أعلى لوحة البوابة */
  function gatherBar(B, before) {
    gCss();
    const bar = document.createElement('div'); bar.className = 'ga-bar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'التجميع'); B.insertBefore(bar, before);
    const draw = async () => {
      const CL = await loadClasses(), L0 = gGroups(), L = L0.filter(canG);
      const free = !isOwner() ? [] : SEC().filter(s => { const all = CL.filter(c => c.section_id === s.id); return all.length && !L0.some(g => all.every(c => (g.classes || []).includes(c.id))); });
      bar.innerHTML = L.map(g => `<button type="button" class="btn ga-now ${gState(g) ? 'ghost' : 'ok'}" data-gq="${esc(g.id)}">${gState(g) ? '⏹ إنهاء التجمع — ' : '🚩 التجميع الآن — '}${esc(g.name)}</button>`).join('')
        + free.map(s => `<button type="button" class="btn ga-now ok" data-gnew="${s.id}">🚩 التجميع الآن — ${esc(s.name)}</button>`).join('');
      $$('[data-gq]', bar).forEach(b => b.onclick = () => A.run(b, async () => { await gToggle(b.dataset.gq); await draw(); }));
      $$('[data-gnew]', bar).forEach(b => b.onclick = () => A.run(b, async () => {
        const s = SEC().find(x => x.id === b.dataset.gnew), g = newGroup(s.name, CL.filter(c => c.section_id === s.id).map(c => c.id));
        g.on = ryd().d; await gSave([...gGroups(), g]); A.toast('بدأ التجمع — ' + s.name, 'ok'); await draw();
      }));
    };
    draw().catch(() => { });
  }
  async function gatherTab(B) {
    B.innerHTML = '<div class="spinner"></div>';
    const CL = await loadClasses(); gCss();
    const base = fwBase();
    const nDays = Math.max(5, ...SEC().map(s => +s.days || 5));
    const dayRow = (g, d, x) => `<div class="ga-day" data-gday="${d}"><b>${DAYS[d]}</b><select class="in" data-gm aria-label="التجمع يوم ${DAYS[d]}"><option value="">لا تجمع تلقائي (بالزر فقط)</option><option value="bell" ${x.m === 'bell' ? 'selected' : ''}>بالجدول المعتمد</option><option value="time" ${x.m === 'time' ? 'selected' : ''}>وقت محدد</option></select>
      <div class="ga-dx" data-gbx ${x.m === 'bell' ? '' : 'hidden'}><label class="small">تقديم أو تأخير<select class="in" data-goff>${[-30, -20, -15, -10, -5, 0, 5, 10, 15, 20, 30].map(v => `<option value="${v}" ${(+x.off || 0) === v ? 'selected' : ''}>${v ? (v < 0 ? 'قبلها بـ ' : 'بعدها بـ ') + AR(Math.abs(v)) + ' د' : 'عند النهاية تماماً'}</option>`).join('')}</select></label><label class="small">ينتهي (فارغ = آخر اليوم)<input class="in" type="time" data-gto2 value="${esc(x.m === 'bell' ? x.to || '' : '')}"></label></div>
      <div class="ga-dx" data-gtx ${x.m === 'time' ? '' : 'hidden'}><label class="small">من الساعة<input class="in" type="time" data-gf value="${esc(x.from || '13:00')}"></label><label class="small">إلى (فارغ = آخر اليوم)<input class="in" type="time" data-go value="${esc(x.m === 'time' ? x.to || '' : '')}"></label></div>
      <div class="ga-hint" data-ghint>${x.m === 'bell' ? 'يبدأ تلقائياً مع نهاية آخر حصة بالجدول المعتمد.' : x.m === 'time' ? 'يبدأ تلقائياً في الساعة المحددة.' : 'لا يبدأ هذا اليوم إلا بزر «التجميع الآن».'}</div>
      <div class="ga-pv" data-gpv ${x.m === 'bell' ? '' : 'hidden'}>يبدأ ${DAYS[d]} القادم: ${esc(bellText(g, CL, d, x.off))}</div></div>`;
    const sumOf = g => { const w = gWeek(g), L = Object.keys(w).filter(d => w[d] && w[d].m).map(Number).sort(); return L.length ? L.map(d => DAYS[d] + ' ' + (w[d].m === 'bell' ? 'بالجدول' : AR(w[d].from || ''))).join('، ') : 'لا أيام'; };
    const draw = () => {
      const L = gGroups();
      B.innerHTML = `<div class="pc-note">وقت التجمع آخر اليوم: تعرض شاشات المجموعة نداءات <b>كل فصولها</b> مع اسم الفصل. شغّله بزر <b>«التجميع الآن»</b>، أو تلقائياً لكل يوم: <b>حسب الجدول المعتمد</b> لقسم كل شاشة (نهاية آخر حصة ± دقائق) أو <b>بوقت محدد</b>. بعد انتهائه تعود كل شاشة لفصلها. <b>كل قسم له تجمعه وزره مستقلاً</b> (الأهلي وحده والعالمي وحده)، أو <b>«تجمع مشترك لعدة أقسام»</b> (مثل الأهلي بنين + العالمي بنين). ومن كل بطاقة تحدد <b>من يملك «التجميع الآن»</b> فيظهر له الزر أعلى «لوحة البوابة» لمجموعته فقط.</div>
        <details class="ga-help"><summary>كيف تعمل الإعدادات؟</summary><ol>
          <li><b>«التجميع الآن»:</b> يبدأ التجمع فوراً لهذا القسم حتى تضغط «إنهاء التجمع» (لليوم نفسه فقط). تجده هنا وأعلى «لوحة البوابة».</li>
          <li><b>التشغيل التلقائي:</b> اختر لكل يوم طريقته:
            <ul><li><b>بالجدول المعتمد:</b> يبدأ عند نهاية آخر حصة في الجدول الزمني المعتمد للقسم ذلك اليوم، ويمكنك تقديمه أو تأخيره بالدقائق. يتغير تلقائياً إن عدّلت الجدول، ولا يعمل في الإجازات.</li>
            <li><b>وقت محدد:</b> ساعة تكتبها لذلك اليوم.</li><li><b>لا تجمع تلقائي:</b> لا يبدأ في ذلك اليوم إلا بالزر.</li></ul></li>
          <li><b>«ينتهي»:</b> ساعة انتهاء التجمع، وإن تركته فارغاً يستمر حتى آخر اليوم أو حتى تضغط «إنهاء».</li>
          <li><b>الفصول والشاشات:</b> فصول القسم كلها افتراضياً، ويمكنك حصر العرض في شاشات معينة مثل شاشة مكان التجمع.</li></ol></details>
        <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:10px">${SEC().filter(s => { const all = CL.filter(c => c.section_id === s.id); return all.length && !L.some(g => all.every(c => (g.classes || []).includes(c.id))); }).map(s => `<button type="button" class="btn sm ok" data-gs="${s.id}">⚙️ تجهيز تجمع ${esc(s.name)}</button>`).join('')}${SEC().filter(s => new Set(CL.filter(c => c.section_id === s.id).map(c => c.stage || '')).size > 1).map(s => `<button type="button" class="btn ghost sm" data-gstg="${s.id}">🧩 تقسيم ${esc(s.short_name || s.name)} بالمراحل (كل مرحلة في مكان)</button>`).join('')}<button type="button" class="btn ghost sm" data-gs="">+ مجموعة مخصصة (مرحلة أو فصول أو أكثر من قسم)</button>${SEC().length > 1 ? '<button type="button" class="btn ghost sm" data-gmix>+ تجمع مشترك لعدة أقسام</button>' : ''}</div>
        <div class="pc-grid">${L.map((g, i) => { const st = gState(g), w = gWeek(g), days = [...new Set([...Array.from({ length: nDays }, (_, d) => d), ...Object.keys(w).filter(d => w[d] && w[d].m).map(Number)])].sort(); return `<div class="ga-card ${st ? 'live' : ''}" data-g="${i}">
          <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><h3 class="grow">${esc(g.name)}</h3><span class="pill ${st ? 'st-approved' : 'st-returned'}">${st === 'manual' ? 'يعمل — بزر التجميع' : st === 'bell' ? 'يعمل — بالجدول' : st === 'auto' ? 'يعمل — بالوقت' : g.auto ? (g.off === ryd().d ? 'أُوقف لليوم' : 'تلقائي') : 'يدوي فقط'}</span></div>
          <button type="button" class="btn ga-now ${st ? 'ghost' : 'ok'}" data-gt style="width:100%;margin-top:10px">${st ? '⏹ إنهاء التجمع' : '🚩 التجميع الآن'}</button>
          <label class="small f">اسم المجموعة (يظهر على الشاشة)<input class="in" data-gn maxlength="60" value="${esc(g.name)}"></label>
          <label class="small f">📍 مكان التجمع (يظهر على الشاشة)<input class="in" data-gp maxlength="60" placeholder="مثل: الساحة الكبرى، صالة الابتدائي" value="${esc(g.place || '')}"></label>
          <label class="pc-opt" style="margin-top:8px"><input type="checkbox" data-ga ${g.auto ? 'checked' : ''}><span><b>تشغيل تلقائي</b><div class="small muted">لكل يوم طريقته: بالجدول المعتمد أو بوقت محدد.</div></span></label>
          <div data-gw ${g.auto ? '' : 'hidden'}><div class="ga-sum">${esc(sumOf(g))}</div><div class="ga-wk">${days.map(d => dayRow(g, d, w[d] || {})).join('')}</div><button type="button" class="btn ghost sm" data-gcp style="margin-top:8px">نسخ إعداد الأحد لباقي الأيام</button></div>
          <details ${(g.classes || []).length ? '' : 'open'}><summary style="min-height:44px;line-height:44px;cursor:pointer"><b>الفصول:</b> <span class="small">${(g.classes || []).length ? esc(scopeText(g.classes, CL)) : 'لم تُحدَّد'}</span></summary>${classTree('ga' + i, g.classes || [], CL)}</details>
          <button type="button" class="btn ghost sm" data-gwho style="margin-top:8px">${(g.who || []).length ? '🚩 يملك «التجميع الآن»: ' + esc((g.who || []).map(id => (staffList().find(x => x.id === id) || {}).full_name).filter(Boolean).join('، ')) : '🚩 من يملك «التجميع الآن»؟ (المالك فقط الآن)'}</button>
          <button type="button" class="btn ghost sm" data-gst style="margin-top:8px">${(g.staff || []).length ? '👥 مسؤولو المكان والحراس: ' + esc((g.staff || []).map(id => (staffList().find(x => x.id === id) || {}).full_name).filter(Boolean).join('، ')) : '👥 مسؤولو المكان والحراس (لا أحد بعد)'}</button>
          <div class="ga-sp" ${(g.staff || []).length ? '' : 'hidden'}><div class="small muted" style="margin-top:6px">صلاحياتهم على فصول المجموعة أثناء التجمع فقط، ويصلهم إشعار نداءاتها:</div><div class="fw-chips" role="group" aria-label="صلاحيات مسؤولي المكان">${GSP.map(([k, n]) => `<label><input type="checkbox" data-gsp="${k}" ${(g.sperms || ['view', 'release', 'handover']).includes(k) ? 'checked' : ''}> ${n}</label>`).join('')}</div></div>
          <button type="button" class="btn ghost sm" data-gsc style="margin-top:8px">${(g.screens || []).length ? 'تظهر على ' + AR(g.screens.length) + ' شاشة محددة' : 'تظهر على كل شاشات هذه الفصول'}</button>
          <div class="row" style="gap:6px;margin-top:10px"><button type="button" class="btn ok" data-gv>حفظ</button><button type="button" class="btn ghost" data-gx>حذف</button></div></div>`; }).join('') || '<div class="small muted">لا مجموعات بعد — أضف مجموعة من الأزرار أعلاه.</div>'}</div>`;
      base();
      const add = async (name, classes) => { await gSave([...gGroups(), newGroup(name, classes)]); draw(); };
      $$('[data-gs]', B).forEach(b => b.onclick = () => A.run(b, async () => { const s = SEC().find(x => x.id === b.dataset.gs); await add(s ? s.name : 'مجموعة تجمع', s ? CL.filter(c => c.section_id === s.id).map(c => c.id) : []); }));
      $$('[data-gstg]', B).forEach(b => b.onclick = () => A.run(b, async () => {
        const s = SEC().find(x => x.id === b.dataset.gstg), L0 = CL.filter(c => c.section_id === s.id), stages = [...new Set(L0.map(c => c.stage || 'بلا مرحلة'))];
        const ok = await A.confirmBox(`<p>سيُنشأ لـ«${esc(s.name)}» ${AR(stages.length)} مجموعات تجمع، لكل مرحلة مجموعة بمكانها وزرها ومسؤوليها:</p><ul>${stages.map(st => `<li><b>${esc(st)}</b> — ${AR(L0.filter(c => (c.stage || 'بلا مرحلة') === st).length)} فصلاً</li>`).join('')}</ul><p class="small muted">يمكنك بعدها دمج مرحلتين أو نقل فصول بين المجموعات من بطاقة كل مجموعة. المجموعة القديمة للقسم كاملاً تبقى كما هي، واحذفها إن لم تعد تحتاجها.</p>`, 'إنشاء المجموعات');
        if (!ok) return;
        const add = stages.map(st => { const g = newGroup('تجمع ' + st.replace(/^ال/, '') + ' — ' + (s.short_name || s.name), L0.filter(c => (c.stage || 'بلا مرحلة') === st).map(c => c.id)); g.id += st.length; return g; });
        await gSave([...gGroups(), ...add]); A.toast('أُنشئت ' + AR(add.length) + ' مجموعات — حدّد مكان كل مجموعة ومسؤوليها ثم اضغط حفظ', 'ok'); draw();
      }));
      const mx = $('[data-gmix]', B); if (mx) mx.onclick = () => chooser('الأقسام التي تتجمع معاً (مثل الأهلي بنين + العالمي بنين)', SEC().map(x => [x.id, x.name, AR(CL.filter(c => c.section_id === x.id).length) + ' فصلاً']), [], v => { if (v.length < 2) return A.toast('اختر قسمين على الأقل', 'err'); const ss = SEC().filter(x => v.includes(x.id)); A.run(null, async () => { await add('تجمع ' + ss.map(x => x.short_name || x.name).join(' + '), CL.filter(c => v.includes(c.section_id)).map(c => c.id)); A.toast('أُنشئ تجمع مشترك — راجع مواعيده واضغط حفظ', 'ok'); }); });
      $$('[data-g]', B).forEach(card => {
        const i = +card.dataset.g, g = L[i];
        bindTree(card);
        const readWeek = () => { const w = {}; $$('[data-gday]', card).forEach(r => { const m = $('[data-gm]', r).value; if (m === 'bell') w[r.dataset.gday] = { m, off: +$('[data-goff]', r).value || 0, to: $('[data-gto2]', r).value }; else if (m === 'time') w[r.dataset.gday] = { m, from: $('[data-gf]', r).value || '13:00', to: $('[data-go]', r).value }; }); return w; };
        const read = () => { const n = { ...g, name: $('[data-gn]', card).value.trim() || g.name, place: $('[data-gp]', card).value.trim(), auto: $('[data-ga]', card).checked, week: readWeek(), classes: $$('[data-tc]', card).filter(x => x.checked).map(x => x.value) }; if ($$('[data-gsp]', card).length) n.sperms = $$('[data-gsp]', card).filter(x => x.checked).map(x => x.dataset.gsp); delete n.days; delete n.from; delete n.to; return n; };
        const put = async () => {
          const n = read(), bad = Object.entries(n.week).find(([, x]) => x.m === 'time' && x.to && x.to <= x.from);
          if (bad) { A.toast(`${DAYS[bad[0]]}: وقت النهاية يجب أن يكون بعد البداية`, 'err'); return false; }
          if (n.auto && !Object.keys(n.week).length) { A.toast('حدّد يوماً واحداً على الأقل للتشغيل التلقائي', 'err'); return false; }
          if (n.auto !== !!g.auto || JSON.stringify(n.week) !== JSON.stringify(gWeek(g))) n.off = ''; // تغيير المواعيد يلغي «أُوقف لليوم»
          const M = gGroups(); M[i] = n; await gSave(M); return true;
        };
        $('[data-ga]', card).onchange = e => { $('[data-gw]', card).hidden = !e.target.checked; };
        $$('[data-gday]', card).forEach(r => {
          const sync = () => { const m = $('[data-gm]', r).value; $('[data-gbx]', r).hidden = m !== 'bell'; $('[data-gtx]', r).hidden = m !== 'time'; $('[data-gpv]', r).hidden = m !== 'bell'; $('[data-ghint]', r).textContent = m === 'bell' ? 'يبدأ تلقائياً مع نهاية آخر حصة بالجدول المعتمد.' : m === 'time' ? 'يبدأ تلقائياً في الساعة المحددة.' : 'لا يبدأ هذا اليوم إلا بزر «التجميع الآن».'; $('[data-gpv]', r).textContent = 'يبدأ ' + DAYS[+r.dataset.gday] + ' القادم: ' + bellText({ classes: $$('[data-tc]', card).filter(x => x.checked).map(x => x.value) }, CL, +r.dataset.gday, $('[data-goff]', r).value); };
          $('[data-gm]', r).onchange = sync; $('[data-goff]', r).onchange = sync;
        });
        $('[data-gcp]', card).onclick = () => { const R = $$('[data-gday]', card), src = R[0]; R.slice(1).forEach(r => { ['[data-gm]', '[data-goff]', '[data-gto2]', '[data-gf]', '[data-go]'].forEach(k => { $(k, r).value = $(k, src).value; }); $('[data-gm]', r).onchange(); }); A.toast('نُسخ — اضغط حفظ', 'ok'); };
        $('[data-gv]', card).onclick = e => A.run(e.currentTarget, async () => { if (await put()) { A.toast('حُفظت', 'ok'); draw(); } });
        $('[data-gt]', card).onclick = e => A.run(e.currentTarget, async () => { if (await put()) { await gToggle(g.id); draw(); } });
        $('[data-gwho]', card).onclick = () => chooser('من يملك زر «التجميع الآن» لـ«' + g.name + '» (يظهر له أعلى لوحة البوابة)', staffItems(staffList().filter(x => !x.is_owner)), g.who || [], v => { g.who = v; put().then(ok => { if (ok) { A.toast(v.length ? 'حُفظ: يملك الزر ' + AR(v.length) + ' شخص' : 'حُفظ: الزر للمالك فقط', 'ok'); draw(); } }).catch(e => A.toast(e.message, 'err')); });
        $('[data-gst]', card).onclick = () => chooser('مسؤولو «' + g.name + '» وحراسه — يرون نداءات فصولها ويتصرفون فيها أثناء التجمع', staffItems(staffList().filter(x => !x.is_owner)), g.staff || [], v => { g.staff = v; put().then(ok => { if (ok) { A.toast(v.length ? 'حُفظ: ' + AR(v.length) + ' مسؤول للمكان' : 'حُفظ: بلا مسؤولين', 'ok'); draw(); } }).catch(e => A.toast(e.message, 'err')); });
        $('[data-gsc]', card).onclick = () => chooser('الشاشات التي تعرض التجمع (بلا اختيار = شاشات فصوله)', classItems(CL), g.screens || [], v => { g.screens = v; put().then(ok => { if (ok) draw(); }).catch(e => A.toast(e.message, 'err')); });
        $('[data-gx]', card).onclick = async () => { if (!(await A.confirmBox('حذف هذه المجموعة؟', 'حذف', true))) return; const M = gGroups(); M.splice(i, 1); try { await gSave(M); draw(); } catch (e) { A.toast(e.message, 'err'); } };
      });
    };
    draw();
  }

  async function gateSettings(B, root) {
    const c = cfg(), roles = JSON.parse(JSON.stringify(cfgRaw().roles || [])), tf = (S.school.settings || {}).tfeat || {};
    const staff = staffList(), CL = await loadClasses();
    const fw = cfgRaw().flow || {};
    let GRD = [], ROSTER = null;
    B.innerHTML = `<div class="pc-note">خطوات التشغيل: ① «تشغيل للتجربة» ② أضف رابط حارس ③ افتح رابط فصل على شاشة الفصل ④ أسند الأدوار لمن يعتمد الاستئذان.</div>
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:10px"><button class="btn ok" id="gsQuick">🚀 تشغيل للتجربة</button><button class="btn ghost" id="gsCards">🪪 طباعة بطاقات أولياء الأمور (QR)</button></div>
      <div class="pc-grid">
        <div class="pc-box"><h3>البوابة</h3>
          <label class="pc-opt"><input type="checkbox" id="gsOn" ${c.gate_on ? 'checked' : ''}><span><b>تشغيل لوحة البوابة والنداء</b><div class="small muted">مستقل عن بوابة أولياء الأمور.</div></span></label>
          <div class="small" style="margin-top:6px"><b>البوابات</b></div>
          <div id="gsGL" class="gs-gl" aria-live="polite"></div>
          <div class="row" style="gap:6px;margin-top:6px;flex-wrap:nowrap"><input class="in" id="gsGN" maxlength="40" placeholder="اسم بوابة جديدة — مثل: البوابة الشرقية" aria-label="اسم بوابة جديدة"><button type="button" class="btn sm" id="gsGA" style="min-height:44px;white-space:nowrap">+ إضافة</button></div>
          <textarea class="in" id="gsGates" hidden>${esc((c.gates || []).join('\n'))}</textarea>
          <div class="row" style="gap:8px;margin-top:8px;align-items:center;flex-wrap:wrap"><button type="button" class="btn ok sm" id="gsGS" style="min-height:44px">💾 حفظ البوابات</button><span class="small" id="gsGM" aria-live="polite"></span></div>
          <label class="small" style="display:block;margin-top:8px">يُعدّ متأخراً بعد (دقيقة)<input class="in" type="number" min="1" max="60" id="gsLate" value="${+c.late || 5}"></label>
          <label class="small" style="display:block;margin-top:8px">نغمة شاشة الفصل<select class="in" id="gsSnd">${[['bells', 'أجراس (مميزة)'], ['chime', 'رنين هادئ'], ['urgent', 'تنبيه قوي'], ['soft', 'خافتة']].map(([k, n]) => `<option value="${k}" ${(c.sound || 'bells') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <label class="pc-opt" style="margin-top:8px"><input type="checkbox" id="gsOff" ${c.offline !== false ? 'checked' : ''}><span><b>العمل دون اتصال</b><div class="small muted">تُحفظ إجراءات الحارس على جهازه وتُزامن تلقائياً.</div></span></label>
          <label class="pc-opt"><input type="checkbox" id="gsShow" ${tf.pcall ? 'checked' : ''}><span><b>إظهار صفحة «النداء» لأصحاب الأدوار</b><div class="small muted">تظهر في قائمتهم لمن أسندت لهم دوراً فقط.</div></span></label>
          <div class="small" style="margin-top:10px"><b>المستلمون</b></div>
          <label class="small" style="display:block">البطاقات الثابتة (سطر لكل بطاقة)<textarea class="in" id="gsQk" rows="3">${esc(((c.people || {}).quick || ['الأب', 'الأم', 'السائق']).join('\n'))}</textarea></label>
          <label class="small" style="display:block">صلات «شخص آخر» (سطر لكل صلة)<textarea class="in" id="gsRels" rows="4">${esc(((c.people || {}).rels || ['عم', 'خال', 'أخ', 'جد', 'سائق', 'قريب']).join('\n'))}</textarea></label>
          <label class="pc-opt"><input type="checkbox" id="gsSaveP" ${(c.people || {}).save ? 'checked' : ''}><span><b>من يسلّم يستطيع حفظ الشخص الجديد</b><div class="small muted">يشمل الحارس. بدونه يسجَّله لمرة واحدة، والحفظ لأصحاب صلاحية «المفوضين».</div></span></label>
          <label class="pc-opt"><input type="checkbox" id="gsPhReq" ${(c.people || {}).phone_req ? 'checked' : ''}><span><b>رقم الجوال إلزامي لـ«شخص آخر»</b></span></label>
          <label class="pc-opt"><input type="checkbox" id="gsRep" ${(c.rep || {}).on !== false ? 'checked' : ''}><span><b>رصد التأخر والملاحظات من البوابة</b><div class="small muted">تصل لأصحاب صلاحية «متابعة التأخر والملاحظات» أو «الموافقة على الاستئذان».</div></span></label>
          <label class="small" style="display:block">أنواع الملاحظات (سطر لكل نوع)<textarea class="in" id="gsCats" rows="4">${esc(((c.rep || {}).cats || REPCATS).join('\n'))}</textarea></label>
          <button class="btn ok" id="gsSave">حفظ</button></div>
        <div class="pc-box" id="gsFlow"><h3>خط سير النداء</h3>
          <div id="fwPath" class="fw-path" aria-live="polite"></div>
          <div class="small fw-h"><b>١ · طلب الاستئذان</b></div>
          <label class="pc-opt"><input type="checkbox" id="gsDirect" ${c.direct ? 'checked' : ''}><span><b>النداء مباشرة بلا موافقة</b><div class="small muted">يظهر على شاشة الفصل فوراً دون انتظار اعتماد.</div></span></label>
          <div id="fwExc"><div class="small muted">ويبقى بحاجة لموافقة مع ذلك:</div>
            <button type="button" class="btn ghost sm" id="fwCls"></button>
            <div class="fw-chips" role="group" aria-label="أسباب تحتاج موافقة">${(c.reasons || DEF.reasons).map(r => `<label><input type="checkbox" data-nr="${esc(r)}" ${(fw.need_reasons || []).includes(r) ? 'checked' : ''}> ${esc(r)}</label>`).join('')}</div></div>
          <label class="small" style="display:block">الإخوة عند اختيار طالب<select class="in" id="fwSib">${[['suggest', 'يُقترحون (بضغطة «ضمّ الكل»)'], ['auto', 'يُختارون معه تلقائياً'], ['off', 'لا يظهرون']].map(([v, n]) => `<option value="${v}" ${(fw.sib || 'suggest') === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <div class="small fw-h"><b>٢ · خروج الطالب من الفصل</b></div>
          <label class="pc-opt"><input type="checkbox" id="fwRel" ${c.stages.release !== false ? 'checked' : ''}><span><b>مرحلة «خرج من الفصل»</b><div class="small muted">يؤكدها المعلم من شاشة الفصل أو صاحب الصلاحية.</div></span></label>
          <label class="pc-opt"><input type="checkbox" id="fwNeed" ${fw.need_release ? 'checked' : ''}><span><b>لا يُسلَّم قبل تأكيد خروجه</b></span></label>
          <div class="small fw-h"><b>٣ · التسليم</b></div>
          <label class="pc-opt"><input type="checkbox" id="fwPer" ${fw.need_person !== false ? 'checked' : ''}><span><b>اختيار المستلم إلزامي</b></span></label>
          <div class="small fw-h"><b>الاستعجال</b></div>
          <label class="pc-opt"><input type="checkbox" id="fwUrge" ${fw.urge !== false ? 'checked' : ''}><span><b>زر «⚡ استعجال»</b></span></label>
          <label class="small" style="display:block">أقل مدة بين استعجالين<select class="in" id="fwGap">${[[0, 'بلا قيد'], [30, '٣٠ ثانية'], [60, 'دقيقة'], [120, 'دقيقتان'], [300, '٥ دقائق']].map(([v, n]) => `<option value="${v}" ${+(fw.urge_gap || 0) === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <div class="small fw-h"><b>شاشة الفصل</b></div>
          <label class="small" style="display:block">يبقى النداء المكتمل ظاهراً<select class="in" id="fwDone">${[[1, 'دقيقة'], [3, '٣ دقائق'], [5, '٥ دقائق'], [10, '١٠ دقائق'], [30, 'نصف ساعة']].map(([v, n]) => `<option value="${v}" ${+(fw.done_min || 3) === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <label class="pc-opt"><input type="checkbox" id="fwWho" ${fw.who !== false ? 'checked' : ''}><span><b>إظهار اسم من سلّم الطالب</b></span></label>
          <button class="btn ok" id="gsSave2">حفظ خط السير</button></div>
        <div class="pc-box" style="grid-column:span 1"><h3>الأدوار والصلاحيات</h3><p class="small muted" style="margin:0 0 8px">يمكن إسناد أكثر من دور للشخص الواحد، وحصر الدور في فصول محددة (مراقب دور).</p>
          <button class="btn sm" id="gsStats" style="min-height:44px;margin-bottom:8px">📊 من يرى الإحصاءات</button><div id="gsRoles"></div><div class="row" style="gap:6px;flex-wrap:wrap">${PRESETS.map(([n], i) => `<button class="btn ghost sm" data-pre="${i}">+ ${n}</button>`).join('')}<button class="btn ghost sm" data-pre="-1">+ دور مخصص</button></div></div>
        <div class="pc-box" id="gsVis" style="grid-column:1/-1"><h3>👁 ظهور النداء بين الأقسام</h3>
          <div class="an-kinds" role="radiogroup" aria-label="ظهور النداء بين الأقسام">${[['sec', 'كل قسم لمنسوبيه (موصى به)', 'نداءات قسم البنات لا تظهر إلا لمنسوبات البنات، ونداءات البنين لمنسوبي البنين. الأهلي بنين والعالمي بنين قسم واحد افتراضياً.'], ['all', 'الكل يرى الكل', 'كل من له صلاحية في النداء يرى نداءات كل الأقسام.']].map(([k, n, d]) => `<label class="an-k"><input type="radio" name="gsVM" value="${k}" ${((c.secvis || {}).mode || 'sec') === k ? 'checked' : ''}><span><b>${n}</b><small>${d}</small></span></label>`).join('')}</div>
          <p class="small muted" style="margin:8px 0">لتغيير الأقسام التي تُعامل كقسم واحد: <a href="#/secgroups">تجميع الأقسام والصلاحيات</a>. وحسابك يرى كل الأقسام دائماً.</p>
          <button type="button" class="btn ghost sm" id="gsVX" style="min-height:44px"></button>
          <div class="row" style="gap:8px;margin-top:8px;align-items:center"><button type="button" class="btn ok sm" id="gsVS" style="min-height:44px">💾 حفظ الظهور</button><span class="small" id="gsVM2" aria-live="polite"></span></div></div>
        <div class="pc-box" id="gsPeople" style="grid-column:1/-1"><h3>لكل شخص: ما يظهر له وما يصله</h3><p class="small muted" style="margin:0 0 8px">حدّد لكل موظف فصوله (ابتدائي، متوسط، فصول بعينها) والإشعارات التي تصله. من لا تضبطه يبقى على ما تحدده أدواره.</p>
          <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:8px"><select class="in" id="ppAdd" aria-label="اختيار موظف" style="max-width:320px"><option value="">+ ضبط موظف…</option>${staff.map(x => `<option value="${x.id}">${esc(x.full_name)}</option>`).join('')}</select></div><div id="ppList" class="pc-grid"></div></div>
        <div class="pc-box" style="grid-column:1/-1"><h3>روابط الحراس <span class="small muted">(بلا حساب بريد — رابط خاص + رمز دخول)</span></h3><div id="gsG"><div class="spinner"></div></div><button class="btn sm" id="gsAdd">+ حارس جديد</button></div>
      </div>`;
    let needCls = [...(fw.need_classes || [])];
    fwBase()();
    if (!document.getElementById('gsglcss')) document.head.insertAdjacentHTML('beforeend', '<style id="gsglcss">.gs-gl{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}.gs-gl span{display:inline-flex;align-items:center;gap:6px;border:1.5px solid #C9D7EC;border-radius:999px;padding:4px 6px 4px 12px;background:#F4F8FC;font-weight:700;color:#082B5A}.gs-gl button{border:0;background:#fde8e6;color:#c62d22;border-radius:50%;width:30px;height:30px;cursor:pointer;font:inherit}.gs-gl em{font-style:normal;color:#5b6b7f}.gs-dirty{color:#B45309;font-weight:800}.gs-ok{color:#1F6B43;font-weight:800}</style>');
    let GATES = [...(c.gates || [])], gSaved = JSON.stringify(GATES);
    const gDraw = () => {
      $('#gsGates', B).value = GATES.join('\n');
      $('#gsGL', B).innerHTML = GATES.length ? GATES.map((g, i) => `<span>🚪 ${esc(g)}<button type="button" data-gdel="${i}" aria-label="حذف ${esc(g)}">✕</button></span>`).join('') : '<em>لا بوابات بعد — أضف أول بوابة</em>';
      const dirty = JSON.stringify(GATES) !== gSaved, m = $('#gsGM', B); m.className = 'small ' + (dirty ? 'gs-dirty' : ''); m.textContent = dirty ? '● تغييرات لم تُحفظ — اضغط «حفظ البوابات»' : (GATES.length ? '✓ محفوظة' : '');
      $$('[data-gdel]', B).forEach(b => b.onclick = () => { GATES.splice(+b.dataset.gdel, 1); gDraw(); });
    };
    const gAdd = () => { const v = $('#gsGN', B).value.trim().replace(/\s+/g, ' '); if (!v) return A.toast('اكتب اسم البوابة', 'err'); if (GATES.includes(v)) return A.toast('البوابة موجودة', 'err'); if (GATES.length >= 12) return A.toast('١٢ بوابة كحد أقصى', 'err'); GATES.push(v); $('#gsGN', B).value = ''; gDraw(); $('#gsGN', B).focus(); };
    $('#gsGA', B).onclick = gAdd; $('#gsGN', B).onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); gAdd(); } };
    $('#gsGS', B).onclick = e => A.run(e.currentTarget, async () => { if ($('#gsGN', B).value.trim()) gAdd(); await savePickup({ gates: GATES.slice(0, 12) }); gSaved = JSON.stringify(GATES); gDraw(); const m = $('#gsGM', B); m.className = 'small gs-ok'; m.textContent = '✓ حُفظت البوابات (' + AR(GATES.length) + ')'; A.toast('حُفظت البوابات', 'ok'); });
    gDraw();
    const path = () => {
      const on = id => $(id, B).checked;
      $('#fwPath', B).innerHTML = ['📝 طلب', on('#gsDirect') ? null : '✅ موافقة', '📣 نداء', on('#fwRel') ? '🚶 خرج' : null, '🤝 تسليم'].filter(Boolean).map(x => `<span>${x}</span>`).join('<i aria-hidden="true">←</i>');
      $('#fwExc', B).hidden = !on('#gsDirect'); $('#fwNeed', B).disabled = !on('#fwRel'); $('#fwGap', B).disabled = !on('#fwUrge');
      $('#fwCls', B).textContent = needCls.length ? `فصول تحتاج موافقة (${AR(needCls.length)})` : 'تحديد فصول تحتاج موافقة';
    };
    ['#gsDirect', '#fwRel', '#fwUrge'].forEach(id => $(id, B).onchange = path); path();
    $('#fwCls', B).onclick = () => chooser('فصول تبقى بحاجة لموافقة', classItems(CL), needCls, v => { needCls = v; path(); });
    const flow = () => ({ need_classes: needCls, need_reasons: $$('[data-nr]', B).filter(x => x.checked).map(x => x.dataset.nr), need_release: $('#fwNeed', B).checked, need_person: $('#fwPer', B).checked, urge: $('#fwUrge', B).checked, urge_gap: +$('#fwGap', B).value, done_min: +$('#fwDone', B).value, who: $('#fwWho', B).checked, sib: $('#fwSib', B).value });
    const syncShow = () => { const ids = [...new Set([...roles.flatMap(r => r.staff || []), ...(c.staff.approve || []), ...(c.staff.gate || [])])]; const st = S.school.settings || {}; return $('#gsShow', B).checked ? { tfeat: { ...(st.tfeat || {}), pcall: 'some' }, tfeatTo: { ...(st.tfeatTo || {}), pcall: ids } } : { tfeat: { ...(st.tfeat || {}), pcall: false } }; };
    const persist = async () => { await savePickup({ gate_on: $('#gsOn', B).checked, gates: $('#gsGates', B).value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 12), late: Math.min(60, Math.max(1, +$('#gsLate', B).value || 5)), sound: $('#gsSnd', B).value, offline: $('#gsOff', B).checked, direct: $('#gsDirect', B).checked, flow: flow(), stages: { ...(cfgRaw().stages || {}), release: $('#fwRel', B).checked }, roles, people: { quick: $('#gsQk', B).value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 8), rels: $('#gsRels', B).value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 12), save: $('#gsSaveP', B).checked, phone_req: $('#gsPhReq', B).checked }, rep: { on: $('#gsRep', B).checked, cats: $('#gsCats', B).value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 12) } }, syncShow()); };
    $('#gsSave', B).onclick = $('#gsSave2', B).onclick = e => A.run(e.currentTarget, async () => { await persist(); gSaved = JSON.stringify(GATES); gDraw(); A.toast('حُفظت', 'ok'); });
    let visEx = [...((c.secvis || {}).ex || [])];
    const visBtn = () => { $('#gsVX', B).textContent = visEx.length ? '⭐ يرون كل الأقسام استثناءً: ' + visEx.map(id => (staff.find(x => x.id === id) || {}).full_name).filter(Boolean).join('، ') : '⭐ استثناء: أشخاص يرون نداءات كل الأقسام (لا أحد)'; };
    visBtn(); if (!document.getElementById('ancss')) document.head.insertAdjacentHTML('beforeend', '<style id="ancss">.an-kinds{display:grid;gap:6px;margin-top:4px}.an-k{display:flex;gap:8px;align-items:flex-start;border:1.5px solid #DCE7F3;border-radius:12px;padding:8px 10px;cursor:pointer;background:#fff;min-height:44px}.an-k:has(input:checked){border-color:#3AB1DB;background:#EAF6FC}.an-k small{display:block;color:#4D6A8F;font-size:12px}</style>');
    $('#gsVX', B).onclick = () => chooser('من يرى نداءات كل الأقسام؟', staffItems(staff.filter(x => !x.is_owner)), visEx, v => { visEx = v; visBtn(); $('#gsVM2', B).className = 'small gs-dirty'; $('#gsVM2', B).textContent = '● لم يُحفظ بعد'; });
    $$('[name="gsVM"]', B).forEach(r => r.onchange = () => { $('#gsVM2', B).className = 'small gs-dirty'; $('#gsVM2', B).textContent = '● لم يُحفظ بعد'; });
    $('#gsVS', B).onclick = e => A.run(e.currentTarget, async () => { const mode = ($('[name="gsVM"]:checked', B) || {}).value || 'sec'; await savePickup({ secvis: { mode, ex: visEx } }); $('#gsVM2', B).className = 'small gs-ok'; $('#gsVM2', B).textContent = '✓ حُفظ الظهور'; A.toast('حُفظ ظهور النداء بين الأقسام', 'ok'); });
    const draw = () => {
      $('#gsRoles', B).innerHTML = roles.map((r, i) => `<div class="pc-card" style="--c:#005499"><b>${esc(r.name)}</b>
        <div class="m">${(r.perms || []).map(p => (PERM.find(q => q[0] === p) || [p, p])[1]).join(' · ') || 'بلا صلاحيات'}</div>
        <div class="m">من منسوبي المنصة: ${(r.staff || []).length ? esc(r.staff.map(id => (staff.find(q => q.id === id) || {}).full_name || '').filter(Boolean).join('، ')) : GRD.length && /حارس/.test(r.name) ? 'لا أحد (لا يلزم)' : '<b style="display:inline;color:#a85d00">لم يُحدَّد أحد</b>'}</div>
        ${/حارس/.test(r.name) && GRD.length ? `<div class="m" style="color:#1f6b42">✓ حراس الروابط: ${esc(GRD.map(g => g.name).join('، '))} — يُضبط كل منهم من «روابط الحراس» بالأسفل</div>` : ''}
        <div class="m">النطاق: ${esc(scopeText(r.classes, CL))}</div>
        <div class="acts"><button class="btn sm" data-rs="${i}">الأشخاص</button><button class="btn ghost sm" data-rp="${i}">الصلاحيات</button><button class="btn ghost sm" data-rc="${i}">الفصول</button><button class="btn ghost sm" data-rn="${i}">الاسم</button><button class="btn ghost sm" data-rd="${i}">حذف</button></div></div>`).join('') || '<div class="small muted" style="margin-bottom:8px">لا أدوار بعد — أضف دوراً من الأزرار.</div>';
      const after = async () => { draw(); try { await persist(); A.toast('حُفظ الدور', 'ok'); } catch (e) { A.toast(e.message, 'err'); } };
      $$('[data-rs]', B).forEach(b => b.onclick = () => { const r = roles[+b.dataset.rs]; chooser('أشخاص دور «' + r.name + '»', staffItems(staff), r.staff || [], v => { r.staff = v; after(); }); });
      $$('[data-rp]', B).forEach(b => b.onclick = () => { const r = roles[+b.dataset.rp]; chooser('صلاحيات «' + r.name + '»', PERM, r.perms || [], v => { r.perms = v; after(); }); });
      $$('[data-rc]', B).forEach(b => b.onclick = () => { const r = roles[+b.dataset.rc]; chooser('فصول «' + r.name + '» (بلا اختيار = الكل)', classItems(CL), r.classes || [], v => { r.classes = v; after(); }); });
      $$('[data-rn]', B).forEach(b => b.onclick = () => { const r = roles[+b.dataset.rn], m = A.modal(`<h3>اسم الدور</h3><input class="in" id="rnI" maxlength="60" value="${esc(r.name)}"><div class="row" style="margin-top:10px"><button class="btn ok" id="rnOk">حفظ</button></div>`); $('#rnOk', m.el).onclick = () => { r.name = $('#rnI', m.el).value.trim() || r.name; m.close(); after(); }; });
      $$('[data-rd]', B).forEach(b => b.onclick = async () => { if (!(await A.confirmBox('حذف هذا الدور؟', 'حذف', true))) return; roles.splice(+b.dataset.rd, 1); after(); });
    };
    draw();
    const people = () => {
      const sc = cfgRaw().scope || {}, st = cfgRaw().staff || {};
      const ids = [...new Set([...Object.keys(sc), ...roles.flatMap(r => r.staff || []), ...(st.approve || []), ...(st.gate || [])])].filter(id => staff.some(x => x.id === id));
      $('#ppList', B).innerHTML = ids.map(id => { const e = sc[id], who = staff.find(x => x.id === id);
        return `<div class="pc-card" style="--c:${e ? '#2E8B57' : '#9bb0c9'}"><b>${esc(who.full_name)}</b>
          <div class="m">الأدوار: ${esc(roles.filter(r => (r.staff || []).includes(id)).map(r => r.name).join('، ') || '—')}</div>
          <div class="m">يظهر له: ${e && (e.classes || []).length ? esc(scopeText(e.classes, CL)) : 'حسب أدواره'}</div>
          <div class="m">يصله: ${!e ? 'حسب أدواره' : esc(EVS.filter(([k]) => (e.events || []).includes(k)).map(x => x[2]).join('، ') || 'لا شيء') + (e.nclasses ? ' — ' + esc(scopeText(e.nclasses, CL)) : '')}</div>
          <div class="acts"><button class="btn sm" data-pp="${id}">تعديل</button></div></div>`; }).join('') || '<div class="small muted">لم تُسند أدوار بعد.</div>';
      $$('[data-pp]', B).forEach(b => b.onclick = () => personEdit(b.dataset.pp));
    };
    const personEdit = id => {
      const who = staff.find(x => x.id === id); if (!who) return;
      const e = (cfgRaw().scope || {})[id], st = cfgRaw().staff || {}, mine = roles.filter(r => (r.staff || []).includes(id)), has = p => mine.some(r => (r.perms || []).includes(p));
      const gateS = (st.gate || []).includes(id), apprS = (st.approve || []).includes(id);
      const dflt = { requested: apprS || has('approve'), called: gateS || apprS || has('release'), released: gateS || has('handover'), late: gateS || apprS, report: has('reports') || has('approve') };
      const ev = e ? e.events || [] : EVS.map(x => x[0]).filter(k => dflt[k]);
      const m = A.modal(`<h3>${esc(who.full_name)}</h3>
        <div class="pp-sec"><b>أدواره</b><div class="fw-chips">${roles.map((r, i) => `<label><input type="checkbox" data-pr="${i}" ${(r.staff || []).includes(id) ? 'checked' : ''}> ${esc(r.name)}</label>`).join('') || '<span class="small muted">لا أدوار — أضفها من «الأدوار والصلاحيات».</span>'}</div></div>
        <div class="pp-sec"><b>الفصول التي تظهر له</b><div class="fw-chips"><label><input type="radio" name="ppS" value="all" ${e && (e.classes || []).length ? '' : 'checked'}> حسب أدواره</label><label><input type="radio" name="ppS" value="some" ${e && (e.classes || []).length ? 'checked' : ''}> فصول أحددها</label></div><div id="ppC">${classTree('c', (e && e.classes) || [], CL)}</div></div>
        <div class="pp-sec"><b>الإشعارات التي تصله</b><div class="fw-chips">${EVS.map(([k, n]) => `<label><input type="checkbox" data-ev="${k}" ${ev.includes(k) ? 'checked' : ''}> ${n}</label>`).join('')}</div>
          <label class="pc-opt" style="margin-top:8px"><input type="checkbox" id="ppPop" ${!e || e.popup !== false ? 'checked' : ''}><span><b>التنبيه المنبثق بصوت داخل المنصة عند النداء</b></span></label>
          <div class="fw-chips"><label><input type="radio" name="ppN" value="same" ${e && e.nclasses ? '' : 'checked'}> لنفس الفصول</label><label><input type="radio" name="ppN" value="some" ${e && e.nclasses ? 'checked' : ''}> إشعارات لفصول أخرى أحددها</label></div><div id="ppNC">${classTree('n', (e && e.nclasses) || [], CL)}</div></div>
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn ok" id="ppOk">حفظ</button>${e ? '<button class="btn ghost" id="ppReset">إعادته لما تحدده أدواره</button>' : ''}</div>`, { cls: 'wide' });
      const q = x => $(x, m.el), val = n => m.el.querySelector(`input[name=${n}]:checked`).value;
      const show = () => { q('#ppC').hidden = val('ppS') !== 'some'; q('#ppNC').hidden = val('ppN') !== 'some'; };
      $$('input[type=radio]', m.el).forEach(r => r.onchange = show); show(); bindTree(m.el);
      const save = async (entry, btn) => A.run(btn, async () => {
        $$('[data-pr]', m.el).forEach(c => { const r = roles[+c.dataset.pr], L = new Set(r.staff || []); c.checked ? L.add(id) : L.delete(id); r.staff = [...L]; });
        const sc = { ...(cfgRaw().scope || {}) }; if (entry) sc[id] = entry; else delete sc[id];
        await savePickup({ scope: sc }); await persist(); m.close(); draw(); people(); A.toast('حُفظت صلاحيات ' + who.full_name, 'ok'); });
      q('#ppOk').onclick = ev2 => {
        const pick = k => $$(`[data-tc="${k}"]:checked`, m.el).map(x => x.value);
        const classes = val('ppS') === 'some' ? pick('c') : [], nclasses = val('ppN') === 'some' ? pick('n') : null;
        if (val('ppS') === 'some' && !classes.length) return A.toast('حدّد فصلاً واحداً على الأقل', 'err');
        if (nclasses && !nclasses.length) return A.toast('حدّد فصول الإشعارات، أو اختر «لنفس الفصول»', 'err');
        save({ classes, nclasses, events: $$('[data-ev]', m.el).filter(x => x.checked).map(x => x.dataset.ev), popup: q('#ppPop').checked }, ev2.currentTarget);
      };
      if (q('#ppReset')) q('#ppReset').onclick = ev2 => save(null, ev2.currentTarget);
    };
    $('#ppAdd', B).onchange = e => { const id = e.target.value; e.target.value = ''; if (id) personEdit(id); };
    people();
    $('#gsStats', B).onclick = () => { const NM = 'متابعة الإحصاءات', cur = roles.find(r => r.name === NM);
      chooser('حسابات ترى إحصاءات النداء', staffItems(staff), (cur && cur.staff) || [], async v => { const i = roles.findIndex(r => r.name === NM); if (!v.length) { if (i >= 0) roles.splice(i, 1); } else if (i >= 0) roles[i].staff = v; else roles.push({ name: NM, perms: ['view', 'stats'], staff: v, classes: [] });
        draw(); try { await persist(); A.toast('حُفظ', 'ok'); } catch (e) { A.toast(e.message, 'err'); } }); };
    $$('[data-pre]', B).forEach(b => b.onclick = () => { const p = PRESETS[+b.dataset.pre] || ['دور جديد', ['view']]; roles.push({ id: Math.random().toString(36).slice(2, 9), name: p[0], perms: p[1].slice(), staff: [], classes: [] }); draw(); const i = roles.length - 1; chooser('أشخاص دور «' + p[0] + '»', staffItems(staff), [], async v => { roles[i].staff = v; draw(); await persist(); A.toast('أُضيف الدور', 'ok'); }); });
    $('#gsQuick', B).onclick = () => quickStart(root);
    $('#gsCards', B).onclick = cards;
    // روابط الحراس
    const gurl = g => base() + 'gate.html?t=' + g.token;
    const guards = async () => {
      let L; try { L = await gcall('guards'); if (L && L.error) throw new Error(window.GateKit.ERR[L.error] || L.error); } catch (e) { $('#gsG', B).innerHTML = A.emptyBox('تعذّر التحميل', esc(e.message)); return; }
      GRD = L.filter(g => g.active); draw();
      if (!ROSTER) { try { const R = await gcall('roster'); ROSTER = Array.isArray(R) ? R : []; } catch (_) { ROSTER = []; } }
      const gates = $('#gsGates', B).value.split('\n').map(x => x.trim()).filter(Boolean);
      const sees = g => { const ids = g.classes || [], n = ROSTER.filter(s => !ids.length || ids.includes(s.c)).length;
        return `<div class="small"><b>يرى في صفحته:</b> ${esc(scopeText(ids, CL))} · ${AR(n)} طالباً</div><div class="small muted">يستطيع: ${esc((g.perms || []).map(p => (PERM.find(q => q[0] === p) || [p, p])[1]).join(' · ') || 'لا شيء')}</div>${n ? '' : '<div class="small" style="color:#a85d00">⚠ لا طلاب مسجلين في نطاقه</div>'}${g.gate && !gates.includes(g.gate) ? `<div class="small" style="color:#a85d00">⚠ «${esc(g.gate)}» ليست في أسماء البوابات — أضفها أو عدّل الحارس</div>` : ''}`; };
      const off = L.length && !cfgRaw().gate_on ? '<div class="pc-note" role="alert">⏸ البوابة متوقفة، فلن يعمل النداء عند الحارس. <button class="btn ok sm" id="gsOnNow">تفعيل وحفظ الآن</button></div>' : '';
      $('#gsG', B).innerHTML = off + L.map((g, i) => `<div class="cl-row"><div><b>${esc(g.name)}</b>${g.active ? '' : ' <span class="pill st-returned">موقوف</span>'}<div class="small muted">${g.gate ? '🚪 ' + esc(g.gate) + ' · ' : ''}${g.seen ? 'آخر دخول ' + esc(new Date(g.seen).toLocaleString('ar-SA')) : 'لم يدخل بعد'}</div>${sees(g)}
        <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><a class="btn sm" href="${gurl(g)}" target="_blank" rel="noopener">فتح</a><button class="btn ghost sm" data-gc="${i}">نسخ الرابط</button><button class="btn ghost sm" data-ge="${i}">تعديل / الرمز</button><button class="btn ghost sm" data-gd="${i}">حذف</button></div></div><div class="qr" aria-hidden="true">${qrSvg(gurl(g))}</div></div>`).join('') || '<div class="small muted" style="margin-bottom:8px">لا حراس بعد.</div>';
      const onNow = $('#gsOnNow', B); if (onNow) onNow.onclick = e => A.run(e.currentTarget, async () => { $('#gsOn', B).checked = true; await persist(); A.toast('البوابة تعمل الآن', 'ok'); guards(); });
      $$('[data-gc]', B).forEach(b => b.onclick = () => navigator.clipboard.writeText(gurl(L[+b.dataset.gc])).then(() => A.toast('نُسخ رابط الحارس', 'ok')));
      $$('[data-ge]', B).forEach(b => b.onclick = () => guardForm(L[+b.dataset.ge]));
      $$('[data-gd]', B).forEach(b => b.onclick = async () => { if (!(await A.confirmBox('حذف هذا الرابط؟ يتوقف فوراً.', 'حذف', true))) return; await gcall('guard_del', { id: L[+b.dataset.gd].id }); guards(); });
    };
    function guardForm(g) {
      const gates = $('#gsGates', B).value.split('\n').map(x => x.trim()).filter(Boolean);
      let perms = (g && g.perms) || ['view', 'call', 'leave', 'handover'], classes = (g && g.classes) || [];
      const m = A.modal(`<h3>${g ? 'تعديل الحارس' : 'حارس جديد'}</h3><label class="small">الاسم<input class="in" id="gfN" maxlength="80" value="${esc(g ? g.name : '')}"></label>
        <label class="small" style="display:block;margin-top:8px">رمز الدخول (٤–٨ أرقام)${g ? ' — اتركه فارغاً ليبقى' : ''}<input class="in" id="gfP" inputmode="numeric" maxlength="8" autocomplete="off" dir="ltr"></label>
        <label class="small" style="display:block;margin-top:8px">البوابة<select class="in" id="gfG"><option value="">—</option>${gates.map(x => `<option ${g && g.gate === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
        ${SEC().length > 1 ? `<div class="small" style="margin-top:8px">الأقسام التي يخدمها (اختر أكثر من قسم إن كانت المداخل مشتركة)</div><div class="fw-chips" id="gfS" role="group" aria-label="الأقسام">${SEC().filter(s => CL.some(c => c.section_id === s.id)).map(s => `<label><input type="checkbox" data-gfs value="${s.id}"> ${esc(s.name)}</label>`).join('')}</div>` : ''}
        <div class="small muted" id="gfSee" style="margin-top:4px"></div>
        <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><button class="btn ghost sm" id="gfPm">الصلاحيات</button><button class="btn ghost sm" id="gfCl">الفصول</button></div>
        ${g ? `<label class="pc-opt" style="margin-top:8px"><input type="checkbox" id="gfA" ${g.active ? 'checked' : ''}><span><b>الرابط يعمل</b></span></label><label class="pc-opt"><input type="checkbox" id="gfR"><span><b>تجديد الرابط</b><div class="small muted">يتوقف الرابط القديم.</div></span></label>` : ''}
        <div class="row" style="margin-top:10px"><button class="btn ok" id="gfOk">حفظ</button></div>`);
      const secSync = () => { $$('[data-gfs]', m.el).forEach(x => { const all = CL.filter(c => c.section_id === x.value); x.checked = !!classes.length && all.every(c => classes.includes(c.id)); }); $('#gfSee', m.el).textContent = 'سيرى: ' + scopeText(classes, CL); };
      $$('[data-gfs]', m.el).forEach(x => x.onchange = () => { const on = $$('[data-gfs]', m.el).filter(y => y.checked).map(y => y.value); classes = CL.filter(c => on.includes(c.section_id)).map(c => c.id); secSync(); });
      secSync();
      $('#gfPm', m.el).onclick = () => chooser('صلاحيات الحارس', PERM, perms, v => perms = v);
      $('#gfCl', m.el).onclick = () => chooser('فصول الحارس (بلا اختيار = الكل)', classItems(CL), classes, v => { classes = v; secSync(); });
      $('#gfOk', m.el).onclick = e => A.run(e.currentTarget, async () => {
        const r = await gcall('guard_save', { id: g && g.id, name: $('#gfN', m.el).value.trim(), pin: $('#gfP', m.el).value.trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)), gate: $('#gfG', m.el).value, perms, classes, active: g ? $('#gfA', m.el).checked : true, renew: g ? $('#gfR', m.el).checked : false });
        if (r && r.error) throw new Error(window.GateKit.ERR[r.error] || r.error);
        let on = ''; if (!g && !cfgRaw().gate_on) { $('#gsOn', B).checked = true; await persist(); on = ' وفُعّلت البوابة'; }
        m.close(); A.toast('حُفظ' + on + ' — انسخ الرابط وأرسله للحارس مع رمزه', 'ok'); guards();
      });
    }
    $('#gsAdd', B).onclick = () => guardForm(null);
    guards();
  }
  function cards() {
    const CL = ALL;
    chooser('بطاقات أي الفصول؟', classItems(CL), [], async ids => {
      if (!ids.length) return;
      const R = await gcall('roster'); if (R.error) return A.toast('تعذّر', 'err');
      const seen = new Set(), out = [];
      R.filter(s => ids.includes(s.c)).forEach(s => { const key = s.f ? 'FM:' + s.f : 'PK:' + s.id; if (seen.has(key)) return; seen.add(key); out.push({ code: 'DINA' + key, kids: s.f ? R.filter(q => q.f === s.f) : [s] }); });
      if (!out.length) return A.toast('لا طلاب في الفصول المختارة', 'err');
      A.printDoc('بطاقات استلام الطلاب', 'تُسلَّم لولي الأمر ويمسحها الحارس — لا تغني عن التحقق من هوية المستلم', `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${out.map(k => `<div style="border:2px solid #082B5A;border-radius:14px;padding:10px;display:flex;gap:10px;align-items:center;break-inside:avoid"><div style="width:110px;flex:none">${qrSvg(k.code)}</div><div style="text-align:start"><b style="color:#005499">بطاقة استلام</b>${k.kids.map(q => `<div style="font-weight:800">${esc(q.n)}</div><div style="font-size:11px">${esc((CL.find(x => x.id === q.c) || {}).name || '')}</div>`).join('')}</div></div>`).join('')}</div>`, false);
    });
  }

  /* ---------- السجل ---------- */
  async function log(B) {
    const d1 = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
    B.innerHTML = `<div class="row" style="gap:8px;margin-bottom:10px;flex-wrap:wrap;align-items:flex-end"><label class="small">من <input class="in" type="date" id="lgF" value="${d1}" style="width:auto"></label><label class="small">إلى <input class="in" type="date" id="lgT" value="${today()}" style="width:auto"></label><button class="btn" id="lgGo">عرض</button><button class="btn ghost" id="lgX">Excel</button></div><div id="lgL"></div>`;
    let L = [];
    const dur = (a, b) => a && b ? Math.round((new Date(b) - new Date(a)) / 60000) : null;
    const sinceReq = x => ['done', 'handed'].includes(x.status) ? dur((((x.trail || []).find(t => t.st === 'requested') || (x.trail || [])[0]) || {}).at || x.at, x.done_at) : null;
    const go = async () => { $('#lgL', B).innerHTML = '<div class="spinner"></div>'; try { L = await rpc('pickup_list', { p_from: $('#lgF', B).value, p_to: $('#lgT', B).value }) || []; } catch (e) { $('#lgL', B).innerHTML = A.emptyBox('تعذّر التحميل', esc(e.message)); return; }
      const sg = (a, b) => { const v = L.map(x => { const t = {}; (x.trail || []).forEach(q => { t[q.st] = t[q.st] || q; }); return t[a] && t[b] ? (new Date(t[b].at) - new Date(t[a].at)) / 6e4 : null; }).filter(q => q != null && q >= 0); return v.length ? Math.round(10 * v.reduce((p, q) => p + q, 0) / v.length) / 10 : null; };
      const tv = L.map(sinceReq).filter(x => x != null), tot = tv.length ? Math.round(tv.reduce((a, b) => a + b, 0) / tv.length) : null;
      const done = L.filter(x => x.status === 'done'), w = done.map(x => dur(x.called_at, x.done_at)).filter(x => x != null), avg = w.length ? Math.round(w.reduce((a, b) => a + b, 0) / w.length) : null;
      $('#lgL', B).innerHTML = `<div class="pal-k" style="margin-bottom:10px"><div class="k"><b>${AR(L.length)}</b>طلب</div><div class="k ok"><b>${AR(done.length)}</b>سُلّم</div><div class="k bad"><b>${AR(L.filter(x => x.status === 'rejected').length)}</b>مرفوض</div><div class="k info"><b>${tot == null ? '—' : AR(tot) + ' د'}</b>متوسط الطلب ← الاستلام</div><div class="k info"><b>${avg == null ? '—' : AR(avg) + ' د'}</b>متوسط النداء ← التسليم</div><div class="k info"><b>${sg('called', 'released') == null ? '—' : AR(sg('called', 'released')) + ' د'}</b>متوسط النداء ← خروج الطالب</div><div class="k info"><b>${sg('released', 'handed') == null ? (sg('released', 'done') == null ? '—' : AR(sg('released', 'done')) + ' د') : AR(sg('released', 'handed')) + ' د'}</b>متوسط الخروج ← التسليم</div><div class="k ${L.filter(x => (x.trail || []).some(t => t.st === 'late')).length ? 'bad' : 'ok'}"><b>${AR(L.filter(x => (x.trail || []).some(t => t.st === 'late')).length)}</b>طلبات تأخّرت (تصعيد)</div></div>
        <div class="scroll"><table class="tbl"><thead><tr><th>اليوم</th><th>الطالب</th><th>السبب</th><th>المستلم</th><th>الحالة</th><th>المراحل</th></tr></thead><tbody>${L.map(x => `<tr><td class="small">${esc(x.day)}</td><td style="text-align:start"><b>${esc(x.student)}</b><div class="small muted">${esc(x.class || '')}</div></td><td>${esc(x.reason || '')}</td><td>${esc(x.person || '')}</td><td><span class="pill" style="background:${(ST[x.status] || ST.requested)[2]};color:${(ST[x.status] || ST.requested)[1]}">${(ST[x.status] || [x.status])[0]}</span>${(h => h && h.name ? `<div class="small muted">سلّمه: ${esc(h.name)}</div>` : '')((x.trail || []).slice().reverse().find(t => t.st === 'done' || t.st === 'handed'))}${sinceReq(x) != null ? `<div class="small">⏱ الطلب ← الاستلام: ${AR(sinceReq(x))} د</div>` : ''}${(x.trail || []).filter(t => ['requested', 'rejected', 'cancelled'].includes(t.st) && t.name).map(t => `<div class="small muted">${{ requested: 'طلبه', rejected: 'رفضه', cancelled: 'ألغاه' }[t.st]}: ${esc(t.name)}${t.st !== 'requested' && t.note ? ' — ' + esc(t.note) : ''}</div>`).join('')}</td><td class="small" style="text-align:start"><div class="pc-trail">${tlChips(x.trail)}</div></td></tr>`).join('') || `<tr><td colspan="6">${A.emptyBox('لا طلبات في الفترة')}</td></tr>`}</tbody></table></div>`; };
    $('#lgGo', B).onclick = go; await go();
    $('#lgX', B).onclick = () => { if (!window.XLSX || !L.length) return A.toast('لا بيانات', 'err'); const ws = XLSX.utils.json_to_sheet(L.map(x => { const t = {}; (x.trail || []).forEach(s => t[s.st] = s); return { 'اليوم': x.day, 'الطالب': x.student, 'الفصل': x.class, 'السبب': x.reason, 'المستلم': x.person, 'جوال ولي الأمر': x.phone || '', 'الحالة': (ST[x.status] || [x.status])[0], 'الطلب': hm((t.requested || {}).at), 'طلبه': (t.requested || {}).name || '', 'رفضه': (t.rejected || {}).name || '', 'ألغاه': (t.cancelled || {}).name || '', 'سبب الرفض / الإلغاء': (t.cancelled || t.rejected || {}).note || '', 'الاعتماد': hm((t.approved || {}).at), 'المعتمِد': (t.approved || {}).name || '', 'النداء': hm(x.called_at), 'دقائق من الطلب حتى الاستلام': sinceReq(x) ?? '', 'خرج من الفصل': hm(x.released_at), 'التسليم': hm(x.done_at), 'سلّمه': (t.done || {}).name || '', 'ظهر على شاشة الفصل': hm((t.seen || {}).at), 'أرسل الطالب': (t.released || {}).name || '', 'تصعيد تأخر': (x.trail || []).some(q => q.st === 'late') ? 'نعم' : '', 'المسافة عند آخر موقع (م)': x.dist ?? '' }; })); ws['!views'] = [{ RTL: true }]; const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'الاستئذان'); XLSX.writeFile(wb, `سجل الاستئذان ${$('#lgF', B).value} - ${$('#lgT', B).value}.xlsx`); };
  }

  /* ---------- الإعدادات (المالك) ---------- */
  /** يستخرج الإحداثيات من رابط خرائط جوجل أو نص «lat, lng» */
  A.parseLatLng = t => { const s = decodeURIComponent(String(t || '')); let m = s.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/) || s.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/) || s.match(/[?&](?:q|query|ll|destination|daddr)=(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/) || s.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,،\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
    if (!m) return null; const lat = +m[1], lng = +m[2]; return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat: +lat.toFixed(6), lng: +lng.toFixed(6) } : null; };
  async function settings(B, root) {
    const c = cfg(), staff = (S.staff || []).filter(x => x.active !== false).sort((a, b) => (a.full_name || '').localeCompare(b.full_name || '', 'ar'));
    const cl0 = c.cls || {};
    let fams = []; try { fams = api.demo ? [] : (await api.rpc('parent_codes_list', { p_section: null })) || []; } catch (_) { fams = []; }
    const pick = (k, sel) => `<div class="pc-pick" data-pk="${k}">${staff.map(x => `<label><input type="checkbox" value="${x.id}" ${sel.includes(x.id) ? 'checked' : ''}>${esc(x.full_name)}${x.is_owner ? ' <span class="small muted">(مالك)</span>' : ''}</label>`).join('')}</div>`;
    B.innerHTML = `<div class="pc-grid">
      <div class="pc-box"><h3>التفعيل لأولياء الأمور</h3>
        <select class="in" id="ssM"><option value="off" ${c.mode === 'off' ? 'selected' : ''}>متوقف (لا يظهر لأي ولي أمر)</option><option value="some" ${c.mode === 'some' ? 'selected' : ''}>لحسابات أختارها</option><option value="all" ${c.mode === 'all' ? 'selected' : ''}>لكل أولياء الأمور</option></select>
        <div id="ssPh" style="margin-top:8px;${c.mode === 'some' ? '' : 'display:none'}"><input class="in" id="ssQ" placeholder="ابحث باسم ولي الأمر أو الطالب"><div class="pc-pick" style="margin-top:6px">${fams.map(f => `<label data-q="${esc(A.normKey((f.gname || '') + ' ' + f.kids.map(k => k.name).join(' ')))}"><input type="checkbox" value="${f.phone}" ${(c.phones || []).includes(f.phone) ? 'checked' : ''}>${esc(f.gname || 'ولي الأمر')} <span class="small muted">· ${esc(f.kids.map(k => k.name.split(' ')[0]).join('، '))}${f.activated ? '' : ' · لم يفعّل'}</span></label>`).join('') || '<div class="small muted" style="padding:8px">أنشئ رموز أولياء الأمور أولاً</div>'}</div></div>
        <label class="pc-opt" style="margin-top:8px"><input type="checkbox" id="ssA" ${c.approve ? 'checked' : ''}><span><b>يحتاج اعتماد المدرسة</b><div class="small muted">وإلا يُعتمد تلقائياً عند الطلب.</div></span></label>
        <label class="pc-opt"><input type="checkbox" id="ssAu" ${c.auto ? 'checked' : ''}><span><b>نداء تلقائي عند الاقتراب</b><div class="small muted">يُطلق النداء عندما يدخل ولي الأمر نطاق المدرسة.</div></span></label>
        <div class="pc-grid" style="gap:8px"><label class="small">يبدأ <input class="in" type="time" id="ssF" value="${esc(c.from || '')}"></label><label class="small">ينتهي <input class="in" type="time" id="ssT" value="${esc(c.to || '')}"></label></div>
        <label class="small" style="display:block;margin-top:8px">الأسباب (سطر لكل سبب) <textarea class="in" id="ssR" rows="4">${esc((c.reasons || []).join('\n'))}</textarea></label></div>
      <div class="pc-box"><h3>موقع المدرسة</h3>
        <label class="small">الصق رابط خرائط جوجل أو الإحداثيات <input class="in" id="ssL" dir="ltr" placeholder="https://www.google.com/maps/@21.54,39.17,17z  أو  21.54, 39.17"></label>
        <div class="small muted" style="margin-top:4px">الروابط المختصرة (maps.app.goo.gl) افتحها أولاً ثم انسخ الرابط الطويل من شريط العنوان، أو اضغط مطولاً على الموقع في الخريطة وانسخ الإحداثيات.</div>
        <div class="pc-grid" style="gap:8px;margin-top:8px"><label class="small">خط العرض <input class="in" id="ssLa" dir="ltr" value="${c.lat ?? ''}"></label><label class="small">خط الطول <input class="in" id="ssLo" dir="ltr" value="${c.lng ?? ''}"></label></div>
        <label class="small" style="display:block;margin-top:8px">نطاق النداء: <b id="ssRv">${AR(c.radius || 300)}</b> م <input type="range" id="ssRa" min="50" max="2000" step="25" value="${c.radius || 300}" style="width:100%"></label>
        <div class="row" style="gap:8px;margin-top:6px;flex-wrap:wrap"><button class="btn ghost sm" id="ssMe">📍 موقعي الحالي</button><a class="btn ghost sm" id="ssMap" target="_blank" rel="noopener">عرض على الخريطة</a></div></div>
      <div class="pc-box"><h3>المراحل</h3>
        <label class="pc-opt"><input type="checkbox" id="ssS1" ${c.stages.coming ? 'checked' : ''}><span><b>«في الطريق»</b><div class="small muted">تظهر المسافة للمسؤولين قبل الوصول.</div></span></label>
        <label class="pc-opt"><input type="checkbox" id="ssS2" ${c.stages.release ? 'checked' : ''}><span><b>«خرج من الفصل»</b><div class="small muted">يؤكدها المعلم من شاشة الفصل أو المسؤول.</div></span></label>
        <label class="pc-opt"><input type="checkbox" id="ssS3" ${c.stages.handover ? 'checked' : ''}><span><b>«التسليم»</b><div class="small muted">يؤكدها مسؤول البوابة.</div></span></label>
        <label class="pc-opt"><input type="checkbox" id="ssCf" ${c.confirm !== false ? 'checked' : ''}><span><b>تأكيد ولي الأمر للاستلام (إلزامي)</b><div class="small muted">بعد «التسليم» لا يكتمل الطلب حتى يضغط ولي الأمر «تأكيد استلام ابني»؛ والإغلاق دونه يحتاج سبباً يُوثَّق.</div></span></label>
        <label class="pc-opt"><input type="checkbox" id="ssAl" ${c.alerts !== false ? 'checked' : ''}><span><b>تنبيه ولي الأمر بكل مرحلة</b><div class="small muted">صوت واهتزاز وإشعار على جهازه عند الاعتماد والنداء والخروج والتسليم (أثناء فتح البوابة).</div></span></label>
        <label class="pc-opt"><input type="checkbox" id="ssV" ${c.voice ? 'checked' : ''}><span><b>نداء صوتي على الشاشة</b><div class="small muted">نغمة + قراءة اسم الطالب بالعربية.</div></span></label></div>
      <div class="pc-box"><h3>الأدوار والإشعارات</h3><div class="small"><b>يعتمدون الطلبات ويُبلَّغون بالنداء</b></div>${pick('approve', c.staff.approve || [])}<div class="small" style="margin-top:8px"><b>مسؤولو البوابة (يُبلَّغون بالنداء والخروج)</b></div>${pick('gate', c.staff.gate || [])}
        <div class="small muted" style="margin-top:6px">بلا تحديد: تصل طلبات الاعتماد للمالك. ويستطيع المالك وصلاحيات الحضور والوكيل والإرشاد إدارة الطلبات من هذه الصفحة.</div></div>
      <div class="pc-box" id="clBox" style="grid-column:1/-1"><h3>🔔 النداء الذكي بالفصل <span class="small muted">(مميزات إضافية — متوقفة حتى تفعّلها)</span></h3>
        <label class="pc-opt"><input type="checkbox" id="clOn" ${cl0.on ? 'checked' : ''}><span><b>تفعيل النداء الذكي بالفصل</b><div class="small muted">رابط خاص بكل فصل يظهر عليه تنبيه مميز فور النداء حتى أثناء الدرس، وإشعار للمسؤولين المُسنَدين للفصل، وتوثيق «ظهر على الشاشة»، وتصعيد عند التأخر.</div></span></label>
        <div class="pc-grid" style="gap:8px;margin-top:6px"><label class="small">شكل التنبيه على شاشة الفصل <select class="in" id="clAl"><option value="full" ${cl0.alert === 'full' || !cl0.alert ? 'selected' : ''}>كامل الشاشة (لافت جداً)</option><option value="bubble" ${cl0.alert === 'bubble' ? 'selected' : ''}>فقاعة جانبية (لا تحجب الدرس)</option><option value="off" ${cl0.alert === 'off' ? 'selected' : ''}>بطاقة فقط بلا نافذة منبثقة</option></select></label>
          <label class="small">تكرار النداء الصوتي كل (ثانية، 0 = بلا) <input class="in" type="number" min="0" max="300" id="clRp" value="${cl0.repeat ?? 20}"></label>
          <label class="small">تصعيد إن لم يخرج الطالب بعد النداء بـ (دقيقة) <input class="in" type="number" min="1" max="30" id="clE1" value="${cl0.esc1 ?? 3}"></label>
          <label class="small">تصعيد إن لم يُسلَّم بعد الخروج بـ (دقيقة) <input class="in" type="number" min="1" max="60" id="clE2" value="${cl0.esc2 ?? 6}"></label></div>
        <label class="pc-opt" style="margin-top:8px"><input type="checkbox" id="clT" ${cl0.teacher !== false ? 'checked' : ''}><span><b>تنبيه المعلم داخل المنصة أثناء الدرس</b><div class="small muted">يظهر لمعلم الفصل الحالي (بالجدول المعتمد) وللمُسنَدين، بزر «أُرسل الطالب». يحتاج تفعيل «تنبيه النداء أثناء الدرس» من تخصيص صفحة المعلم.</div></span></label>
        <div class="small" style="margin-top:8px"><b>يصلهم إشعار التصعيد (إضافة إلى المالك)</b> <span class="muted">— بلا تحديد: مسؤولو البوابة والمعتمدون</span></div>${pick('escto', cl0.esc_to || [])}
        <h3 style="margin-top:12px">رابط ومسؤولو كل فصل</h3><div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:6px"><button class="btn ghost sm" id="clAll">إنشاء روابط كل الفصول</button><button class="btn ghost sm" id="clPr">طباعة بطاقات الروابط</button></div>
        <div class="pc-tabs" id="clSec" style="margin-bottom:6px"></div><div id="clRows"></div></div>
      <div class="pc-box"><h3>شاشة النداء (الفصل / البوابة)</h3><p class="small muted" style="margin:0 0 8px">تُفتح على شاشة الفصل أو البوابة دون حساب، برمز سري. تجديد الرمز يوقف الروابط القديمة.</p>
        <div id="ssScr"></div><div class="row" style="gap:8px;margin-top:8px"><button class="btn ghost sm" id="ssTok">${c.token ? 'تجديد الرمز' : 'إنشاء رمز الشاشة'}</button></div></div></div>
      <div class="row" style="margin-top:10px"><button class="btn ok" id="ssSave">حفظ الإعدادات</button></div>`;
    let token = c.token || '';
    const ct = Object.assign({}, c.ctokens || {}), asg = JSON.parse(JSON.stringify(cl0.assign || {})), CL = await loadClasses();
    const gen = () => { const a = new Uint8Array(18); crypto.getRandomValues(a); return [...a].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join(''); };
    const url = id => `${base()}call.html?t=${encodeURIComponent(ct[id])}`;
    const qr = u => { try { const q = window.qrcode(0, 'M'); q.addData(u); q.make(); return q.createSvgTag({ cellSize: 4, margin: 1, scalable: true }); } catch (_) { return ''; } };
    let lsec = '';
    const rows = () => {
      $('#clSec', B).innerHTML = SEC().length > 1 ? [['', 'كل الأقسام'], ...SEC().map(s => [s.id, s.name])].map(([id, n]) => `<button type="button" data-ls="${id}" aria-selected="${id === lsec}">${esc(n)} (${AR(CL.filter(c => !id || c.section_id === id).length)})</button>`).join('') : '';
      $$('[data-ls]', B).forEach(b => b.onclick = () => { lsec = b.dataset.ls; rows(); });
      $('#clRows', B).innerHTML = CL.filter(c => !lsec || c.section_id === lsec).map(x => `<div class="cl-row"><div><b>${esc(x.name)}${(S.sections || []).length > 1 ? ` <span class="small muted">· ${esc(secShort(x.section_id))}</span>` : ''}</b><div class="small muted">${ct[x.id] ? 'الرابط جاهز' : 'لا رابط بعد'} · المسؤولون: ${AR((asg[x.id] || []).length)}${(asg[x.id] || []).length ? ' (' + esc((asg[x.id] || []).map(i => (staff.find(q => q.id === i) || {}).full_name || '').filter(Boolean).slice(0, 2).join('، ')) + ')' : ''}</div>
        <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">${ct[x.id] ? `<a class="btn sm" href="${url(x.id)}" target="_blank" rel="noopener">فتح</a><button class="btn ghost sm" data-cc="${x.id}">نسخ الرابط</button>` : ''}<button class="btn ghost sm" data-cg="${x.id}">${ct[x.id] ? 'تجديد' : 'إنشاء رابط'}</button><button class="btn ghost sm" data-ca="${x.id}">المسؤولون</button></div></div>${ct[x.id] ? `<div class="qr" aria-hidden="true">${qr(base() + 'call.html?t=' + ct[x.id])}</div>` : '<span></span>'}</div>`).join('') || '<div class="small muted">لا فصول</div>';
      $$('[data-cc]', B).forEach(b => b.onclick = () => navigator.clipboard.writeText(url(b.dataset.cc)).then(() => A.toast('نُسخ رابط الفصل', 'ok')));
      $$('[data-cg]', B).forEach(b => b.onclick = async () => { const id = b.dataset.cg, had = ct[id]; if (had && !(await A.confirmBox('تجديد رابط هذا الفصل؟ يتوقف الرابط القديم فوراً، وتحتاج شاشته إلى الرابط الجديد.', 'تجديد'))) return;
        await A.run(b, async () => { const v = gen(); await saveCt({ [id]: v }); ct[id] = v; rows(); A.toast(had ? 'جُدّد رابط الفصل واعتُمد' : 'أُنشئ رابط الفصل واعتُمد — جاهز للفتح', 'ok'); }); });
      $$('[data-ca]', B).forEach(b => b.onclick = () => { const id = b.dataset.ca, k = CL.find(q => q.id === id) || {};
        chooser('مسؤولو ' + (k.name || '') + ' — يصلهم إشعار النداء', staffItems(staff), asg[id] || [], v => { asg[id] = v; rows(); }, k.section_id); });
    };
    rows();
    /** اعتماد روابط الفصول فوراً في القاعدة (دون انتظار «حفظ الإعدادات») — يدمج فوق الروابط المحفوظة ولا يمسّ غيرها */
    const saveCt = async add => { await savePickup({ ctokens: Object.assign({}, cfgRaw().ctokens || {}, add) }); };
    $('#clAll', B).onclick = e => A.run(e.currentTarget, async () => { const add = {}; CL.forEach(x => { if (!ct[x.id]) add[x.id] = gen(); });
      if (!Object.keys(add).length) return A.toast('كل الفصول لها روابط بالفعل', 'ok');
      await saveCt(add); Object.assign(ct, add); rows(); A.toast('أُنشئت روابط ' + AR(Object.keys(add).length) + ' فصل واعتُمدت', 'ok'); });
    $('#clPr', B).onclick = () => { const L = CL.filter(x => ct[x.id] && (!lsec || x.section_id === lsec)); if (!L.length) return A.toast('أنشئ الروابط أولاً', 'err'); A.printDoc('روابط شاشات النداء للفصول', 'افتح الرابط على شاشة الفصل ثم ثبّتها كتطبيق — لا تُشارك الرابط خارج المدرسة', `<table class="tbl"><thead><tr><th>الفصل</th><th>الرابط</th><th>QR</th></tr></thead><tbody>${L.map(x => `<tr><td><b>${esc(x.name)}</b></td><td dir="ltr" style="font-size:11px;word-break:break-all">${esc(url(x.id))}</td><td style="width:110px">${qr(url(x.id))}</td></tr>`).join('')}</tbody></table>`, false); };
    const mapLink = () => { const la = $('#ssLa', B).value.trim(), lo = $('#ssLo', B).value.trim(); $('#ssMap', B).href = la && lo ? `https://www.google.com/maps/search/?api=1&query=${la},${lo}` : '#'; };
    const scr = () => { const C = CL;
      $('#ssScr', B).innerHTML = token ? `<div class="row" style="gap:6px;flex-wrap:wrap"><a class="btn sm" href="call.html?t=${encodeURIComponent(token)}" target="_blank" rel="noopener">شاشة البوابة (كل الفصول)</a><button class="btn ghost sm" data-cp="${base()}call.html?t=${encodeURIComponent(token)}">نسخ الرابط</button></div>
        <label class="small" style="display:block;margin-top:8px">رابط شاشة فصل <select class="in" id="ssCl">${C.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></label><div class="row" style="gap:6px;margin-top:6px"><a class="btn ghost sm" id="ssClGo" target="_blank" rel="noopener">فتح</a><button class="btn ghost sm" id="ssClCp">نسخ</button></div>` : '<div class="small muted">لا يوجد رمز بعد.</div>';
      $$('[data-cp]', B).forEach(b => b.onclick = () => navigator.clipboard.writeText(b.dataset.cp).then(() => A.toast('نُسخ', 'ok')));
      const cl = $('#ssCl', B); if (cl) { const u = () => `${base()}call.html?t=${encodeURIComponent(token)}&c=${cl.value}`; const set = () => $('#ssClGo', B).href = u(); cl.onchange = set; set(); $('#ssClCp', B).onclick = () => navigator.clipboard.writeText(u()).then(() => A.toast('نُسخ', 'ok')); } };
    scr(); mapLink();
    $('#ssM', B).onchange = e => $('#ssPh', B).style.display = e.target.value === 'some' ? '' : 'none';
    if ($('#ssQ', B)) $('#ssQ', B).oninput = e => { const q = A.normKey(e.target.value.trim()); $$('#ssPh label', B).forEach(l => l.style.display = !q || (l.dataset.q || '').includes(q) ? '' : 'none'); };
    $('#ssL', B).oninput = e => { const p = A.parseLatLng(e.target.value); if (p) { $('#ssLa', B).value = p.lat; $('#ssLo', B).value = p.lng; mapLink(); A.toast('استُخرجت الإحداثيات', 'ok'); } };
    $('#ssLa', B).oninput = mapLink; $('#ssLo', B).oninput = mapLink;
    $('#ssRa', B).oninput = e => $('#ssRv', B).textContent = AR(e.target.value);
    $('#ssMe', B).onclick = e => { if (!navigator.geolocation) return A.toast('المتصفح لا يدعم الموقع', 'err'); const b = e.currentTarget; b.disabled = true; navigator.geolocation.getCurrentPosition(p => { $('#ssLa', B).value = p.coords.latitude.toFixed(6); $('#ssLo', B).value = p.coords.longitude.toFixed(6); mapLink(); b.disabled = false; A.toast('حُدّد الموقع (الدقة ' + AR(Math.round(p.coords.accuracy)) + ' م)', 'ok'); }, () => { b.disabled = false; A.toast('تعذّر تحديد الموقع', 'err'); }, { enableHighAccuracy: true, timeout: 20000 }); };
    $('#ssTok', B).onclick = async () => { if (token && !(await A.confirmBox('تجديد رمز الشاشة؟ ستتوقف الروابط المفتوحة حالياً حتى تُفتح بالرابط الجديد.', 'تجديد'))) return; const a = new Uint8Array(18); crypto.getRandomValues(a); token = [...a].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join(''); scr(); A.toast('احفظ الإعدادات لاعتماد الرمز', 'ok'); };
    $('#ssSave', B).onclick = e => A.run(e.currentTarget, async () => {
      const la = $('#ssLa', B).value.trim(), lo = $('#ssLo', B).value.trim(), mode = $('#ssM', B).value;
      if ((la || lo) && !A.parseLatLng(`${la},${lo}`)) throw new Error('الإحداثيات غير صحيحة');
      if (mode !== 'off' && !(la && lo)) throw new Error('حدد موقع المدرسة أولاً حتى يعمل النداء بالموقع');
      const pickup = { mode, phones: mode === 'some' ? $$('#ssPh input:checked', B).map(i => i.value) : (c.phones || []), approve: $('#ssA', B).checked, auto: $('#ssAu', B).checked, from: $('#ssF', B).value, to: $('#ssT', B).value,
        reasons: $('#ssR', B).value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 12), lat: la ? +la : null, lng: lo ? +lo : null, radius: +$('#ssRa', B).value,
        stages: { coming: $('#ssS1', B).checked, release: $('#ssS2', B).checked, handover: $('#ssS3', B).checked }, voice: $('#ssV', B).checked, confirm: $('#ssCf', B).checked, alerts: $('#ssAl', B).checked,
        staff: { approve: $$('[data-pk="approve"] input:checked', B).map(i => i.value), gate: $$('[data-pk="gate"] input:checked', B).map(i => i.value) }, token,
        ctokens: Object.fromEntries(Object.entries(ct).filter(([k, v]) => v)),
        cls: { on: $('#clOn', B).checked, alert: $('#clAl', B).value, repeat: Math.max(0, +$('#clRp', B).value || 0), esc1: Math.max(1, +$('#clE1', B).value || 3), esc2: Math.max(1, +$('#clE2', B).value || 6), teacher: $('#clT', B).checked, esc_to: $$('[data-pk="escto"] input:checked', B).map(i => i.value), assign: Object.fromEntries(Object.entries(asg).filter(([k, v]) => (v || []).length)) } };
      if (pickup.cls.on && mode === 'off' && !cfgRaw().gate_on) throw new Error('فعّل النداء لأولياء الأمور أولاً (أو لحسابات مختارة) ليعمل النداء الذكي');
      if (mode === 'some' && !pickup.phones.length) throw new Error('اختر حساباً واحداً على الأقل');
      await savePickup(pickup);
      A.toast('حُفظت الإعدادات', 'ok'); V.pcall(root);
    });
  }
})();
