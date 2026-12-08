/* منصة دينا — تنبيه النداء المميز داخل المنصة (يظهر فوق أي صفحة حتى أثناء الدرس)
   يخص معلم الفصل الحالي (بالجدول المعتمد) والمُسنَدين للفصل ومسؤولي النداء. زر «أُرسل الطالب» يوثّق الخروج باسمه.
   مخفي حتى يفعّله المالك: settings.pickup.cls.on + settings.pickup.cls.teacher، ولغير المالك مفتاح tfeat('pcls'). sql/127 */
(function () {
  const A = window.APP; if (!A) return;
  const { S, api, esc, AR } = A;
  const cfg = () => ((S.school || {}).settings || {}).pickup || {};
  const enabled = () => { const c = cfg(); return !!(S.me && ((c.mode && c.mode !== 'off') || c.gate_on) && c.cls && c.cls.on && c.cls.teacher !== false && (S.me.is_owner || (A.tfeat && A.tfeat('pcls')))); };
  if (!document.getElementById('pcalcss')) { const st = document.createElement('style'); st.id = 'pcalcss'; st.textContent = `
#pcAlert{position:fixed;inset-inline-start:14px;bottom:14px;z-index:9990;display:grid;gap:10px;width:min(94vw,400px);pointer-events:none}
.pa{pointer-events:auto;position:relative;background:linear-gradient(160deg,#082B5A,#0a3a73);color:#fff;border-radius:22px;padding:14px 16px 14px 16px;box-shadow:0 22px 44px -14px rgba(4,20,44,.85),0 0 0 3px rgba(186,223,147,.55);animation:paIn .35s cubic-bezier(.2,1.2,.3,1)}
.pa.rel{background:linear-gradient(160deg,#0b4f72,#06648f);box-shadow:0 22px 44px -14px rgba(4,20,44,.7),0 0 0 3px rgba(58,177,219,.5)}
.pa::before{content:"";position:absolute;inset:-6px;border-radius:26px;border:3px solid rgba(186,223,147,.7);animation:paRing 1.8s ease-out infinite;pointer-events:none}
.pa.rel::before{display:none}
.pa .t{display:flex;gap:8px;align-items:center;font-weight:900;font-size:15px;color:#BADF93}.pa .t i{font-style:normal;font-size:24px;display:inline-block;animation:paDing 1s ease-in-out infinite}
.pa .n{font-size:24px;font-weight:900;line-height:1.25;margin:6px 0 0}.pa .c{color:#BFD7EE;font-weight:800;font-size:16px}.pa .m{color:#9fc3e6;font-size:12.5px;margin-top:2px}
.pa .tl{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}.pa .tl span{font-size:11.5px;background:rgba(255,255,255,.14);border-radius:99px;padding:1px 8px}
.pa .b{display:flex;gap:8px;margin-top:10px}.pa button{font:inherit;border:0;border-radius:14px;min-height:46px;font-weight:900;cursor:pointer}
.pa .go{flex:1;background:linear-gradient(180deg,#34a26a,#2E8B57);color:#fff;box-shadow:0 5px 0 -1px #1b5a37;font-size:17px}.pa .go:active{transform:translateY(2px)}
.pa .lt{background:rgba(255,255,255,.16);color:#fff;padding:0 14px;font-size:13px}
.pa .px{position:absolute;top:8px;inset-inline-end:8px;width:36px;height:36px;min-height:0;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;font-size:20px;line-height:1;padding:0;z-index:2}.pa .px:hover{background:rgba(255,255,255,.3)}.pa .px:focus-visible,.pa-mini:focus-visible,.pa-all:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}.pa .t{padding-inline-end:40px}
.pa-all{pointer-events:auto;justify-self:start;font:inherit;font-weight:800;font-size:12.5px;border:0;border-radius:99px;padding:6px 14px;background:#082B5A;color:#fff;box-shadow:0 6px 16px -6px rgba(4,20,44,.7);cursor:pointer}
.pa-mini{pointer-events:auto;justify-self:start;font:inherit;font-weight:900;border:0;border-radius:99px;padding:10px 18px;background:linear-gradient(160deg,#082B5A,#0a3a73);color:#fff;box-shadow:0 10px 24px -8px rgba(4,20,44,.8),0 0 0 3px rgba(186,223,147,.55);cursor:pointer}
@keyframes paIn{from{transform:translateY(30px) scale(.9);opacity:0}to{transform:none;opacity:1}}
@keyframes paRing{0%{transform:scale(.97);opacity:.9}100%{transform:scale(1.06);opacity:0}}@keyframes paDing{0%,100%{transform:rotate(-14deg)}50%{transform:rotate(14deg)}}
@media (prefers-reduced-motion:reduce){.pa,.pa::before,.pa .t i{animation:none}}
`; document.head.appendChild(st); }
  const hm = d => new Date(d).toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit' });
  const TL = { recall: '🔁 أعيد النداء', called: '📣 نُودي', seen: '👁 ظهر على الشاشة', released: '🚶 خرج', late: '⏱ تأخر' };
  let box = null, dismissed = {}, closed = {}, mini = false, known = new Set(), busy = false;
  const dow = () => new Date(Date.now() + 3 * 36e5).getUTCDay();
  const mineNow = x => { if (x.mine !== 'teach' || !S.tt || !A.curPeriod) return true; const cs = S.tt.slots.filter(s => s.class_id === x.class_id); if (!cs.length) return true; const p = A.curPeriod(x.class_id); return cs.some(s => s.teacher_id === S.me.id && s.day === dow() && s.period === p); };
  const chime = () => { if (A.ding) A.ding(); }; // قناة صوت واحدة تُفتح مع أول لمسة (notifications.js)
  /** إشعار الجهاز (يظهر فوق أي تطبيق ما دامت المنصة مفتوحة أو مصغّرة) */
  async function sysNote(L) {
    if (!('Notification' in window) || Notification.permission !== 'granted' || document.visibilityState === 'visible') return;
    for (const x of L) { const o = { body: [x.class, x.gate, x.person && 'المستلم: ' + x.person].filter(Boolean).join(' · '), tag: 'pcall-' + x.id, renotify: true, requireInteraction: true, vibrate: [300, 120, 300, 120, 500], icon: 'assets/icon-192.png', dir: 'rtl', lang: 'ar', data: { link: '#/pcall' } };
      try { const r = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (r) await r.showNotification('📣 نداء: ' + x.student, o); else new Notification('📣 نداء: ' + x.student, o); } catch (_) { } }
  }
  function askPerm() {
    if (!enabled() || !('Notification' in window) || Notification.permission !== 'default' || A.LS.get('pc_perm_no') || document.getElementById('pcPerm')) return;
    const d = document.createElement('div'); d.id = 'pcPerm'; d.className = 'pa'; d.style.cssText = 'position:fixed;inset-inline-start:14px;bottom:14px;z-index:9989;width:min(94vw,400px)';
    d.innerHTML = '<div class="t"><i aria-hidden="true">🔔</i>تنبيهات نداء طلابك</div><div class="c" style="font-size:14px;margin-top:6px">اسمح بالإشعارات ليظهر لك النداء بصوت حتى لو كانت المنصة مصغّرة.</div><div class="b"><button class="go" id="pcPermY">السماح بالإشعارات</button><button class="lt" id="pcPermN">ليس الآن</button></div>';
    document.body.appendChild(d);
    d.querySelector('#pcPermY').onclick = async () => { chime(); try { await Notification.requestPermission(); if (A.pushSync) A.pushSync(); } catch (_) { } d.remove(); };
    d.querySelector('#pcPermN').onclick = () => { A.LS.set('pc_perm_no', 1); d.remove(); };
  }
  setTimeout(askPerm, 9000);
  async function fetchCalls() {
    if (api.demo) { const L = (A.__pickDemo && A.__pickDemo.calls) || [], stu = await api.list('students', {}).catch(() => []), cl = S.allClasses || S.classes || [];
      return L.filter(c => ['called', 'released'].includes(c.status)).map(c => { const s = stu.find(x => x.id === c.student_id) || {}; return { id: c.id, gate: c.gate, recalls: c.recalls, student: s.full_name || '', class: (cl.find(x => x.id === s.class_id) || {}).name, class_id: s.class_id, status: c.status, person: c.person, at: c.called_at || c.at, trail: c.trail || [], mine: 'staff' }; }); }
    return (await api.rpc('pickup_my_calls', {})) || [];
  }
  function draw(L) {
    if (!box) { box = document.createElement('div'); box.id = 'pcAlert'; box.setAttribute('aria-live', 'assertive'); document.body.appendChild(box); }
    const relAt = x => { const t = (x.trail || []).filter(q => q.st === 'released').pop(); return t ? new Date(t.at).getTime() : Date.now(); };
    const onBoard = location.hash.startsWith('#/pcall'); // اللوحة نفسها تعرض النداءات
    const vis = L.filter(x => !onBoard && mineNow(x) && !(dismissed[x.id] > Date.now()) && closed[x.id] !== (x.id + ':' + (x.recalls || 0)) && (x.status !== 'released' || Date.now() - relAt(x) < 25000));
    const key = x => x.id + ':' + (x.recalls || 0);
    const fresh = vis.filter(x => x.status === 'called' && !known.has(key(x))); if (fresh.length) { mini = false; fresh.forEach(x => delete dismissed[x.id]); chime(); if (navigator.vibrate) navigator.vibrate([300, 120, 300, 120, 500]); sysNote(fresh); } vis.forEach(x => known.add(key(x)));
    // زر ✕ لكل تنبيه (يختفي حتى إعادة النداء) + تصغير الكل إلى شارة صغيرة حتى لا يغطي عناصر الصفحة
    if (mini && vis.length) { box.innerHTML = `<button type="button" class="pa-mini" id="paMini" aria-label="عرض التنبيهات">🔔 ${AR(vis.length)} ${vis.length === 1 ? 'تنبيه' : 'تنبيهات'} — عرض</button>`; box.querySelector('#paMini').onclick = () => { mini = false; draw(L); }; return; }
    box.innerHTML = (vis.length ? `<button type="button" class="pa-all" id="paAll" title="تصغير التنبيهات إلى شارة صغيرة">▾ تصغير التنبيهات</button>` : '') + vis.slice(0, 3).map(x => `<div class="pa ${x.status === 'released' ? 'rel' : ''}" role="alert"><button type="button" class="px" data-px="${x.id}" aria-label="إغلاق التنبيه" title="إغلاق (يعود عند إعادة النداء)">✕</button><div class="t"><i aria-hidden="true">${x.status === 'released' ? '🚶' : '🔔'}</i>${x.status === 'released' ? 'خرج من الفصل — بانتظار التسليم' : 'نداء — ولي الأمر بانتظار ابنه'}</div>
      <div class="n">${esc(x.student)}</div><div class="c">${esc(x.class || '')}</div><div class="m">${x.gate ? '🚪 ' + esc(x.gate) + ' · ' : ''}${x.person ? 'المستلم: ' + esc(x.person) + ' · ' : ''}${esc(hm(x.at))}${x.recalls ? ' · 🔁 إعادة نداء' : ''}</div>
      <div class="tl">${(x.trail || []).filter(t => TL[t.st]).map(t => `<span>${TL[t.st]} ${esc(hm(t.at))}${t.st === 'released' && t.name ? ' — ' + esc(t.name) : ''}</span>`).join('')}</div>
      <div class="b">${x.status === 'called' && ((((S.school || {}).settings || {}).pickup || {}).stages || {}).release !== false ? `<button class="go" data-rl="${x.id}">✓ أُرسل الطالب إلى البوابة</button>` : ''}<button class="lt" data-lt="${x.id}">${x.status === 'called' ? 'لاحقاً' : 'إخفاء'}</button>${A.soundReady && !A.soundReady() ? '<button class="lt" data-snd="1">🔊 تشغيل الصوت</button>' : ''}</div></div>`).join('');
    box.querySelectorAll('[data-px]').forEach(b => b.onclick = () => { const x = L.find(y => y.id === b.dataset.px); if (x) closed[x.id] = key(x); draw(L); });
    const pall = box.querySelector('#paAll'); if (pall) pall.onclick = () => { mini = true; draw(L); };
    box.querySelectorAll('[data-snd]').forEach(b => b.onclick = () => { chime(); b.remove(); });
    box.querySelectorAll('[data-lt]').forEach(b => b.onclick = () => { dismissed[b.dataset.lt] = Date.now() + 60000; draw(L); });
    box.querySelectorAll('[data-rl]').forEach(b => b.onclick = async () => { b.disabled = true; b.textContent = 'جارٍ…';
      try { if (api.demo) { const c = (A.__pickDemo.calls || []).find(y => y.id === b.dataset.rl); if (c) { c.status = 'released'; c.trail.push({ st: 'released', at: new Date().toISOString(), name: S.me.full_name, note: 'من تنبيه المنصة' }); } } else { const r = await api.rpc('pickup_cls_release', { p_id: b.dataset.rl }); if (r && r.error) throw new Error('لا يمكن تنفيذ ذلك في هذه المرحلة'); }
        A.toast('وُثّق خروج الطالب', 'ok'); } catch (e) { A.toast(e.message || 'تعذّر التنفيذ', 'err'); } poll(); });
  }
  async function poll() { if (busy || !enabled() || (document.visibilityState === 'hidden' && !(window.Notification && Notification.permission === 'granted'))) { if (box && !enabled()) { box.remove(); box = null; } return; } busy = true; try { draw(await fetchCalls()); } catch (_) { } busy = false; }
  A.pickupAlertPoll = poll;
  /* تأخر وملاحظات البوابة: تنبيه فوري للمتابعين (sql/136) */
  let seenRep = null, noRep = false;
  const follows = () => { const c = cfg(), me = S.me; if (!me || !c.gate_on || (c.rep || {}).on === false) return false; const sc = (c.scope || {})[me.id]; if (sc && sc.events && !sc.events.includes('report')) return false; if (me.is_owner) return true; return !!(A.tfeat && A.tfeat('pcall')) && (c.roles || []).some(r => (r.staff || []).includes(me.id) && ((r.perms || []).includes('reports') || (r.perms || []).includes('approve'))); };
  async function pollRep() {
    if (noRep || !A.gateCall || !follows() || location.hash.startsWith('#/pcall')) return;
    let L; try { const d = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10), r = await A.gateCall('rep_list', { from: d, to: d }); if (!r || r.error) return; L = (r.rows || []).filter(x => x.status === 'new' && !x.mine); } catch (e) { if (/gate_report/.test(e.message || '')) noRep = true; return; }
    const add = seenRep ? L.filter(x => !seenRep.has(x.id)) : []; seenRep = new Set(L.map(x => x.id));
    if (add.length) { chime(); A.toast((add[0].kind === 'late' ? '⏰ تأخر: ' : '📝 ملاحظة من البوابة: ') + (add[0].student || add[0].category || add[0].note) + (add.length > 1 ? ' (+' + AR(add.length - 1) + ')' : ''), 'ok'); }
  }
  setInterval(pollRep, 20000); setTimeout(pollRep, 5000);
  setInterval(poll, 8000); addEventListener('hashchange', () => setTimeout(poll, 60)); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') poll(); }); setTimeout(poll, 4000);
})();
