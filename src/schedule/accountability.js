/* نموذج المساءلة (عام): يُعدّه المسؤول عن تقصير أو تأخر أو عدم تسجيل التزام (إشراف/مناوبة/خطة…)،
   يُرسل للمعلم فيكتب إفادته ويوقّع، ثم يُسجَّل الإجراء الإداري ورأي المدير. الحالات: مسودة ← مُرسل ← أفاد ← قرار.
   جدول accountability (sql/126). صفحة V.accountability للمسؤولين، وبطاقة A.myAcct في صفحة المعلم (مفتاح acct). */
(function () {
  const A = window.APP, V = window.VIEWS; if (!A) return;
  const { S, api, $, $$, esc, AR, I } = A;
  const ST = { draft: ['مسودة', 'st-empty'], sent: ['بانتظار إفادة المعلم', 'st-returned'], answered: ['أفاد المعلم', 'st-submitted'], decided: ['صدر القرار', 'st-approved'] };
  const KINDS = [['verbal', 'تنبيه شفهي'], ['written', 'تنبيه خطي'], ['notice', 'لفت نظر']];
  const DAY = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const today = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
  const mgr = () => !!(S.me && (S.me.is_owner || A.perm('structure') || (A.hasModule && (A.hasModule('supervision') || A.hasModule('attendance')))));
  A.I.accountability = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>';
  if (A.NAV && !A.NAV.some(n => n[0] === 'accountability')) { const i = A.NAV.findIndex(n => n[0] === 'duty'); A.NAV.splice(i < 0 ? A.NAV.length : i + 1, 0, ['accountability', 'نماذج المساءلة', () => mgr() && (!A.tfeat || S.me.is_owner || A.tfeat('acct'))]); }
  if (!document.getElementById('acctcss')) { const st = document.createElement('style'); st.id = 'acctcss'; st.textContent = `
.ac-card{border:1.5px solid #DCE7F3;border-radius:14px;background:#fff;padding:12px 14px;margin-bottom:10px}.ac-card.mine{border-color:#E2B24A;background:#FFFBF0}
.ac-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between}.ac-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}
.ac-chk{display:inline-flex;gap:6px;align-items:center;margin-inline-end:14px}.ac-it{display:flex;gap:6px;margin-bottom:6px}.ac-it input{flex:1}
`; document.head.appendChild(st); }
  const dayName = iso => iso ? DAY[A.parseDate(iso).getDay()] : '';
  const principal = () => (S.school && S.school.settings && S.school.settings.principal_name) || '';
  const staffOpts = sel => (S.staff || []).filter(x => x.active !== false).sort((a, b) => (a.full_name || '').localeCompare(b.full_name || '', 'ar')).map(x => `<option value="${x.id}" ${x.id === sel ? 'selected' : ''}>${esc(x.full_name || A.personName(x.id))}</option>`).join('');

  // ---- الطباعة بصيغة النموذج الرسمي ----
  function printForm(a) {
    const nm = A.personName(a.staff_id), by = a.reporter_name || A.personName(a.created_by), act = a.action || { kinds: [] };
    const box = (on, t) => `<span style="display:inline-block;margin-inline-end:26px"><span style="display:inline-block;width:13px;height:13px;border:1.5px solid #082B5A;vertical-align:middle;margin-inline-end:6px;text-align:center;line-height:11px;font-size:12px">${on ? '✓' : ''}</span>${t}</span>`;
    const cell = (k, v) => `<td style="border:1px solid #9aa9bd;padding:7px 10px;background:#EEF3FA;font-weight:700;width:14%">${k}</td><td style="border:1px solid #9aa9bd;padding:7px 10px">${v || ''}</td>`;
    const html = `<div style="text-align:center;font-weight:800;color:#082B5A;margin-bottom:6px">المملكة العربية السعودية — وزارة التعليم<br>الإدارة العامة للتعليم بمحافظة جدة<br>${esc((S.school && S.school.name) || '')}</div>
<h2 style="text-align:center;margin:10px 0;color:#082B5A">مساءلة</h2>
<table style="width:100%;border-collapse:collapse;font-size:14px"><tr>${cell('اسم المعلم', esc(nm))}${cell('رقم الهوية', esc(a.t_nid))}</tr><tr>${cell('التخصص', esc(a.t_spec))}${cell('المرحلة الدراسية', esc(a.stage))}</tr><tr>${cell('اليوم', dayName(a.incident_date))}${cell('التاريخ', a.incident_date ? A.dmy(A.parseDate(a.incident_date)) : '')}</tr><tr>${cell('مسؤول وجهة الرصد', esc(by))}${cell('صفته', esc(a.reporter_role))}</tr></table>
<h3 style="color:#082B5A;margin:14px 0 4px">موضوع المساءلة:</h3><p style="margin:0 0 6px">نظراً لما لوحظ من تقصير في أداء المهام الوظيفية من قبل المعلم المذكور أعلاه، فقد تم تسجيل المخالفات التالية:</p>
<ol style="line-height:2;margin:0 0 8px">${(a.items || []).map(x => `<li>${esc(x)}</li>`).join('') || '<li>—</li>'}</ol>
<h3 style="color:#082B5A;margin:14px 0 4px">إفادة المعلم:</h3><div style="border:1px solid #9aa9bd;border-radius:6px;min-height:90px;padding:8px;white-space:pre-wrap">${esc(a.statement || '')}</div>
<p style="margin:10px 0">توقيع المعلم / <b>${a.signed ? esc(nm) + ' (توقيع إلكتروني)' : '……………………'}</b> &nbsp;&nbsp;&nbsp; التاريخ / <b>${a.statement_at ? A.dmy(new Date(a.statement_at)) : '……………'}</b></p>
<h3 style="color:#082B5A;margin:14px 0 6px">الإجراء الإداري المقترح:</h3><p>${KINDS.map(([k, t]) => box((act.kinds || []).includes(k), t)).join('')}${box(!!act.other, 'أخرى ' + (act.other ? esc(act.other) : '………………………………'))}</p>
<h3 style="color:#082B5A;margin:14px 0 4px">رأي مدير المدرسة:</h3><div style="border:1px solid #9aa9bd;border-radius:6px;min-height:70px;padding:8px;white-space:pre-wrap">${esc(a.principal_opinion || '')}</div>
<p style="text-align:left;margin-top:18px;font-weight:700">مدير المدرسة<br>${esc((act.principal) || principal())}</p>`;
    A.printDoc('مساءلة — ' + nm, '', html, false);
  }
  A.acctPrint = printForm;

  // ---- المحرر ----
  A.acctNew = function (pre) { pre = pre || {}; editor(Object.assign({ id: null, staff_id: '', subject: '', items: [''], source: {}, t_nid: '', t_spec: '', stage: '', incident_date: today(), reporter_name: (S.me && S.me.full_name) || '', reporter_role: '', status: 'draft', action: { kinds: [], other: '', principal: '' }, principal_opinion: '' }, pre || {}), pre._after); };
  function editor(a, after) {
    const ro = a.status === 'decided';
    const m = A.modal(`<h3 style="margin-top:0">${a.id ? 'نموذج مساءلة' : 'مساءلة جديدة'} ${ST[a.status] ? `<span class="pill ${ST[a.status][1]}">${ST[a.status][0]}</span>` : ''}</h3>
      <div class="ac-k"><div class="field"><label>المعلم</label><select class="in" id="acT" ${a.id ? 'disabled' : ''}><option value="">— اختر —</option>${staffOpts(a.staff_id)}</select></div>
      <div class="field"><label>تاريخ الواقعة</label><input type="date" class="in" id="acD" value="${a.incident_date || ''}"></div>
      <div class="field"><label>رقم الهوية</label><input class="in" id="acN" value="${esc(a.t_nid)}" inputmode="numeric"></div>
      <div class="field"><label>التخصص</label><input class="in" id="acS" value="${esc(a.t_spec)}"></div>
      <div class="field"><label>المرحلة الدراسية</label><input class="in" id="acG" value="${esc(a.stage)}"></div>
      <div class="field"><label>مسؤول الرصد</label><input class="in" id="acR" value="${esc(a.reporter_name)}"></div>
      <div class="field"><label>صفته</label><input class="in" id="acRo" value="${esc(a.reporter_role)}" placeholder="مثال: المدير الأكاديمي"></div>
      <div class="field"><label>اسم مدير المدرسة (للتوقيع)</label><input class="in" id="acP" value="${esc((a.action || {}).principal || principal())}"></div></div>
      <div class="field"><label>المخالفات المسجّلة (موضوع المساءلة)</label><div id="acI">${(a.items.length ? a.items : ['']).map(x => `<div class="ac-it"><input class="in" value="${esc(x)}"><button class="btn ghost sm" data-rmi title="حذف">✕</button></div>`).join('')}</div><button class="btn ghost sm" id="acAdd">＋ مخالفة</button></div>
      ${a.statement ? `<div class="field"><label>إفادة المعلم ${a.signed ? '(موقّعة إلكترونياً ' + A.dmy(new Date(a.statement_at)) + ')' : ''}</label><div class="sec-box" style="white-space:pre-wrap">${esc(a.statement)}</div></div>` : ''}
      <div class="field"><label>الإجراء الإداري المقترح</label><div>${KINDS.map(([k, t]) => `<label class="ac-chk"><input type="checkbox" data-k="${k}" ${((a.action || {}).kinds || []).includes(k) ? 'checked' : ''}>${t}</label>`).join('')}<label class="ac-chk">أخرى <input class="in" id="acO" value="${esc((a.action || {}).other || '')}" style="width:220px"></label></div></div>
      <div class="field"><label>رأي مدير المدرسة</label><textarea class="in" id="acOp" rows="3">${esc(a.principal_opinion)}</textarea></div>
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:10px"><button class="btn" id="acSave">حفظ</button>${a.id && a.status === 'draft' ? '<button class="btn ok" id="acSend">حفظ وإرسال للمعلم</button>' : ''}${a.id && a.status !== 'decided' ? '<button class="btn warn" id="acDec">اعتماد القرار (إغلاق)</button>' : ''}${a.id ? '<button class="btn ghost" id="acPr">طباعة النموذج</button>' : ''}${a.id ? '<button class="btn ghost" id="acDel" style="color:var(--bad)">حذف</button>' : ''}</div>`, { cls: 'wide' });
    const root = m.el;
    const get = () => {
      const row = { staff_id: $('#acT', root).value, incident_date: $('#acD', root).value || null, t_nid: $('#acN', root).value.trim(), t_spec: $('#acS', root).value.trim(), stage: $('#acG', root).value.trim(), reporter_name: $('#acR', root).value.trim(), reporter_role: $('#acRo', root).value.trim(),
        items: $$('#acI input', root).map(i => i.value.trim()).filter(Boolean), action: { kinds: $$('[data-k]', root).filter(c => c.checked).map(c => c.dataset.k), other: $('#acO', root).value.trim(), principal: $('#acP', root).value.trim() }, principal_opinion: $('#acOp', root).value.trim() };
      row.subject = row.items[0] || 'مساءلة'; return row;
    };
    const save = async () => { const row = get(); if (!row.staff_id) throw new Error('اختر المعلم'); if (!row.items.length) throw new Error('أضف مخالفة واحدة على الأقل');
      if (a.id) { await api.upd('accountability', a.id, row); return a.id; }
      const r = await api.ins('accountability', [Object.assign({ school_id: S.school.id, section_id: S.sectionId, source: a.source || {} }, row)]); return (r && (r[0] || r).id) || null; };
    const done = () => { m.close(); if (after) after(); };
    $('#acAdd', root).onclick = () => { const d = document.createElement('div'); d.className = 'ac-it'; d.innerHTML = '<input class="in"><button class="btn ghost sm" data-rmi>✕</button>'; $('#acI', root).appendChild(d); d.querySelector('input').focus(); };
    root.addEventListener('click', e => { const b = e.target.closest('[data-rmi]'); if (b && $$('#acI .ac-it', root).length > 1) b.parentNode.remove(); });
    $('#acSave', root).onclick = e => A.run(e.currentTarget, async () => { await save(); A.toast('حُفظ', 'ok'); done(); });
    const sd = $('#acSend', root); if (sd) sd.onclick = e => A.run(e.currentTarget, async () => { const id = await save(); await api.rpc('acct_send', { p_id: id }); A.toast('أُرسل للمعلم وصله إشعار', 'ok'); done(); });
    const dc = $('#acDec', root); if (dc) dc.onclick = e => A.run(e.currentTarget, async () => { await save(); await api.upd('accountability', a.id, { status: 'decided', decided_at: new Date().toISOString(), decided_by: S.me.id }); A.toast('اعتُمد القرار', 'ok'); done(); });
    const pr = $('#acPr', root); if (pr) pr.onclick = () => printForm(Object.assign({}, a, get()));
    const dl = $('#acDel', root); if (dl) dl.onclick = async () => { if (await A.confirmBox('حذف نموذج المساءلة نهائياً؟', 'حذف', true)) { await api.del('accountability', a.id); done(); } };
  }

  // ---- الصفحة ----
  V.accountability = async function (root) {
    if (!mgr() || (A.tfeat && !S.me.is_owner && !A.tfeat('acct'))) { root.innerHTML = ''; location.hash = '#/home'; return; }
    const f = A.LS.get('ac_f') || '';
    const all = await api.list('accountability', { school_id: S.school.id }, { order: 'created_at', desc: true }).catch(() => []);
    const L = all.filter(x => !f || x.status === f);
    root.innerHTML = `<div class="card"><div class="ac-row"><h2 style="margin:0">نماذج المساءلة</h2><button class="btn" id="acN2">＋ مساءلة جديدة</button></div>
      <p class="small muted" style="margin:6px 0 10px">تُعدّ المساءلة عن التأخر أو عدم تسجيل الالتزام بالإشراف والمناوبة أو أي تقصير آخر، وتُرسل للمعلم ليفيد ويوقّع، ثم يُسجَّل الإجراء ورأي المدير.</p>
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:10px">${[['', 'الكل'], ...Object.entries(ST).map(([k, v]) => [k, v[0]])].map(([k, t]) => `<button class="btn ${f === k ? '' : 'ghost'} sm" data-f="${k}">${t} (${AR(k ? all.filter(x => x.status === k).length : all.length)})</button>`).join('')}</div>
      ${L.map(x => `<div class="ac-card"><div class="ac-row"><span><b>${esc(A.personName(x.staff_id))}</b> · ${x.incident_date ? A.dmy(A.parseDate(x.incident_date)) : ''}<br><span class="small">${esc(x.subject)}</span></span><span><span class="pill ${ST[x.status][1]}">${ST[x.status][0]}</span> <button class="btn ghost sm" data-o="${x.id}">فتح</button></span></div></div>`).join('') || A.emptyBox('لا توجد نماذج', 'ابدأ بـ «مساءلة جديدة» أو من تقرير «العدالة والالتزام» في الإشراف والمناوبة.')}</div>`;
    $('#acN2', root).onclick = () => A.acctNew({ _after: () => V.accountability(root) });
    $$('[data-f]', root).forEach(b => b.onclick = () => { A.LS.set('ac_f', b.dataset.f); V.accountability(root); });
    $$('[data-o]', root).forEach(b => b.onclick = () => editor(all.find(x => x.id === b.dataset.o), () => V.accountability(root)));
  };

  // ---- بطاقة المعلم ----
  A.myAcct = async function (el) {
    if (!el || !S.me) return; if (A.tfeat && !A.tfeat('acct')) { el.innerHTML = ''; return; }
    const L = (await api.list('accountability', { staff_id: S.me.id }, { order: 'created_at', desc: true }).catch(() => [])).filter(x => x.status !== 'draft' && x.status !== 'decided' || (x.status === 'decided' && Date.now() - new Date(x.decided_at || x.created_at) < 30 * 864e5));
    if (!L.length) { el.innerHTML = ''; return; }
    el.innerHTML = L.map(x => `<div class="ac-card mine"><div class="ac-row"><span><b>نموذج مساءلة</b> · ${x.incident_date ? A.dmy(A.parseDate(x.incident_date)) : ''}<br><span class="small">${(x.items || []).map(esc).join(' — ')}</span></span><span><span class="pill ${ST[x.status][1]}">${ST[x.status][0]}</span> <button class="btn ${x.status === 'sent' ? 'warn' : 'ghost'} sm" data-a="${x.id}">${x.status === 'sent' ? 'كتابة الإفادة والتوقيع' : 'عرض'}</button></span></div></div>`).join('');
    $$('[data-a]', el).forEach(b => b.onclick = () => { const x = L.find(y => y.id === b.dataset.a), open = x.status === 'sent' || x.status === 'answered';
      const m = A.modal(`<h3 style="margin-top:0">مساءلة</h3><p><b>المخالفات:</b></p><ol>${(x.items || []).map(i => `<li>${esc(i)}</li>`).join('')}</ol>${open ? `<div class="field"><label>إفادتك</label><textarea class="in" id="acSt" rows="5">${esc(x.statement)}</textarea></div><label class="ac-chk"><input type="checkbox" id="acOk"> أقرّ بصحة إفادتي وأوقّع إلكترونياً</label><div class="row" style="margin-top:10px"><button class="btn ok" id="acGo">إرسال الإفادة</button></div>` : `<div class="sec-box" style="white-space:pre-wrap">${esc(x.statement || '—')}</div>${x.principal_opinion ? `<p><b>رأي المدير:</b> ${esc(x.principal_opinion)}</p>` : ''}`}`, {});
      const r = m.el, go = $('#acGo', r); if (go) go.onclick = e => A.run(e.currentTarget, async () => { if (!$('#acOk', r).checked) throw new Error('أكّد الإقرار والتوقيع'); const t = $('#acSt', r).value.trim(); if (!t) throw new Error('اكتب إفادتك'); await api.rpc('acct_answer', { p_id: x.id, p_statement: t }); A.toast('أُرسلت إفادتك', 'ok'); m.close(); A.myAcct(el); }); });
  };
})();
