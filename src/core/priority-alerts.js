/* الأولوية القصوى للتكليفات والمساءلات: عند فتح المنصة تظهر نافذة منفصلة بلون مميز تجمع
   - المساءلات الموجهة إليّ بانتظار إفادتي،
   - التكليفات والمهام المفتوحة الموجهة إليّ (مركز المتابعة track)،
   - وللمسؤولين: المساءلات المرفوعة بانتظار القرار والمحوّلة إليّ.
   ويبقى شريط ملوّن أعلى الصفحة ما دام هناك ما ينتظرني، حتى لو أُغلقت النافذة. */
(function () {
  const A = window.APP; if (!A) return;
  const { S, api, esc, AR } = A;
  if (!document.getElementById('prioracss')) { const st = document.createElement('style'); st.id = 'prioracss'; st.textContent = `
.pr-bar{position:sticky;top:0;z-index:40;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:0 0 12px;padding:10px 14px;border-radius:14px;
  background:linear-gradient(135deg,#7A1F16,#B03A2E 55%,#D4682F);color:#fff;box-shadow:0 10px 26px rgba(176,58,46,.28);border:1px solid rgba(255,255,255,.18)}
.pr-bar b{font-weight:800}.pr-bar .pr-ic{font-size:20px;line-height:1}.pr-bar .btn{background:#fff;color:#7A1F16;border-color:#fff}.pr-bar .btn.ghost{background:transparent;color:#fff;border-color:rgba(255,255,255,.6)}
.pr-pop{padding:0!important;overflow:hidden}.pr-head{background:linear-gradient(135deg,#7A1F16,#B03A2E 60%,#D4682F);color:#fff;padding:18px 20px 14px}
.pr-head h3{margin:0;color:#fff;font-size:20px}.pr-head p{margin:4px 0 0;opacity:.9;font-size:13.5px}.pr-body{padding:14px 18px 6px;display:grid;gap:8px;max-height:60vh;overflow:auto}
.pr-it{display:flex;gap:10px;align-items:center;justify-content:space-between;border:1.5px solid #F2D3CD;background:#FFF7F5;border-radius:12px;padding:10px 12px}
.pr-it.task{border-color:#F3DFA6;background:#FFFBEF}.pr-it.mgr{border-color:#C9DDF2;background:#F5FAFF}.pr-it .pr-t{font-weight:800;color:#3A1410}.pr-it.task .pr-t{color:#5A3D00}.pr-it.mgr .pr-t{color:#082B5A}
.pr-tag{display:inline-block;font-size:11px;font-weight:800;border-radius:999px;padding:1px 8px;margin-inline-end:6px;background:#B03A2E;color:#fff}.pr-it.task .pr-tag{background:#C98A00}.pr-it.mgr .pr-tag{background:#1F6FB2}
.pr-foot{display:flex;gap:8px;justify-content:flex-end;padding:10px 18px 16px}
@media (prefers-reduced-motion:no-preference){.pr-bar{animation:prIn .4s ease}@keyframes prIn{from{opacity:0;transform:translateY(-6px)}}}
`; document.head.appendChild(st); }

  async function gather() {
    const out = []; if (!S.me || S.realMe) return out;
    try { if (A.acctMine) (await A.acctMine()).filter(x => x.status === 'sent').forEach(x => out.push({ t: 'acct', x, title: x.subject || 'مساءلة', sub: (x.incident_date ? A.dmy(A.parseDate(x.incident_date)) + ' · ' : '') + 'بانتظار إفادتك وتوقيعك' })); } catch (_) { }
    try { if (A.myTaskLoad) (await A.myTaskLoad()).filter(p => p._t && p._t.status === 'open' && !['done', 'approved'].includes(p.status)).forEach(p => out.push({ t: 'task', x: p, title: p._t.title || 'تكليف', sub: (p._t.priority === 'urgent' ? 'عاجل · ' : p._t.priority === 'high' ? 'مهم · ' : '') + (p._t.due_at ? 'موعده ' + A.dmy(new Date(p._t.due_at)) : 'تكليف موجّه إليك') + (p.status === 'returned' ? ' · أُعيد إليك' : '') })); } catch (_) { }
    try {
      if (api && api.list && (S.me.is_owner || (A.acctLead && A.acctLead()) || A.acctRaiser && A.acctRaiser())) {
        const R = await api.list('accountability', { school_id: S.school.id }, { order: 'created_at', desc: true }).catch(() => []);
        R.filter(x => x.status === 'raised' && x.staff_id !== S.me.id).forEach(x => out.push({ t: 'mgr', x, title: (x.kind === 'violation' ? 'مخالفة مرفوعة' : x.kind === 'proposal' ? 'اقتراح مساءلة' : 'مساءلة مرفوعة') + ': ' + A.personName(x.staff_id), sub: (x.subject || '') + (x.reporter_name ? ' — من ' + x.reporter_name : '') }));
        R.filter(x => x.assignee === S.me.id && !['decided', 'dismissed'].includes(x.status)).forEach(x => out.push({ t: 'mgr', x, title: 'محوّلة إليك: ' + A.personName(x.staff_id), sub: x.subject || '' }));
      } else if (api && api.list) {
        const R = await api.list('accountability', { assignee: S.me.id }).catch(() => []);
        const L = R.filter(x => !['decided', 'dismissed'].includes(x.status)); S._acctAssigned = L.length > 0;
        L.forEach(x => out.push({ t: 'mgr', x, title: 'محوّلة إليك: ' + A.personName(x.staff_id), sub: x.subject || '' }));
        if (S._acctAssigned && A.renderNav) try { A.renderNav(); } catch (_) { }
      }
    } catch (_) { }
    return out;
  }
  const TAG = { acct: 'مساءلة', task: 'تكليف', mgr: 'للمراجعة' };
  function open(it, after) {
    if (it.t === 'acct' && A.acctAnswer) return A.acctAnswer(it.x, after);
    if (it.t === 'task' && A.myTaskOpen) return A.myTaskOpen(it.x, after);
    location.hash = '#/accountability';
  }
  async function bar() {
    const main = document.getElementById('main'); if (!main) return;
    const L = await gather(); let b = document.getElementById('prBar');
    if (!L.length) { if (b) b.remove(); return; }
    const na = L.filter(x => x.t === 'acct').length, nt = L.filter(x => x.t === 'task').length, nm = L.filter(x => x.t === 'mgr').length;
    const parts = [na && `<b>${AR(na)}</b> مساءلة بانتظار إفادتك`, nt && `<b>${AR(nt)}</b> تكليف مفتوح`, nm && `<b>${AR(nm)}</b> للمراجعة`].filter(Boolean).join(' · ');
    if (!b) { b = document.createElement('div'); b.id = 'prBar'; b.className = 'pr-bar'; b.setAttribute('role', 'alert'); }
    b.innerHTML = `<span style="display:flex;gap:10px;align-items:center"><span class="pr-ic" aria-hidden="true">🔔</span><span>أولوية قصوى: ${parts}</span></span><button class="btn sm" type="button" id="prOpen">عرض الآن</button>`;
    if (main.firstChild !== b) main.insertBefore(b, main.firstChild);
    b.querySelector('#prOpen').onclick = () => popup(true);
    return L;
  }
  let popOpen = false;
  async function popup(force) {
    if (popOpen || !S.me || S.realMe) return; const L = await gather(); if (!L.length) return;
    const key = 'pr_pop_' + S.me.id + '_' + L.map(x => x.x.id).join(','); if (!force) { try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch (_) { } }
    L.filter(x => x.t === 'acct').forEach(x => { try { sessionStorage.setItem('acpop_' + x.x.id, Date.now()); } catch (_) { } });
    popOpen = true;
    const m = A.modal(`<div class="pr-pop" role="alertdialog" aria-labelledby="prH"><div class="pr-head"><h3 id="prH">🔔 لديك ما يحتاج انتباهك الآن</h3><p>${AR(L.length)} بند — التكليفات والمساءلات أولوية قصوى</p></div>
      <div class="pr-body">${L.map((it, i) => `<div class="pr-it ${it.t}"><span><span class="pr-tag">${TAG[it.t]}</span><span class="pr-t">${esc(it.title)}</span><br><span class="small">${esc(it.sub || '')}</span></span><button class="btn ${it.t === 'acct' ? 'warn' : ''} sm" data-pi="${i}">${it.t === 'acct' ? 'الإفادة والتوقيع' : it.t === 'task' ? 'فتح التكليف' : 'مراجعة'}</button></div>`).join('')}</div>
      <div class="pr-foot"><button class="btn ghost" id="prLater">لاحقاً</button></div></div>`, { sticky: true, noFocus: true, cls: 'wide', onClose: () => { popOpen = false; } });
    m.el.querySelector('#prLater').onclick = () => m.close();
    m.el.querySelectorAll('[data-pi]').forEach(b => b.onclick = () => { const it = L[+b.dataset.pi]; m.close(); open(it, () => bar()); });
    setTimeout(() => { const b = m.el.querySelector('[data-pi]'); if (b) b.focus(); }, 60);
  }
  A.priorityRefresh = bar; A.priorityPopup = popup;
  let lastMe = null;
  const prevAfter = window.APP_AFTER_SHELL;
  window.APP_AFTER_SHELL = function () { if (prevAfter) prevAfter.apply(this, arguments); if (S.me && lastMe !== S.me.id) { lastMe = S.me.id; setTimeout(() => popup(), 1100); } };
  // الشريط يبقى أعلى كل صفحة ما دام هناك ما ينتظر
  window.addEventListener('hashchange', () => setTimeout(() => bar().catch(() => { }), 350));
  (A.nfHooks = A.nfHooks || []).push(list => { if (list.some(n => n.kind === 'acct' || n.kind === 'task' || n.kind === 'track')) setTimeout(() => bar().catch(() => { }), 500); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.me) bar().catch(() => { }); });
  setTimeout(function tick() { if (S.me) bar().catch(() => { }); }, 2500);
  // إعادة رسم الصفحة تمسح الشريط: أعِده فوراً ثم حدّث العدد
  let rt = null;
  function watch() {
    const main = document.getElementById('main'); if (!main || main._prw) return; main._prw = 1;
    new MutationObserver(() => {
      const b = document.getElementById('prBar');
      if (b && main.firstChild !== b && b.parentNode !== main) main.insertBefore(b, main.firstChild);
      if (!b || b.parentNode !== main) { clearTimeout(rt); rt = setTimeout(() => { if (S.me) bar().catch(() => { }); }, 600); }
    }).observe(main, { childList: true });
  }
  setInterval(watch, 1500);
})();
