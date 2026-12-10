/* منصة دينا — مركز المتابعة الذكية V.track (sql/153، مفتاح track)
   ١) مؤشر الالتزام الأسبوعي: كل ما يُقاس في صفحة المعلم يُحسب «للأسبوع المطلوب» لا لوقت الإدخال:
      الخطة تُقيَّم بموعد تسليم أسبوعها (المُدخلة مبكراً = «سبّاق» وتُحسب له)، التأكيد اليومي للأيام التي مضت فقط،
      المهام الأدائية مرة واحدة لكل فصل ومادة في الأسبوع (لا تتكرر بعدد الحصص)، المهام والتكاليف بمواعيدها، الاعتماد، الواجبات، نشاط المنصة.
      أوزان وأهداف ونطاقات قابلة للتعديل، تقارير مرنة (حسب المعلم/الأسبوع/المادة) بطباعة بهوية المدرسة وExcel.
   ٢) المهام والتكاليف الرسمية: إسناد لفرد أو مجموعة، أولوية (عادي/مهم/عاجل)، موعد بعدّاد، ربط بأسبوع/فصل/مادة/رابط، مرفقات،
      إقرار استلام بالتوقيع، نسبة إنجاز، إنجاز بالشواهد وسبب التأخر، استيضاح وطلب تمديد، اعتماد أو إعادة، تذكير،
      تصعيد إلى طلب توضيح ثم مساءلة، سجل زمني، وخطاب تكليف رسمي مرقّم بالتواقيع.
   ٣) «الرادار الذكي»: يلتقط الفجوات (خطة لم تكتمل قبل موعدها، تأكيد متأخر، تكاليف متأخرة، أسبوع بلا مهمة أدائية) ويقترح إجراءً جماعياً بضغطة.
   صفحة المعلم: بطاقة A.myTasks في «المطلوب مني» وصفحة V.mytasks — تظهر لغير المالك بمفتاح tfeat('track') فقط. */
