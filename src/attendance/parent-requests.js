/* منصة دينا — «طلبات أولياء الأمور» لجهة المدرسة (V.preq) — sql/121
   ثلاثة تبويبات: طلبات وشكاوى واستفسارات واقتراحات (ردّ وإسناد وإغلاق)، تقييم أولياء الأمور للمعلمين (مجمّع ومجهول)،
   وإحصاءات المراسلة (رسائل، زمن الاستجابة، غير المُجاب). يعمل مع بوابة ولي الأمر family.html.
   يظهر لغير المالك بمفتاح tfeat('preq'). الطلبات: المالك/الوكيل/الموجه. التقييم: الإدارة تراها كلها والمعلم نفسه. الإحصاءات: مدير بوابة الأولياء. */
(function () {
  const A = window.APP, V = window.VIEWS; if (!A || !V) return;
  const { S, api, $, $$, esc, AR } = A;
  A.I.preq = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/></svg>';
  const on = () => !!(S.me && (S.me.is_owner || (A.tfeat && A.tfeat('preq'))));
  const hm = k => !!(A.hasModule && A.hasModule(k));
  const canReq = () => !!(S.me && (S.me.is_owner || hm('counselor') || hm('deputy')));
  const canStats = () => !!(S.me && (S.me.is_owner || hm('attendance') || hm('supervision') || hm('counselor')));
  if (A.NAV && !A.NAV.some(n => n[0] === 'preq')) { const i = A.NAV.findIndex(n => n[0] === 'pmsg'); A.NAV.splice(i < 0 ? A.NAV.length : i + 1, 0, ['preq', 'طلبات وتقييم الأولياء', () => on()]); }

  const KIND = { request: ['طلب', 'st-draft'], complaint: ['شكوى', 'st-returned'], inquiry: ['استفسار', 'st-draft'], suggestion: ['اقتراح', 'st-approved'] };
  const STAT = { new: 'جديد', review: 'قيد المتابعة', replied: 'تم الردّ', closed: 'مغلق' };
  const ASP = { communication: 'التواصل', explanation: 'وضوح الشرح', care: 'الاهتمام بالطالب', respect: 'الأسلوب والاحترام' };
  const fmt = d => d ? (A.fmtDT ? A.fmtDT(d) : new Date(d).toLocaleString('ar-SA')) : '';
  const todayIso = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const minTxt = m => m == null ? '—' : m < 60 ? AR(m) + ' د' : m < 1440 ? AR(Math.round(m / 6) / 10) + ' س' : AR(Math.round(m / 144) / 10) + ' يوم';

  /* وضع التجربة: محاكاة في الذاكرة */
  const DM = { reqs: [{ id: 'd1', kind: 'complaint', subject: 'تأخر الحافلة', body: 'تأخرت الحافلة ثلاثة أيام متتالية.', status: 'new', at: new Date().toISOString(), upd: new Date().toISOString(), student: 'طالب تجريبي', class: 'الأول أ', notes: [] },
    { id: 'd2', kind: 'inquiry', subject: 'موعد الاختبارات النهائية', body: 'متى يبدأ جدول الاختبارات؟', status: 'replied', at: new Date(Date.now() - 864e5).toISOString(), upd: new Date().toISOString(), student: 'طالبة تجريبية', class: 'الثاني ب', notes: [{ mine: true, by: 'الوكيل', body: 'سيُنشر الجدول الأسبوع القادم.', at: new Date().toISOString() }] }] };
  async function demo(n, a) {
    if (n === 'preq_list') { const l = a.p_status ? DM.reqs.filter(r => r.status === a.p_status) : DM.reqs; const c = {}; DM.reqs.forEach(r => c[r.status] = (c[r.status] || 0) + 1); return { counts: c, list: l }; }
    if (n === 'preq_reply') { const r = DM.reqs.find(x => x.id === a.p_req); if (r) { if ((a.p_body || '').trim()) r.notes.push({ mine: true, by: S.me.full_name || 'أنا', body: a.p_body, at: new Date().toISOString() }); r.status = a.p_status || 'replied'; r.upd = new Date().toISOString(); } return { ok: true }; }
    if (n === 'preq_assign') { const r = DM.reqs.find(x => x.id === a.p_req); if (r) { r.assignee = a.p_staff; r.assigneeName = (S.staff || []).find(x => x.id === a.p_staff)?.full_name || null; if (r.status === 'new') r.status = 'review'; } return { ok: true }; }
    if (n === 'prating_summary') return { period: '٢٠٢٦-١', min: 3, admin: true, periods: ['2026-1'], list: [{ teacher_id: 't1', name: 'معلم تجريبي', n: 5, avg: 4.4, aspects: { communication: 4.2, explanation: 4.6, care: 4.5, respect: 4.8 }, notes: ['شرحه ممتاز'] }, { teacher_id: 't2', name: 'معلمة تجريبية', n: 2, avg: null, aspects: null, notes: null }] };
    if (n === 'pmsg_stats') return { total: { parent: 14, staff: 11, threads: 6, parents: 5 }, byDay: [{ d: todayIso(), parent: 5, staff: 4 }], byStaff: [{ staff_id: 'x', name: 'معلم تجريبي', received: 9, sent: 7, unread: 1, stale: 1, avg_reply_min: 95 }] };
    return null;
  }
  const rpc = async (n, a) => { if (api.demo) return demo(n, a); const r = await api.rpc(n, a); if (r && r.error) throw new Error(r.error); return r; };

  if (!document.getElementById('preqcss')) { const st = document.createElement('style'); st.id = 'preqcss'; st.textContent = `
.pq-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}
.pq-tabs button{font:inherit;font-weight:800;border:1.5px solid #C9D7EC;background:#fff;color:#005499;border-radius:999px;padding:8px 16px;cursor:pointer;min-height:44px}
.pq-tabs button[aria-selected="true"]{background:#082B5A;color:#fff;border-color:#082B5A}
.pq-tabs button:focus-visible,.pq-card button:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}
.pq-card{border:1px solid #DCE7F3;border-radius:16px;background:#fff;padding:12px 14px;margin-bottom:10px}
.pq-note{background:#F3F8FD;border-radius:12px;padding:8px 10px;margin-top:6px;white-space:pre-wrap}
.pq-note.me{background:#EAF6EF}
.pq-bar{height:10px;border-radius:6px;background:#E6EEF8;overflow:hidden;min-width:80px}.pq-bar>i{display:block;height:100%;background:#2E8B57}
.pq-w{overflow-x:auto;max-width:100%}.pq-tbl{width:100%;border-collapse:collapse;min-width:520px}.pq-tbl th,.pq-tbl td{padding:8px 10px;border-bottom:1px solid #E6EEF8;text-align:start}
.pq-kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-bottom:12px}.pq-kp>div{border:1px solid #DCE7F3;border-radius:14px;padding:10px;background:#fff}.pq-kp b{display:block;font-size:1.5rem;color:#082B5A}
@media (prefers-reduced-motion:reduce){.pq-bar>i{transition:none}}`; document.head.appendChild(st); }

  let tab = A.LS.get('pq_t') || 'req', stF = '';
  V.preq = async function (root) {
    if (!on()) { root.innerHTML = `<div class="card">${A.emptyBox('غير متاح لحسابك')}</div>`; return; }
    const tabs = [canReq() && ['req', 'الطلبات والشكاوى'], ['rate', 'تقييم المعلمين'], canStats() && ['stats', 'إحصاءات المراسلة']].filter(Boolean);
    if (!tabs.some(t => t[0] === tab)) tab = tabs[0][0];
    root.innerHTML = `<div class="card"><div class="head"><div class="grow"><h2>طلبات وتقييم أولياء الأمور</h2><p class="sub" style="margin:2px 0 0">ما يصل من بوابة ولي الأمر: طلبات وشكاوى واستفسارات، وتقييمهم للمعلمين، وإحصاءات المراسلة.</p></div></div>
      <div class="pq-tabs" role="tablist">${tabs.map(([k, n]) => `<button role="tab" data-t="${k}" aria-selected="${tab === k}">${n}</button>`).join('')}</div><div id="pqB"><div class="spinner"></div></div></div>`;
    $$('[data-t]', root).forEach(b => b.onclick = () => { tab = b.dataset.t; A.LS.set('pq_t', tab); V.preq(root); });
    const B = $('#pqB', root);
    try { await ({ req: tReq, rate: tRate, stats: tStats })[tab](B); } catch (e) { B.innerHTML = A.emptyBox('تعذّر التحميل', esc(e.message)); }
  };

  async function tReq(B) {
    const R = await rpc('preq_list', { p_status: stF || null }), c = R.counts || {};
    const staff = (S.staff || []).filter(x => x.active !== false);
    B.innerHTML = `<div class="pq-tabs">${[['', 'الكل'], ['new', 'جديد'], ['review', 'قيد المتابعة'], ['replied', 'تم الردّ'], ['closed', 'مغلق']].map(([k, n]) => `<button data-s="${k}" aria-selected="${stF === k}">${n}${k && c[k] ? ' ' + AR(c[k]) : ''}</button>`).join('')}</div>
      ${R.list.length ? R.list.map(r => `<div class="pq-card"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><div><span class="pill ${KIND[r.kind][1]}">${KIND[r.kind][0]}</span> <b>${esc(r.subject)}</b><div class="small muted">${esc(r.student || '—')}${r.class ? ' · ' + esc(r.class) : ''} · ${esc(fmt(r.at))}</div></div><span class="pill">${STAT[r.status]}</span></div>
        <p style="white-space:pre-wrap;margin:8px 0">${esc(r.body)}</p>
        ${r.notes.map(n => `<div class="pq-note ${n.mine ? 'me' : ''}"><b>${n.mine ? esc(n.by || 'المدرسة') : 'ولي الأمر'}</b> · <span class="small muted">${esc(fmt(n.at))}</span><div>${esc(n.body)}</div></div>`).join('')}
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><select class="in" data-as="${r.id}" aria-label="إسناد إلى" style="max-width:200px"><option value="">إسناد إلى…</option>${staff.map(x => `<option value="${x.id}" ${x.id === r.assignee ? 'selected' : ''}>${esc(x.full_name)}</option>`).join('')}</select>
          ${r.status !== 'closed' ? `<input class="in" data-rb="${r.id}" maxlength="1500" placeholder="اكتب الردّ" aria-label="الردّ" style="flex:1;min-width:180px"><button class="btn ok sm" data-rp="${r.id}">ردّ</button><button class="btn ghost sm" data-rc="${r.id}">إغلاق</button>` : `<button class="btn ghost sm" data-ro="${r.id}">إعادة فتح</button>`}</div></div>`).join('') : A.emptyBox('لا توجد طلبات', stF ? 'جرّب «الكل»' : 'ستظهر هنا طلبات أولياء الأمور من البوابة')}`;
    $$('[data-s]', B).forEach(b => b.onclick = () => { stF = b.dataset.s; tReq(B).catch(e => B.innerHTML = A.emptyBox('تعذّر التحميل', esc(e.message))); });
    const act = (b, status) => A.run(b, async () => {
      const id = b.dataset.rp || b.dataset.rc || b.dataset.ro, t = ($(`[data-rb="${id}"]`, B) || {}).value || '';
      if (status === 'replied' && !t.trim()) { A.toast('اكتب الردّ أولاً', 'err'); return; }
      await rpc('preq_reply', { p_req: id, p_body: status === 'review' ? '' : t, p_status: status }); A.toast('تم ✓', 'ok'); await tReq(B);
    });
    $$('[data-rp]', B).forEach(b => b.onclick = () => act(b, 'replied'));
    $$('[data-rc]', B).forEach(b => b.onclick = () => act(b, 'closed'));
    $$('[data-ro]', B).forEach(b => b.onclick = () => act(b, 'review'));
    $$('[data-as]', B).forEach(s => s.onchange = () => A.run(s, async () => { await rpc('preq_assign', { p_req: s.dataset.as, p_staff: s.value || null }); A.toast('أُسند ✓', 'ok'); await tReq(B); }));
  }

  async function tRate(B) {
    const R = await rpc('prating_summary', { p_period: null });
    const star = v => v == null ? '—' : AR(Number(v).toFixed(1));
    B.innerHTML = `<p class="small muted">التقييم مجهول: لا يظهر اسم ولي الأمر، ولا تُعرض نتيجة معلم إلا إذا قيّمه <b>${AR(R.min)}</b> أولياء أمور على الأقل.${R.admin ? '' : ' تعرض هذه الصفحة تقييمك أنت فقط.'} الفترة: ${esc(R.period)}</p>
      ${R.list.length ? `<div class="pq-w"><table class="pq-tbl"><thead><tr><th>المعلم</th><th>عدد المقيّمين</th><th>العام</th>${Object.values(ASP).map(n => `<th>${n}</th>`).join('')}</tr></thead><tbody>${R.list.map(t => `<tr><td><b>${esc(t.name)}</b></td><td>${AR(t.n)}</td>
        <td>${t.avg == null ? '<span class="small muted">بانتظار اكتمال العدد</span>' : `<b>${star(t.avg)}</b> / ٥<div class="pq-bar" aria-hidden="true"><i style="width:${Math.round(t.avg * 20)}%"></i></div>`}</td>${Object.keys(ASP).map(k => `<td>${t.aspects && t.aspects[k] != null ? star(t.aspects[k]) : '—'}</td>`).join('')}</tr>
        ${t.notes && t.notes.length ? `<tr><td colspan="${3 + Object.keys(ASP).length}"><details><summary class="small">ملاحظات مجهولة (${AR(t.notes.length)})</summary>${t.notes.map(n => `<div class="pq-note">${esc(n)}</div>`).join('')}</details></td></tr>` : ''}`).join('')}</tbody></table></div>` : A.emptyBox('لا تقييمات بعد', 'فعّل «تقييم المعلمين» من إعدادات بوابة ولي الأمر (portal.rate) ليبدأ أولياء الأمور بالتقييم')}`;
  }

  async function tStats(B) {
    const f = A.LS.get('pq_f') || new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10), t = A.LS.get('pq_to') || todayIso();
    const R = await rpc('pmsg_stats', { p_from: f, p_to: t }), T = R.total || {}, mx = Math.max(1, ...(R.byDay || []).map(d => d.parent + d.staff));
    B.innerHTML = `<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:10px"><label class="small">من <input class="in" type="date" id="pqF" value="${f}"></label><label class="small">إلى <input class="in" type="date" id="pqT" value="${t}"></label><button class="btn ghost sm" id="pqG">عرض</button><button class="btn ghost sm" id="pqX">Excel</button></div>
      <div class="pq-kp"><div><b>${AR(T.parent || 0)}</b>رسائل من الأولياء</div><div><b>${AR(T.staff || 0)}</b>ردود المدرسة</div><div><b>${AR(T.parents || 0)}</b>ولي أمر راسل</div><div><b>${AR(T.threads || 0)}</b>محادثة</div></div>
      ${(R.byDay || []).length ? `<h3>الرسائل يومياً</h3>${R.byDay.map(d => `<div class="row" style="gap:8px;align-items:center;margin:3px 0"><span class="small" style="min-width:90px">${esc(d.d)}</span><div class="pq-bar" style="flex:1" aria-hidden="true"><i style="width:${Math.round(100 * (d.parent + d.staff) / mx)}%"></i></div><span class="small">${AR(d.parent)} / ${AR(d.staff)}</span></div>`).join('')}` : ''}
      <h3 style="margin-top:14px">حسب الموظف</h3>${(R.byStaff || []).length ? `<div class="pq-w"><table class="pq-tbl"><thead><tr><th>الموظف</th><th>وارد</th><th>صادر</th><th>غير مقروء</th><th>بلا ردّ +٤٨ ساعة</th><th>متوسط زمن الردّ</th></tr></thead><tbody>${R.byStaff.map(s => `<tr><td><b>${esc(s.name)}</b></td><td>${AR(s.received)}</td><td>${AR(s.sent)}</td><td>${AR(s.unread)}</td><td>${s.stale ? `<span class="pill st-returned">${AR(s.stale)}</span>` : AR(0)}</td><td>${minTxt(s.avg_reply_min)}</td></tr>`).join('')}</tbody></table></div>` : A.emptyBox('لا رسائل في هذه الفترة')}`;
    $('#pqG', B).onclick = () => { A.LS.set('pq_f', $('#pqF', B).value); A.LS.set('pq_to', $('#pqT', B).value); tStats(B).catch(e => B.innerHTML = A.emptyBox('تعذّر التحميل', esc(e.message))); };
    $('#pqX', B).onclick = () => { if (!window.XLSX) return A.toast('Excel غير متاح', 'err'); const rows = [['الموظف', 'وارد', 'صادر', 'غير مقروء', 'بلا ردّ +٤٨س', 'متوسط زمن الردّ (دقيقة)']].concat((R.byStaff || []).map(s => [s.name, s.received, s.sent, s.unread, s.stale, s.avg_reply_min == null ? '' : s.avg_reply_min])); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'إحصاءات المراسلة'); XLSX.writeFile(wb, `إحصاءات_المراسلة_${f}_${t}.xlsx`); };
  }
})();
