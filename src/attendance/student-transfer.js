/* نقل الطلاب بين الفصول والأقسام (للمالك): اختيار فصل المصدر ← تحديد الطلاب (الكل/بحث) ← القسم والفصل الهدف ← نقل.
   يحدّث class_id و section_id للطالب فقط (سجلاته السابقة تبقى كما هي). يتبعه تصدير قائمة الفصل الجديد. */
(function () {
  const A = window.APP; if (!A) return;
  const { S, api, $, $$, esc, AR } = A;
  A.stuTransfer = async function (STU, after) {
    if (!S.me || !S.me.is_owner) return A.toast('النقل متاح لحساب المالك', 'err');
    const secs = (S.allSections || S.sections || []).filter(x => !x.school_id || x.school_id === S.school.id);
    let cls = []; try { cls = await api.list('classes', { section_id: secs.map(x => x.id) }); } catch (_) { cls = S.allClasses || []; }
    cls = cls.filter(c => c.active !== false).sort((a, b) => (A.cmpCls ? A.cmpCls(a, b) : String(a.name).localeCompare(String(b.name), 'ar')));
    const secName = id => (secs.find(x => x.id === id) || {}).name || '';
    const opts = (sel, only) => secs.filter(x => !only || x.id === only).map(x => `<optgroup label="${esc(x.name)}">${cls.filter(c => c.section_id === x.id).map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.name)} (${AR(STU.filter(s => s.class_id === c.id && s.active !== false).length)})</option>`).join('')}</optgroup>`).join('');
    const m = A.modal(`<h3 style="margin-top:0">⇄ نقل طلاب</h3><p class="small muted" style="margin:0 0 8px">انقل طالباً أو مجموعة من فصل إلى فصل آخر في القسم نفسه أو قسم آخر. سجلاته السابقة (حضور، درجات، سلوك) تبقى كما هي.</p>
      <div class="grid g2"><div class="field"><label for="tmS">من الفصل</label><select class="in" id="tmS"><option value="">— اختر —</option><option value="__none">بلا فصل</option>${opts('')}</select></div>
      <div class="field"><label for="tmQ">بحث</label><input class="in" id="tmQ" placeholder="اسم الطالب أو رقمه"></div></div>
      <div class="row" style="gap:8px;align-items:center;margin:4px 0"><label class="chk"><input type="checkbox" id="tmAll"> تحديد الكل</label><span class="small muted" id="tmN"></span></div>
      <div id="tmL" style="max-height:38vh;overflow:auto;border:1.5px solid #DCE7F3;border-radius:12px;padding:6px 10px"><p class="small muted">اختر فصل المصدر.</p></div>
      <div class="grid g2" style="margin-top:10px"><div class="field"><label for="tmTs">إلى القسم</label><select class="in" id="tmTs">${secs.map(x => `<option value="${x.id}" ${x.id === S.sectionId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
      <div class="field"><label for="tmT">إلى الفصل</label><select class="in" id="tmT"></select></div></div>
      <div class="acts"><button class="btn ok" id="tmGo" disabled>نقل المحدَّدين</button></div>`, { cls: 'wide' });
    const r = m.el, nk = v => (A.normKey ? A.normKey(v || '') : String(v || ''));
    const fillT = () => { const sid = $('#tmTs', r).value; $('#tmT', r).innerHTML = cls.filter(c => c.section_id === sid).map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('') || '<option value="">لا فصول في هذا القسم</option>'; };
    const list = () => { const src = $('#tmS', r).value, q = nk($('#tmQ', r).value); if (!src) return [];
      return STU.filter(s => s.active !== false && (src === '__none' ? !s.class_id : s.class_id === src) && (!q || nk(s.full_name + ' ' + (s.student_no || '') + ' ' + (s.national_id || '')).includes(q))).sort((a, b) => String(a.full_name).localeCompare(String(b.full_name), 'ar')); };
    const upd = () => { const n = $$('#tmL input:checked', r).length; $('#tmN', r).textContent = n ? `${AR(n)} محدد` : ''; $('#tmGo', r).disabled = !n || !$('#tmT', r).value; $('#tmGo', r).textContent = n ? `نقل ${AR(n)} طالب` : 'نقل المحدَّدين'; };
    const draw = () => { const L = list(); $('#tmL', r).innerHTML = L.length ? L.map(s => `<label class="chk" style="display:flex;gap:8px;padding:4px 0"><input type="checkbox" value="${s.id}"> <span><b>${esc(s.full_name)}</b> <span class="small muted">${esc(s.student_no || '')}</span></span></label>`).join('') : '<p class="small muted">لا طلاب مطابقون.</p>'; $('#tmAll', r).checked = false; upd(); };
    $('#tmS', r).onchange = draw; $('#tmQ', r).oninput = draw; $('#tmTs', r).onchange = () => { fillT(); upd(); }; $('#tmT', r).onchange = upd;
    $('#tmAll', r).onchange = e => { $$('#tmL input', r).forEach(i => i.checked = e.target.checked); upd(); };
    $('#tmL', r).addEventListener('change', upd); fillT();
    $('#tmGo', r).onclick = e => A.run(e.currentTarget, async () => {
      const ids = $$('#tmL input:checked', r).map(i => i.value), to = $('#tmT', r).value, sec = $('#tmTs', r).value, tc = cls.find(c => c.id === to);
      if (!ids.length || !to) throw new Error('حدد الطلاب والفصل الهدف');
      if (!(await A.confirmBox(`نقل ${AR(ids.length)} طالب إلى «${esc(tc ? tc.name : '')}» — ${esc(secName(sec))}؟`, 'نقل'))) return;
      let n = 0; for (const id of ids) { await api.upd('students', id, { class_id: to, section_id: sec }); n++; }
      A.toast(`نُقل ${AR(n)} طالب إلى ${tc ? tc.name : ''}`, 'ok'); m.close(); after && after();
    });
  };
})();
