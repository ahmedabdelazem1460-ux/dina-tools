/* نموذج المساءلة (عام): يُعدّه المسؤول عن تقصير أو تأخر أو عدم تسجيل التزام (إشراف/مناوبة/خطة…)،
   يُرسل للمعلم فيكتب إفادته ويوقّع، ثم يُسجَّل الإجراء الإداري ورأي المدير. الحالات: مسودة ← مُرسل ← أفاد ← قرار.
   جدول accountability (sql/126). صفحة V.accountability للمسؤولين، وبطاقة A.myAcct في صفحة المعلم (مفتاح acct). */
(function () {
  const A = window.APP, V = window.VIEWS; if (!A) return;
  const { S, api, $, $$, esc, AR, I } = A;
  const ST = { raised: ['مرفوعة للمراجعة', 'st-submitted'], draft: ['مسودة', 'st-empty'], sent: ['بانتظار إفادة المعلم', 'st-returned'], answered: ['أفاد المعلم', 'st-submitted'], decided: ['صدر القرار', 'st-approved'], dismissed: ['حُفظت دون إجراء', 'st-empty'] };
  const KIND = { acct: ['مساءلة', '#B03A2E'], violation: ['مخالفة', '#C0392B'], proposal: ['اقتراح', '#1F6FB2'] };
  const kindPill = k => { const v = KIND[k || 'acct'] || KIND.acct; return `<span class="ac-kind" style="--kc:${v[1]}">${v[0]}</span>`; };
  const secNm = id => ((S.allSections || S.sections || []).find(x => x.id === id) || {}).name || '';
  const KINDS = [['verbal', 'تنبيه شفهي'], ['written', 'تنبيه خطي'], ['notice', 'لفت نظر']];
  const DAY = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const today = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
  // متابعو المساءلات (المدير الأكاديمي ومدير المدرسة…): يحددهم المالك في «النموذج الأساسي» — schools.settings.acct.leads
  const leads = () => { const l = (((S.school || {}).settings || {}).acct || {}).leads; return Array.isArray(l) ? l : []; };
  const lead = () => !!(S.me && leads().includes(S.me.id));
  A.acctLead = lead;
  const mgr = () => !!(S.me && (S.me.is_owner || lead() || A.perm('structure') || (A.hasModule && (A.hasModule('supervision') || A.hasModule('attendance')))));
  const canPage = () => (mgr() && (!A.tfeat || S.me.is_owner || lead() || A.tfeat('acct'))) || !!(S.me && S._acctAssigned);
  // رافع المساءلات: مدير المناوبة والمتابعون ومن يحددهم المالك (settings.acct.raisers)
  const raiser = () => !!(S.me && (mgr() || A.perm('timetable_edit') || ((((S.school || {}).settings || {}).acct || {}).raisers || []).includes(S.me.id)));
  A.acctRaiser = raiser;
  A.I.accountability = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>';
  if (A.NAV && !A.NAV.some(n => n[0] === 'accountability')) { const i = A.NAV.findIndex(n => n[0] === 'duty'); A.NAV.splice(i < 0 ? A.NAV.length : i + 1, 0, ['accountability', 'المساءلات', () => canPage()]); }
  if (!document.getElementById('acctcss')) { const st = document.createElement('style'); st.id = 'acctcss'; st.textContent = `
.ac-card{border:1.5px solid #DCE7F3;border-radius:14px;background:#fff;padding:12px 14px;margin-bottom:10px}.ac-card.mine{border-color:#E2B24A;background:#FFFBF0}
.ac-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between}.ac-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}
.ac-chk{display:inline-flex;gap:6px;align-items:center;margin-inline-end:14px}
.ac-sec{border:1.5px solid #DCE7F3;border-radius:14px;padding:8px 12px 12px;margin:10px 0}.ac-sec legend{font-weight:800;color:#082B5A;padding:0 6px}.ac-sg{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.ac-leads{max-height:220px;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:2px 8px}.ac-leads label{padding:3px 6px;border-radius:8px}.ac-leads label:hover{background:#F2F8FD}
.ac-pop{text-align:center}.ac-pop .ic{font-size:44px;line-height:1}.ac-pop h3{color:#082B5A;margin:6px 0}.ac-new{display:inline-block;background:#C0392B;color:#fff;border-radius:999px;font-size:11px;padding:1px 8px;margin-inline-start:6px}
.ac-kind{display:inline-block;border:1.5px solid var(--kc);color:var(--kc);border-radius:999px;font-size:11.5px;font-weight:800;padding:0 9px;margin-inline-start:6px;background:#fff}
.ac-card.raised{border-inline-start:5px solid #1F6FB2}.ac-card.fwd{background:#F5FAFF}.ac-sec-chip{display:inline-block;font-size:11px;background:#EEF3FA;color:#082B5A;border-radius:6px;padding:0 6px;margin-inline-start:6px}
.ac-thread{display:grid;gap:6px;margin:6px 0}.ac-msg{border:1px solid #DCE7F3;border-radius:10px;padding:7px 10px;background:#FAFCFF}.ac-msg.fw{background:#FFF8E6;border-color:#F0D58A}.ac-msg b{color:#082B5A}.ac-msg time{color:#6B7F99;font-size:11.5px;margin-inline-start:6px}
.ac-raise-k{display:flex;gap:8px;flex-wrap:wrap}.ac-raise-k label{flex:1;min-width:130px;border:1.5px solid #DCE7F3;border-radius:12px;padding:8px 10px;cursor:pointer}.ac-raise-k input:checked+span{color:#082B5A;font-weight:800}.ac-raise-k label:has(input:checked){border-color:#3AB1DB;background:#F2FAFE}
.ac-raised-box{border:1.5px dashed #1F6FB2;background:#F5FAFF;border-radius:12px;padding:8px 12px;margin-bottom:8px}
.ac-form{line-height:1.8}.ac-mine{border:2px solid #E2B24A;background:#FFFBF0;border-radius:12px;padding:10px 12px}.ac-it{display:flex;gap:6px;margin-bottom:6px}.ac-it input{flex:1}
`; document.head.appendChild(st); }
  const dayName = iso => iso ? DAY[A.parseDate(iso).getDay()] : '';
  const principal = () => (S.school && S.school.settings && S.school.settings.principal_name) || '';
  const staffOpts = sel => (S.staff || []).filter(x => x.active !== false).sort((a, b) => (a.full_name || '').localeCompare(b.full_name || '', 'ar')).map(x => `<option value="${x.id}" ${x.id === sel ? 'selected' : ''}>${esc(x.full_name || A.personName(x.id))}</option>`).join('');

  // ---- النموذج الأساسي (أسماء الموقّعين ونص التمهيد) — يُعدَّل من الصفحة ويبقى قابلاً للتعديل في كل نموذج ----
  const DEFS = () => Object.assign({ academic_name: '', academic_role: 'المدير الأكاديمي', principal_name: principal() || (window.DinaBrand && DinaBrand.sig ? DinaBrand.sig('principal') : '') || '', principal_role: 'مدير المدرسة',
    intro: 'نظراً لما لوحظ من تقصير في أداء المهام الوظيفية من قبل المعلم المذكور أعلاه، فقد تم تسجيل المخالفات التالية:' }, ((S.school || {}).settings || {}).acct || {});
  const own = () => !!(S.me && S.me.is_owner && !S.realMe);
  const fdt = d => d ? A.dmy(new Date(d)) : '……………';
  const sigImg = (src, h) => src ? `<img src="${esc(src)}" alt="توقيع" style="height:${h || 46}px;max-width:180px;object-fit:contain">` : '<span style="color:#8BA0BC">……………………</span>';
  async function mySig() { try { const [r] = await api.list('staff_signatures', { staff_id: S.me.id }); if (r && r.img) return r.img; } catch (_) { } if (!A.formsSigModal) return null; return await new Promise(res => A.formsSigModal(img => res(img || null))); }
  async function principalSig() { if (own() && A.dsig) { try { await A.dsig.load(); const L = A.dsig.list() || []; const p = L.find(x => x.img && /مدير المدرسة|قائد المدرسة/.test((x.title || '') + (x.keys || ''))) || L.find(x => x.img); if (p) return { img: p.img, name: p.name || '' }; } catch (_) { } } const img = await mySig(); return img ? { img, name: '' } : null; }

  // ---- النموذج الرسمي (للطباعة ولعرض المعلم) ----
  function formHtml(a, o) {
    o = o || {}; const nm = A.personName(a.staff_id), by = a.reporter_name || A.personName(a.created_by), act = a.action || { kinds: [] }, D = DEFS(), ac = a.academic || {}, pr = a.principal || {};
    const box = (on, t) => `<span style="display:inline-block;margin-inline-end:22px"><span style="display:inline-block;width:13px;height:13px;border:1.5px solid #082B5A;vertical-align:middle;margin-inline-end:6px;text-align:center;line-height:11px;font-size:12px">${on ? '✓' : ''}</span>${t}</span>`;
    const cell = (k, v) => `<td style="border:1px solid #9aa9bd;padding:7px 10px;background:#EEF3FA;font-weight:700;width:14%">${k}</td><td style="border:1px solid #9aa9bd;padding:7px 10px">${v || ''}</td>`;
    const h3 = t => `<h3 style="color:#082B5A;margin:14px 0 4px;border-bottom:2px solid #3AB1DB;padding-bottom:3px">${t}</h3>`;
    const sigRow = (role, name, sig, at) => `<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:14px;flex-wrap:wrap;margin-top:8px"><span>${esc(role)}: <b>${esc(name || '……………………')}</b></span><span>التوقيع: ${sigImg(sig)}</span><span>التاريخ: <b>${fdt(at)}</b></span></div>`;
    return `<div style="text-align:center;font-weight:800;color:#082B5A;margin-bottom:6px">المملكة العربية السعودية — وزارة التعليم<br>الإدارة العامة للتعليم بمحافظة جدة<br>${esc((S.school && S.school.name) || '')}</div>
<h2 style="text-align:center;margin:10px 0;color:#082B5A">مساءلة</h2>
<table style="width:100%;border-collapse:collapse;font-size:14px"><tr>${cell('اسم المعلم', esc(nm))}${cell('رقم الهوية', esc(a.t_nid))}</tr><tr>${cell('التخصص', esc(a.t_spec))}${cell('المرحلة الدراسية', esc(a.stage))}</tr><tr>${cell('اليوم', dayName(a.incident_date))}${cell('التاريخ', a.incident_date ? A.dmy(A.parseDate(a.incident_date)) : '')}</tr><tr>${cell('مسؤول وجهة الرصد', esc(by))}${cell('صفته', esc(a.reporter_role))}</tr></table>
${h3('موضوع المساءلة')}<p style="margin:0 0 6px">${esc(D.intro)}</p>
<ol style="line-height:2;margin:0 0 8px">${(a.items || []).map(x => `<li>${esc(x)}</li>`).join('') || '<li>—</li>'}</ol>
${h3('إفادة المعلم')}${o.teacherBox || `<div style="border:1px solid #9aa9bd;border-radius:6px;min-height:80px;padding:8px;white-space:pre-wrap">${esc(a.statement || '')}</div>${sigRow('المعلم', nm, a.t_sig || null, a.statement_at)}${a.signed && !a.t_sig ? '<div style="font-size:12px;color:#4D6A8F">(وُقّعت إلكترونياً بالإقرار)</div>' : ''}`}
${h3('توصية / رد ' + (ac.role || D.academic_role))}<div style="border:1px solid #9aa9bd;border-radius:6px;min-height:60px;padding:8px;white-space:pre-wrap">${esc(ac.text || '')}</div>
<p style="margin:8px 0 0"><b>الإجراء الإداري المقترح:</b> ${KINDS.map(([k, t]) => box((act.kinds || []).includes(k), t)).join('')}${box(!!act.other, 'أخرى ' + (act.other ? esc(act.other) : '………………'))}</p>
${sigRow(ac.role || D.academic_role, ac.name || D.academic_name, ac.sig, ac.at)}
${h3('القرار النهائي — ' + (pr.role || D.principal_role))}<div style="border:1px solid #9aa9bd;border-radius:6px;min-height:60px;padding:8px;white-space:pre-wrap">${esc(a.principal_opinion || '')}</div>
${sigRow(pr.role || D.principal_role, pr.name || act.principal || D.principal_name, pr.sig, pr.at || a.decided_at)}`;
  }
  function printForm(a) { A.printDoc('مساءلة — ' + A.personName(a.staff_id), '', formHtml(a), false); }
  A.acctPrint = printForm;

  // ---- المحرر (للمسؤولين: كل شيء قابل للتعديل) ----
  A.acctNew = function (pre) { pre = pre || {}; const D = DEFS(); editor(Object.assign({ id: null, staff_id: '', subject: '', items: [''], source: {}, t_nid: '', t_spec: '', stage: '', incident_date: today(), reporter_name: (S.me && S.me.full_name) || '', reporter_role: D.academic_role, status: 'draft', action: { kinds: [], other: '', principal: D.principal_name }, principal_opinion: '', academic: { name: D.academic_name || (S.me && S.me.full_name) || '', role: D.academic_role }, principal: { name: D.principal_name, role: D.principal_role } }, pre || {}), pre._after); };
  function editor(a, after) {
    const D = DEFS(), ac = Object.assign({ name: D.academic_name, role: D.academic_role }, a.academic || {}), pr = Object.assign({ name: (a.action || {}).principal || D.principal_name, role: D.principal_role }, a.principal || {});
    const isLead = !!(S.me && (S.me.is_owner || lead() || mgr()));
    const raisedBox = a.id && (a.status === 'raised' || a.raise_note || a.kind && a.kind !== 'acct') ? `<div class="ac-raised-box"><b>رُفعت من: ${esc(a.reporter_name || A.personName(a.created_by) || '')}</b> ${kindPill(a.kind)}${a.section_id ? `<span class="ac-sec-chip">${esc(secNm(a.section_id))}</span>` : ''}${a.raise_note ? `<div class="small" style="margin-top:4px;white-space:pre-wrap">${esc(a.raise_note)}</div>` : ''}${a.status === 'raised' ? '<div class="small muted" style="margin-top:4px">لا تظهر للمعلم حتى تعتمدها وترسلها، أو تحفظها دون إجراء.</div>' : ''}</div>` : '';
    const fwdBox = a.id && isLead ? `<fieldset class="ac-sec"><legend>التحويل والردود</legend>
        <div class="ac-sg"><label class="small" for="acFw">تحويل إلى</label><select class="in" id="acFw" style="width:auto;min-width:200px"><option value="">— بلا تحويل —</option>${staffOpts(a.assignee)}</select><input class="in" id="acFwN" placeholder="ملاحظة للتحويل (اختياري)" style="flex:1;min-width:160px"><button class="btn ghost sm" id="acFwGo" type="button">${a.assignee ? 'تحديث التحويل' : 'تحويل'}</button></div>
        ${a.assignee ? `<p class="small muted" style="margin:4px 0 0">محوّلة حالياً إلى: <b>${esc(A.personName(a.assignee))}</b></p>` : ''}` : (a.id ? '<fieldset class="ac-sec"><legend>الردود</legend>' : '');
    const thread = a.id ? `<div class="ac-thread" id="acTh">${(a.notes || []).map(n => `<div class="ac-msg ${n.kind === 'forward' ? 'fw' : ''}"><b>${esc(n.name || A.personName(n.by))}</b><time>${n.at ? esc(A.fmtDT ? A.fmtDT(n.at) : new Date(n.at).toLocaleString('ar-SA')) : ''}</time><div style="white-space:pre-wrap">${esc(n.text || '')}</div></div>`).join('') || '<p class="small muted" style="margin:0">لا ردود بعد. يرد هنا مدير المدرسة والمدير الأكاديمي ومن حُوّلت إليه.</p>'}</div>
        <div class="ac-sg"><textarea class="in" id="acNt" rows="2" placeholder="اكتب ردك أو توجيهك…" style="flex:1;min-width:220px"></textarea><button class="btn sm" id="acNtGo" type="button">إرسال الرد</button></div></fieldset>` : '';
    const m = A.modal(`<h3 style="margin-top:0">${a.id ? (a.status === 'raised' ? (KIND[a.kind] || KIND.acct)[0] + ' مرفوعة' : 'نموذج مساءلة') : 'مساءلة جديدة'} ${ST[a.status] ? `<span class="pill ${ST[a.status][1]}">${ST[a.status][0]}</span>` : ''}</h3>${raisedBox}
      <div class="ac-k"><div class="field"><label>المعلم</label><select class="in" id="acT" ${a.id ? 'disabled' : ''}><option value="">— اختر —</option>${staffOpts(a.staff_id)}</select></div>
      <div class="field"><label>تاريخ الواقعة</label><input type="date" class="in" id="acD" value="${a.incident_date || ''}"></div>
      <div class="field"><label>رقم الهوية</label><input class="in" id="acN" value="${esc(a.t_nid)}" inputmode="numeric"></div>
      <div class="field"><label>التخصص</label><input class="in" id="acS" value="${esc(a.t_spec)}"></div>
      <div class="field"><label>المرحلة الدراسية</label><input class="in" id="acG" value="${esc(a.stage)}"></div>
      <div class="field"><label>مسؤول الرصد</label><input class="in" id="acR" value="${esc(a.reporter_name)}"></div>
      <div class="field"><label>صفته</label><input class="in" id="acRo" value="${esc(a.reporter_role)}" placeholder="مثال: المدير الأكاديمي"></div></div>
      <div class="field"><label>المخالفات المسجّلة (موضوع المساءلة)</label><div id="acI">${(a.items.length ? a.items : ['']).map(x => `<div class="ac-it"><input class="in" value="${esc(x)}"><button class="btn ghost sm" data-rmi title="حذف">✕</button></div>`).join('')}</div><button class="btn ghost sm" id="acAdd">＋ مخالفة</button></div>
      <fieldset class="ac-sec"><legend>١) إفادة المعلم <span class="small muted">(يكتبها المعلم وحده من صفحته ويوقّع)</span></legend>${a.statement ? `<div class="sec-box" style="white-space:pre-wrap">${esc(a.statement)}</div><div class="small muted" style="margin-top:4px">${a.statement_at ? 'بتاريخ ' + A.dmy(new Date(a.statement_at)) : ''} ${a.t_sig ? sigImg(a.t_sig, 36) : a.signed ? '— موقّعة بالإقرار' : ''}</div>` : '<p class="small muted" style="margin:0">لم يُفد المعلم بعد.</p>'}</fieldset>
      <fieldset class="ac-sec"><legend>٢) توصية / رد المدير الأكاديمي</legend>
        <div class="ac-k"><div class="field"><label for="acAn">الاسم</label><input class="in" id="acAn" value="${esc(ac.name || '')}"></div><div class="field"><label for="acAr">الصفة</label><input class="in" id="acAr" value="${esc(ac.role || '')}"></div></div>
        <div class="field"><label for="acAc">التوصية / الرد</label><textarea class="in" id="acAc" rows="3">${esc(ac.text || '')}</textarea></div>
        <div class="field"><label>الإجراء الإداري المقترح</label><div>${KINDS.map(([k, t]) => `<label class="ac-chk"><input type="checkbox" data-k="${k}" ${((a.action || {}).kinds || []).includes(k) ? 'checked' : ''}>${t}</label>`).join('')}<label class="ac-chk">أخرى <input class="in" id="acO" value="${esc((a.action || {}).other || '')}" style="width:200px"></label></div></div>
        <div class="ac-sg"><button class="btn ghost sm" id="acAS">✍️ ${ac.sig ? 'تغيير التوقيع' : 'توقيع المدير الأكاديمي'}</button><span id="acASv">${ac.sig ? sigImg(ac.sig, 40) : ''}</span>${ac.sig ? '<button class="btn ghost sm" id="acASx">إزالة</button>' : ''}</div></fieldset>
      <fieldset class="ac-sec"><legend>٣) القرار النهائي — مدير المدرسة</legend>
        <div class="ac-k"><div class="field"><label for="acP">اسم مدير المدرسة</label><input class="in" id="acP" value="${esc(pr.name || '')}"></div><div class="field"><label for="acPr2">الصفة</label><input class="in" id="acPr2" value="${esc(pr.role || '')}"></div></div>
        <div class="field"><label for="acOp">القرار</label><textarea class="in" id="acOp" rows="3">${esc(a.principal_opinion)}</textarea></div>
        <div class="ac-sg"><button class="btn ghost sm" id="acPS">✍️ ${pr.sig ? 'تغيير التوقيع' : 'توقيع مدير المدرسة'}</button><span id="acPSv">${pr.sig ? sigImg(pr.sig, 40) : ''}</span>${pr.sig ? '<button class="btn ghost sm" id="acPSx">إزالة</button>' : ''}</div></fieldset>
      ${fwdBox}${thread}
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:10px">${!a.id || a.status === 'draft' || a.status === 'raised' ? `<button class="btn ok" id="acSend">📤 ${a.status === 'raised' ? 'اعتماد وإرسال للمعلم' : 'إرسال للمعلم فوراً'}</button><button class="btn ghost" id="acSave">حفظ كمسودة</button>${a.status === 'raised' ? '<button class="btn ghost" id="acDis">حفظ دون إجراء</button>' : ''}` : '<button class="btn" id="acSave">حفظ</button>'}${a.id && a.status !== 'decided' ? '<button class="btn warn" id="acDec">اعتماد القرار النهائي (إغلاق)</button>' : ''}${a.id && a.status === 'decided' ? '<button class="btn ghost" id="acReo">إعادة فتح للتعديل</button>' : ''}<button class="btn ghost" id="acPr">طباعة / معاينة النموذج</button>${a.id ? '<button class="btn ghost" id="acDel" style="color:var(--bad)">حذف</button>' : ''}</div>`, { cls: 'wide' });
    const root = m.el;
    const get = () => {
      const row = { staff_id: $('#acT', root).value, incident_date: $('#acD', root).value || null, t_nid: $('#acN', root).value.trim(), t_spec: $('#acS', root).value.trim(), stage: $('#acG', root).value.trim(), reporter_name: $('#acR', root).value.trim(), reporter_role: $('#acRo', root).value.trim(),
        items: $$('#acI input', root).map(i => i.value.trim()).filter(Boolean), action: { kinds: $$('[data-k]', root).filter(c => c.checked).map(c => c.dataset.k), other: $('#acO', root).value.trim(), principal: $('#acP', root).value.trim() }, principal_opinion: $('#acOp', root).value.trim(),
        academic: Object.assign({}, ac, { name: $('#acAn', root).value.trim(), role: $('#acAr', root).value.trim(), text: $('#acAc', root).value.trim() }), principal: Object.assign({}, pr, { name: $('#acP', root).value.trim(), role: $('#acPr2', root).value.trim() }) };
      row.subject = row.items[0] || 'مساءلة'; return row;
    };
    const save = async () => { const row = get(); if (!row.staff_id) throw new Error('اختر المعلم'); if (!row.items.length) throw new Error('أضف مخالفة واحدة على الأقل');
      if (a.id) { await api.upd('accountability', a.id, row); Object.assign(a, row); return a.id; }
      const r = await api.ins('accountability', [Object.assign({ school_id: S.school.id, section_id: S.sectionId, source: a.source || {}, status: 'draft', ...(api.demo ? { created_by: S.me.id, created_at: new Date().toISOString(), statement: '', signed: false } : {}) }, row)]); const id = (r && (r[0] || r).id) || null; a.id = id; return id; };
    const done = () => { m.close(); if (after) after(); };
    const nowI = () => new Date().toISOString();
    $('#acAS', root).onclick = async () => { const img = await mySig(); if (!img) return; ac.sig = img; ac.at = nowI(); ac.by = S.me.id; $('#acASv', root).innerHTML = sigImg(img, 40); A.toast('أُضيف التوقيع — احفظ النموذج', 'ok'); };
    $('#acPS', root).onclick = async () => { const p = await principalSig(); if (!p) return; pr.sig = p.img; pr.at = nowI(); pr.by = S.me.id; if (p.name && !$('#acP', root).value.trim()) $('#acP', root).value = p.name; $('#acPSv', root).innerHTML = sigImg(p.img, 40); A.toast('أُضيف توقيع مدير المدرسة — احفظ النموذج', 'ok'); };
    const ax = $('#acASx', root); if (ax) ax.onclick = () => { delete ac.sig; delete ac.at; $('#acASv', root).innerHTML = ''; ax.remove(); };
    const px = $('#acPSx', root); if (px) px.onclick = () => { delete pr.sig; delete pr.at; $('#acPSv', root).innerHTML = ''; px.remove(); };
    $('#acAdd', root).onclick = () => { const d = document.createElement('div'); d.className = 'ac-it'; d.innerHTML = '<input class="in"><button class="btn ghost sm" data-rmi>✕</button>'; $('#acI', root).appendChild(d); d.querySelector('input').focus(); };
    root.addEventListener('click', e => { const b = e.target.closest('[data-rmi]'); if (b && $$('#acI .ac-it', root).length > 1) b.parentNode.remove(); });
    $('#acSave', root).onclick = e => A.run(e.currentTarget, async () => { await save(); if (a.status === 'raised') { await api.upd('accountability', a.id, { status: 'draft' }); A.toast('حُفظت مسودة — لم تُرسل للمعلم بعد', 'ok'); } else A.toast(a.status === 'draft' || !a.status ? 'حُفظت المسودة' : 'حُفظ النموذج', 'ok'); done(); });
    const dis = $('#acDis', root); if (dis) dis.onclick = e => A.run(e.currentTarget, async () => { if (!(await A.confirmBox('حفظ المرفوعة دون إجراء؟ لن تصل للمعلم، وتبقى في السجل.', 'حفظ دون إجراء'))) return; await save(); await api.upd('accountability', a.id, { status: 'dismissed' }); A.toast('حُفظت دون إجراء', 'ok'); done(); });
    const fw = $('#acFwGo', root); if (fw) fw.onclick = e => A.run(e.currentTarget, async () => { const to = $('#acFw', root).value || null, note = $('#acFwN', root).value.trim();
      if (api.demo) { const nm = to ? A.personName(to) : ''; const n = { by: S.me.id, name: S.me.full_name, kind: 'forward', at: new Date().toISOString(), text: to ? 'حُوّلت إلى ' + nm + (note ? ' — ' + note : '') : 'أُلغي التحويل' }; a.notes = (a.notes || []).concat(n); await api.upd('accountability', a.id, { assignee: to, notes: a.notes }); }
      else await api.rpc('acct_forward', { p_id: a.id, p_to: to, p_note: note });
      A.toast(to ? 'حُوّلت إلى ' + A.personName(to) + ' ووصله إشعار' : 'أُلغي التحويل', 'ok'); done(); });
    const nt = $('#acNtGo', root); if (nt) nt.onclick = e => A.run(e.currentTarget, async () => { const t = $('#acNt', root).value.trim(); if (!t) throw new Error('اكتب الرد');
      let n; if (api.demo) { n = { by: S.me.id, name: S.me.full_name, text: t, at: new Date().toISOString(), kind: 'note' }; a.notes = (a.notes || []).concat(n); await api.upd('accountability', a.id, { notes: a.notes }); } else { n = await api.rpc('acct_note', { p_id: a.id, p_text: t }); a.notes = (a.notes || []).concat(n || []); }
      $('#acNt', root).value = ''; $('#acTh', root).insertAdjacentHTML('beforeend', `<div class="ac-msg"><b>${esc(S.me.full_name || '')}</b><time>الآن</time><div style="white-space:pre-wrap">${esc(t)}</div></div>`); const ph = $('#acTh p.muted', root); if (ph) ph.remove(); A.toast('أُرسل الرد ووصل للأطراف', 'ok'); });
    const sd = $('#acSend', root); if (sd) sd.onclick = e => A.run(e.currentTarget, async () => { const id = await save(); if (api.demo) await api.upd('accountability', id, { status: 'sent' }); else await api.rpc('acct_send', { p_id: id }); A.toast('أُرسلت المساءلة — تظهر للمعلم فوراً في حسابه وتصله إشعاراً', 'ok'); done(); });
    const dc = $('#acDec', root); if (dc) dc.onclick = e => A.run(e.currentTarget, async () => { const row = get(); if (!row.principal_opinion) throw new Error('اكتب القرار النهائي لمدير المدرسة'); await save(); await api.upd('accountability', a.id, { status: 'decided', decided_at: nowI(), decided_by: S.me.id }); A.toast('اعتُمد القرار النهائي', 'ok'); done(); });
    const ro2 = $('#acReo', root); if (ro2) ro2.onclick = e => A.run(e.currentTarget, async () => { await api.upd('accountability', a.id, { status: a.statement ? 'answered' : 'sent' }); A.toast('أُعيد فتح النموذج', 'ok'); done(); });
    $('#acPr', root).onclick = () => printForm(Object.assign({}, a, get()));
    const dl = $('#acDel', root); if (dl) dl.onclick = async () => { if (await A.confirmBox('حذف نموذج المساءلة نهائياً؟', 'حذف', true)) { await api.del('accountability', a.id); done(); } };
  }

  // قائمة اختيار المتابعين: المحددون سابقاً، وإلا المالك ومن يطابق اسمه المدير الأكاديمي/مدير المدرسة في النموذج الأساسي
  function leadPick() {
    const D = DEFS(), cur = leads(), nk = v => (A.normKey ? A.normKey(v || '') : (v || '')).replace(/^(أ|ا)\s*\.?\s*/, '');
    const names = [D.principal_name, D.academic_name].map(nk).filter(Boolean);
    return (S.staff || []).filter(x => x.active !== false).map(x => { const n = x.full_name || A.personName(x.id);
      return { id: x.id, n, on: cur.length ? cur.includes(x.id) : (x.is_owner || names.some(k => k && nk(n).includes(k))) }; })
      .sort((a, b) => (b.on - a.on) || a.n.localeCompare(b.n, 'ar'));
  }
  // إعداد النموذج الأساسي (للمالك): أسماء الموقّعين وصفاتهم ونص التمهيد
  function baseDialog(after) {
    const D = DEFS(), m = A.modal(`<h3 style="margin-top:0">⚙️ النموذج الأساسي للمساءلة</h3><p class="small muted">تُعبّأ هذه القيم تلقائياً في كل نموذج جديد، ويمكن تعديلها داخل أي نموذج.</p>
      <div class="ac-k"><div class="field"><label for="bdAn">اسم المدير الأكاديمي</label><input class="in" id="bdAn" value="${esc(D.academic_name)}"></div><div class="field"><label for="bdAr">صفته</label><input class="in" id="bdAr" value="${esc(D.academic_role)}"></div>
      <div class="field"><label for="bdPn">اسم مدير المدرسة</label><input class="in" id="bdPn" value="${esc(D.principal_name)}"></div><div class="field"><label for="bdPr">صفته</label><input class="in" id="bdPr" value="${esc(D.principal_role)}"></div></div>
      <div class="field"><label for="bdI">نص التمهيد لموضوع المساءلة</label><textarea class="in" id="bdI" rows="3">${esc(D.intro)}</textarea></div>
      <fieldset class="ac-sec"><legend>متابعو المساءلات</legend><p class="small muted" style="margin:0 0 6px">يظهر لهم بند «المساءلات» موحّداً بكل نماذج المدرسة، وتصلهم الإشعارات فوراً عند إرسال أي مساءلة وعند إفادة المعلم وعند اعتماد القرار (مثل المدير الأكاديمي ومدير المدرسة).</p>
        <input class="in" id="bdLq" placeholder="ابحث باسم الموظف…" style="margin-bottom:6px"><div id="bdL" class="ac-leads">${leadPick().map(x => `<label class="ac-chk" data-n="${esc(A.normKey ? A.normKey(x.n) : x.n)}"><input type="checkbox" value="${x.id}" ${x.on ? 'checked' : ''}>${esc(x.n)}</label>`).join('')}</div></fieldset>
      <button class="btn" id="bdGo">حفظ النموذج الأساسي</button>`);
    $('#bdLq', m.el).oninput = e => { const q = A.normKey ? A.normKey(e.target.value) : e.target.value; $$('#bdL label', m.el).forEach(l => { l.style.display = !q || l.dataset.n.includes(q) ? '' : 'none'; }); };
    $('#bdGo', m.el).onclick = e => A.run(e.currentTarget, async () => { const acct = { academic_name: $('#bdAn', m.el).value.trim(), academic_role: $('#bdAr', m.el).value.trim() || 'المدير الأكاديمي', principal_name: $('#bdPn', m.el).value.trim(), principal_role: $('#bdPr', m.el).value.trim() || 'مدير المدرسة', intro: $('#bdI', m.el).value.trim() || DEFS().intro, leads: $$('#bdL input:checked', m.el).map(i => i.value) };
      const settings = { ...(S.school.settings || {}), acct }; const r = await api.updateSchool(S.school.id, { settings }); S.school.settings = (r && r.settings) || settings; A.toast('حُفظ النموذج الأساسي', 'ok'); m.close(); after && after(); });
  }

  // ---- الصفحة (بند موحّد لكل مساءلات المدرسة: المالك ومتابعو المساءلات ومن يملك الصلاحية) ----
  V.accountability = async function (root) {
    if (!canPage()) { root.innerHTML = ''; location.hash = '#/home'; return; }
    const f = A.LS.get('ac_f') || '', ft = A.LS.get('ac_t') || '';
    // نطاق الأقسام: القسم الحالي افتراضياً، و«كل الأقسام» أو قسم بعينه لمن يرى أكثر من قسم
    const secs = (S.allSections || S.sections || []).filter(x => x.school_id === S.school.id || !x.school_id), multi = (S.me.is_owner || lead() || (A.xsecOK && A.xsecOK())) && secs.length > 1;
    let sc = A.LS.get('ac_sc') || 'cur'; if (!multi) sc = 'cur'; const scId = sc === 'cur' ? S.sectionId : sc;
    const all0 = await api.list('accountability', { school_id: S.school.id }, { order: 'created_at', desc: true }).catch(() => []);
    const all = all0.filter(x => sc === 'all' || !x.section_id || x.section_id === scId || (!multi && !S.me.is_owner));
    const L = all.filter(x => (!f || x.status === f) && (!ft || x.staff_id === ft));
    const tids = [...new Set(all.map(x => x.staff_id))].sort((a, b) => A.personName(a).localeCompare(A.personName(b), 'ar'));
    const fresh = x => x.status === 'answered' && Date.now() - new Date(x.statement_at || x.updated_at || 0) < 2 * 864e5;
    root.innerHTML = `<div class="card"><div class="ac-row"><h2 style="margin:0">المساءلات</h2><span class="row" style="gap:6px">${own() ? '<button class="btn ghost sm" id="acBase">⚙️ النموذج الأساسي والمتابعون</button>' : ''}<button class="btn" id="acN2">＋ مساءلة جديدة</button></span></div>
      <p class="small muted" style="margin:6px 0 10px">المساءلات والمخالفات والاقتراحات المرفوعة في مكان واحد. المرفوعة لا تظهر للمعلم حتى تعتمدها وترسلها، ويمكن تحويلها لمساعد والرد عليها.</p>
      ${multi ? `<div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:8px;align-items:center"><span class="small muted">النطاق:</span>${[['cur', 'القسم الحالي'], ['all', 'كل الأقسام'], ...secs.filter(x => x.id !== S.sectionId).map(x => [x.id, x.name])].map(([k, t]) => `<button class="btn ${sc === k ? '' : 'ghost'} sm" data-sc="${k}">${esc(t)} <span class="small">(${AR(k === 'all' ? all0.length : all0.filter(x => x.section_id === (k === 'cur' ? S.sectionId : k)).length)})</span></button>`).join('')}</div>` : ''}
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:10px;align-items:center">${[['', 'الكل'], ...Object.entries(ST).map(([k, v]) => [k, v[0]])].map(([k, t]) => `<button class="btn ${f === k ? '' : 'ghost'} sm" data-f="${k}">${t} (${AR(k ? all.filter(x => x.status === k).length : all.length)})</button>`).join('')}
        ${tids.length > 1 ? `<label class="sr-only" for="acFt">المعلم</label><select class="in" id="acFt" style="width:auto;min-width:180px"><option value="">كل المعلمين</option>${tids.map(id => `<option value="${id}" ${id === ft ? 'selected' : ''}>${esc(A.personName(id))} (${AR(all.filter(x => x.staff_id === id).length)})</option>`).join('')}</select>` : ''}</div>
      <div id="acList">${L.map(x => `<div class="ac-card ${x.status === 'raised' ? 'raised' : ''} ${x.assignee ? 'fwd' : ''}"><div class="ac-row"><span><b>${esc(A.personName(x.staff_id))}</b>${kindPill(x.kind)}${x.status === 'raised' ? '<span class="ac-new" style="background:#1F6FB2">بانتظار قرارك</span>' : ''}${fresh(x) ? '<span class="ac-new">إفادة جديدة</span>' : ''}${(multi && x.section_id) ? `<span class="ac-sec-chip">${esc(secNm(x.section_id))}</span>` : ''} · ${x.incident_date ? A.dmy(A.parseDate(x.incident_date)) : ''}<br><span class="small">${esc(x.subject)}</span>${x.created_by ? `<br><span class="small muted">${x.status === 'raised' ? 'رفعها' : 'أعدّها'}: ${esc(x.reporter_name || A.personName(x.created_by))}</span>` : ''}${x.assignee ? `<br><span class="small">محوّلة إلى: <b>${esc(A.personName(x.assignee))}</b></span>` : ''}${(x.notes || []).length ? `<span class="small muted"> · ${AR((x.notes || []).length)} رد</span>` : ''}</span><span><span class="pill ${(ST[x.status] || ST.draft)[1]}">${(ST[x.status] || ST.draft)[0]}</span> <button class="btn ghost sm" data-o="${x.id}">فتح</button></span></div></div>`).join('') || A.emptyBox('لا توجد نماذج', 'ابدأ بـ «مساءلة جديدة» أو من مركز المتابعة أو تقرير «العدالة والالتزام».')}</div></div>`;
    $('#acN2', root).onclick = () => A.acctNew({ _after: () => V.accountability(root) });
    const bb = $('#acBase', root); if (bb) bb.onclick = () => baseDialog(() => V.accountability(root));
    $$('[data-f]', root).forEach(b => b.onclick = () => { A.LS.set('ac_f', b.dataset.f); V.accountability(root); });
    $$('[data-sc]', root).forEach(b => b.onclick = () => { A.LS.set('ac_sc', b.dataset.sc); V.accountability(root); });
    const st = $('#acFt', root); if (st) st.onchange = () => { A.LS.set('ac_t', st.value); V.accountability(root); };
    $$('[data-o]', root).forEach(b => b.onclick = () => editor(all.find(x => x.id === b.dataset.o), () => V.accountability(root)));
  };

  // ---- المعلم: الإفادة والتوقيع (النموذج كاملاً للقراءة، ولا يُفتح له إلا خانة إفادته وتوقيعه) ----
  A.acctAnswer = function (x, after) {
    const open = x.status === 'sent' || x.status === 'answered';
    let sig = x.t_sig || null;
    const tBox = open ? `<div class="ac-mine"><label for="acSt" style="font-weight:800">إفادتك</label><textarea class="in" id="acSt" rows="5" style="width:100%">${esc(x.statement)}</textarea>
      <div class="ac-sg" style="margin-top:6px"><button class="btn ghost sm" id="acSg" type="button">✍️ ${sig ? 'تغيير توقيعي' : 'إضافة توقيعي'}</button><span id="acSgv">${sig ? sigImg(sig, 40) : ''}</span></div>
      <label class="ac-chk" style="margin-top:6px"><input type="checkbox" id="acOk"> أقرّ بصحة إفادتي وأوقّع إلكترونياً</label><div class="row" style="margin-top:8px"><button class="btn ok" id="acGo">إرسال الإفادة</button></div></div>` : null;
    const m = A.modal(`<div class="ac-form">${formHtml(x, tBox ? { teacherBox: tBox } : {})}</div>`, { cls: 'wide' });
    const r = m.el, sgb = $('#acSg', r); if (sgb) sgb.onclick = async () => { const img = await mySig(); if (img) { sig = img; $('#acSgv', r).innerHTML = sigImg(img, 40); } };
    const go = $('#acGo', r); if (go) go.onclick = e => A.run(e.currentTarget, async () => { if (!$('#acOk', r).checked) throw new Error('أكّد الإقرار والتوقيع'); const t = $('#acSt', r).value.trim(); if (!t) throw new Error('اكتب إفادتك');
      if (!sig) { sig = await mySig(); if (!sig) throw new Error('أضف توقيعك'); }
      if (api.demo) await api.upd('accountability', x.id, { statement: t, statement_at: new Date().toISOString(), signed: true, t_sig: sig, status: 'answered' });
      else { try { await api.rpc('acct_answer', { p_id: x.id, p_statement: t, p_sig: sig }); } catch (er) { if (/function|schema cache|acct_answer/i.test(er.message || '')) await api.rpc('acct_answer', { p_id: x.id, p_statement: t }); else throw er; } }
      A.toast('أُرسلت إفادتك', 'ok'); m.close(); after && after(); });
    return m;
  };
  const mine = async () => (await api.list('accountability', { staff_id: S.me.id }, { order: 'created_at', desc: true }).catch(() => [])).filter(x => !['draft', 'raised', 'dismissed'].includes(x.status));
  A.acctMine = mine;

  // ---- رفع مساءلة/مخالفة/اقتراح إلى المدير الأكاديمي (من المناوبة أو من أي مسؤول) ----
  A.acctRaise = function (pre) {
    pre = pre || {}; if (!raiser()) return A.toast('رفع المساءلات متاح للمسؤولين فقط', 'err');
    const D = DEFS(), m = A.modal(`<h3 style="margin-top:0">⬆ رفع إلى ${esc(D.academic_role || 'المدير الأكاديمي')}</h3>
      <p class="small muted" style="margin:0 0 8px">تصل فوراً إلى ${esc(D.academic_role || 'المدير الأكاديمي')} ومتابعي المساءلات، ولا تظهر للمعلم إلا بعد اعتمادها وإرسالها.</p>
      <div class="ac-raise-k" role="radiogroup" aria-label="نوع الرفع">${Object.entries(KIND).map(([k, v], i) => `<label><input type="radio" name="rk" value="${k}" ${(pre.kind || 'acct') === k ? 'checked' : ''}> <span>${v[0]}</span><div class="small muted">${k === 'acct' ? 'طلب مساءلة رسمية' : k === 'violation' ? 'تسجيل مخالفة للعلم والإجراء' : 'اقتراح للنظر فيه'}</div></label>`).join('')}</div>
      <div class="ac-k" style="margin-top:8px"><div class="field"><label for="rkT">المعني</label><select class="in" id="rkT" ${pre.staff_id ? 'disabled' : ''}><option value="">— اختر —</option>${staffOpts(pre.staff_id)}</select></div><div class="field"><label for="rkD">تاريخ الواقعة</label><input type="date" class="in" id="rkD" value="${pre.incident_date || today()}"></div></div>
      <div class="field"><label>الملاحظات المرصودة</label><div id="rkI">${(pre.items && pre.items.length ? pre.items : ['']).map(x => `<div class="ac-it"><input class="in" value="${esc(x)}"><button class="btn ghost sm" data-rmi type="button" aria-label="حذف">✕</button></div>`).join('')}</div><button class="btn ghost sm" id="rkAdd" type="button">＋ ملاحظة</button></div>
      <div class="field"><label for="rkN">توصيتك / تفاصيل إضافية</label><textarea class="in" id="rkN" rows="3" placeholder="مثال: تكرر التأخر هذا الأسبوع، أقترح لفت نظر.">${esc(pre.note || '')}</textarea></div>
      <div class="acts"><button class="btn ok" id="rkGo">رفع الآن</button></div>`);
    const r = m.el;
    $('#rkAdd', r).onclick = () => { const d = document.createElement('div'); d.className = 'ac-it'; d.innerHTML = '<input class="in"><button class="btn ghost sm" data-rmi type="button" aria-label="حذف">✕</button>'; $('#rkI', r).appendChild(d); d.querySelector('input').focus(); };
    r.addEventListener('click', e => { const b = e.target.closest('[data-rmi]'); if (b && $$('#rkI .ac-it', r).length > 1) b.parentNode.remove(); });
    $('#rkGo', r).onclick = e => A.run(e.currentTarget, async () => {
      const staff = pre.staff_id || $('#rkT', r).value, kind = ($('input[name=rk]:checked', r) || {}).value || 'acct', items = $$('#rkI input', r).map(i => i.value.trim()).filter(Boolean), note = $('#rkN', r).value.trim(), day = $('#rkD', r).value || today();
      if (!staff) throw new Error('اختر المعني'); if (!items.length) throw new Error('اكتب ملاحظة واحدة على الأقل');
      const sec = pre.section_id || S.sectionId;
      if (api.demo) await api.ins('accountability', [{ school_id: S.school.id, section_id: sec, staff_id: staff, subject: items[0], items, source: pre.source || {}, incident_date: day, status: 'raised', kind, raise_note: note, reporter_name: S.me.full_name || '', reporter_role: '', created_by: S.me.id, created_at: new Date().toISOString(), notes: [], statement: '', signed: false }]);
      else await api.rpc('acct_raise', { p_staff: staff, p_section: sec, p_kind: kind, p_items: items, p_note: note, p_source: pre.source || {}, p_date: day });
      A.toast(`رُفعت ${(KIND[kind] || KIND.acct)[0]} إلى ${D.academic_role || 'المدير الأكاديمي'} ووصله إشعار فوراً`, 'ok'); m.close(); pre._after && pre._after(); });
  };

  // ---- بطاقة المعلم في صفحته (تظهر متى وُجّهت إليه مساءلة) ----
  A.myAcct = async function (el) {
    if (!el || !S.me) return;
    const L = (await mine()).filter(x => x.status !== 'decided' || Date.now() - new Date(x.decided_at || x.created_at) < 30 * 864e5);
    if (!L.length) { el.innerHTML = ''; return; }
    el.innerHTML = L.map(x => `<div class="ac-card mine"><div class="ac-row"><span><b>نموذج مساءلة</b> · ${x.incident_date ? A.dmy(A.parseDate(x.incident_date)) : ''}<br><span class="small">${(x.items || []).map(esc).join(' — ')}</span></span><span><span class="pill ${ST[x.status][1]}">${ST[x.status][0]}</span> <button class="btn ${x.status === 'sent' ? 'warn' : 'ghost'} sm" data-a="${x.id}">${x.status === 'sent' ? 'كتابة الإفادة والتوقيع' : 'عرض'}</button></span></div></div>`).join('');
    $$('[data-a]', el).forEach(b => b.onclick = () => A.acctAnswer(L.find(y => y.id === b.dataset.a), () => A.myAcct(el)));
  };

  // ---- النافذة المباشرة: تظهر للمعلم فور وصول المساءلة (عند الدخول، ومع الإشعار الفوري، وعند العودة للصفحة) ----
  let popOpen = false, popAt = 0;
  const snoozed = id => { const t = +(sessionStorage.getItem('acpop_' + id) || 0); return t && Date.now() - t < 10 * 6e4; };
  A.acctPopup = async function (force) {
    if (!S.me || S.realMe || popOpen || (!force && Date.now() - popAt < 4000)) return; popAt = Date.now();
    const P = (await mine()).filter(x => x.status === 'sent' && (force || !snoozed(x.id))); if (!P.length || popOpen) return;
    const x = P[0]; popOpen = true;
    const m = A.modal(`<div class="ac-pop" role="alertdialog" aria-labelledby="acPh"><div class="ic" aria-hidden="true">📋</div><h3 id="acPh">لديك نموذج مساءلة بانتظار إفادتك${P.length > 1 ? ` (${AR(P.length)})` : ''}</h3>
      <p style="margin:4px 0">${esc(x.subject || 'مساءلة')}${x.incident_date ? ' · ' + A.dmy(A.parseDate(x.incident_date)) : ''}</p>
      <p class="small muted">من: ${esc(x.reporter_name || A.personName(x.created_by) || '')}</p>
      <div class="row" style="gap:8px;justify-content:center;margin-top:10px"><button class="btn warn" id="acPgo">كتابة الإفادة والتوقيع الآن</button><button class="btn ghost" id="acPl">لاحقاً</button></div></div>`, { sticky: true, noFocus: true, onClose: () => { popOpen = false; try { sessionStorage.setItem('acpop_' + x.id, Date.now()); } catch (_) { } } });
    $('#acPl', m.el).onclick = () => m.close();
    $('#acPgo', m.el).onclick = () => { m.close(); A.acctAnswer(x, () => { const c = document.getElementById('myAc'); if (c) A.myAcct(c); setTimeout(() => A.acctPopup(), 600); }); };
    setTimeout(() => { const b = $('#acPgo', m.el); if (b) b.focus(); }, 50);
  };
  // الإشعار الفوري من نوع «acct»: للمعلم نافذة مباشرة، ولمتابعي المساءلات تحديث البند إن كان مفتوحاً
  (A.nfHooks = A.nfHooks || []).push(list => {
    if (!list.some(n => n.kind === 'acct')) return;
    A.acctPopup(true);
    if (/^#\/accountability/.test(location.hash) && !document.querySelector('.ovl')) { const r = document.getElementById('main'); if (r && V.accountability) V.accountability(r); }
  });
  let lastMe = null;
  const prevAfter = window.APP_AFTER_SHELL;
  window.APP_AFTER_SHELL = function () { if (prevAfter) prevAfter.apply(this, arguments); if (S.me && lastMe !== S.me.id) { lastMe = S.me.id; setTimeout(() => A.acctPopup(), 1500); } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.me) A.acctPopup(); });
})();
