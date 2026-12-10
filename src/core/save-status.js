/* مؤشر الحفظ الموحّد: كل حفظ يبدأه المستخدم (إضافة/تعديل/حذف/إعدادات) يُظهر «جارٍ الحفظ…» ثم «✓ تم حفظ …» باسم الصفحة،
   أو «تعذّر الحفظ» عند الفشل — في كل صفحات المنصة دون تعديلها واحدة واحدة. يعرض أيضاً «آخر حفظ» لمدة قصيرة. */
(function () {
  const A = window.APP; if (!A) return;
  const { api, esc } = A;
  if (!api || api.__saveWrapped) return; api.__saveWrapped = true;
  // يُعرض فقط لحفظ بدأه المستخدم داخل الصفحة: تفاعل حديث بعد آخر تنقّل، وبعد اكتمال فتح المنصة (لا للحفظ الخلفي عند الدخول أو فتح الصفحات)
  let lastUser = 0, lastRoute = Date.now(), booted = 0;
  ['pointerdown', 'keydown', 'change'].forEach(ev => document.addEventListener(ev, e => { const t = e.target; if (t && t.closest && (t.closest('#main') || t.closest('.ovl') || t.closest('.modal') || t.closest('[role=dialog]'))) lastUser = Date.now(); }, true));
  window.addEventListener('hashchange', () => { lastRoute = Date.now(); });
  const prevAfter = window.APP_AFTER_SHELL; window.APP_AFTER_SHELL = function () { if (prevAfter) prevAfter.apply(this, arguments); if (!booted) booted = Date.now(); lastRoute = Date.now(); };
  const userish = () => booted && Date.now() - booted > 2500 && lastUser > lastRoute + 30 && Date.now() - lastUser < 4000;
  const W = /^(ins|upd|ups|del|add|create|update|delete|remove|save|set|upsert|submit|review|decide|request|edit|toggle|grant|revoke|archive|restore|move|import|approve)/i;
  const RO = /^(list|get|boot|session|signIn|signOut|joinInfo|onAuth|subscribe|classes|weeks|entries|notes|rpc|changePassword)$/;
  const RW = /(save|_set|^set_|upsert|_add|^add_|_del$|^del_|delete|remove|create|edit|update|approve|decide|sign|send|toggle|raise|_note|forward|answer|import|assign|apply|publish|reopen|purge|restore|_mark|check|transfer|move|gen$|_gen|join_existing)/i;
  const RX = /^(presence_beat|log_login|duty_due_sync|notif_|pickup_alert|log_error|sec_staff|.*_list$|.*_get$|.*_info$|.*_public$|.*_screen$|staff_work|track_|gate_api|gate_report|screen_day)/i;
  const TB = { schools: 'الإعدادات', sections: 'إعدادات القسم', classes: 'الفصول', students: 'بيانات الطلاب', staff: 'بيانات الموظف', memberships: 'الصلاحيات', accountability: 'المساءلة', plan_entries: 'الخطة', weeks: 'الأسابيع', join_codes: 'رابط الانضمام' };
  let el = null, hideT = 0, pend = 0;
  const box = () => { if (el && document.body.contains(el)) return el; el = document.createElement('div'); el.id = 'saveSt'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); return el; };
  const page = () => { try { const k = (location.hash.match(/^#\/([^/?]+)/) || [])[1]; const n = (A.NAV || []).find(x => x[0] === k); return n ? n[1] : ''; } catch (_) { return ''; } };
  const tm = () => new Date().toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit' });
  function show(state, what) {
    const b = box(); clearTimeout(hideT);
    b.className = 'save-st ' + state;
    const pg = page(), lbl = what || pg;
    b.innerHTML = state === 'busy' ? '<span class="ss-dot" aria-hidden="true"></span>جارٍ الحفظ…'
      : state === 'ok' ? `<span aria-hidden="true">✓</span> تم الحفظ${lbl ? ' — ' + esc(lbl) : ''} <span class="ss-t">${esc(tm())}</span>`
      : '<span aria-hidden="true">⚠</span> تعذّر الحفظ — حاول مرة أخرى';
    if (state !== 'busy') hideT = setTimeout(() => { b.classList.add('gone'); hideT = setTimeout(() => { if (b.classList.contains('gone')) b.textContent = ''; }, 500); }, state === 'ok' ? 3200 : 6000);
  }
  function wrap(fn, what) {
    return function () {
      if (!userish()) return fn.apply(this, arguments);
      pend++; show('busy');
      let p; try { p = fn.apply(this, arguments); } catch (e) { pend = Math.max(0, pend - 1); show('err'); throw e; }
      if (!p || typeof p.then !== 'function') { pend = Math.max(0, pend - 1); show('ok', what); return p; }
      return p.then(r => { pend = Math.max(0, pend - 1); if (!pend) show('ok', what); return r; }, e => { pend = Math.max(0, pend - 1); show('err'); throw e; });
    };
  }
  Object.keys(api).forEach(k => {
    const f = api[k]; if (typeof f !== 'function' || RO.test(k) || !W.test(k)) return;
    if (k === 'ins' || k === 'upd' || k === 'ups' || k === 'del') { api[k] = function (t) { return wrap(f, TB[t] || '').apply(this, arguments); }; return; }
    if (k === 'updateSchool') { api[k] = wrap(f, 'الإعدادات'); return; }
    if (k === 'updateSection') { api[k] = wrap(f, 'إعدادات القسم'); return; }
    api[k] = wrap(f, '');
  });
  const rpc0 = api.rpc; if (rpc0) api.rpc = function (name) { if (RX.test(name || '') || !RW.test(name || '')) return rpc0.apply(this, arguments); return wrap(rpc0, '').apply(this, arguments); };
  A.saveStatus = show;
  if (!document.getElementById('savestcss')) { const st = document.createElement('style'); st.id = 'savestcss'; st.textContent = `
.save-st{position:fixed;inset-inline-end:16px;bottom:62px;z-index:9998;display:inline-flex;align-items:center;gap:8px;padding:9px 14px;border-radius:12px;font-weight:700;font-size:13.5px;box-shadow:0 8px 24px rgba(8,43,90,.18);background:#fff;color:#082B5A;border:1.5px solid #DCE7F3;transition:opacity .35s ease,transform .35s ease;opacity:1;transform:none;max-width:min(92vw,420px)}
.save-st.ok{border-color:#2E8B57;color:#1F6B43;background:#F1FAF4}.save-st.err{border-color:#C0392B;color:#9B2C20;background:#FDF2F1}.save-st.busy{color:#005499}
.save-st.gone{opacity:0;transform:translateY(8px);pointer-events:none}.save-st .ss-t{font-weight:500;font-size:12px;opacity:.75}
.save-st .ss-dot{width:9px;height:9px;border-radius:50%;background:#3AB1DB;animation:ssPulse 1s ease-in-out infinite}
@keyframes ssPulse{50%{opacity:.25;transform:scale(.7)}}
@media (max-width:760px){.save-st{bottom:calc(74px + env(safe-area-inset-bottom,0px))}}
@media (prefers-reduced-motion:reduce){.save-st,.save-st .ss-dot{transition:none;animation:none}}
`; document.head.appendChild(st); }
})();
