/* العام الدراسي الجديد (للمالك وحده): ترفيع طلاب القسم المختار إلى الصف التالي دفعة واحدة، بمعاينة وتراجع.
   - لكل فصل: الفصل الهدف مقترح تلقائياً (الصف التالي بنفس الشعبة، ثم أول فصل في الصف التالي، ثم أول صف في المرحلة التالية)،
     أو «يبقى في فصله»، أو «تخرّج» (إيقاف الطالب مع بقاء سجله). ويمكن استثناء طلاب بعينهم (الباقون للإعادة).
   - قبل التنفيذ تُحفظ نسخة بفصول كل الطلاب المتأثرين (tool_snapshots، tool = 'rollover')، و«تراجع» يعيدهم كما كانوا.
   - يغيّر class_id و section_id و active فقط؛ الحضور والدرجات والسلوك السابقة تبقى كما هي. لا يمس الجداول ولا الخطط. */
(function () {
  const A = window.APP; if (!A) return;
  const { S, api, $, $$, esc, AR } = A;
  const GW = ['أول', 'ثاني', 'ثالث', 'رابع', 'خامس', 'سادس'], NG = { p: 6, m: 3, s: 3 }, NEXT = { p: 'm', m: 's' }, STG = { p: 'ابتدائي', m: 'متوسط', s: 'ثانوي' };
  const nk = v => (A.normKey ? A.normKey(String(v || '')) : String(v || ''));
  const stgOf = c => { const s = String(c.stage || '') + ' ' + c.name; return /ابتدائ/.test(s) ? 'p' : /متوسط/.test(s) ? 'm' : /ثانوي/.test(s) ? 's' : ''; };
  const gOf = c => { const g = nk(String(c.grade_word || '') + ' ' + c.name); return GW.findIndex(w => g.split(' ').includes(nk(w))); };
  const letterOf = c => { const t = String(c.name || '').trim().split(/\s+/).pop(); return /^[ء-ي]$|^\d+$|^[٠-٩]+$/.test(t) ? t : ''; };
  const css = `.yr-g{display:grid;grid-template-columns:minmax(150px,1.2fr) auto minmax(190px,1.6fr) auto;gap:8px 10px;align-items:center}
  .yr-g .hd{font-size:12px;color:#5B7090;font-weight:700}.yr-g .arr{color:#3AB1DB;font-weight:700}.yr-n{font-size:12px;color:#5B7090}
  .yr-w{color:#a85d00;font-size:12px}.yr-sum{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.yr-sum span{background:#EEF6FC;border-radius:999px;padding:4px 10px;font-size:13px;color:#082B5A}
  .yr-ex{grid-column:1/-1;border:1.5px solid #DCE7F3;border-radius:12px;padding:6px 10px;max-height:24vh;overflow:auto;background:#fff}
  @media (max-width:640px){.yr-g{grid-template-columns:1fr}.yr-g .arr,.yr-g .hd:nth-child(2),.yr-g .hd:nth-child(4){display:none}}`;
  if (!document.getElementById('yrcss')) { const s = document.createElement('style'); s.id = 'yrcss'; s.textContent = css; document.head.appendChild(s); }

  // الفصل المقترح للصف التالي: نفس القسم أولاً ثم أي قسم آخر من المدرسة
  // جنس القسم بنفس قاعدة القاعدة (sec_gender): بنات/طالبات ← f، وغيره m — لا يُقترح فصل من قسم بجنس آخر أبداً
  const gOfSec = id => { const x = (S.allSections || S.sections || []).find(y => y.id === id) || {}; return /بنات|طالبات|Girls|girls/.test((x.name || '') + ' ' + (x.short_name || '')) ? 'f' : 'm'; };
  A.yrSuggestTarget = function (c, cls) {
    const st = stgOf(c), g = gOf(c); if (!st || g < 0) return { to: 'keep', why: 'لم أتعرف على صف هذا الفصل' };
    let ns = st, ng = g + 1;
    if (ng >= NG[st]) { if (!NEXT[st]) return { to: 'grad', why: 'آخر صف — تخرّج' }; ns = NEXT[st]; ng = 0; }
    const L = cls.filter(x => x.id !== c.id && stgOf(x) === ns && gOf(x) === ng);
    const pref = [L.filter(x => x.section_id === c.section_id), L.filter(x => gOfSec(x.section_id) === gOfSec(c.section_id))];
    for (const P of pref) { if (!P.length) continue; const same = P.find(x => letterOf(x) && letterOf(x) === letterOf(c)); return { to: (same || P[0]).id, why: same ? '' : 'شعبة مختلفة — تأكد' }; }
    return { to: 'keep', why: `لا يوجد فصل لـ«${GW[ng]} ${STG[ns]}» — أضفه أولاً أو اختر فصلاً` };
  };

  A.yearRollover = async function (STU, after) {
    if (!S.me || !S.me.is_owner || S.realMe) return A.toast('العام الدراسي الجديد متاح لحساب المالك', 'err');
    const secs = (S.allSections || S.sections || []).filter(x => !x.school_id || x.school_id === S.school.id), sec = S.sectionId, secName = id => (secs.find(x => x.id === id) || {}).name || '';
    let cls = []; try { cls = await api.list('classes', { section_id: secs.map(x => x.id) }); } catch (_) { cls = S.allClasses || S.classes || []; }
    cls = cls.filter(c => c.active !== false).sort((a, b) => (A.cmpCls ? A.cmpCls(a, b) : String(a.name).localeCompare(String(b.name), 'ar')));
    const mine = cls.filter(c => c.section_id === sec), act = STU.filter(s => s.active !== false);
    const inC = id => act.filter(s => s.class_id === id).sort((a, b) => String(a.full_name).localeCompare(String(b.full_name), 'ar'));
    const plan = {}, why = {}, stay = {}; // stay[class] = Set(student ids) لا يُرفَّعون
    mine.forEach(c => { const r = A.yrSuggestTarget(c, cls), empty = !inC(c.id).length; plan[c.id] = empty ? 'keep' : r.to; why[c.id] = empty ? '' : r.why; stay[c.id] = new Set(); });
    let snaps = []; try { snaps = await api.list('tool_snapshots', { school_id: S.school.id, tool: 'rollover', scope: sec }, { order: 'created_at', desc: true }); } catch (_) { }
    const last = snaps.find(x => !(x.data || {}).undone);
    const cName = id => id === 'keep' ? 'يبقى في فصله' : id === 'grad' ? 'تخرّج (إيقاف)' : ((cls.find(x => x.id === id) || {}).name || '') + (((cls.find(x => x.id === id) || {}).section_id || sec) !== sec ? ' — ' + secName((cls.find(x => x.id === id) || {}).section_id) : '');
    const opts = (cur, self) => `<option value="keep" ${cur === 'keep' ? 'selected' : ''}>يبقى في فصله</option><option value="grad" ${cur === 'grad' ? 'selected' : ''}>تخرّج (إيقاف مع بقاء سجله)</option>${secs.map(x => `<optgroup label="${esc(x.name)}">${cls.filter(c => c.section_id === x.id && c.id !== self).map(c => `<option value="${c.id}" ${c.id === cur ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</optgroup>`).join('')}`;
    const m = A.modal('<div id="yrB"></div>', { cls: 'wide', sticky: true }), B = m.el.querySelector('#yrB');
    let open = '';
    const moves = () => { const out = []; mine.forEach(c => { const to = plan[c.id]; if (to === 'keep') return; inC(c.id).forEach(s => { if (!stay[c.id].has(s.id)) out.push({ s, to }); }); }); return out; };
    const draw = () => {
      const mv = moves(), nG = mv.filter(x => x.to === 'grad').length, nM = mv.length - nG, nS = mine.reduce((n, c) => n + (plan[c.id] === 'keep' ? inC(c.id).length : stay[c.id].size), 0);
      B.innerHTML = `<h3 style="margin-top:0">🎓 العام الدراسي الجديد — ${esc(secName(sec))}</h3>
        <p class="small muted" style="margin:0 0 6px">يرفّع طلاب كل فصل إلى الفصل الذي تختاره. سجلاتهم السابقة (حضور، درجات، سلوك) تبقى كما هي، وتُحفظ نسخة قبل التنفيذ لتتراجع عنها بضغطة. الجداول والخطط لا تتغير.</p>
        ${last ? `<div class="notice info" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">آخر ترحيل: ${esc(last.name)} <span style="flex:1"></span><button class="btn ghost sm" id="yrUndo">↶ تراجع عنه</button></div>` : ''}
        <div class="yr-sum" role="status"><span>يُرفَّع: <b>${AR(nM)}</b></span><span>يتخرّج: <b>${AR(nG)}</b></span><span>يبقى: <b>${AR(nS)}</b></span></div>
        ${mine.length ? `<div class="yr-g"><div class="hd">الفصل الآن</div><div class="hd"></div><div class="hd">ينتقل إلى</div><div class="hd">الطلاب</div>
          ${mine.map(c => { const L = inC(c.id); return `<div><b>${esc(c.name)}</b>${why[c.id] ? `<div class="yr-w">${esc(why[c.id])}</div>` : ''}</div><div class="arr" aria-hidden="true">←</div>
            <select class="in" data-to="${c.id}" aria-label="الفصل الهدف لطلاب ${esc(c.name)}">${opts(plan[c.id], c.id)}</select>
            <button class="btn ghost sm" data-ex="${c.id}" ${L.length && plan[c.id] !== 'keep' ? '' : 'disabled'} aria-expanded="${open === c.id}">${AR(L.length - (plan[c.id] === 'keep' ? L.length : stay[c.id].size))}/${AR(L.length)}${stay[c.id].size ? ' · ' + AR(stay[c.id].size) + ' يبقى' : ''}</button>
            ${open === c.id ? `<div class="yr-ex"><div class="yr-n" style="margin-bottom:4px">أزل العلامة عن الطالب الذي يبقى في «${esc(c.name)}» (للإعادة مثلاً).</div>${L.map(s => `<label class="chk" style="display:flex;gap:8px;padding:3px 0"><input type="checkbox" data-st="${s.id}" data-c="${c.id}" ${stay[c.id].has(s.id) ? '' : 'checked'}> ${esc(s.full_name)}</label>`).join('')}</div>` : ''}`; }).join('')}</div>`
        : A.emptyBox('لا فصول في هذا القسم', 'اختر قسماً آخر من القائمة العلوية.')}
        <p class="small muted" style="margin:10px 0 0">نصيحة: رتّب الفصول الجديدة وأسماء شعبها قبل الترحيل، ثم أنشئ أسابيع العام الجديد من «الأسابيع».</p>
        <div class="acts"><button class="btn ghost" id="yrNo">إغلاق</button><button class="btn ok" id="yrGo" ${mv.length ? '' : 'disabled'}>تنفيذ: ${A.cnt(nM, 'طالب يُرفَّع', 'طلاب يُرفَّعون')}${nG ? ` و${AR(nG)} يتخرّج` : ''}</button></div>`;
      $$('[data-to]', B).forEach(x => x.onchange = () => { plan[x.dataset.to] = x.value; why[x.dataset.to] = ''; draw(); });
      $$('[data-ex]', B).forEach(x => x.onclick = () => { open = open === x.dataset.ex ? '' : x.dataset.ex; draw(); const b = B.querySelector(`[data-ex="${x.dataset.ex}"]`); if (b) b.focus(); });
      $$('[data-st]', B).forEach(x => x.onchange = () => { const S2 = stay[x.dataset.c]; if (x.checked) S2.delete(x.dataset.st); else S2.add(x.dataset.st); draw(); });
      B.querySelector('#yrNo').onclick = m.close;
      const u = B.querySelector('#yrUndo'); if (u) u.onclick = ev => A.run(ev.currentTarget, async () => { if (!(await A.confirmBox(`إعادة طلاب «${esc(secName(sec))}» إلى فصولهم قبل «${esc(last.name)}»؟`, 'تراجع'))) return; const n = await A.yearRolloverUndo(last); m.close(); A.toast(`أُعيد ${AR(n)} طالب إلى فصولهم السابقة`, 'ok'); after && after(); });
      B.querySelector('#yrGo').onclick = ev => A.run(ev.currentTarget, async () => {
        const mv2 = moves(); if (!mv2.length) throw new Error('لا يوجد طلاب للترحيل');
        if (!(await A.confirmBox(`ترحيل ${AR(mv2.length)} طالب في «${esc(secName(sec))}» إلى العام الجديد؟ تُحفظ نسخة قبلها لتتراجع متى شئت.`, 'تنفيذ'))) return;
        const rows = mv2.map(x => ({ id: x.s.id, class_id: x.s.class_id, section_id: x.s.section_id || sec, active: x.s.active !== false }));
        const _d = new Date(), iso = `${_d.getFullYear()}-${String(_d.getMonth() + 1).padStart(2, '0')}-${String(_d.getDate()).padStart(2, '0')}`;
        const name = `ترحيل ${secName(sec)} — ${(A.arDate && A.arDate(iso)) || iso}`;
        await api.ins('tool_snapshots', { school_id: S.school.id, tool: 'rollover', scope: sec, name, data: { rows, at: new Date().toISOString() }, auto: false, created_by: S.me.id });
        let n = 0; const q = mv2.slice();
        const work = async () => { while (q.length) { const x = q.shift(); const tc = cls.find(c => c.id === x.to);
          await api.upd('students', x.s.id, x.to === 'grad' ? { active: false } : { class_id: x.to, section_id: (tc && tc.section_id) || sec }); n++; } };
        await Promise.all([work(), work(), work(), work()]);
        m.close(); A.toast(`تم الترحيل: ${AR(n)} طالب. يمكنك التراجع من النافذة نفسها.`, 'ok'); after && after();
      });
    };
    draw();
  };

  A.yearRolloverUndo = async function (snap) {
    if (!S.me || !S.me.is_owner) throw new Error('للمالك فقط');
    const rows = ((snap || {}).data || {}).rows || []; let n = 0; const q = rows.slice();
    const work = async () => { while (q.length) { const r = q.shift(); await api.upd('students', r.id, { class_id: r.class_id, section_id: r.section_id, active: r.active }); n++; } };
    await Promise.all([work(), work(), work(), work()]);
    try { await api.upd('tool_snapshots', snap.id, { name: snap.name + ' (تم التراجع)', data: Object.assign({}, snap.data, { undone: new Date().toISOString() }) }); } catch (_) { }
    return n;
  };
})();