(function () {
  const A = window.APP, V = window.VIEWS; if (!A || !V) return;
  const { S, api, $, $$, esc, AR } = A;
  const own = () => !!(S.me && S.me.is_owner && !S.realMe);
  const DEF = { w: { plan: 4, exec: 3, perf: 2, tasks: 3, appr: 0, hw: 0, act: 0 }, earlyH: 24, graceH: 0, bonus: 5, perfPer: 'none', perfN: 1, actN: 20, bands: [90, 80, 70], mgr: [], selfView: false, letterTitle: 'خطاب تكليف', letterSig: true };
  const cfg = () => { const t = (((S.school || {}).settings) || {}).track || {}; return Object.assign({}, DEF, t, { w: Object.assign({}, DEF.w, t.w || {}), bands: (t.bands && t.bands.length === 3) ? t.bands : DEF.bands }); };
  // ما يظهر في جدول المؤشر وما يرصده الرادار: من الإعدادات، والافتراضي كل ما له وزن في المؤشر
  const RADAR = [['plan', 'خطة لم تكتمل قبل موعدها'], ['exec', 'تأكيد تنفيذ متأخر'], ['perf', 'مهام أدائية ناقصة'], ['hw', 'حصص بلا واجب'], ['appr', 'حصص مُعادة للتعديل'], ['tasks', 'تكاليف تجاوزت موعدها']];
  const weighted = c => COMP.map(x => x[0]).filter(k => (+c.w[k] || 0) > 0);
  const showCols = c => { const on = new Set([...weighted(c), ...(Array.isArray(c.show) ? c.show : [])]); return COMP.map(x => x[0]).filter(k => on.has(k)); };
  const radarOn = c => [...new Set([...weighted(c).filter(k => RADAR.some(r => r[0] === k)), ...(Array.isArray(c.radar) ? c.radar : ['plan', 'tasks'])])];
  const mgr = () => !!(S.me && !S.realMe && (S.me.is_owner || (A.hasModule && A.hasModule('track')) || (cfg().mgr || []).includes(S.me.id)));
  const canPage = () => mgr() && (own() || !A.tfeat || A.tfeat('track'));
  const canClar = () => !!(own() || (A.hasModule && A.hasModule('clarify')));
  const canAcct = () => !!(A.acctNew && (own() || (A.perm && A.perm('structure')) || (A.hasModule && (A.hasModule('supervision') || A.hasModule('attendance')))));
  const tOn = () => !!(S.me && !own() && A.tfeat && A.tfeat('track'));
  const COMP = [['plan', 'تسليم الخطة في موعدها', '📅'], ['exec', 'تأكيد التنفيذ اليومي', '✅'], ['perf', 'المهام الأدائية', '⭐'], ['tasks', 'المهام والتكاليف', '🎯'], ['appr', 'اعتماد الخطة', '🏅'], ['hw', 'الواجبات في الخطة', '📝'], ['act', 'نشاط المنصة', '⚡']];
  const CN = Object.fromEntries(COMP.map(c => [c[0], c[1]]));
  const PRI = { normal: ['عادي', '#005499', '#E4EBF5'], high: ['مهم', '#8A5A12', '#FFF4DC'], urgent: ['عاجل', '#9B1C1C', '#FDECEC'] };
  const KIND = { task: 'مهمة', assign: 'تكليف رسمي', kpi: 'متابعة مؤشر' };
  const PST = { new: ['جديد', '#4D6A8F', '#E4EBF5'], seen: ['اطّلع', '#005499', '#E4F3FA'], progress: ['قيد التنفيذ', '#8A5A12', '#FFF4DC'], done: ['أنجز — بانتظار الاعتماد', '#1F6B43', '#E6F4EC'], approved: ['معتمد', '#fff', '#2E8B57'], returned: ['مُعاد للاستكمال', '#9B1C1C', '#FDECEC'] };
  const ACT = { create: 'أُنشئ التكليف', seen: 'اطّلع', ack: 'أقرّ بالاستلام', progress: 'حدّث نسبة الإنجاز', done: 'أنجز', ask: 'استيضاح', extend: 'طلب تمديد', approve: 'اعتُمد', return: 'أُعيد للاستكمال', remind: 'تذكير', reply: 'رد الإدارة', clar: 'أُحيل لطلب توضيح', acct: 'أُحيل لمساءلة', edit: 'عُدّل التكليف', close: 'أُغلق', reopen: 'أُعيد فتحه', extend_ok: 'مُدّد الموعد' };
  const H = 36e5, DAYms = 864e5;
  const riy = iso => new Date(String(iso).slice(0, 10) + 'T00:00:00+03:00').getTime();
  const todayIso = () => new Date(Date.now() + 3 * H).toISOString().slice(0, 10);
  const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;
  const fmt = d => d ? (A.fmtDT ? A.fmtDT(d) : new Date(d).toLocaleString('ar-SA')) : '';
  const nm = id => (A.personName && A.personName(id)) || ((S.staff || []).find(s => s.id === id) || {}).full_name || '—';
  const nk = t => String(t || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const DEMO = () => !!(api.demo || A.DEMO);
  const nowIso = () => new Date().toISOString();
  const LSJ = (k, d) => { try { return Object.assign({}, d, JSON.parse(A.LS.get(k) || '{}')); } catch (_) { return Object.assign({}, d); } };

  A.I.track = A.I.track || '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/><path d="M12 3v2M21 12h-2"/></svg>';
  A.I.mytasks = A.I.mytasks || '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="17" rx="2"/><path d="M9 3h6v3H9zM8 11l2 2 4-4M8 17h8"/></svg>';
  if (A.NAV && !A.NAV.some(n => n[0] === 'track')) { const i = A.NAV.findIndex(n => n[0] === 'staffwork'); A.NAV.splice(i < 0 ? A.NAV.length : i, 0, ['track', 'مركز المتابعة الذكية', () => canPage()]); }
  if (A.NAV && !A.NAV.some(n => n[0] === 'mytasks')) { const i = A.NAV.findIndex(n => n[0] === 'my'); A.NAV.splice(i < 0 ? A.NAV.length : i + 1, 0, ['mytasks', 'مهامي وتكاليفي', () => tOn()]); }

  if (!document.getElementById('trackcss')) { const st = document.createElement('style'); st.id = 'trackcss'; st.textContent = `
.tk-hero{position:relative;overflow:hidden;border-radius:20px;padding:16px 18px;margin-bottom:14px;color:#fff;background:linear-gradient(135deg,#082B5A 0%,#005499 60%,#3AB1DB 120%);box-shadow:0 18px 36px -24px rgba(8,43,90,.9)}
.tk-hero h2{margin:0;font-size:21px}.tk-hero p{margin:4px 0 0;opacity:.9;font-size:13.5px}
.tk-hero::after{content:"";position:absolute;inset-inline-start:-40px;bottom:-60px;width:180px;height:180px;border-radius:50%;border:22px solid rgba(58,177,219,.25)}
.tk-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}
.tk-tabs button{font:inherit;font-weight:800;min-height:44px;padding:8px 16px;border-radius:999px;border:1.5px solid #C9D7EC;background:#fff;color:#005499;cursor:pointer}
.tk-tabs button[aria-selected=true]{background:#082B5A;border-color:#082B5A;color:#fff}
.tk-tabs button:focus-visible,.tk-btn:focus-visible,.tk-k:focus-visible,.tk-row:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}
.tk-f{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;align-items:end;margin:0 0 12px}
.tk-ks{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:0 0 14px}
.tk-k{font:inherit;text-align:start;border:1px solid #DCE7F3;border-radius:16px;background:linear-gradient(180deg,#fff,#F5F9FD);padding:12px 14px;cursor:pointer;color:#082B5A;box-shadow:0 10px 22px -20px rgba(8,43,90,.7)}
.tk-k b{display:block;font-size:24px;margin-top:2px}.tk-k span{font-size:12.5px;color:#4D6A8F}.tk-k.bad b{color:#B42318}.tk-k.ok b{color:#1F6B43}.tk-k.warn b{color:#8A5A12}
.tk-gauge{--p:0;width:54px;height:54px;border-radius:50%;display:inline-grid;place-items:center;font-weight:800;font-size:13px;background:conic-gradient(var(--c,#2E8B57) calc(var(--p)*1%),#E4EBF5 0);position:relative;flex:none}
.tk-gauge::before{content:"";position:absolute;inset:6px;border-radius:50%;background:#fff}.tk-gauge i{position:relative;font-style:normal}
.tk-tbl td,.tk-tbl th{vertical-align:middle}.tk-tbl .n{white-space:nowrap}
.tk-chip{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:800;white-space:nowrap}
.tk-band{border-radius:999px;padding:2px 10px;font-size:12px;font-weight:800}
.tk-bar{display:inline-flex;align-items:center;gap:6px;min-width:110px}.tk-bar i{flex:1;height:7px;border-radius:99px;background:#E4EBF5;overflow:hidden;display:block}.tk-bar s{display:block;height:100%;border-radius:99px;text-decoration:none}
.tk-na{color:#8BA0BC;font-size:12px}
.tk-cols{display:flex;flex-wrap:wrap;gap:6px 14px;margin:4px 0 10px}
.tk-radar{border:1.5px dashed #3AB1DB;border-radius:16px;background:#F2F9FD;padding:12px 14px;margin:0 0 14px}
.tk-radar h3{margin:0 0 6px;display:flex;gap:8px;align-items:center}.tk-ri{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:#fff;border:1px solid #DCE7F3;border-radius:12px;padding:8px 12px;margin-top:8px}
.tk-card{border:1px solid #DCE7F3;border-radius:16px;background:#fff;padding:12px 14px;margin-bottom:10px;box-shadow:0 10px 22px -22px rgba(8,43,90,.8)}
.tk-card.urgent{border-inline-start:5px solid #C0392B}.tk-card.high{border-inline-start:5px solid #E0A12B}.tk-card.normal{border-inline-start:5px solid #3AB1DB}.tk-card.closed{opacity:.7}
.tk-top{display:flex;gap:8px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}.tk-title{font-weight:800;font-size:15.5px;margin:2px 0}
.tk-meta{display:flex;flex-wrap:wrap;gap:6px;font-size:12px;color:#4D6A8F;margin-top:4px}
.tk-cd{font-weight:800}.tk-cd.over{color:#B42318}.tk-cd.soon{color:#8A5A12}
.tk-ppl{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.tk-p{display:inline-flex;align-items:center;gap:6px;border-radius:12px;padding:4px 10px;font-size:12.5px;border:1px solid #DCE7F3;background:#F8FBFE}
.tk-prog{height:6px;border-radius:99px;background:#E4EBF5;overflow:hidden;margin-top:6px}.tk-prog s{display:block;height:100%;background:linear-gradient(90deg,#3AB1DB,#2E8B57);text-decoration:none}
.tk-log{border-inline-start:3px solid #C9D7EC;margin:8px 4px;padding-inline-start:12px}.tk-log div{margin:0 0 8px;font-size:13px}.tk-log b{color:#082B5A}
.tk-pick{max-height:240px;overflow:auto;border:1px solid #DCE7F3;border-radius:12px;padding:6px 10px;display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:2px 10px}
.tk-pick label{display:flex;gap:6px;align-items:center;min-height:36px}
.tk-seg{display:flex;gap:6px;flex-wrap:wrap}.tk-seg button{font:inherit;font-weight:800;min-height:42px;padding:6px 14px;border-radius:12px;border:1.5px solid #C9D7EC;background:#fff;cursor:pointer;color:#082B5A}
.tk-seg button[aria-pressed=true]{background:#082B5A;color:#fff;border-color:#082B5A}
.tk-files{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.tk-files a{display:inline-flex;gap:4px;align-items:center;border:1px solid #C9D7EC;border-radius:10px;padding:3px 10px;font-size:12.5px;text-decoration:none;color:#005499;background:#fff}
.tk-my{border:2px solid #3AB1DB;border-radius:16px;background:linear-gradient(180deg,#F2F9FD,#fff);padding:12px 14px;margin:10px 0}
.tk-my h3{margin:0 0 6px;display:flex;align-items:center;gap:8px}
.tk-sig{height:46px;border:1px solid #E4EBF5;border-radius:8px;background:#fff}
.tk-score{display:flex;gap:14px;align-items:center;flex-wrap:wrap}
.tk-cstrip{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:8px;margin:0 0 14px}
.tk-cs{font:inherit;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;border:1px solid #DCE7F3;border-radius:14px;background:#fff;padding:10px 6px;cursor:pointer;color:#082B5A;min-height:44px}
.tk-cs:hover{border-color:#3AB1DB;background:#F2F9FD}.tk-cs:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}.tk-cs span{font-weight:800;font-size:12.5px}.tk-cs small{color:#4D6A8F;font-size:11px}
@media (max-width:560px){.tk-hero h2{font-size:18px}.tk-k b{font-size:20px}}
@media (prefers-reduced-motion:reduce){.tk-k,.tk-card{transition:none}}`; document.head.appendChild(st); }

  // ================= محرك القياس الأسبوعي =================
  const subjOf = id => (S.subjects || []).find(s => s.id === id) || {};
  const isReq = (e, w) => !!e.subject_id && !subjOf(e.subject_id).is_activity && !((w.holidays || []).some(h => h.day === e.day));
  const sentSt = e => ['submitted', 'approved'].includes(e.status) || (e.status === 'returned' && !!e.submitted_at);
  function weekDue(w, c) { const dl = w.deadline ? new Date(w.deadline).getTime() : riy(w.start_date) + 7 * H; return dl + (+c.graceH || 0) * H; }
  function band(s, c) { if (s == null) return ['—', '#8BA0BC', '#F3F5F8']; const b = c.bands; return s >= b[0] ? ['ممتاز', '#fff', '#2E8B57'] : s >= b[1] ? ['جيد جداً', '#1F6B43', '#E6F4EC'] : s >= b[2] ? ['جيد', '#8A5A12', '#FFF4DC'] : ['يحتاج متابعة', '#9B1C1C', '#FDECEC']; }
  const ACTW = { prep: 3, patt: 1, att: 1, beh: 1, quiz: 4, qbank: 1, res: 2, form: 4, visit: 5, cover: 3, counsel: 3, preport: 3, clar: 2, duty: 2, deck: 3, poll: 2, game: 2, uform: 2, task: 3 };

  // يحسب لكل (معلم × أسبوع) كل المكونات ودرجتها
  function compute(weeks, E, P, act, c) {
    const now = Date.now(), tdy = riy(todayIso()), out = [];
    const byW = {}; E.forEach(e => (byW[e.week_id] = byW[e.week_id] || []).push(e));
    weeks.forEach(w => {
      const due = weekDue(w, c), ws = riy(w.start_date), we = ws + 7 * DAYms, passed = now > due, T = {};
      const one = id => T[id] = T[id] || { t: id, w, req: 0, sent: 0, early: 0, ontime: 0, late: 0, missing: 0, pending: 0, appr: 0, ret: 0, past: 0, conf: 0, lateConf: 0, hw: 0, perf: new Set(), cs: new Set(), csPerf: new Set(), dlv: 0, all: [], lateList: [], missList: [], confList: [], perfList: [], noHw: [], retList: [], due, tDue: 0, tOn: 0, tLate: 0, tOver: 0, tOpen: 0, tList: [], act: 0, actN: {} };
      (byW[w.id] || []).slice().sort((a, b) => a.day - b.day || a.period - b.period).forEach(e => {
        if (!e.teacher_id || !isReq(e, w)) return; const o = one(e.teacher_id); o.req++; o.all.push(e);
        const cs = e.class_id + '|' + e.subject_id; o.cs.add(cs);
        if ((e.homework || '').trim()) o.hw++; else o.noHw.push(e);
        if (e.status === 'approved') o.appr++; if (e.status === 'returned') { o.ret++; o.retList.push(e); }
        // المكتملة تُحسب مُسلَّمة ولو بقيت «مسودة» (إدخال من الجدول/الاستيراد أو لم يضغط إرسال): وقتها آخر تعديل
        const sub = sentSt(e), full = !!((e.topic || '').trim() || (e.homework || '').trim()); if (sub) o.sent++;
        if (sub || full) { o.dlv++; const at = e.submitted_at ? new Date(e.submitted_at).getTime() : (!sub && e.updated_at ? new Date(e.updated_at).getTime() : null);
          if (at == null) o.ontime++; else if (at <= due - (+c.earlyH || 0) * H) o.early++; else if (at <= due) o.ontime++; else { o.late++; o.lateList.push(e); } }
        else if (passed) { o.missing++; o.missList.push(e); } else o.pending++;
        const ld = ws + e.day * DAYms; if (ld < tdy) { o.past++; if ((e.exec_status || 'pending') !== 'pending') o.conf++; else { o.lateConf++; o.confList.push(e); } }
        if (e.perf_task && (e.perf_task.text || '').trim()) { const k = cs + '|' + nk(e.perf_task.text); if (!o.perf.has(k)) { o.perf.add(k); o.perfList.push(e); } o.csPerf.add(cs); }
      });
      (P || []).forEach(p => { const t = p._t; if (!t || !t.due_at || t.status === 'cancelled') return; const d = new Date(t.due_at).getTime(); if (d < ws || d >= we) return; const o = one(p.staff_id);
        const doneAt = p.done_at ? new Date(p.done_at).getTime() : null; o.tList.push(p);
        if (doneAt != null) { o.tDue++; if (doneAt <= d) o.tOn++; else o.tLate++; } else if (now > d) { o.tDue++; o.tOver++; } else o.tOpen++; });
      (act || []).forEach(r => { const d = riy(r.d); if (d < ws || d >= we || !ACTW[r.c]) return; const o = T[r.s]; if (!o) return; o.act += (r.n || 0) * ACTW[r.c]; o.actN[r.c] = (o.actN[r.c] || 0) + (r.n || 0); });
      Object.values(T).forEach(o => {
        const evalN = passed ? o.req : o.dlv;
        o.s = {
          plan: evalN ? Math.round(100 * (o.early + o.ontime + .5 * o.late) / evalN) : null,
          exec: o.past ? pct(o.conf, o.past) : null,
          perf: c.perfPer === 'teacher' ? (o.req ? Math.min(100, Math.round(100 * o.perf.size / Math.max(1, +c.perfN || 1))) : null) : c.perfPer === 'cs' ? (o.cs.size ? pct(o.csPerf.size, o.cs.size) : null) : null,
          tasks: o.tDue ? Math.round(100 * (o.tOn + .5 * o.tLate) / o.tDue) : null,
          appr: o.sent ? pct(o.appr, o.sent) : null,
          hw: o.req ? pct(o.hw, o.req) : null,
          act: act ? Math.min(100, Math.round(100 * o.act / Math.max(1, +c.actN || 20))) : null,
        };
        let sw = 0, ss = 0; COMP.forEach(([k]) => { const wt = +c.w[k] || 0; if (wt > 0 && o.s[k] != null) { sw += wt; ss += wt * o.s[k]; } });
        o.early100 = o.req > 0 && o.early === o.req;
        o.score = sw ? Math.min(100, Math.round(ss / sw + (o.early100 ? (+c.bonus || 0) : 0))) : null;
        o.state = !passed && o.dlv < o.req ? 'open' : 'closed';
        out.push(o);
      });
    });
    return out;
  }
  A.trackCompute = compute;

  const COLS = 'id,week_id,class_id,day,period,subject_id,teacher_id,topic,homework,note,status,exec_status,submitted_at,approved_at,updated_at,review_note,perf_task';
  async function loadData(weeks, withAct) {
    const ids = weeks.map(w => w.id);
    let E = [];
    if (ids.length) { try { E = await api.list('plan_entries', { week_id: ids }, DEMO() ? {} : { select: COLS }); } catch (_) { E = (S.entries || []).filter(e => ids.includes(e.week_id)); } }
    const { T, P } = await loadTasks();
    P.forEach(p => p._t = T.find(t => t.id === p.task_id));
    let act = null;
    if (withAct && own() && weeks.length) { try { const ds = weeks.map(w => w.start_date).sort(); const to = new Date(riy(ds[ds.length - 1]) + 6 * DAYms + 3 * H).toISOString().slice(0, 10); act = DEMO() ? [] : (await api.rpc('staff_work', { p_from: ds[0], p_to: to })) || []; } catch (_) { act = null; } }
    return { E, T, P, act };
  }
  async function loadTasks() {
    let T = [], P = [];
    try { T = await api.list('staff_tasks', { school_id: S.school.id }, { order: 'created_at', desc: true }); } catch (_) { T = []; }
    if (T.length) { try { P = await api.list('staff_task_people', { task_id: T.map(t => t.id) }); } catch (_) { P = []; } }
    return { T, P };
  }

  // ================= صفحة مركز المتابعة =================
  V.track = async function (root) {
    if (!canPage()) { root.innerHTML = ''; if (location.hash !== '#/home') location.hash = '#/home'; return; }
    const st = LSJ('tk_st', { tab: 'kpi' });
    const save = () => A.LS.set('tk_st', JSON.stringify(st));
    const tabs = [['kpi', 'مؤشر الالتزام الأسبوعي'], ['tasks', 'المهام والتكاليف'], ['rep', 'التقارير المرنة']].concat(own() ? [['set', 'الإعدادات']] : []);
    if (!tabs.some(t => t[0] === st.tab)) st.tab = 'kpi';
    root.innerHTML = `<div class="tk-hero"><h2>مركز المتابعة الذكية</h2><p>يُقاس كل ما في صفحة المعلم حسب <b>الأسبوع المطلوب</b> لا وقت الإدخال — ومن يُدخل مبكراً يُحسب له. مع المهام والتكاليف الرسمية بالتوقيع والإسناد والمساءلة.</p></div>
      <div class="tk-tabs" role="tablist" aria-label="أقسام مركز المتابعة">${tabs.map(([k, l]) => `<button role="tab" type="button" data-tab="${k}" aria-selected="${st.tab === k}">${l}</button>`).join('')}</div><div id="tkB"></div>`;
    $$('[data-tab]', root).forEach(b => b.onclick = () => { st.tab = b.dataset.tab; save(); V.track(root); });
    const B = $('#tkB', root);
    B.innerHTML = '<div class="card"><div class="spin" role="status" aria-label="جارٍ التحميل"></div></div>';
    try {
      if (st.tab === 'kpi') await kpiTab(B, st, save, false);
      else if (st.tab === 'rep') await kpiTab(B, st, save, true);
      else if (st.tab === 'tasks') await tasksTab(B, () => V.track(root));
      else setTab(B, () => V.track(root));
    } catch (e) { B.innerHTML = `<div class="card">${A.emptyBox ? A.emptyBox('تعذّر التحميل', esc(e.message || '')) : esc(e.message || '')}</div>`; }
  };

  const weeksSorted = () => (S.weeks || []).filter(w => !w.archived).slice().sort((a, b) => String(a.start_date).localeCompare(String(b.start_date)));
  function curWeek() { const W = weeksSorted(), t = riy(todayIso()); return W.find(w => t >= riy(w.start_date) && t < riy(w.start_date) + 7 * DAYms) || (A.week && A.week()) || W[W.length - 1]; }
  const gauge = (s, c) => { const col = s == null ? '#C9D7EC' : s >= c.bands[1] ? '#2E8B57' : s >= c.bands[2] ? '#E0A12B' : '#C0392B'; return `<span class="tk-gauge" style="--p:${s || 0};--c:${col}" role="img" aria-label="المؤشر ${s == null ? 'غير متاح' : AR(s) + ' من ١٠٠'}"><i>${s == null ? '—' : AR(s)}</i></span>`; };
  const bandHtml = (s, c) => { const b = band(s, c); return `<span class="tk-band" style="color:${b[1]};background:${b[2]}">${b[0]}</span>`; };
  const barHtml = s => s == null ? '<span class="tk-na">لا يُقاس بعد</span>' : `<span class="tk-bar"><i><s style="width:${s}%;background:${s >= 80 ? '#2E8B57' : s >= 60 ? '#E0A12B' : '#C0392B'}"></s></i><b>${AR(s)}٪</b></span>`;

  async function kpiTab(B, st, save, rep) {
    const c = cfg(), W = weeksSorted(); if (!W.length) { B.innerHTML = `<div class="card">${A.emptyBox('لا توجد أسابيع في هذا القسم')}</div>`; return; }
    const cw = curWeek();
    if (!st.from || !W.some(w => w.id === st.from)) st.from = cw.id; if (!st.to || !W.some(w => w.id === st.to)) st.to = cw.id;
    let i0 = W.findIndex(w => w.id === st.from), i1 = W.findIndex(w => w.id === st.to); if (i0 > i1) [i0, i1] = [i1, i0];
    const weeks = W.slice(i0, i1 + 1);
    st.view = st.view || 'teacher'; st.cols = st.cols || COMP.map(x => x[0]); st.band = st.band || ''; st.q = st.q || '';
    const D = await loadData(weeks, true);
    const R = compute(weeks, D.E, D.P, D.act, c);
    // تجميع المعلم عبر الأسابيع المختارة
    const agg = {}; R.forEach(o => { const a = agg[o.t] = agg[o.t] || { t: o.t, rows: [], sum: {}, n: {}, early: 0, req: 0, sent: 0, late: 0, missing: 0, pending: 0, lateConf: 0, perf: 0, cs: 0, csPerf: 0, tOver: 0, tOpen: 0, tDue: 0, tOn: 0, act: 0 }; a.rows.push(o);
      COMP.forEach(([k]) => { if (o.s[k] != null) { a.sum[k] = (a.sum[k] || 0) + o.s[k]; a.n[k] = (a.n[k] || 0) + 1; } });
      ['early', 'req', 'sent', 'dlv', 'late', 'missing', 'pending', 'lateConf', 'past', 'conf', 'hw', 'appr', 'ret', 'tOver', 'tOpen', 'tDue', 'tOn', 'tLate', 'act'].forEach(f => a[f] = (a[f] || 0) + (o[f] || 0)); a.perf += o.perf.size; a.cs += o.cs.size; a.csPerf += o.csPerf.size; });
    const rows = Object.values(agg).map(a => { const s = {}; COMP.forEach(([k]) => s[k] = a.n[k] ? Math.round(a.sum[k] / a.n[k]) : null);
      const sc = a.rows.map(r => r.score).filter(x => x != null); return { ...a, s, score: sc.length ? Math.round(sc.reduce((x, y) => x + y, 0) / sc.length) : null, early100: a.req > 0 && a.early === a.req, name: nm(a.t) }; })
      .filter(r => (!st.q || A.normKey(r.name).includes(A.normKey(st.q))) && (!st.band || band(r.score, c)[0] === st.band))
      .sort((a, b) => (a.score == null) - (b.score == null) || (a.score || 0) - (b.score || 0) || a.name.localeCompare(b.name, 'ar'));
    const all = Object.values(agg), avg = (() => { const x = all.map(a => { const sc = a.rows.map(r => r.score).filter(v => v != null); return sc.length ? sc.reduce((p, q) => p + q, 0) / sc.length : null; }).filter(v => v != null); return x.length ? Math.round(x.reduce((p, q) => p + q, 0) / x.length) : null; })();
    const tot = f => all.reduce((p, a) => p + a[f], 0);
    const wOpt = sel => W.map(w => `<option value="${w.id}" ${sel === w.id ? 'selected' : ''}>الأسبوع ${esc(w.word || AR(w.number))} — ${esc(A.arDateShort ? A.arDateShort(w.start_date) : w.start_date)}</option>`).join('');
    const one = weeks.length === 1 ? weeks[0] : null, due = one ? weekDue(one, c) : null;
    const radar = rep ? '' : radarHtml(R, D, c, weeks);
    B.innerHTML = `<div class="card">
      <div class="tk-f"><div class="field"><label for="tkW0">من الأسبوع</label><select class="in" id="tkW0">${wOpt(weeks[0].id)}</select></div>
        <div class="field"><label for="tkW1">إلى الأسبوع</label><select class="in" id="tkW1">${wOpt(weeks[weeks.length - 1].id)}</select></div>
        <div class="field"><label for="tkQ">بحث بالمعلم</label><input class="in" id="tkQ" value="${esc(st.q)}" placeholder="اسم المعلم"></div>
        <div class="field"><label for="tkBand">المستوى</label><select class="in" id="tkBand"><option value="">الكل</option>${['ممتاز', 'جيد جداً', 'جيد', 'يحتاج متابعة'].map(b => `<option ${st.band === b ? 'selected' : ''}>${b}</option>`).join('')}</select></div>
        ${rep ? `<div class="field"><label for="tkView">طريقة العرض</label><select class="in" id="tkView">${[['teacher', 'حسب المعلم'], ['week', 'حسب الأسبوع (تطور المعلم)'], ['subject', 'حسب المادة'], ['detail', 'تفصيلي: الحصص المتأخرة والناقصة']].concat(COMP.map(([k, l]) => ['c_' + k, 'تقرير خاص: ' + l])).map(([k, l]) => `<option value="${k}" ${st.view === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>` : ''}
        <div class="field"><div class="row" style="gap:6px"><button class="btn ghost sm" id="tkCur">الأسبوع الحالي</button><button class="btn ghost sm" id="tkPr">طباعة / PDF</button><button class="btn ghost sm" id="tkX">Excel</button></div></div></div>
      ${one ? `<p class="small muted" style="margin:-4px 0 10px">موعد تسليم خطة الأسبوع ${esc(one.word || AR(one.number))}: <b>${esc(fmt(new Date(due).toISOString()))}</b> — ${Date.now() > due ? 'انتهى الموعد: يُحسب ما لم يُسلَّم ناقصاً.' : 'لم ينتهِ بعد: لا يُحسب على أحد ما لم يُسلَّم، ومن سلّم مبكراً يُحسب له.'}</p>` : ''}
      <div class="tk-ks">
        <button class="tk-k" data-k="avg"><span>متوسط مؤشر الالتزام</span><b>${avg == null ? '—' : AR(avg)}</b><span>${bandHtml(avg, c)}</span></button>
        <button class="tk-k ok" data-k="early"><span>سبّاقون (أسلموا كامل الخطة مبكراً)</span><b>${AR(all.filter(a => a.req > 0 && a.early === a.req).length)}</b><span>${AR(tot('early'))} حصة مبكرة</span></button>
        <button class="tk-k ${tot('missing') ? 'bad' : ''}" data-k="missing"><span>حصص لم تُسلَّم بعد انتهاء الموعد</span><b>${AR(tot('missing'))}</b><span>${AR(tot('late'))} سُلّمت متأخرة · ${AR(tot('pending'))} لم يحن موعدها</span></button>
        <button class="tk-k ${tot('lateConf') ? 'warn' : ''}" data-k="conf"><span>تأكيد تنفيذ متأخر</span><b>${AR(tot('lateConf'))}</b><span>حصص مضى يومها دون تأكيد</span></button>
        <button class="tk-k" data-k="perf"><span>المهام الأدائية (مرة لكل فصل ومادة)</span><b>${AR(tot('perf'))}</b><span>غطّت ${AR(tot('csPerf'))} من ${AR(tot('cs'))} فصل/مادة</span></button>
        <button class="tk-k ${tot('tOver') ? 'bad' : ''}" data-k="tasks"><span>تكاليف متأخرة</span><b>${AR(tot('tOver'))}</b><span>${AR(tot('tOn'))} في موعدها · ${AR(tot('tOpen'))} جارية</span></button>
      </div>
      <div class="tk-cstrip" role="group" aria-label="مؤشر خاص لكل مكوّن">${COMP.map(([k, l, ic]) => { const a = compAvg(R, k); return `<button type="button" class="tk-cs" data-comp="${k}">${gauge(a, c)}<span>${ic} ${l}</span><small>${(+c.w[k] || 0) > 0 ? 'وزن ' + AR(c.w[k]) : 'للاطلاع'}</small></button>`; }).join('')}</div>
      ${radar}
      ${rep ? `<details class="sec-box" style="margin:0 0 10px"><summary><b>الأعمدة الظاهرة في التقرير</b></summary><div class="tk-cols">${COMP.map(([k, l]) => `<label class="chk"><input type="checkbox" data-col="${k}" ${st.cols.includes(k) ? 'checked' : ''}> ${l}</label>`).join('')}</div></details>` : ''}
      <div id="tkT"></div></div>`;
    const body = () => rep ? repBody(st, rows, R, c, weeks) : teacherTable(rows, c, showCols(c));
    const T = $('#tkT', B); T.innerHTML = body();
    const bindRows = () => $$('[data-tch]', T).forEach(r => { const go = () => teacherDrill(r.dataset.tch, R.filter(o => o.t === r.dataset.tch), c, () => kpiTab(B, st, save, rep)); r.onclick = go; r.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }; });
    bindRows();
    const re = () => { save(); kpiTab(B, st, save, rep); };
    // اختيار «من» بعد «إلى» يجعل الفترة ذلك الأسبوع وحده (لا يُقلب الترتيب فيرجع لأسبوع سابق)
    const ix = id => W.findIndex(w => w.id === id);
    $('#tkW0', B).onchange = e => { st.from = e.target.value; if (ix(st.from) > ix(st.to)) st.to = st.from; re(); };
    $('#tkW1', B).onchange = e => { st.to = e.target.value; if (ix(st.to) < ix(st.from)) st.from = st.to; re(); };
    $('#tkCur', B).onclick = () => { st.from = st.to = cw.id; re(); };
    let qt; $('#tkQ', B).oninput = e => { clearTimeout(qt); qt = setTimeout(() => { st.q = e.target.value; re(); }, 350); };
    $('#tkBand', B).onchange = e => { st.band = e.target.value; re(); };
    const vw = $('#tkView', B); if (vw) vw.onchange = e => { st.view = e.target.value; save(); T.innerHTML = body(); bindRows(); };
    $$('[data-col]', B).forEach(x => x.onchange = () => { st.cols = $$('[data-col]', B).filter(y => y.checked).map(y => y.dataset.col); save(); T.innerHTML = body(); bindRows(); });
    $$('[data-k]', B).forEach(b => b.onclick = () => kDrill(b.dataset.k, R, rows, c));
    $$('[data-comp]', B).forEach(b => b.onclick = () => compModal(b.dataset.comp, R, c, () => kpiTab(B, st, save, rep)));
    bindRadar(B, R, D, c, weeks, () => kpiTab(B, st, save, rep));
    const title = `مؤشر الالتزام الأسبوعي — ${weeks.length === 1 ? 'الأسبوع ' + (weeks[0].word || AR(weeks[0].number)) : 'من الأسبوع ' + (weeks[0].word || '') + ' إلى ' + (weeks[weeks.length - 1].word || '')}`;
    $('#tkPr', B).onclick = () => A.printDoc(title, `${esc((A.section && A.section().name) || '')} · محسوب حسب الأسبوع المطلوب لا وقت الإدخال`, `<h2>${esc(title)}</h2>${body().replace(/ data-tch="[^"]*"| tabindex="0"| role="button"/g, '')}`, true);
    $('#tkX', B).onclick = () => xlsx(title, rows, R, c, weeks);
  }

  // العدد بجانب كل مؤشر أمام المعلم
  const cnt = (k, r) => ({ plan: `${AR(r.dlv || 0)}/${AR(r.req || 0)} حصة مكتملة`, exec: `${AR(r.conf || 0)}/${AR(r.past || 0)} مؤكَّدة`, perf: `${AR(r.perf || 0)} مهمة · ${AR(r.csPerf || 0)}/${AR(r.cs || 0)} فصل/مادة`,
    tasks: `${AR(r.tOn || 0)} في الموعد · ${AR(r.tLate || 0)} متأخرة · ${AR(r.tOver || 0)} تجاوزت`, appr: `${AR(r.appr || 0)}/${AR(r.sent || 0)} معتمدة${r.ret ? ' · ' + AR(r.ret) + ' مُعادة' : ''}`, hw: `${AR(r.hw || 0)}/${AR(r.req || 0)} حصة بواجب`, act: `${AR(r.act || 0)} نقطة` })[k] || '';
  function teacherTable(rows, c, cols) {
    const C = COMP.filter(([k]) => cols.includes(k));
    if (!rows.length) return `<p class="muted">لا معلمين بحصص في هذه الفترة (أو لا يطابقون التصفية).</p>`;
    return `<div class="scroll"><table class="tbl tk-tbl"><thead><tr><th>المعلم</th><th>المؤشر</th><th>المستوى</th>${C.map(([, l]) => `<th>${l}</th>`).join('')}<th>تفاصيل التسليم</th></tr></thead><tbody>
      ${rows.map(r => `<tr class="tk-row" data-tch="${r.t}" tabindex="0" role="button" style="cursor:pointer"><th>${esc(r.name)}${r.early100 ? ' <span class="tk-chip" style="background:#E6F4EC;color:#1F6B43" title="أسلم كامل الخطة قبل موعدها">⏩ سبّاق</span>' : ''}</th><td>${gauge(r.score, c)}</td><td>${bandHtml(r.score, c)}</td>
        ${C.map(([k]) => `<td>${k === 'perf' && c.perfPer === 'none' ? '' : barHtml(r.s[k])}<div class="small muted">${cnt(k, r)}</div></td>`).join('')}
        <td class="small n">${AR(r.req)} حصة · <span style="color:#1F6B43">${AR(r.early)} مبكرة</span> · ${AR(r.late)} متأخرة · <span style="color:#B42318">${AR(r.missing)} ناقصة</span>${r.pending ? ` · ${AR(r.pending)} لم يحن موعدها` : ''}</td></tr>`).join('')}</tbody></table></div>`;
  }

  function repBody(st, rows, R, c, weeks) {
    if (st.view === 'teacher') return teacherTable(rows, c, st.cols);
    if (/^c_/.test(st.view)) { const ts = new Set(rows.map(r => r.t)); return compReport(st.view.slice(2), R.filter(o => ts.has(o.t)), c); }
    if (st.view === 'week') {
      const ts = rows.map(r => r.t);
      return `<div class="scroll"><table class="tbl tk-tbl"><thead><tr><th>المعلم</th>${weeks.map(w => `<th>الأسبوع ${esc(w.word || AR(w.number))}</th>`).join('')}<th>المتوسط</th></tr></thead><tbody>${ts.map(t => { const r = rows.find(x => x.t === t);
        return `<tr class="tk-row" data-tch="${t}" tabindex="0" role="button" style="cursor:pointer"><th>${esc(r.name)}</th>${weeks.map(w => { const o = R.find(x => x.t === t && x.w.id === w.id); return `<td>${o ? `${gauge(o.score, c)}${o.early100 ? '<div class="small" style="color:#1F6B43">⏩ مبكر</div>' : ''}` : '<span class="tk-na">—</span>'}</td>`; }).join('')}<td>${bandHtml(r.score, c)} ${r.score == null ? '' : AR(r.score)}</td></tr>`; }).join('')}</tbody></table></div>`;
    }
    if (st.view === 'subject') {
      const G = {};
      // تجميع حسب المادة من بيانات الحصص
      R.filter(o => rows.some(r => r.t === o.t)).forEach(o => o.cs.forEach(k => { const sid = k.split('|')[1], g = G[sid] = G[sid] || { req: 0, perf: 0, cs: 0, tch: new Set(), sc: [] }; g.cs++; g.tch.add(o.t); if (o.csPerf.has(k)) g.perf++; }));
      R.filter(o => rows.some(r => r.t === o.t)).forEach(o => { const subs = new Set([...o.cs].map(k => k.split('|')[1])); subs.forEach(sid => { if (o.score != null) G[sid].sc.push(o.score); }); });
      const L = Object.entries(G).map(([sid, g]) => ({ sid, name: A.subjName ? A.subjName(sid) : sid, ...g, avg: g.sc.length ? Math.round(g.sc.reduce((a, b) => a + b, 0) / g.sc.length) : null })).sort((a, b) => a.name.localeCompare(b.name, 'ar'));
      return `<div class="scroll"><table class="tbl tk-tbl"><thead><tr><th>المادة</th><th>المعلمون</th><th>فصل/مادة × أسبوع</th><th>غطّتها مهمة أدائية</th><th>متوسط مؤشر معلميها</th></tr></thead><tbody>${L.map(g => `<tr><th>${esc(g.name)}</th><td>${AR(g.tch.size)}</td><td>${AR(g.cs)}</td><td>${barHtml(pct(g.perf, g.cs))}</td><td>${gauge(g.avg, c)}</td></tr>`).join('')}</tbody></table></div>`;
    }
    // تفصيلي
    const L = [];
    R.filter(o => rows.some(r => r.t === o.t)).forEach(o => { o.missList.forEach(e => L.push([o, e, 'ناقصة بعد انتهاء الموعد', '#B42318'])); o.lateList.forEach(e => L.push([o, e, 'سُلّمت بعد الموعد', '#8A5A12'])); o.confList.forEach(e => L.push([o, e, 'لم يُؤكَّد تنفيذها', '#8A5A12'])); });
    if (!L.length) return '<p class="muted">لا توجد حصص متأخرة أو ناقصة في هذه الفترة. 👏</p>';
    return `<div class="scroll"><table class="tbl tk-tbl"><thead><tr><th>المعلم</th><th>الأسبوع</th><th>الفصل</th><th>المادة</th><th>الحصة</th><th>الحالة</th><th>موعد التسليم</th><th>وقت التسليم</th></tr></thead><tbody>${L.map(([o, e, l, col]) => `<tr><th>${esc(nm(o.t))}</th><td>${esc(o.w.word || AR(o.w.number))}</td><td>${esc((A.cls(e.class_id) || {}).name || '')}</td><td>${esc(A.subjName(e.subject_id))}</td><td class="n">${A.DAYS[e.day]} ح${AR(e.period + 1)}</td><td style="color:${col};font-weight:800">${l}</td><td class="small">${esc(fmt(new Date(o.due).toISOString()))}</td><td class="small">${delivered(e, o.due)}</td></tr>`).join('')}</tbody></table></div>`;
  }

  // وقت التسليم: الفعلي للمُرسل (ومقدار التأخر عن الموعد)، وللناقص آخر تعديل إن كتب شيئاً وإلا «لم يُسلَّم»
  const hrs = ms => { const h = Math.round(Math.abs(ms) / H); return h < 24 ? AR(Math.max(1, h)) + ' ساعة' : AR(Math.round(h / 24)) + ' يوم'; };
  function delivered(e, due) {
    if (e.submitted_at) { const d = new Date(e.submitted_at).getTime() - (due || 0); return `${esc(fmt(e.submitted_at))}${due ? (d > 0 ? `<div style="color:#B42318;font-weight:800">متأخر ${hrs(d)}</div>` : `<div style="color:#1F6B43">قبل الموعد بـ ${hrs(d)}</div>`) : ''}`; }
    if (((e.topic || '').trim() || (e.homework || '').trim()) && e.updated_at) { const d = new Date(e.updated_at).getTime() - (due || 0); return `${esc(fmt(e.updated_at))} <span class="small muted">(مكتملة — آخر تعديل)</span>${due ? (d > 0 ? `<div style="color:#B42318;font-weight:800">متأخر ${hrs(d)}</div>` : `<div style="color:#1F6B43">قبل الموعد بـ ${hrs(d)}</div>`) : ''}`; }
    const wrote = (e.note || '').trim();
    return wrote && e.updated_at ? `<span style="color:#8A5A12;font-weight:800">لم يُرسل</span><div class="small">مسودة — آخر تعديل ${esc(fmt(e.updated_at))}</div>` : '<span style="color:#B42318;font-weight:800">لم يُسلَّم</span>';
  }
  const deliveredTxt = (e, due) => !e.submitted_at && ((e.topic || '').trim() || (e.homework || '').trim()) && e.updated_at ? fmt(e.updated_at) + ' (مكتملة — آخر تعديل)' + (due && new Date(e.updated_at) > due ? ' (متأخر ' + hrs(new Date(e.updated_at) - due) + ')' : '') : e.submitted_at ? fmt(e.submitted_at) + (due && new Date(e.submitted_at) > due ? ' (متأخر ' + hrs(new Date(e.submitted_at) - due) + ')' : '') : ((e.topic || e.homework || e.note) && e.updated_at ? 'مسودة لم تُرسل — آخر تعديل ' + fmt(e.updated_at) : 'لم يُسلَّم');
  // ===== تقرير خاص لكل مكوّن بمؤشره وجدوله وتفاصيله =====
  const cName = e => `${esc((A.cls(e.class_id) || {}).name || '')} · ${esc(A.subjName(e.subject_id))} · ${A.DAYS[e.day]} ح${AR(e.period + 1)}`;
  function compAvg(R, k) { const L = R.map(o => o.s[k]).filter(x => x != null); return L.length ? Math.round(L.reduce((a, b) => a + b, 0) / L.length) : null; }
  function compReport(k, R, c) {
    const sum = f => R.reduce((a, o) => a + (typeof f === 'function' ? f(o) : o[f]), 0), byT = {};
    R.forEach(o => (byT[o.t] = byT[o.t] || []).push(o));
    const T = Object.entries(byT).map(([t, L]) => ({ t, L, s: compAvg(L, k) })).sort((a, b) => (a.s == null) - (b.s == null) || (a.s || 0) - (b.s || 0));
    const kp = (l, v, sub, cls) => `<div class="tk-k ${cls || ''}" style="cursor:default"><span>${l}</span><b>${v}</b><span>${sub || ''}</span></div>`;
    const avg = compAvg(R, k), head = `<div class="tk-score" style="margin-bottom:10px">${gauge(avg, c)}<div><b>${esc(CN[k])}</b> ${bandHtml(avg, c)}<div class="small muted">${(+c.w[k] || 0) > 0 ? 'يدخل في مؤشر الالتزام بوزن ' + AR(c.w[k]) : 'للاطلاع (وزنه صفر في الإعدادات)'}${k === 'perf' && c.perfPer === 'none' ? ' — حدّد المطلوب أسبوعياً من الإعدادات ليُقاس' : ''}</div></div></div>`;
    const row = (t, cells) => `<tr class="tk-row" data-tch="${t}" tabindex="0" role="button" style="cursor:pointer"><th>${esc(nm(t))}</th>${cells.map(x => `<td>${x}</td>`).join('')}</tr>`;
    const tbl = (h, b) => `<div class="scroll"><table class="tbl tk-tbl"><thead><tr><th>المعلم</th>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${b}</tbody></table></div>`;
    const det = (title, L, extra) => L.length ? `<details style="margin-top:10px"><summary><b>${title}</b> (${AR(L.length)})</summary><div class="scroll"><table class="tbl"><thead><tr><th>المعلم</th><th>الأسبوع</th><th>الحصة</th>${(extra || []).map(x => `<th>${x[0]}</th>`).join('')}</tr></thead><tbody>${L.map(([o, e]) => `<tr><td>${esc(nm(o.t))}</td><td>${esc(o.w.word || AR(o.w.number))}</td><td>${cName(e)}</td>${(extra || []).map(x => `<td class="small">${x[1](o, e)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>` : '';
    const fl = f => R.flatMap(o => o[f].map(e => [o, e]));
    if (k === 'plan') return head + `<div class="tk-ks">${kp('الحصص المطلوبة', AR(sum('req')))}${kp('مبكرة ⏩', AR(sum('early')), '', 'ok')}${kp('في الموعد', AR(sum('ontime')))}${kp('متأخرة', AR(sum('late')), '', sum('late') ? 'warn' : '')}${kp('ناقصة بعد الموعد', AR(sum('missing')), '', sum('missing') ? 'bad' : '')}${kp('لم يحن موعدها', AR(sum('pending')))}</div>`
      + tbl(['المؤشر', 'الحصص', 'مبكرة', 'في الموعد', 'متأخرة', 'ناقصة', 'لم يحن موعدها'], T.map(x => row(x.t, [barHtml(x.s), AR(x.L.reduce((a, o) => a + o.req, 0)), AR(x.L.reduce((a, o) => a + o.early, 0)), AR(x.L.reduce((a, o) => a + o.ontime, 0)), AR(x.L.reduce((a, o) => a + o.late, 0)), AR(x.L.reduce((a, o) => a + o.missing, 0)), AR(x.L.reduce((a, o) => a + o.pending, 0))])).join(''))
      + det('الحصص المتأخرة والناقصة', fl('lateList').concat(fl('missList')), [['موعد التسليم', o => esc(fmt(new Date(o.due).toISOString()))], ['وقت التسليم', (o, e) => delivered(e, o.due)]]);
    if (k === 'exec') return head + `<div class="tk-ks">${kp('حصص مضى يومها', AR(sum('past')))}${kp('أُكِّد تنفيذها', AR(sum('conf')), '', 'ok')}${kp('بلا تأكيد', AR(sum('lateConf')), '', sum('lateConf') ? 'warn' : '')}</div>`
      + tbl(['المؤشر', 'مضى يومها', 'مؤكَّدة', 'بلا تأكيد'], T.map(x => row(x.t, [barHtml(x.s), AR(x.L.reduce((a, o) => a + o.past, 0)), AR(x.L.reduce((a, o) => a + o.conf, 0)), AR(x.L.reduce((a, o) => a + o.lateConf, 0))])).join(''))
      + det('حصص بلا تأكيد تنفيذ', fl('confList'), [['الدرس', (o, e) => esc(e.topic || '')]]);
    if (k === 'perf') { const un = R.flatMap(o => [...o.cs].filter(x => !o.csPerf.has(x)).map(x => [o, x]));
      return head + `<div class="tk-ks">${kp('مهام أدائية (فريدة)', AR(sum(o => o.perf.size)), 'مرة لكل فصل ومادة في الأسبوع', 'ok')}${kp('فصل/مادة مغطّاة', AR(sum(o => o.csPerf.size)) + ' / ' + AR(sum(o => o.cs.size)), pct(sum(o => o.csPerf.size), sum(o => o.cs.size)) + '٪')}${kp('فصل/مادة بلا مهمة', AR(un.length), '', un.length ? 'warn' : '')}</div>`
        + tbl(['المؤشر', 'المهام', 'المغطّاة', 'بلا مهمة', 'التغطية'], T.map(x => { const a = x.L.reduce((p, o) => p + o.csPerf.size, 0), b = x.L.reduce((p, o) => p + o.cs.size, 0); return row(x.t, [barHtml(x.s), AR(x.L.reduce((p, o) => p + o.perf.size, 0)), AR(a), AR(b - a), barHtml(pct(a, b))]); }).join(''))
        + det('المهام الأدائية', fl('perfList'), [['المهمة', (o, e) => esc(e.perf_task.text)], ['التسليم', (o, e) => esc(e.perf_task.due || '')]])
        + (un.length ? `<details style="margin-top:10px"><summary><b>فصول ومواد بلا مهمة أدائية</b> (${AR(un.length)})</summary><div class="scroll"><table class="tbl"><thead><tr><th>المعلم</th><th>الأسبوع</th><th>الفصل</th><th>المادة</th></tr></thead><tbody>${un.map(([o, x]) => { const [cl, sb] = x.split('|'); return `<tr><td>${esc(nm(o.t))}</td><td>${esc(o.w.word || '')}</td><td>${esc((A.cls(cl) || {}).name || '')}</td><td>${esc(A.subjName(sb))}</td></tr>`; }).join('')}</tbody></table></div></details>` : ''); }
    if (k === 'hw') return head + `<div class="tk-ks">${kp('الحصص', AR(sum('req')))}${kp('حصص بواجب', AR(sum('hw')), pct(sum('hw'), sum('req')) + '٪', 'ok')}${kp('حصص بلا واجب', AR(sum(o => o.noHw.length)))}</div>`
      + tbl(['المؤشر', 'الحصص', 'بواجب', 'بلا واجب'], T.map(x => row(x.t, [barHtml(x.s), AR(x.L.reduce((a, o) => a + o.req, 0)), AR(x.L.reduce((a, o) => a + o.hw, 0)), AR(x.L.reduce((a, o) => a + o.noHw.length, 0))])).join(''))
      + det('حصص بلا واجب', fl('noHw'), [['الدرس', (o, e) => esc(e.topic || '')]]);
    if (k === 'appr') return head + `<div class="tk-ks">${kp('مرسلة', AR(sum('sent')))}${kp('معتمدة', AR(sum('appr')), pct(sum('appr'), sum('sent')) + '٪', 'ok')}${kp('مُعادة للتعديل', AR(sum('ret')), '', sum('ret') ? 'warn' : '')}</div>`
      + tbl(['المؤشر', 'مرسلة', 'معتمدة', 'مُعادة'], T.map(x => row(x.t, [barHtml(x.s), AR(x.L.reduce((a, o) => a + o.sent, 0)), AR(x.L.reduce((a, o) => a + o.appr, 0)), AR(x.L.reduce((a, o) => a + o.ret, 0))])).join(''))
      + det('الحصص المُعادة', fl('retList'), [['ملاحظة المراجعة', (o, e) => esc(e.review_note || '')]]);
    if (k === 'tasks') { const L = R.flatMap(o => o.tList.map(p => [o, p]));
      return head + `<div class="tk-ks">${kp('في موعدها', AR(sum('tOn')), '', 'ok')}${kp('أُنجزت متأخرة', AR(sum('tLate')), '', sum('tLate') ? 'warn' : '')}${kp('تجاوزت الموعد', AR(sum('tOver')), '', sum('tOver') ? 'bad' : '')}${kp('جارية', AR(sum('tOpen')))}</div>`
        + tbl(['المؤشر', 'في موعدها', 'متأخرة', 'تجاوزت', 'جارية'], T.map(x => row(x.t, [barHtml(x.s), AR(x.L.reduce((a, o) => a + o.tOn, 0)), AR(x.L.reduce((a, o) => a + o.tLate, 0)), AR(x.L.reduce((a, o) => a + o.tOver, 0)), AR(x.L.reduce((a, o) => a + o.tOpen, 0))])).join(''))
        + (L.length ? `<details style="margin-top:10px"><summary><b>التكاليف</b> (${AR(L.length)})</summary><div class="scroll"><table class="tbl"><thead><tr><th>المعلم</th><th>التكليف</th><th>الموعد</th><th>وقت الإنجاز</th></tr></thead><tbody>${L.map(([o, p]) => `<tr><td>${esc(nm(o.t))}</td><td>${esc(p._t.title)}</td><td class="small">${esc(fmt(p._t.due_at))}</td><td class="small">${p.done_at ? esc(fmt(p.done_at)) + (new Date(p.done_at) > new Date(p._t.due_at) ? `<div style="color:#B42318;font-weight:800">متأخر ${hrs(new Date(p.done_at) - new Date(p._t.due_at))}</div>` : '') : (Date.now() > new Date(p._t.due_at) ? `<span style="color:#B42318;font-weight:800">لم يُنجز — متأخر ${hrs(Date.now() - new Date(p._t.due_at))}</span>` : 'جارٍ')}</td></tr>`).join('')}</tbody></table></div></details>` : ''); }
    // نشاط المنصة
    const AN = { prep: 'التحضير', patt: 'حضور الحصص', att: 'الحضور الصباحي', beh: 'السلوك', quiz: 'اختبارات وواجبات إلكترونية', qbank: 'أسئلة البنك', res: 'مصادر', form: 'نماذج', visit: 'زيارات', cover: 'انتظار', counsel: 'إرشاد', preport: 'تقارير أولياء', clar: 'ردود توضيح', duty: 'مناوبة', deck: 'عروض', poll: 'أسئلة لحظية', game: 'ألعاب', uform: 'نماذجي', task: 'تكاليف' };
    const keys = Object.keys(AN).filter(x => R.some(o => o.actN[x]));
    return head + (keys.length ? tbl(['المؤشر'].concat(keys.map(x => AN[x])), T.map(x => row(x.t, [barHtml(x.s)].concat(keys.map(kk => AR(x.L.reduce((a, o) => a + (o.actN[kk] || 0), 0)))))).join('')) : '<p class="muted">لا نشاط مسجّل في هذه الفترة (يُحسب لحسابك فقط).</p>');
  }
  function compModal(k, R, c, after) {
    const m = A.modal(`<h3 style="margin-top:0">${esc(CN[k])} — تقرير خاص</h3><div id="tkCm">${compReport(k, R, c)}</div><div class="row" style="gap:6px;margin-top:10px"><button class="btn ghost sm" id="tkCmP">طباعة / PDF</button></div>`, { cls: 'wide' });
    $$('[data-tch]', m.el).forEach(r => r.onclick = () => { m.close(); teacherDrill(r.dataset.tch, R.filter(o => o.t === r.dataset.tch), cfg(), after); });
    $('#tkCmP', m.el).onclick = () => A.printDoc('تقرير ' + CN[k], 'مؤشر خاص بالمكوّن — محسوب حسب الأسبوع المطلوب', compReport(k, R, c).replace(/<details/g, '<details open').replace(/ data-tch="[^"]*"| tabindex="0"| role="button"/g, ''), true);
  }
  function lessonRows(L) { return L.length ? `<div class="scroll"><table class="tbl"><thead><tr><th>الأسبوع</th><th>الفصل</th><th>المادة</th><th>الحصة</th><th>الدرس</th><th>موعد التسليم</th><th>وقت التسليم</th></tr></thead><tbody>${L.map(([w, e, due]) => `<tr><td>${esc(w.word || AR(w.number))}</td><td>${esc((A.cls(e.class_id) || {}).name || '')}</td><td>${esc(A.subjName(e.subject_id))}</td><td class="n">${A.DAYS[e.day]} ح${AR(e.period + 1)}</td><td>${esc(e.topic || '')}</td><td class="small">${due ? esc(fmt(new Date(due).toISOString())) : '—'}</td><td class="small">${delivered(e, due)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="small muted">لا شيء.</p>'; }

  function teacherDrill(t, rows, c, after) {
    const m = A.modal(`<h3 style="margin-top:0">${esc(nm(t))} — تفاصيل الالتزام</h3>
      ${rows.sort((a, b) => String(a.w.start_date).localeCompare(String(b.w.start_date))).map(o => `<div class="tk-card"><div class="tk-score">${gauge(o.score, c)}<div><b>الأسبوع ${esc(o.w.word || AR(o.w.number))}</b> ${bandHtml(o.score, c)} ${o.early100 ? '<span class="tk-chip" style="background:#E6F4EC;color:#1F6B43">⏩ أسلم خطته كاملة مبكراً (+' + AR(c.bonus) + ')</span>' : ''}
        <div class="small muted">${o.state === 'open' ? 'موعد التسليم لم ينتهِ — ما لم يُسلَّم لا يُحسب عليه بعد.' : 'انتهى موعد التسليم.'}</div></div></div>
        <div class="scroll"><table class="tbl" style="margin-top:8px"><tbody>${COMP.map(([k, l, ic]) => `<tr><th>${ic} ${l} ${(+c.w[k] || 0) > 0 ? `<span class="small muted">(وزن ${AR(c.w[k])})</span>` : '<span class="small muted">(للاطلاع)</span>'}</th><td>${barHtml(o.s[k])}</td><td class="small">${({
          plan: `${AR(o.req)} حصة: ${AR(o.early)} مبكرة، ${AR(o.ontime)} في الموعد، ${AR(o.late)} متأخرة، ${AR(o.missing)} ناقصة، ${AR(o.pending)} لم يحن موعدها`,
          exec: `${AR(o.conf)} من ${AR(o.past)} حصة مضى يومها`, perf: `${AR(o.perf.size)} مهمة (مرة لكل فصل ومادة) · غطّت ${AR(o.csPerf.size)} من ${AR(o.cs.size)}`,
          tasks: `${AR(o.tOn)} في موعدها · ${AR(o.tLate)} متأخرة · ${AR(o.tOver)} تجاوزت الموعد · ${AR(o.tOpen)} جارية`, appr: `${AR(o.appr)} معتمدة من ${AR(o.sent)} مرسلة · ${AR(o.ret)} مُعادة`, hw: `${AR(o.hw)} حصة بواجب من ${AR(o.req)}`,
          act: Object.entries(o.actN).map(([k2, n]) => `${k2}: ${AR(n)}`).join(' · ') || '—' })[k]}</td></tr>`).join('')}</tbody></table></div>
        ${o.perfList.length ? `<details><summary>المهام الأدائية (${AR(o.perfList.length)})</summary><ul>${o.perfList.map(e => `<li>${esc((A.cls(e.class_id) || {}).name || '')} · ${esc(A.subjName(e.subject_id))}: ${esc(e.perf_task.text)}</li>`).join('')}</ul></details>` : ''}
        ${o.missList.length || o.lateList.length ? `<details><summary>حصص ناقصة/متأخرة (${AR(o.missList.length + o.lateList.length)})</summary>${lessonRows(o.missList.concat(o.lateList).map(e => [o.w, e, o.due]))}</details>` : ''}
        ${o.all.length ? `<details><summary>كل الحصص وأوقات تسليمها (${AR(o.all.length)})</summary>${lessonRows(o.all.map(e => [o.w, e, o.due]))}</details>` : ''}
        ${o.confList.length ? `<details><summary>حصص لم يُؤكَّد تنفيذها (${AR(o.confList.length)})</summary>${lessonRows(o.confList.map(e => [o.w, e, o.due]))}</details>` : ''}</div>`).join('')}
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><button class="btn sm" data-a="task">🎯 تكليف</button><button class="btn ghost sm" data-a="remind">🔔 تذكير</button>${canClar() ? '<button class="btn ghost sm" data-a="clar">💬 طلب توضيح</button>' : ''}${canAcct() ? '<button class="btn ghost sm" data-a="acct">📄 مساءلة</button>' : ''}</div>`, { cls: 'wide' });
    const w0 = rows[rows.length - 1] && rows[rows.length - 1].w;
    const ctx = rows.map(o => `الأسبوع ${o.w.word || o.w.number}: المؤشر ${o.score == null ? '—' : o.score} — ناقصة ${o.missing}، متأخرة ${o.late}، تأكيد متأخر ${o.lateConf}`).join('\n');
    $$('[data-a]', m.el).forEach(b => b.onclick = async () => { const a = b.dataset.a; m.close();
      if (a === 'task') taskEditor({ people: [t], week_id: w0 && w0.id, title: 'استكمال متطلبات الأسبوع ' + ((w0 && w0.word) || ''), body: ctx }, after);
      else if (a === 'remind') remindDialog([t], 'تذكير بمتطلبات الأسبوع ' + ((w0 && w0.word) || ''), ctx);
      else if (a === 'clar') clarDialog([t], 'طلب توضيح بشأن متطلبات الأسبوع ' + ((w0 && w0.word) || ''), ctx);
      else A.acctNew({ staff_id: t, subject: 'عدم الالتزام بمتطلبات الأسبوع ' + ((w0 && w0.word) || ''), items: rows.filter(o => o.missing || o.late || o.lateConf).map(o => `الأسبوع ${o.w.word || o.w.number}: حصص ناقصة ${o.missing}، متأخرة ${o.late}، تأكيد متأخر ${o.lateConf}`).concat(['']).slice(0, 6), source: { kind: 'track' } }); });
  }

  function kDrill(k, R, rows, c) {
    const L = []; let title = '', cols = ['المعلم', 'الأسبوع', 'التفاصيل'];
    if (k === 'avg') { title = 'مؤشر الالتزام لكل معلم'; rows.forEach(r => L.push([esc(r.name), '—', `${r.score == null ? '—' : AR(r.score)} — ${band(r.score, c)[0]}`])); }
    else if (k === 'early') { title = 'الحصص المُسلَّمة مبكراً'; R.forEach(o => o.early && L.push([esc(nm(o.t)), esc(o.w.word || ''), `${AR(o.early)} من ${AR(o.req)} حصة${o.early100 ? ' — الخطة كاملة مبكراً ⏩' : ''}`])); }
    else if (k === 'missing') { title = 'الحصص الناقصة والمتأخرة'; R.forEach(o => o.missList.concat(o.lateList).forEach(e => L.push([esc(nm(o.t)), esc(o.w.word || ''), `${esc((A.cls(e.class_id) || {}).name || '')} · ${esc(A.subjName(e.subject_id))} · ${A.DAYS[e.day]} ح${AR(e.period + 1)} — ${o.missList.includes(e) ? 'ناقصة' : 'متأخرة'}`]))); }
    else if (k === 'conf') { title = 'حصص مضى يومها دون تأكيد'; R.forEach(o => o.confList.forEach(e => L.push([esc(nm(o.t)), esc(o.w.word || ''), `${esc((A.cls(e.class_id) || {}).name || '')} · ${esc(A.subjName(e.subject_id))} · ${A.DAYS[e.day]} ح${AR(e.period + 1)}`]))); }
    else if (k === 'perf') { title = 'المهام الأدائية (مرة لكل فصل ومادة في الأسبوع)'; R.forEach(o => o.perfList.forEach(e => L.push([esc(nm(o.t)), esc(o.w.word || ''), `${esc((A.cls(e.class_id) || {}).name || '')} · ${esc(A.subjName(e.subject_id))}: ${esc(e.perf_task.text)}`]))); }
    else { title = 'التكاليف حسب الموعد'; R.forEach(o => o.tList.forEach(p => L.push([esc(nm(o.t)), esc(o.w.word || ''), `${esc(p._t.title)} — ${p.done_at ? (new Date(p.done_at) <= new Date(p._t.due_at) ? 'في موعدها' : 'متأخرة') : (Date.now() > new Date(p._t.due_at) ? 'تجاوزت الموعد' : 'جارية')}`]))); }
    A.modal(`<h3 style="margin-top:0">${title} <span class="small muted">(${AR(L.length)})</span></h3>${L.length ? `<div class="scroll"><table class="tbl"><thead><tr>${cols.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${L.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="muted">لا شيء.</p>'}`, { cls: 'wide' });
  }

  // الرادار الذكي: فجوات تحتاج إجراء
  function radarItems(R, D, c, weeks) {
    const now = Date.now(), I = [], cw = weeks[weeks.length - 1];
    const open = R.filter(o => o.w.id === cw.id && o.req && o.dlv < o.req), due = weekDue(cw, c);
    if (open.length) I.push({ k: 'plan', ic: '📅', t: now > due ? `${AR(open.length)} معلم لم يكملوا خطة الأسبوع ${cw.word || ''} بعد انتهاء موعدها` : `${AR(open.length)} معلم لم يكملوا خطة الأسبوع ${cw.word || ''} — يتبقى ${AR(Math.max(0, Math.ceil((due - now) / H)))} ساعة`, ids: open.map(o => o.t), urgent: now > due || due - now < 24 * H, body: o => `متبقٍ عليك ${o.req - o.dlv} حصة من خطة الأسبوع ${cw.word || ''}.` , byT: Object.fromEntries(open.map(o => [o.t, o])) });
    const lc = R.filter(o => o.lateConf >= 2);
    if (lc.length) I.push({ k: 'exec', ic: '✅', t: `${AR(lc.length)} معلم لديهم حصتان أو أكثر مضى يومها دون تأكيد التنفيذ`, ids: [...new Set(lc.map(o => o.t))], body: o => `لديك ${o.lateConf} حصة مضى يومها دون تأكيد التنفيذ.`, byT: Object.fromEntries(lc.map(o => [o.t, o])) });
    if (c.perfPer !== 'none') { const np = R.filter(o => o.w.id === cw.id && o.req && (c.perfPer === 'teacher' ? o.perf.size < (+c.perfN || 1) : o.csPerf.size < o.cs.size)); if (np.length) I.push({ k: 'perf', ic: '⭐', t: `${AR(np.length)} معلم لم يكملوا المهام الأدائية المطلوبة للأسبوع ${cw.word || ''}`, ids: np.map(o => o.t), body: () => `يرجى إضافة المهمة الأدائية للأسبوع ${cw.word || ''} (تكفي مرة واحدة لكل فصل ومادة).`, byT: {} }); }
    const nh = R.filter(o => o.w.id === cw.id && o.noHw.length);
    if (nh.length) I.push({ k: 'hw', ic: '📝', t: `${AR(nh.length)} معلم لديهم حصص بلا واجب في الأسبوع ${cw.word || ''}`, ids: nh.map(o => o.t), body: o => `لديك ${o.noHw ? o.noHw.length : ''} حصة بلا واجب في خطة الأسبوع ${cw.word || ''}.`, byT: Object.fromEntries(nh.map(o => [o.t, o])) });
    const rt = R.filter(o => o.w.id === cw.id && o.ret);
    if (rt.length) I.push({ k: 'appr', ic: '🏅', t: `${AR(rt.length)} معلم لديهم حصص مُعادة للتعديل لم تُستكمل`, ids: rt.map(o => o.t), body: o => `لديك ${o.ret || ''} حصة مُعادة للتعديل، يرجى استكمالها وإعادة إرسالها.`, byT: Object.fromEntries(rt.map(o => [o.t, o])) });
    const over = (D.P || []).filter(p => p._t && p._t.status === 'open' && p._t.due_at && !p.done_at && now > new Date(p._t.due_at).getTime());
    if (over.length) I.push({ k: 'tasks', ic: '🎯', t: `${AR(over.length)} تكليف تجاوز موعده دون إنجاز`, ids: [...new Set(over.map(p => p.staff_id))], body: () => 'لديك تكليف تجاوز موعده، يرجى إنجازه أو توضيح سبب التأخر.', byT: {}, urgent: true });
    const on = radarOn(c); return I.filter(x => on.includes(x.k));
  }
  function radarHtml(R, D, c, weeks) {
    const I = radarItems(R, D, c, weeks);
    return `<div class="tk-radar" role="region" aria-label="الرادار الذكي"><h3><span aria-hidden="true">📡</span> الرادار الذكي <span class="small muted" style="font-weight:500">— فجوات تحتاج إجراء الآن</span></h3>
      ${I.length ? I.map((x, i) => `<div class="tk-ri"><div>${x.ic} ${x.urgent ? '<span class="tk-chip" style="background:#FDECEC;color:#9B1C1C">عاجل</span> ' : ''}${esc(x.t)}<div class="small muted">${x.ids.slice(0, 6).map(id => esc(nm(id))).join('، ')}${x.ids.length > 6 ? ' …' : ''}</div></div>
        <div class="row" style="gap:6px"><button class="btn ghost sm" data-rd="remind" data-ri="${i}">🔔 تذكير الجميع</button><button class="btn sm" data-rd="task" data-ri="${i}">🎯 تكليف جماعي</button></div></div>`).join('') : '<p class="small muted" style="margin:4px 0 0">لا توجد فجوات حالياً — كل شيء في موعده. ✨</p>'}</div>`;
  }
  function bindRadar(B, R, D, c, weeks, after) {
    const I = radarItems(R, D, c, weeks), cw = weeks[weeks.length - 1];
    $$('[data-rd]', B).forEach(b => b.onclick = () => { const x = I[+b.dataset.ri]; if (!x) return;
      if (b.dataset.rd === 'remind') remindDialog(x.ids, x.t, x.body(x.byT[x.ids[0]] || {}));
      else taskEditor({ people: x.ids, week_id: cw.id, priority: x.urgent ? 'urgent' : 'high', title: x.k === 'plan' ? `إكمال خطة الأسبوع ${cw.word || ''}` : x.k === 'exec' ? 'تأكيد تنفيذ الحصص اليومية' : x.k === 'hw' ? `إضافة الواجبات لحصص الأسبوع ${cw.word || ''}` : x.k === 'appr' ? 'استكمال الحصص المُعادة للتعديل' : x.k === 'perf' ? `إضافة المهام الأدائية للأسبوع ${cw.word || ''}` : 'إنجاز التكاليف المتأخرة', body: x.body(x.byT[x.ids[0]] || {}), due_at: x.k === 'plan' && Date.now() < weekDue(cw, c) ? new Date(weekDue(cw, c)).toISOString() : null }, after); });
  }

  // ================= Excel =================
  function xlsx(title, rows, R, c, weeks) {
    if (!window.XLSX) return A.toast('مكتبة Excel غير محمّلة', 'err');
    const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] };
    const add = (n, L) => { const s = XLSX.utils.json_to_sheet(L.length ? L : [{ '': 'لا بيانات' }]); s['!views'] = [{ RTL: true }]; XLSX.utils.book_append_sheet(wb, s, n); };
    add('حسب المعلم', rows.map(r => Object.assign({ 'المعلم': r.name, 'المؤشر': r.score, 'المستوى': band(r.score, c)[0], 'سبّاق': r.early100 ? 'نعم' : '' }, Object.fromEntries(COMP.map(([k, l]) => [l + ' %', r.s[k]])), { 'الحصص': r.req, 'مبكرة': r.early, 'متأخرة': r.late, 'ناقصة': r.missing, 'لم يحن موعدها': r.pending, 'تأكيد متأخر': r.lateConf, 'مهام أدائية (فريدة)': r.perf, 'فصل/مادة مغطاة': r.csPerf + '/' + r.cs, 'تكاليف متأخرة': r.tOver })));
    add('حسب الأسبوع', R.map(o => Object.assign({ 'المعلم': nm(o.t), 'الأسبوع': o.w.word || o.w.number, 'المؤشر': o.score, 'المستوى': band(o.score, c)[0] }, Object.fromEntries(COMP.map(([k, l]) => [l + ' %', o.s[k]])), { 'الحصص': o.req, 'مبكرة': o.early, 'في الموعد': o.ontime, 'متأخرة': o.late, 'ناقصة': o.missing })));
    const L = []; R.forEach(o => { o.missList.forEach(e => L.push([o, e, 'ناقصة'])); o.lateList.forEach(e => L.push([o, e, 'متأخرة'])); o.confList.forEach(e => L.push([o, e, 'لم يُؤكَّد التنفيذ'])); });
    add('تفصيلي', L.map(([o, e, s]) => ({ 'المعلم': nm(o.t), 'الأسبوع': o.w.word || o.w.number, 'الفصل': (A.cls(e.class_id) || {}).name || '', 'المادة': A.subjName(e.subject_id), 'اليوم': A.DAYS[e.day], 'الحصة': e.period + 1, 'الحالة': s, 'موعد التسليم': fmt(new Date(o.due).toISOString()), 'وقت التسليم': deliveredTxt(e, o.due) })));
    const P = []; R.forEach(o => o.perfList.forEach(e => P.push({ 'المعلم': nm(o.t), 'الأسبوع': o.w.word || o.w.number, 'الفصل': (A.cls(e.class_id) || {}).name || '', 'المادة': A.subjName(e.subject_id), 'المهمة': e.perf_task.text })));
    add('المهام الأدائية', P);
    XLSX.writeFile(wb, title.replace(/[\\/:*?"<>|]/g, '-') + '.xlsx');
  }

  // ================= المهام والتكاليف (الإدارة) =================
  const cd = due => { if (!due) return '<span class="tk-cd">بلا موعد</span>'; const d = new Date(due).getTime() - Date.now(), ab = Math.abs(d), s = ab < H ? AR(Math.max(1, Math.round(ab / 6e4))) + ' دقيقة' : ab < 2 * DAYms ? AR(Math.round(ab / H)) + ' ساعة' : AR(Math.round(ab / DAYms)) + ' يوم';
    return d < 0 ? `<span class="tk-cd over">⏰ متأخر ${s}</span>` : `<span class="tk-cd ${d < DAYms ? 'soon' : ''}">⏳ يتبقى ${s}</span>`; };
  const priChip = p => { const x = PRI[p] || PRI.normal; return `<span class="tk-chip" style="color:${x[1]};background:${x[2]}">${p === 'urgent' ? '🔥 ' : ''}${x[0]}</span>`; };
  const pChip = p => { const x = PST[p.status] || PST.new, over = p._t && p._t.due_at && !p.done_at && Date.now() > new Date(p._t.due_at); return `<span class="tk-chip" style="color:${over ? '#9B1C1C' : x[1]};background:${over ? '#FDECEC' : x[2]}">${over ? 'متأخر' : x[0]}</span>`; };
  const filesHtml = F => (F || []).length ? `<div class="tk-files">${F.map(f => `<a href="${esc(/^https?:|^data:/i.test(f.url) ? f.url : '#')}" target="_blank" rel="noopener noreferrer">📎 ${esc(f.name || 'مرفق')}</a>`).join('')}</div>` : '';

  async function tasksTab(B, rerun) {
    const st = LSJ('tk_tf', { f: 'open', q: '', p: '' }), save = () => A.LS.set('tk_tf', JSON.stringify(st));
    const { T, P } = await loadTasks(); P.forEach(p => p._t = T.find(t => t.id === p.task_id));
    const now = Date.now();
    const overT = t => t.status === 'open' && t.due_at && now > new Date(t.due_at) && P.some(p => p.task_id === t.id && !p.done_at);
    const pplOf = t => P.filter(p => p.task_id === t.id);
    const k = { open: T.filter(t => t.status === 'open').length, over: T.filter(overT).length, urgent: T.filter(t => t.status === 'open' && t.priority === 'urgent').length, review: P.filter(p => p.status === 'done' && p._t && p._t.status === 'open').length, done: P.filter(p => p.done_at).length, all: P.length, ontime: P.filter(p => p.done_at && (!p._t.due_at || new Date(p.done_at) <= new Date(p._t.due_at))).length };
    const L = T.filter(t => (st.f === 'all' || (st.f === 'open' ? t.status === 'open' : st.f === 'over' ? overT(t) : st.f === 'urgent' ? t.status === 'open' && t.priority === 'urgent' : st.f === 'review' ? pplOf(t).some(p => p.status === 'done') : t.status !== 'open'))
      && (!st.q || A.normKey(t.title + ' ' + pplOf(t).map(p => nm(p.staff_id)).join(' ')).includes(A.normKey(st.q))) && (!st.p || t.priority === st.p));
    B.innerHTML = `<div class="card"><div class="head"><div class="grow"><h2 style="margin:0">المهام والتكاليف</h2><p class="sub" style="margin:2px 0 0">إسناد رسمي بموعد وأولوية ومرفقات، إقرار بالتوقيع، إنجاز بالشواهد، اعتماد أو إعادة، ثم تصعيد للتوضيح والمساءلة عند الحاجة.</p></div>
        <button class="btn" id="tkNew">＋ تكليف جديد</button></div>
      <div class="tk-ks">
        <button class="tk-k" data-f="open"><span>تكاليف مفتوحة</span><b>${AR(k.open)}</b><span>${AR(k.urgent)} عاجلة</span></button>
        <button class="tk-k ${k.over ? 'bad' : ''}" data-f="over"><span>تجاوزت موعدها</span><b>${AR(k.over)}</b><span>فيها من لم يُنجز</span></button>
        <button class="tk-k ${k.review ? 'warn' : ''}" data-f="review"><span>بانتظار اعتمادك</span><b>${AR(k.review)}</b><span>إنجازات مُرسلة</span></button>
        <button class="tk-k ok" data-f="all"><span>نسبة الإنجاز</span><b>${AR(pct(k.done, k.all))}٪</b><span>${AR(pct(k.ontime, k.done))}٪ منها في الموعد</span></button>
      </div>
      <div class="tk-f"><div class="field"><label for="tkTf">الحالة</label><select class="in" id="tkTf">${[['open', 'المفتوحة'], ['over', 'المتأخرة'], ['urgent', 'العاجلة'], ['review', 'بانتظار الاعتماد'], ['closed', 'المغلقة'], ['all', 'الكل']].map(([v, l]) => `<option value="${v}" ${st.f === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="field"><label for="tkTp">الأولوية</label><select class="in" id="tkTp"><option value="">الكل</option>${Object.entries(PRI).map(([v, x]) => `<option value="${v}" ${st.p === v ? 'selected' : ''}>${x[0]}</option>`).join('')}</select></div>
        <div class="field"><label for="tkTq">بحث</label><input class="in" id="tkTq" value="${esc(st.q)}" placeholder="العنوان أو اسم الموظف"></div>
        <div class="field"><button class="btn ghost sm" id="tkTx">Excel</button></div></div>
      <div id="tkL">${L.length ? L.map(t => taskCard(t, pplOf(t))).join('') : (A.emptyBox ? A.emptyBox('لا توجد تكاليف في هذا العرض', 'أنشئ تكليفاً جديداً أو استخدم «الرادار الذكي» في تبويب المؤشر.') : 'لا شيء')}</div></div>`;
    $('#tkNew', B).onclick = () => taskEditor({}, rerun);
    $$('[data-f]', B).forEach(b => b.onclick = () => { st.f = b.dataset.f; save(); tasksTab(B, rerun); });
    $('#tkTf', B).onchange = e => { st.f = e.target.value; save(); tasksTab(B, rerun); };
    $('#tkTp', B).onchange = e => { st.p = e.target.value; save(); tasksTab(B, rerun); };
    let qt; $('#tkTq', B).oninput = e => { clearTimeout(qt); qt = setTimeout(() => { st.q = e.target.value; save(); tasksTab(B, rerun); }, 350); };
    $$('[data-open]', B).forEach(b => b.onclick = () => taskDetail(T.find(t => t.id === b.dataset.open), rerun));
    $('#tkTx', B).onclick = () => { if (!window.XLSX) return A.toast('مكتبة Excel غير محمّلة', 'err'); const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] };
      const s = XLSX.utils.json_to_sheet(P.filter(p => L.includes(p._t)).map(p => ({ 'الرقم': p._t.no, 'التكليف': p._t.title, 'النوع': KIND[p._t.kind] || '', 'الأولوية': (PRI[p._t.priority] || PRI.normal)[0], 'الموعد': p._t.due_at ? fmt(p._t.due_at) : '', 'الموظف': nm(p.staff_id), 'الحالة': (PST[p.status] || PST.new)[0], 'الإنجاز %': p.progress, 'الإقرار': p.ack_at ? fmt(p.ack_at) : '', 'وقت الإنجاز': p.done_at ? fmt(p.done_at) : '', 'في الموعد': p.done_at && p._t.due_at ? (new Date(p.done_at) <= new Date(p._t.due_at) ? 'نعم' : 'لا') : '', 'سبب التأخر': p.late_reason || '', 'الرد': p.reply || '', 'ملاحظة الاعتماد': p.review_note || '' }))); s['!views'] = [{ RTL: true }];
      XLSX.utils.book_append_sheet(wb, s, 'التكاليف'); XLSX.writeFile(wb, 'المهام والتكاليف.xlsx'); };
  }
  function taskCard(t, ppl) {
    const done = ppl.filter(p => p.done_at).length, avg = ppl.length ? Math.round(ppl.reduce((a, p) => a + (p.progress || 0), 0) / ppl.length) : 0;
    return `<div class="tk-card ${t.priority || 'normal'} ${t.status !== 'open' ? 'closed' : ''}"><div class="tk-top"><div style="min-width:0;flex:1 1 260px"><div class="tk-meta"><b>#${AR(t.no || '')}</b>${priChip(t.priority)}<span>${esc(KIND[t.kind] || 'مهمة')}</span>${t.status !== 'open' ? `<span class="tk-chip" style="background:#E4EBF5;color:#4D6A8F">${t.status === 'closed' ? 'مغلق' : 'ملغى'}</span>` : cd(t.due_at)}</div>
      <div class="tk-title">${esc(t.title)}</div><div class="tk-meta"><span>من: ${esc(nm(t.created_by))}</span><span>${esc(fmt(t.created_at))}</span>${t.link && t.link.label ? `<span>🔗 ${esc(t.link.label)}</span>` : ''}${(t.files || []).length ? `<span>📎 ${AR(t.files.length)}</span>` : ''}</div></div>
      <div style="text-align:center">${gaugeP(pct(done, ppl.length))}<div class="small muted">${AR(done)}/${AR(ppl.length)} أنجز</div></div></div>
      <div class="tk-prog" aria-hidden="true"><s style="width:${avg}%"></s></div>
      <div class="tk-ppl">${ppl.slice(0, 8).map(p => `<span class="tk-p">${esc(nm(p.staff_id))} ${pChip(p)}${p.ack_at ? ' <span title="أقرّ بالاستلام">✍️</span>' : ''}</span>`).join('')}${ppl.length > 8 ? `<span class="tk-p">+${AR(ppl.length - 8)}</span>` : ''}</div>
      <div style="margin-top:8px"><button class="btn sm" data-open="${t.id}">فتح ومتابعة</button></div></div>`;
  }
  const gaugeP = p => `<span class="tk-gauge" style="--p:${p};--c:${p >= 80 ? '#2E8B57' : p >= 40 ? '#E0A12B' : '#3AB1DB'}"><i>${AR(p)}٪</i></span>`;

  // منتقي الموظفين
  function staffPicker(sel) {
    const L = (S.staff || []).filter(s => s.active !== false && !s.is_owner && s.id !== (S.me || {}).id).sort((a, b) => (a.full_name || '').localeCompare(b.full_name || '', 'ar'));
    const secTeachers = new Set((S.entries || []).map(e => e.teacher_id));
    return `<div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:6px"><input class="in" id="tkPq" placeholder="ابحث بالاسم" style="max-width:220px"><button type="button" class="btn ghost sm" data-pg="sec">معلمو القسم الحالي</button><button type="button" class="btn ghost sm" data-pg="all">الكل</button><button type="button" class="btn ghost sm" data-pg="x">مسح</button><span class="small muted" id="tkPn"></span></div>
      <div class="tk-pick" id="tkPk">${L.map(s => `<label data-nm="${esc(A.normKey(s.full_name || ''))}" data-sec="${secTeachers.has(s.id) ? 1 : 0}"><input type="checkbox" value="${s.id}" ${sel.includes(s.id) ? 'checked' : ''}> ${esc(s.full_name || '')}</label>`).join('')}</div>`;
  }
  function bindPicker(E) {
    const cnt = () => { $('#tkPn', E).textContent = AR($$('#tkPk input:checked', E).length) + ' محدد'; };
    $('#tkPq', E).oninput = e => { const v = A.normKey(e.target.value); $$('#tkPk label', E).forEach(l => l.hidden = !!v && !l.dataset.nm.includes(v)); };
    $$('[data-pg]', E).forEach(b => b.onclick = () => { const g = b.dataset.pg; $$('#tkPk label', E).forEach(l => { const i = l.querySelector('input'); if (g === 'x') i.checked = false; else if (g === 'all' && !l.hidden) i.checked = true; else if (g === 'sec' && l.dataset.sec === '1') i.checked = true; }); cnt(); });
    $$('#tkPk input', E).forEach(i => i.onchange = cnt); cnt();
    return () => $$('#tkPk input:checked', E).map(i => i.value);
  }
  async function pickFiles(inp, list, box) {
    for (const f of inp.files) { if (f.size > 10 * 1024 * 1024) { A.toast(`«${f.name}» أكبر من ١٠ م.ب`, 'err'); continue; }
      try { const url = await api.uploadAsset(f, { keep: !/^image\//.test(f.type) }); list.push({ name: f.name, url }); } catch (e) { A.toast('تعذّر رفع ' + f.name + ': ' + (e.message || ''), 'err'); } }
    inp.value = ''; box.innerHTML = list.map((f, i) => `<span class="tk-p">📎 ${esc(f.name)} <button type="button" class="btn ghost sm" data-rf="${i}" aria-label="إزالة ${esc(f.name)}">✕</button></span>`).join('');
    $$('[data-rf]', box).forEach(b => b.onclick = () => { list.splice(+b.dataset.rf, 1); pickFiles({ files: [], set value(v) { } }, list, box); });
  }
  const localDT = iso => { if (!iso) return ''; const d = new Date(new Date(iso).getTime() + 3 * H); return d.toISOString().slice(0, 16); };
  const fromLocal = v => v ? new Date(v + ':00+03:00').toISOString() : null;

  function taskEditor(pre, after) {
    pre = pre || {}; const isEdit = !!pre.id, files = (pre.files || []).slice(), o = Object.assign({ sign: true, evidence: false, approve: true }, pre.opts || {});
    const W = weeksSorted(), cls = (S.classes || []);
    const m = A.modal(`<h3 style="margin-top:0">${isEdit ? 'تعديل التكليف #' + AR(pre.no || '') : 'تكليف جديد'}</h3>
      <div class="field"><label>النوع</label><div class="tk-seg" id="tkK">${Object.entries(KIND).map(([k, l]) => `<button type="button" data-v="${k}" aria-pressed="${(pre.kind || 'task') === k}">${l}</button>`).join('')}</div></div>
      <div class="field"><label for="tkTt">العنوان</label><input class="in" id="tkTt" maxlength="200" value="${esc(pre.title || '')}" placeholder="مثال: رفع خطة الأسبوع القادم كاملة"></div>
      <div class="field"><label for="tkBd">التفاصيل والمطلوب</label><textarea class="in" id="tkBd" rows="4" maxlength="4000">${esc(pre.body || '')}</textarea></div>
      <div class="grid g3"><div class="field"><label>الأولوية</label><div class="tk-seg" id="tkPr2">${Object.entries(PRI).map(([k, x]) => `<button type="button" data-v="${k}" aria-pressed="${(pre.priority || 'normal') === k}">${k === 'urgent' ? '🔥 ' : ''}${x[0]}</button>`).join('')}</div></div>
        <div class="field"><label for="tkDue">الموعد النهائي</label><input class="in" id="tkDue" type="datetime-local" value="${esc(localDT(pre.due_at))}"><div class="row" style="gap:4px;margin-top:4px;flex-wrap:wrap">${[['اليوم', 0], ['غداً', 1], ['بعد ٣ أيام', 3], ['أسبوع', 7]].map(([l, d]) => `<button type="button" class="btn ghost sm" data-dd="${d}">${l}</button>`).join('')}</div></div>
        <div class="field"><label for="tkWk">مرتبط بأسبوع</label><select class="in" id="tkWk"><option value="">— بلا —</option>${W.map(w => `<option value="${w.id}" ${pre.week_id === w.id ? 'selected' : ''}>الأسبوع ${esc(w.word || AR(w.number))}</option>`).join('')}</select></div></div>
      <div class="grid g3"><div class="field"><label for="tkLc">مرتبط بفصل (اختياري)</label><select class="in" id="tkLc"><option value="">—</option>${cls.map(x => `<option value="${x.id}" ${(pre.link || {}).class_id === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="tkLs">مرتبط بمادة (اختياري)</label><select class="in" id="tkLs"><option value="">—</option>${(S.subjects || []).map(x => `<option value="${x.id}" ${(pre.link || {}).subject_id === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="tkLu">رابط مرجعي (اختياري)</label><input class="in" id="tkLu" dir="ltr" placeholder="https://" value="${esc((pre.link || {}).url || '')}"></div></div>
      <div class="field"><label>المرفقات</label><input type="file" id="tkFi" multiple class="in"><div id="tkFl" class="tk-ppl"></div></div>
      <div class="field"><label>المُكلَّفون</label>${staffPicker(pre.people || [])}</div>
      <fieldset class="sec-box" style="margin:8px 0"><legend><b>الطابع الرسمي والمتابعة</b></legend>
        <label class="chk"><input type="checkbox" id="tkOs" ${o.sign ? 'checked' : ''}> إقرار استلام بالتوقيع الإلكتروني</label>
        <label class="chk"><input type="checkbox" id="tkOe" ${o.evidence ? 'checked' : ''}> يلزم إرفاق شاهد أو وصف عند الإنجاز</label>
        <label class="chk"><input type="checkbox" id="tkOa" ${o.approve !== false ? 'checked' : ''}> الإنجاز يحتاج اعتمادك (وإلا يُعتمد تلقائياً)</label>
        <label class="chk"><input type="checkbox" id="tkOm" ${o.asMsg ? 'checked' : ''}> إرسال نسخة رسالة داخلية أيضاً</label>
        ${own() ? `<label class="chk"><input type="checkbox" id="tkOn" checked> تفعيل «مهامي وتكاليفي» تلقائياً لمن لم تُفعَّل له</label>` : ''}</fieldset>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" id="tkGo">${isEdit ? 'حفظ التعديل' : 'إرسال التكليف'}</button><button class="btn ghost" id="tkCx">إلغاء</button></div>`, { cls: 'wide', sticky: true });
    const E = m.el; let kind = pre.kind || 'task', pri = pre.priority || 'normal';
    const seg = (id, set) => $$(id + ' button', E).forEach(b => b.onclick = () => { $$(id + ' button', E).forEach(x => x.setAttribute('aria-pressed', x === b)); set(b.dataset.v); });
    seg('#tkK', v => kind = v); seg('#tkPr2', v => pri = v);
    $$('[data-dd]', E).forEach(b => b.onclick = () => { const d = new Date(Date.now() + 3 * H); d.setUTCDate(d.getUTCDate() + +b.dataset.dd); $('#tkDue', E).value = d.toISOString().slice(0, 10) + 'T13:00'; });
    const fl = $('#tkFl', E); pickFiles({ files: [], set value(v) { } }, files, fl); $('#tkFi', E).onchange = e => pickFiles(e.target, files, fl);
    const sel = bindPicker(E);
    $('#tkCx', E).onclick = () => m.close();
    $('#tkGo', E).onclick = ev => A.run(ev.currentTarget, async () => {
      const title = $('#tkTt', E).value.trim(); if (title.length < 3) throw new Error('اكتب عنوان التكليف');
      const people = sel(); if (!people.length) throw new Error('اختر موظفاً واحداً على الأقل');
      const lc = $('#tkLc', E).value, ls = $('#tkLs', E).value, lu = $('#tkLu', E).value.trim(), wk = $('#tkWk', E).value;
      if (lu && !/^https?:\/\//i.test(lu)) throw new Error('الرابط يجب أن يبدأ بـ https://');
      const wkO = W.find(w => w.id === wk);
      const link = { class_id: lc || null, subject_id: ls || null, url: lu || null, label: [wkO ? 'الأسبوع ' + (wkO.word || wkO.number) : '', lc ? (cls.find(x => x.id === lc) || {}).name : '', ls ? A.subjName(ls) : ''].filter(Boolean).join(' · ') };
      const opts = Object.assign({}, o, { sign: $('#tkOs', E).checked, evidence: $('#tkOe', E).checked, approve: $('#tkOa', E).checked, asMsg: $('#tkOm', E).checked });
      const row = { title, body: $('#tkBd', E).value.trim(), kind, priority: pri, due_at: fromLocal($('#tkDue', E).value), week_id: wk || null, link, files, opts, updated_at: nowIso() };
      let t;
      if (isEdit) { t = await api.upd('staff_tasks', pre.id, row); const old = (await api.list('staff_task_people', { task_id: pre.id })).map(p => p.staff_id), add = people.filter(id => !old.includes(id));
        if (add.length) await api.ins('staff_task_people', add.map(id => ({ task_id: pre.id, school_id: S.school.id, staff_id: id })));
        await logIt(pre.id, null, 'edit', add.length ? 'إضافة: ' + add.map(nm).join('، ') : ''); }
      else { const no0 = DEMO() ? { no: (await api.list('staff_tasks', {})).reduce((m, x) => Math.max(m, x.no || 0), 0) + 1, created_at: nowIso() } : {};
        [t] = await api.ins('staff_tasks', Object.assign(row, no0, { school_id: S.school.id, section_id: S.sectionId || null, created_by: S.me.id, status: 'open' }));
        await api.ins('staff_task_people', people.map(id => ({ task_id: t.id, school_id: S.school.id, staff_id: id, ...(DEMO() ? { status: 'new', progress: 0, files: [], reply: '', created_at: nowIso() } : {}) })));
        await logIt(t.id, null, 'create', ''); }
      const en = $('#tkOn', E);
      if (en && en.checked) { const s0 = S.school.settings || {}, tf = { ...(s0.tfeat || {}) }, to = { ...(s0.tfeatTo || {}) }; if (tf.track !== true) { const off = people.filter(id => !((to.track || []).includes(id))); if (off.length) { tf.track = 'some'; to.track = [...new Set([...(to.track || []), ...off])]; const settings = { ...s0, tfeat: tf, tfeatTo: to }; const r = await api.updateSchool(S.school.id, { settings }); S.school.settings = (r && r.settings) || settings; } } }
      if (!isEdit && A.notice) await A.notice(people, (pri === 'urgent' ? '🔥 تكليف عاجل: ' : 'تكليف جديد: ') + title, (row.body || '').slice(0, 300) + (row.due_at ? '\nالموعد: ' + fmt(row.due_at) : ''), { link: '#/mytasks', asMessage: opts.asMsg }).catch(() => { });
      m.close(); A.toast(isEdit ? 'حُفظ التعديل' : `أُرسل التكليف إلى ${AR(people.length)}`, 'ok'); after && after();
    });
  }
  async function logIt(task, staff, action, note) { try { await api.ins('staff_task_log', [{ task_id: task, school_id: S.school.id, staff_id: staff || null, by_staff: S.me.id, action, note: note || '', ...(DEMO() ? { at: nowIso() } : {}) }]); } catch (_) { } }

  function remindDialog(ids, title, body) {
    const m = A.modal(`<h3 style="margin-top:0">🔔 تذكير</h3><p class="small muted">إلى: ${ids.map(id => esc(nm(id))).join('، ')}</p>
      <div class="field"><label for="tkRt">العنوان</label><input class="in" id="tkRt" value="${esc(title)}"></div><div class="field"><label for="tkRb">النص</label><textarea class="in" id="tkRb" rows="4">${esc(body || '')}</textarea></div>
      <label class="chk"><input type="checkbox" id="tkRm"> إرسال رسالة داخلية أيضاً</label><button class="btn" id="tkRg" style="margin-top:8px">إرسال التذكير</button>`);
    $('#tkRg', m.el).onclick = ev => A.run(ev.currentTarget, async () => { if (!A.notice) throw new Error('الإشعارات غير متاحة'); await A.notice(ids, $('#tkRt', m.el).value.trim() || title, $('#tkRb', m.el).value.trim(), { link: '#/my', asMessage: $('#tkRm', m.el).checked }); m.close(); A.toast(`أُرسل التذكير إلى ${AR(ids.length)}`, 'ok'); });
  }
  function clarDialog(ids, title, body, taskId) {
    const m = A.modal(`<h3 style="margin-top:0">💬 طلب توضيح</h3><p class="small muted">إلى: ${ids.map(id => esc(nm(id))).join('، ')} — يرد الموظف من صفحة «طلبات التوضيح».</p>
      <div class="field"><label for="tkCt">العنوان</label><input class="in" id="tkCt" value="${esc(title)}"></div><div class="field"><label for="tkCb">المطلوب توضيحه</label><textarea class="in" id="tkCb" rows="5">${esc(body || '')}</textarea></div>
      <div class="field" style="max-width:220px"><label for="tkCd">آخر موعد للرد</label><input class="in" type="date" id="tkCd"></div><button class="btn" id="tkCg">إرسال طلب التوضيح</button>`);
    $('#tkCg', m.el).onclick = ev => A.run(ev.currentTarget, async () => {
      const t = $('#tkCt', m.el).value.trim(), b = $('#tkCb', m.el).value.trim(); if (t.length < 3 || b.length < 3) throw new Error('اكتب العنوان والمطلوب توضيحه');
      await api.ins('clar_requests', ids.map(id => ({ school_id: S.school.id, from_staff: S.me.id, to_staff: id, about: 'general', title: t, body: b, due_date: $('#tkCd', m.el).value || null, status: 'open', ...(DEMO() ? { created_at: nowIso(), updated_at: nowIso(), read_at: null } : {}) })));
      if (own()) { const s0 = S.school.settings || {}, tf = { ...(s0.tfeat || {}) }, to = { ...(s0.tfeatTo || {}) }; if (tf.clarify !== true) { tf.clarify = 'some'; to.clarify = [...new Set([...(to.clarify || []), ...ids])]; const settings = { ...s0, tfeat: tf, tfeatTo: to }; try { const r = await api.updateSchool(S.school.id, { settings }); S.school.settings = (r && r.settings) || settings; } catch (_) { } } }
      if (DEMO() && A.notice) await A.notice(ids, 'طلب توضيح: ' + t, b, { link: '#/clarify' }).catch(() => { });
      if (taskId) for (const id of ids) await logIt(taskId, id, 'clar', t);
      m.close(); A.toast(`أُرسل طلب التوضيح إلى ${AR(ids.length)}`, 'ok');
    });
  }

  async function mySigImg() { try { const [r] = await api.list('staff_signatures', { staff_id: S.me.id }); return r ? r.img : null; } catch (_) { return null; } }

  async function taskDetail(t, after) {
    if (!t) return;
    const m = A.modal('<div class="spin" role="status" aria-label="جارٍ التحميل"></div>', { cls: 'wide' });
    let P = [], LG = []; try { [P, LG] = await Promise.all([api.list('staff_task_people', { task_id: t.id }), api.list('staff_task_log', { task_id: t.id }, { order: 'at' })]); } catch (e) { m.el.innerHTML = esc(e.message); return; }
    P.forEach(p => p._t = t);
    const ed = own() || t.created_by === S.me.id, open = t.status === 'open';
    const draw = () => { m.el.innerHTML = `<button class="x" aria-label="إغلاق">×</button><h3 style="margin-top:0">#${AR(t.no || '')} — ${esc(t.title)}</h3>
      <div class="tk-meta">${priChip(t.priority)}<span>${esc(KIND[t.kind] || 'مهمة')}</span>${open ? cd(t.due_at) : '<span class="tk-chip" style="background:#E4EBF5;color:#4D6A8F">مغلق</span>'}<span>الموعد: ${t.due_at ? esc(fmt(t.due_at)) : '—'}</span>${t.link && t.link.label ? `<span>🔗 ${esc(t.link.label)}</span>` : ''}${t.link && t.link.url ? `<a href="${esc(t.link.url)}" target="_blank" rel="noopener noreferrer">فتح الرابط</a>` : ''}</div>
      ${t.body ? `<p style="white-space:pre-wrap;line-height:1.8">${esc(t.body)}</p>` : ''}${filesHtml(t.files)}
      <h4>المُكلَّفون (${AR(P.length)})</h4><div class="scroll"><table class="tbl"><thead><tr><th>الموظف</th><th>الحالة</th><th>الإنجاز</th><th>الإقرار</th><th>الإنجاز والرد</th>${ed && open ? '<th>إجراء</th>' : ''}</tr></thead><tbody>
      ${P.map(p => `<tr><th>${esc(nm(p.staff_id))}</th><td>${pChip(p)}</td><td><div class="tk-prog" style="min-width:80px"><s style="width:${p.progress || 0}%"></s></div><span class="small">${AR(p.progress || 0)}٪</span></td>
        <td>${p.ack_at ? `${p.ack_sig ? `<img class="tk-sig" src="${esc(p.ack_sig)}" alt="توقيع ${esc(nm(p.staff_id))}">` : '✓'}<div class="small muted">${esc(fmt(p.ack_at))}</div>` : (p.seen_at ? '<span class="small">اطّلع</span>' : '<span class="small muted">لم يطّلع</span>')}</td>
        <td class="small">${p.done_at ? `<b>${esc(fmt(p.done_at))}</b>${t.due_at && new Date(p.done_at) > new Date(t.due_at) ? ' <span style="color:#B42318">متأخر</span>' : ''}` : ''}${p.reply ? `<div style="white-space:pre-wrap">${esc(p.reply)}</div>` : ''}${p.late_reason ? `<div style="color:#8A5A12">سبب التأخر: ${esc(p.late_reason)}</div>` : ''}${filesHtml(p.files)}${p.review_note ? `<div class="muted">ملاحظتك: ${esc(p.review_note)}</div>` : ''}</td>
        ${ed && open ? `<td><div class="row" style="gap:4px;flex-wrap:wrap">${p.status === 'done' ? `<button class="btn sm" data-pa="approve" data-p="${p.id}">اعتماد</button><button class="btn ghost sm" data-pa="return" data-p="${p.id}">إعادة</button>` : ''}${!p.done_at ? `<button class="btn ghost sm" data-pa="remind" data-p="${p.id}">تذكير</button>` : ''}${canClar() ? `<button class="btn ghost sm" data-pa="clar" data-p="${p.id}">توضيح</button>` : ''}${canAcct() ? `<button class="btn ghost sm" data-pa="acct" data-p="${p.id}">مساءلة</button>` : ''}</div></td>` : ''}</tr>`).join('')}</tbody></table></div>
      <h4>السجل الزمني</h4><div class="tk-log">${LG.length ? LG.map(l => `<div><b>${esc(nm(l.by_staff))}</b> — ${esc(ACT[l.action] || l.action)}${l.staff_id && l.staff_id !== l.by_staff ? ' (' + esc(nm(l.staff_id)) + ')' : ''}${l.note ? `: ${esc(l.note)}` : ''} <span class="small muted">${esc(fmt(l.at))}</span></div>`).join('') : '<div class="small muted">لا أحداث بعد.</div>'}</div>
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px"><button class="btn ghost sm" id="tkLet">🖨️ خطاب التكليف الرسمي</button>${ed ? `${open ? `<button class="btn ghost sm" id="tkEd">تعديل/إضافة مُكلَّفين</button><button class="btn ghost sm" id="tkRa">🔔 تذكير من لم يُنجز</button><button class="btn ghost sm" id="tkCl">إغلاق التكليف</button>` : '<button class="btn ghost sm" id="tkRo">إعادة فتح</button>'}<button class="btn bad sm" id="tkDel">حذف</button>` : ''}</div>`;
      bind(); };
    const reload = async () => { [P, LG] = await Promise.all([api.list('staff_task_people', { task_id: t.id }), api.list('staff_task_log', { task_id: t.id }, { order: 'at' })]); P.forEach(p => p._t = t); draw(); after && after(); };
    const bind = () => { const E = m.el; $('.x', E).onclick = () => m.close();
      $('#tkLet', E).onclick = () => letter(t, P);
      const g = id => $(id, E);
      if (g('#tkEd')) g('#tkEd').onclick = () => { m.close(); taskEditor(Object.assign({}, t, { people: P.map(p => p.staff_id) }), after); };
      if (g('#tkRa')) g('#tkRa').onclick = () => remindDialog(P.filter(p => !p.done_at).map(p => p.staff_id), 'تذكير بالتكليف: ' + t.title, (t.due_at ? 'الموعد: ' + fmt(t.due_at) + '\n' : '') + (t.body || '').slice(0, 300));
      if (g('#tkCl')) g('#tkCl').onclick = ev => A.run(ev.currentTarget, async () => { t = await api.upd('staff_tasks', t.id, { status: 'closed', updated_at: nowIso() }); await logIt(t.id, null, 'close'); await reload(); });
      if (g('#tkRo')) g('#tkRo').onclick = ev => A.run(ev.currentTarget, async () => { t = await api.upd('staff_tasks', t.id, { status: 'open', updated_at: nowIso() }); await logIt(t.id, null, 'reopen'); await reload(); });
      if (g('#tkDel')) g('#tkDel').onclick = async () => { if (!await A.confirmBox('حذف التكليف وسجله نهائياً؟', 'حذف', true)) return; try { await api.del('staff_tasks', t.id); m.close(); A.toast('حُذف التكليف', 'ok'); after && after(); } catch (e) { A.toast(e.message, 'err'); } };
      $$('[data-pa]', E).forEach(b => b.onclick = async () => { const p = P.find(x => x.id === b.dataset.p), a = b.dataset.pa;
        if (a === 'approve' || a === 'return') { const note = a === 'return' ? await askText('سبب الإعادة والمطلوب استكماله') : ''; if (a === 'return' && !note) return;
          try { await api.upd('staff_task_people', p.id, { status: a === 'approve' ? 'approved' : 'returned', reviewed_at: nowIso(), reviewed_by: S.me.id, review_note: note || '', ...(a === 'return' ? { done_at: null, progress: Math.min(p.progress || 0, 90) } : {}), updated_at: nowIso() });
            await logIt(t.id, p.staff_id, a, note); if (A.notice) A.notice([p.staff_id], (a === 'approve' ? 'اعتُمد إنجازك: ' : 'أُعيد إليك للاستكمال: ') + t.title, note || '', { link: '#/mytasks' }).catch(() => { }); await reload(); } catch (e) { A.toast(e.message, 'err'); } }
        else if (a === 'remind') { remindDialog([p.staff_id], 'تذكير بالتكليف: ' + t.title, (t.due_at ? 'الموعد: ' + fmt(t.due_at) : '')); logIt(t.id, p.staff_id, 'remind'); }
        else if (a === 'clar') clarDialog([p.staff_id], 'طلب توضيح بشأن التكليف: ' + t.title, `التكليف رقم ${t.no}: ${t.title}\nالموعد: ${t.due_at ? fmt(t.due_at) : '—'}\nالحالة: ${(PST[p.status] || PST.new)[0]}${p.late_reason ? '\nسبب التأخر المذكور: ' + p.late_reason : ''}\n\nنأمل توضيح أسباب عدم الإنجاز في الموعد.`, t.id);
        else { m.close(); logIt(t.id, p.staff_id, 'acct'); A.acctNew({ staff_id: p.staff_id, subject: 'عدم إنجاز التكليف رقم ' + t.no + ': ' + t.title, items: ['عدم إنجاز التكليف «' + t.title + '» في موعده ' + (t.due_at ? '(' + fmt(t.due_at) + ')' : ''), ''], source: { kind: 'task', id: t.id } }); } }); };
    draw();
  }
  function askText(label) { return new Promise(res => { let done = false; const m = A.modal(`<h3 style="margin-top:0">${esc(label)}</h3><textarea class="in" id="tkAt" rows="4"></textarea><div class="row" style="gap:6px;margin-top:8px"><button class="btn" id="tkAo">تم</button></div>`, { onClose: () => { if (!done) res(''); } });
    $('#tkAo', m.el).onclick = () => { const v = $('#tkAt', m.el).value.trim(); if (!v) return A.toast('اكتب النص', 'err'); done = true; m.close(); res(v); }; }); }

  // خطاب التكليف الرسمي بهوية المدرسة
  async function letter(t, P) {
    const c = cfg(); let pr = null;
    if (own() && c.letterSig && A.dsig) { try { await A.dsig.load(); pr = (A.dsig.list() || []).find(x => x.img) || null; } catch (_) { } }
    let mine = null; if (t.created_by === S.me.id) mine = await mySigImg();
    const body = `<div style="line-height:2;font-size:15px">
      <table class="tbl" style="margin-bottom:10px"><tbody><tr><th>رقم التكليف</th><td>${AR(t.no || '')}</td><th>التاريخ</th><td>${esc(A.arDate ? A.arDate(t.created_at) : fmt(t.created_at))}</td></tr>
      <tr><th>الأولوية</th><td>${(PRI[t.priority] || PRI.normal)[0]}</td><th>الموعد النهائي</th><td>${t.due_at ? esc(fmt(t.due_at)) : '—'}</td></tr>${t.link && t.link.label ? `<tr><th>مرتبط بـ</th><td colspan="3">${esc(t.link.label)}</td></tr>` : ''}</tbody></table>
      <p>المكرم/ة: <b>${P.map(p => esc(nm(p.staff_id))).join('، ')}</b> &nbsp; حفظكم الله</p><p>السلام عليكم ورحمة الله وبركاته، وبعد:</p>
      <p>نظراً لما عهدناه فيكم من حرص وإخلاص، نكلّفكم بما يلي: <b>${esc(t.title)}</b></p>${t.body ? `<p style="white-space:pre-wrap">${esc(t.body)}</p>` : ''}
      <p>على أن يتم الإنجاز ${t.due_at ? 'في موعد أقصاه ' + esc(fmt(t.due_at)) : 'في أقرب وقت'}، مع إرفاق ما يثبت الإنجاز عبر المنصة. شاكرين تعاونكم.</p>
      <table class="tbl" style="margin-top:14px"><thead><tr><th>المُكلَّف</th><th>الإقرار بالاستلام</th><th>التوقيع</th><th>تاريخ الإنجاز</th></tr></thead><tbody>${P.map(p => `<tr><td>${esc(nm(p.staff_id))}</td><td>${p.ack_at ? esc(fmt(p.ack_at)) : '—'}</td><td>${p.ack_sig ? `<img src="${esc(p.ack_sig)}" alt="" style="height:40px">` : ''}</td><td>${p.done_at ? esc(fmt(p.done_at)) : ''}</td></tr>`).join('')}</tbody></table>
      <div style="display:flex;justify-content:space-between;gap:20px;margin-top:22px;flex-wrap:wrap"><div style="text-align:center;min-width:200px"><b>المُكلِّف</b><div>${esc(nm(t.created_by))}</div>${mine ? `<img src="${esc(mine)}" alt="" style="height:50px">` : '<div style="height:50px"></div>'}</div>
      ${c.letterSig ? `<div style="text-align:center;min-width:200px"><b>${esc((pr && pr.title) || 'مدير المدرسة')}</b><div>${esc((pr && pr.name) || '')}</div>${pr && pr.img ? `<img src="${esc(pr.img)}" alt="" style="height:50px">` : '<div style="height:50px"></div>'}</div>` : ''}</div></div>`;
    A.printDoc((c.letterTitle || 'خطاب تكليف') + ' رقم ' + (t.no || ''), esc(t.title), body, false);
  }

  // ================= الإعدادات (للمالك) =================
  function setTab(B, rerun) {
    if (!own()) { B.innerHTML = ''; return; }
    const c = cfg(), staff = (S.staff || []).filter(s => !s.is_owner && s.active !== false).sort((a, b) => (a.full_name || '').localeCompare(b.full_name || '', 'ar'));
    B.innerHTML = `<div class="card"><h2 style="margin-top:0">إعدادات مركز المتابعة</h2>
      <fieldset class="sec-box"><legend><b>أوزان المؤشر</b> <span class="small muted">(٠ = يظهر للاطلاع ولا يدخل في المؤشر)</span></legend><div class="tk-f">${COMP.map(([k, l, ic]) => `<div class="field"><label for="tkw_${k}">${ic} ${l}</label><input class="in" type="number" min="0" max="10" id="tkw_${k}" value="${esc(String(c.w[k]))}"></div>`).join('')}</div></fieldset>
      <fieldset class="sec-box"><legend><b>قياس الخطة حسب الأسبوع المطلوب</b></legend><div class="tk-f">
        <div class="field"><label for="tkEh">«مبكر» = قبل موعد التسليم بـ (ساعة)</label><input class="in" type="number" min="0" max="336" id="tkEh" value="${esc(String(c.earlyH))}"></div>
        <div class="field"><label for="tkGh">مهلة بعد الموعد (ساعة)</label><input class="in" type="number" min="0" max="72" id="tkGh" value="${esc(String(c.graceH))}"></div>
        <div class="field"><label for="tkBn">مكافأة من أسلم الخطة كاملة مبكراً (نقاط)</label><input class="in" type="number" min="0" max="20" id="tkBn" value="${esc(String(c.bonus))}"></div></div>
        <p class="small muted" style="margin:0">الموعد من «موعد التسليم» في الأسابيع، وإن لم يُحدَّد فبداية الأسبوع. لا يُحسب على المعلم ما لم يحن موعده، وما أدخله لأسبوع قادم يُحسب لذلك الأسبوع.</p></fieldset>
      <fieldset class="sec-box"><legend><b>المهام الأدائية</b></legend><div class="tk-f">
        <div class="field"><label for="tkPp">المطلوب أسبوعياً</label><select class="in" id="tkPp"><option value="none" ${c.perfPer === 'none' ? 'selected' : ''}>للاطلاع فقط (بلا هدف)</option><option value="cs" ${c.perfPer === 'cs' ? 'selected' : ''}>مهمة لكل فصل ومادة يدرّسها</option><option value="teacher" ${c.perfPer === 'teacher' ? 'selected' : ''}>عدد محدد لكل معلم</option></select></div>
        <div class="field"><label for="tkPn2">العدد (لخيار «عدد محدد»)</label><input class="in" type="number" min="1" max="20" id="tkPn2" value="${esc(String(c.perfN))}"></div></div>
        <p class="small muted" style="margin:0">المهمة تُحسب مرة واحدة لكل فصل ومادة في الأسبوع مهما تكررت في الحصص.</p></fieldset>
      <fieldset class="sec-box"><legend><b>نطاقات المستوى ونشاط المنصة</b></legend><div class="tk-f">
        <div class="field"><label for="tkB0">ممتاز من</label><input class="in" type="number" id="tkB0" value="${c.bands[0]}"></div><div class="field"><label for="tkB1">جيد جداً من</label><input class="in" type="number" id="tkB1" value="${c.bands[1]}"></div><div class="field"><label for="tkB2">جيد من</label><input class="in" type="number" id="tkB2" value="${c.bands[2]}"></div>
        <div class="field"><label for="tkAn">نقاط النشاط الأسبوعي = ١٠٠٪</label><input class="in" type="number" min="1" id="tkAn" value="${esc(String(c.actN))}"></div></div></fieldset>
      <fieldset class="sec-box"><legend><b>خطاب التكليف</b></legend><div class="tk-f"><div class="field"><label for="tkLt">عنوان الخطاب</label><input class="in" id="tkLt" value="${esc(c.letterTitle)}"></div></div>
        <label class="chk"><input type="checkbox" id="tkLs2" ${c.letterSig ? 'checked' : ''}> إظهار توقيع مدير المدرسة (من التواقيع المفوّضة)</label></fieldset>
      <fieldset class="sec-box"><legend><b>من يدير المهام والتكاليف</b> <span class="small muted">(يرى ما أنشأه فقط، ويظهر له المركز بعد تفعيل «مركز المتابعة» له من تخصيص صفحة المعلم)</span></legend>
        <div class="tk-pick">${staff.map(s => `<label><input type="checkbox" data-mgr value="${s.id}" ${(c.mgr || []).includes(s.id) ? 'checked' : ''}> ${esc(s.full_name || '')}</label>`).join('')}</div></fieldset>
      <fieldset class="sec-box"><legend><b>ما يظهر أمام كل معلم في جدول المؤشر</b> <span class="small muted">(الافتراضي: كل ما له وزن)</span></legend><div class="tk-cols">${COMP.map(([k, l, ic]) => `<label class="chk"><input type="checkbox" data-show="${k}" ${showCols(c).includes(k) ? 'checked' : ''} ${(+c.w[k] || 0) > 0 ? 'disabled' : ''}> ${ic} ${l}${(+c.w[k] || 0) > 0 ? ' <span class="small muted">(له وزن — يظهر دائماً)</span>' : ''}</label>`).join('')}</div></fieldset>
      <fieldset class="sec-box"><legend><b>ما يرصده الرادار الذكي</b></legend><div class="tk-cols">${RADAR.map(([k, l]) => `<label class="chk"><input type="checkbox" data-radar="${k}" ${radarOn(c).includes(k) ? 'checked' : ''} ${(+c.w[k] || 0) > 0 ? 'disabled' : ''}> ${l}${(+c.w[k] || 0) > 0 ? ' <span class="small muted">(له وزن)</span>' : ''}</label>`).join('')}</div></fieldset>
      <label class="chk"><input type="checkbox" id="tkSv" ${c.selfView ? 'checked' : ''}> يرى المعلم مؤشر التزامه الأسبوعي في «مهامي وتكاليفي»</label>
      <div class="row" style="gap:8px;margin-top:10px"><button class="btn" id="tkSs">حفظ الإعدادات</button><button class="btn ghost" id="tkSr">استعادة الافتراضي</button></div></div>`;
    const n = (id, d) => { const v = +$(id, B).value; return isFinite(v) ? v : d; };
    const persist = async t => { const settings = { ...(S.school.settings || {}), track: t }; const r = await api.updateSchool(S.school.id, { settings }); S.school.settings = (r && r.settings) || settings; };
    $('#tkSs', B).onclick = ev => A.run(ev.currentTarget, async () => {
      const b = [n('#tkB0', 90), n('#tkB1', 80), n('#tkB2', 70)]; if (!(b[0] > b[1] && b[1] > b[2])) throw new Error('نطاقات المستوى يجب أن تكون تنازلية');
      await persist({ w: Object.fromEntries(COMP.map(([k]) => [k, Math.max(0, Math.min(10, n('#tkw_' + k, 0)))])), earlyH: n('#tkEh', 24), graceH: n('#tkGh', 0), bonus: n('#tkBn', 5), perfPer: $('#tkPp', B).value, perfN: Math.max(1, n('#tkPn2', 1)), actN: Math.max(1, n('#tkAn', 20)), bands: b,
        letterTitle: $('#tkLt', B).value.trim() || 'خطاب تكليف', letterSig: $('#tkLs2', B).checked, mgr: $$('[data-mgr]', B).filter(x => x.checked).map(x => x.value), selfView: $('#tkSv', B).checked, show: $$('[data-show]', B).filter(x => x.checked && !x.disabled).map(x => x.dataset.show), radar: $$('[data-radar]', B).filter(x => x.checked && !x.disabled).map(x => x.dataset.radar) });
      A.toast('حُفظت الإعدادات', 'ok'); });
    $('#tkSr', B).onclick = async () => { if (!await A.confirmBox('استعادة الإعدادات الافتراضية؟', 'استعادة')) return; try { await persist({}); A.toast('استُعيد الافتراضي', 'ok'); rerun(); } catch (e) { A.toast(e.message, 'err'); } };
  }

  // ================= جهة الموظف: مهامي وتكاليفي =================
  async function myLoad() {
    let P = [], T = [];
    try { P = await api.list('staff_task_people', { staff_id: S.me.id }); } catch (_) { P = []; }
    if (P.length) { try { T = await api.list('staff_tasks', { id: P.map(p => p.task_id) }); } catch (_) { T = []; } }
    P.forEach(p => p._t = T.find(t => t.id === p.task_id)); return P.filter(p => p._t);
  }
  const act = async (p, action, data) => {
    if (!DEMO()) return api.rpc('task_act', { p_id: p.id, p_action: action, p_data: data || {} });
    const t = p._t, patch = { updated_at: nowIso() }; data = data || {};
    if (action === 'seen') Object.assign(patch, { seen_at: p.seen_at || nowIso(), status: p.status === 'new' ? 'seen' : p.status });
    if (action === 'ack') { if (t.opts && t.opts.sign && !data.sig) throw new Error('signature required'); Object.assign(patch, { ack_at: nowIso(), ack_sig: data.sig || null, seen_at: p.seen_at || nowIso(), status: ['new', 'seen'].includes(p.status) ? 'seen' : p.status }); }
    if (action === 'progress') Object.assign(patch, { progress: Math.max(0, Math.min(100, +data.n || 0)), status: ['new', 'seen', 'returned'].includes(p.status) ? 'progress' : p.status });
    if (action === 'done') { if (t.due_at && Date.now() > new Date(t.due_at) && !data.late) throw new Error('late reason required'); Object.assign(patch, { status: (t.opts || {}).approve === false ? 'approved' : 'done', progress: 100, done_at: nowIso(), reply: data.note || '', files: data.files || p.files || [], late_reason: data.late || '' }); }
    if (action !== 'ask' && action !== 'extend') await api.upd('staff_task_people', p.id, patch);
    await api.ins('staff_task_log', [{ task_id: t.id, school_id: S.school.id, staff_id: S.me.id, by_staff: S.me.id, action, note: data.note || (action === 'progress' ? (data.n + '%') : ''), at: nowIso() }]);
  };
  const ERR = { 'signature required': 'التوقيع مطلوب للإقرار', 'late reason required': 'انتهى الموعد: اكتب سبب التأخر', 'evidence required': 'أرفق شاهداً أو اكتب وصفاً لما أنجزته', 'task closed': 'التكليف مغلق', 'note required': 'اكتب النص' };
  const errMsg = e => { const k = Object.keys(ERR).find(x => String(e && e.message || '').includes(x)); return k ? ERR[k] : (e && e.message) || 'تعذّر'; };

  function myCard(p) {
    const t = p._t, over = t.due_at && !p.done_at && Date.now() > new Date(t.due_at);
    return `<div class="tk-card ${t.priority || 'normal'} ${t.status !== 'open' ? 'closed' : ''}"><div class="tk-top"><div style="min-width:0;flex:1 1 240px"><div class="tk-meta"><b>#${AR(t.no || '')}</b>${priChip(t.priority)}<span>${esc(KIND[t.kind] || 'مهمة')}</span>${pChip(p)}${!p.done_at && t.status === 'open' ? cd(t.due_at) : ''}</div>
      <div class="tk-title">${esc(t.title)}</div><div class="tk-meta"><span>من: ${esc(nm(t.created_by))}</span>${t.link && t.link.label ? `<span>🔗 ${esc(t.link.label)}</span>` : ''}${p.ack_at ? '<span>✍️ أقررت بالاستلام</span>' : ''}${p.done_at ? `<span>✓ أُنجز: ${esc(fmt(p.done_at))}${t.due_at && new Date(p.done_at) > new Date(t.due_at) ? ` <b style="color:#B42318">(متأخر ${hrs(new Date(p.done_at) - new Date(t.due_at))})</b>` : ''}</span>` : ''}</div></div>
      <div>${gaugeP(p.progress || 0)}</div></div>${over ? '<div class="small" style="color:#B42318;font-weight:800;margin-top:4px">تجاوز الموعد — أنجزه واذكر سبب التأخر.</div>' : ''}${p.status === 'returned' && p.review_note ? `<div class="small" style="color:#9B1C1C;margin-top:4px">أُعيد إليك: ${esc(p.review_note)}</div>` : ''}
      <div style="margin-top:8px"><button class="btn sm" data-my="${p.id}">${p.done_at ? 'عرض' : 'فتح وإنجاز'}</button></div></div>`;
  }
  async function myDetail(p, after) {
    if (!p.seen_at) { try { await act(p, 'seen'); p.seen_at = nowIso(); if (p.status === 'new') p.status = 'seen'; } catch (_) { } }
    const t = p._t, files = (p.files || []).slice(), o = t.opts || {}, open = t.status === 'open' && !['done', 'approved'].includes(p.status);
    const m = A.modal(`<h3 style="margin-top:0">#${AR(t.no || '')} — ${esc(t.title)}</h3>
      <div class="tk-meta">${priChip(t.priority)}<span>من: ${esc(nm(t.created_by))}</span><span>الموعد: ${t.due_at ? esc(fmt(t.due_at)) : '—'}</span>${t.status === 'open' && !p.done_at ? cd(t.due_at) : ''}${t.link && t.link.label ? `<span>🔗 ${esc(t.link.label)}</span>` : ''}${t.link && t.link.url ? `<a href="${esc(t.link.url)}" target="_blank" rel="noopener noreferrer">فتح الرابط</a>` : ''}</div>
      ${t.body ? `<p style="white-space:pre-wrap;line-height:1.8">${esc(t.body)}</p>` : ''}${filesHtml(t.files)}
      ${!p.ack_at && t.status === 'open' ? `<div class="tk-my"><h3>✍️ الإقرار بالاستلام</h3><p class="small">أقرّ باستلام هذا التكليف وبما ورد فيه${o.sign ? '، ويُضاف توقيعي الإلكتروني' : ''}.</p><button class="btn sm" id="myAck">أقرّ بالاستلام${o.sign ? ' وأوقّع' : ''}</button></div>` : p.ack_at ? `<p class="small muted">أقررت بالاستلام: ${esc(fmt(p.ack_at))}${p.ack_sig ? ` <img class="tk-sig" src="${esc(p.ack_sig)}" alt="توقيعي">` : ''}</p>` : ''}
      ${open ? `<div class="field"><label for="myPg">نسبة الإنجاز: <b id="myPv">${AR(p.progress || 0)}٪</b></label><input type="range" id="myPg" min="0" max="100" step="10" value="${p.progress || 0}" style="width:100%"><button class="btn ghost sm" id="myPs">حفظ النسبة</button></div>
        <div class="field"><label for="myRp">ما أنجزته (وصف أو ملاحظة)${o.evidence ? ' — مطلوب شاهد أو وصف' : ''}</label><textarea class="in" id="myRp" rows="3">${esc(p.reply || '')}</textarea></div>
        <div class="field"><label for="myFi">شواهد ومرفقات</label><input type="file" id="myFi" multiple class="in"><div id="myFl" class="tk-ppl"></div></div>
        ${t.due_at && Date.now() > new Date(t.due_at) ? '<div class="field"><label for="myLt">سبب التأخر (مطلوب)</label><textarea class="in" id="myLt" rows="2"></textarea></div>' : ''}
        <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn" id="myDone">✓ تم الإنجاز</button><button class="btn ghost sm" id="myAsk">💬 استيضاح</button><button class="btn ghost sm" id="myExt">⏱ طلب تمديد</button></div>`
        : `${p.done_at ? `<p><b>أُنجز:</b> ${esc(fmt(p.done_at))}</p>${p.reply ? `<p style="white-space:pre-wrap">${esc(p.reply)}</p>` : ''}${filesHtml(p.files)}` : ''}${p.review_note ? `<p class="small muted">ملاحظة الإدارة: ${esc(p.review_note)}</p>` : ''}`}`, { cls: 'wide' });
    const E = m.el, g = id => $(id, E), re = () => { m.close(); after && after(); };
    const run = (btn, fn) => A.run(btn, async () => { try { await fn(); } catch (e) { throw new Error(errMsg(e)); } });
    if (g('#myAck')) g('#myAck').onclick = ev => run(ev.currentTarget, async () => {
      let sig = null; if (o.sign) { sig = await mySigImg(); if (!sig) { if (!A.formsSigModal) throw new Error('signature required'); sig = await new Promise(res => A.formsSigModal(img => res(img))); if (!sig) return; } }
      await act(p, 'ack', { sig }); A.toast('سُجّل إقرارك بالاستلام', 'ok'); re(); });
    if (g('#myPg')) g('#myPg').oninput = e => g('#myPv').textContent = AR(e.target.value) + '٪';
    if (g('#myPs')) g('#myPs').onclick = ev => run(ev.currentTarget, async () => { await act(p, 'progress', { n: +g('#myPg').value }); A.toast('حُفظت النسبة', 'ok'); re(); });
    const fl = g('#myFl'); if (fl) { pickFiles({ files: [], set value(v) { } }, files, fl); g('#myFi').onchange = e => pickFiles(e.target, files, fl); }
    if (g('#myDone')) g('#myDone').onclick = ev => run(ev.currentTarget, async () => { await act(p, 'done', { note: g('#myRp').value.trim(), files, late: g('#myLt') ? g('#myLt').value.trim() : '' }); A.toast('أُرسل الإنجاز', 'ok'); re(); });
    ['ask', 'extend'].forEach(a => { const b = g(a === 'ask' ? '#myAsk' : '#myExt'); if (b) b.onclick = async () => { const v = await askText(a === 'ask' ? 'ما الذي تحتاج توضيحه؟' : 'الموعد المقترح وسبب طلب التمديد'); if (!v) return; try { await act(p, a, { note: v }); A.toast('أُرسل', 'ok'); } catch (e) { A.toast(errMsg(e), 'err'); } }; });
  }

  // تنبيه للمعلم: حصص مكتملة محفوظة «مسودة» لم تُرسل للمراجعة — زر «إرسال الآن» (بطلب المالك يظهر للجميع)
  A.myDrafts = function (el) {
    if (!el || !S.me) return; const w = A.week && A.week();
    const L = (w && w.status === 'open') ? (S.entries || []).filter(e => e.teacher_id === S.me.id && e.status === 'draft' && ((e.topic || '').trim() || (e.homework || '').trim())) : [];
    if (!L.length) { el.innerHTML = ''; return; }
    el.innerHTML = `<div class="notice warn" role="status" style="display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:8px 0"><span>⚠️ لديك <b>${AR(L.length)}</b> حصة مكتملة محفوظة ولم تُرسل للمراجعة — أكمل الإرسال.</span><button class="btn sm" id="myDrGo">إرسال الآن</button></div>`;
    $('#myDrGo', el).onclick = ev => A.run(ev.currentTarget, async () => { let n = 0; for (const e of L) { try { const r = await api.saveEntry(e.id, { status: 'submitted' }); Object.assign(e, r || { status: 'submitted' }); n++; } catch (_) { } }
      el.innerHTML = `<div class="notice ok" role="status" style="margin:8px 0">✓ تم إرسال ${AR(n)} حصة للمراجعة.</div>`; A.toast('تم الإرسال', 'ok'); if (A.renderNav) A.renderNav(); });
  };

  // بطاقة في «المطلوب مني»
  A.myTasks = async function (el) {
    if (!el || !tOn()) { if (el) el.innerHTML = ''; return; }
    const P = await myLoad(); const act0 = P.filter(p => p._t.status === 'open' && !['done', 'approved'].includes(p.status));
    if (!act0.length) { el.innerHTML = ''; return; }
    act0.sort((a, b) => (b._t.priority === 'urgent') - (a._t.priority === 'urgent') || String(a._t.due_at || '9').localeCompare(String(b._t.due_at || '9')));
    el.innerHTML = `<div class="tk-my"><h3>🎯 مهامي وتكاليفي <span class="tk-chip" style="background:#082B5A;color:#fff">${AR(act0.length)}</span></h3>${act0.slice(0, 3).map(myCard).join('')}${act0.length > 3 ? `<a href="#/mytasks" class="btn ghost sm">عرض الكل (${AR(act0.length)})</a>` : ''}</div>`;
    $$('[data-my]', el).forEach(b => b.onclick = () => myDetail(P.find(p => p.id === b.dataset.my), () => A.myTasks(el)));
  };

  // لنافذة الأولوية عند فتح المنصة (priority-alerts.js)
  A.myTaskLoad = () => tOn() ? myLoad().catch(() => []) : Promise.resolve([]); A.myTaskOpen = (p, after) => myDetail(p, after);

  V.mytasks = async function (root) {
    if (!tOn()) { root.innerHTML = ''; if (location.hash !== '#/home') location.hash = '#/home'; return; }
    root.innerHTML = '<div class="card"><div class="spin" role="status" aria-label="جارٍ التحميل"></div></div>';
    const P = await myLoad(), c = cfg(); let f = A.LS.get('mt_f') || 'open';
    let self = '';
    if (c.selfView && (S.entries || []).length) { const w = A.week && A.week(); if (w) { const D = await loadData([w], false); const R = compute([w], D.E, D.P, null, c).find(o => o.t === S.me.id);
      if (R) self = `<div class="tk-my"><h3>📈 مؤشر التزامي — الأسبوع ${esc(w.word || AR(w.number))}</h3><div class="tk-score">${gauge(R.score, c)}<div>${bandHtml(R.score, c)}${R.early100 ? ' <span class="tk-chip" style="background:#E6F4EC;color:#1F6B43">⏩ سبّاق</span>' : ''}<div class="small muted">${AR(R.dlv)} من ${AR(R.req)} حصة مكتملة · ${AR(R.early)} مبكرة · ${AR(R.lateConf)} تأكيد متأخر · ${AR(R.perf.size)} مهمة أدائية</div></div></div></div>`; } }
    const draw = () => { const L = P.filter(p => f === 'all' || (f === 'open' ? p._t.status === 'open' && !['done', 'approved'].includes(p.status) : ['done', 'approved'].includes(p.status) || p._t.status !== 'open'));
      root.innerHTML = `<div class="tk-hero"><h2>مهامي وتكاليفي</h2><p>التكاليف الموجهة إليك: أقرّ بالاستلام، حدّث نسبة الإنجاز، وأرفق الشواهد عند الإنجاز.</p></div>${self}
        <div class="tk-tabs" role="tablist">${[['open', 'الجارية'], ['done', 'المنجزة'], ['all', 'الكل']].map(([k, l]) => `<button role="tab" type="button" data-mf="${k}" aria-selected="${f === k}">${l}</button>`).join('')}</div>
        <div class="card">${L.length ? L.map(myCard).join('') : (A.emptyBox ? A.emptyBox('لا توجد تكاليف هنا', '') : 'لا شيء')}</div>`;
      $$('[data-mf]', root).forEach(b => b.onclick = () => { f = b.dataset.mf; A.LS.set('mt_f', f); draw(); });
      $$('[data-my]', root).forEach(b => b.onclick = () => myDetail(P.find(p => p.id === b.dataset.my), () => V.mytasks(root))); };
    draw();
  };
})();
