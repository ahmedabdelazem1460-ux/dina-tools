/* المكتبة التفاعلية داخل المنصة V.library: عرض LibKit + رابط الطلاب + إدارة المكتبة (للمالك).
   تظهر للمالك، ولغيره بعد تفعيل «library» من «تخصيص صفحة المعلم». صفحة الطلاب: library.html?s=<المدرسة> (sql/147). */
(function () {
  const A = window.APP, V = window.VIEWS; if (!A || !V || !window.LibKit) return;
  const { S, api, $, $$, esc } = A; const K = window.LibKit;
  const own = () => !!(S.me && S.me.is_owner && !S.realMe);
  const can = () => !!(S.me && (S.me.is_owner || (A.tfeat && A.tfeat('library'))));
  const core = () => (window.APP_CONFIG || {}).db === 'core';
  const schoolName = () => { const BR = window.DinaBrand; if (core()) { const n = (S.school || {}).name || ''; return n && !/دينا|مدارسيرا/.test(n) ? n : 'مدارسيرا'; } return !BR || BR.isDina() ? 'مدارس دينا' : BR.get().name; };
  const link = () => new URL('library.html', location.href.split(/[?#]/)[0]).href + '?s=' + S.school.id;
  const ICONS = ['📚', '📘', '📝', '🎬', '🎧', '🧪', '🔬', '📐', '🔤', '✍️', '📖', '💻', '🧠', '🎨', '🌍', '🏆', '💡', '⚽', '❤️', '🔗'];

  A.I.library = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5a2 2 0 0 1 2-2h3v18H6a2 2 0 0 1-2-2z"/><path d="M9 3h4v18H9"/><path d="M13 6l4-1 4 15-4 1z"/></svg>';
  if (A.NAV && !A.NAV.some(n => n[0] === 'library')) { const i = A.NAV.findIndex(n => n[0] === 'resources'); A.NAV.splice(i < 0 ? A.NAV.length : i + 1, 0, ['library', 'المكتبة التفاعلية', () => can()]); }

  if (!document.getElementById('libm-css')) { const s = document.createElement('style'); s.id = 'libm-css'; s.textContent = `
    .libm-bar{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;margin-bottom:10px}
    .libm-sec{border:1px solid #DCE7F3;border-radius:14px;padding:10px 12px;margin-top:10px}
    .libm-sec h4{margin:0 0 8px;color:#005499}
    .libm-chk{display:flex;gap:6px 14px;flex-wrap:wrap}.libm-chk label{display:inline-flex;gap:6px;align-items:center;min-height:34px}
    .libm-list{max-height:220px;overflow:auto;display:grid;gap:2px}
    .libm-it{display:flex;gap:8px;align-items:center;min-height:36px}.libm-it label{flex:1;display:flex;gap:8px;align-items:center}
    .libm-form{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))}
    .libm-hint{margin:0 0 6px;color:#51627a;font-size:13px}
    .libm-qr{width:200px;margin:10px auto;background:#fff}.libm-h{margin-top:0;padding-inline-end:46px}`; document.head.appendChild(s); }

  function shareBox() {
    const u = link();
    let qr = ''; try { const q = window.qrcode(0, 'M'); q.addData(u); q.make(); qr = q.createSvgTag({ cellSize: 4, margin: 1, scalable: true }); } catch (_) { }
    A.modal(`<h3 class="libm-h">رابط المكتبة للطلاب وأولياء الأمور</h3><p class="small muted">يفتح دون تسجيل دخول.</p><input class="in" id="libU" readonly dir="ltr" value="${esc(u)}" aria-label="رابط المكتبة">
      <div class="libm-qr" role="img" aria-label="رمز QR للرابط">${qr}</div>
      <div class="row" style="gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn" id="libCp">نسخ الرابط</button><a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('مكتبة ' + schoolName() + '\n' + u)}">مشاركة بالواتساب</a><a class="btn ghost" target="_blank" rel="noopener" href="${esc(u)}">معاينة</a></div>`);
    $('#libCp').onclick = () => { const i = $('#libU'); i.select(); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => A.toast('نُسخ الرابط', 'ok'), () => document.execCommand('copy')); };
  }

  function manage(root) {
    const d = JSON.parse(JSON.stringify(K.normalize(((S.school || {}).settings || {}).library)));
    d.show = Object.assign({ books: true, lab: true, enrich: true, install: true, official: true }, d.show);
    if (!Array.isArray(d.books)) d.books = [];
    const hid = new Set(d.hidden);
    let edit = null;
    const m = A.modal(`<h3>إدارة المكتبة</h3><div id="libM"></div><div class="row" style="gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn ghost" id="libX">إلغاء</button><button class="btn" id="libS">حفظ</button></div>`, { cls: 'wide', sticky: true });
    const box = () => $('#libM', m.el);
    const chk = (key, label) => `<label><input type="checkbox" data-h="${esc(key)}" ${hid.has(key) ? '' : 'checked'}> ${esc(label)}</label>`;
    function draw() {
      const cats = K.cats(d), x = edit ? d.custom.find(c => c.id === edit) : null, v = x || { stages: ['p', 'm', 's'] };
      box().innerHTML = `
        <div class="libm-sec"><h4>الأقسام الظاهرة</h4><div class="libm-chk">${[['books', 'الكتب التفاعلية'], ['lab', 'المعمل الافتراضي'], ['enrich', 'المواد الإثرائية'], ['install', 'المزايا وطريقة التثبيت'], ['official', 'الكتاب الرسمي للصفوف غير المتاحة تفاعلياً']].map(s => `<label><input type="checkbox" data-show="${s[0]}" ${d.show[s[0]] ? 'checked' : ''}> ${s[1]}</label>`).join('')}</div></div>
        <div class="libm-sec"><h4>مواد الكتب</h4><div class="libm-chk">${K.subjects.map(s => chk('s:' + s[0], s[1])).join('')}</div></div>
        <div class="libm-sec"><h4>كتب إضافية للمدرسة</h4><p class="libm-hint">لصف أو فصل لا تتوفر نسخته التفاعلية بعد، أو لكتاب خاص بمدرستك: يظهر مع الكتب في صفه وفصله.</p>
          <div class="libm-list">${d.books.length ? d.books.map(b => `<div class="libm-it"><span>📘 ${esc(b.t)} — ${esc(K.grades[b.g - 1] || '')} · ${+b.sem === 2 ? 'الفصل الثاني' : 'الفصل الأول'}</span><button class="btn sm ghost" data-bdel="${esc(b.id)}" aria-label="حذف ${esc(b.t)}">حذف</button></div>`).join('') : '<p class="libm-hint">لا توجد كتب مضافة.</p>'}</div>
          <div class="libm-form">
            <div class="field"><label for="lbT">اسم الكتاب</label><input class="in" id="lbT" placeholder="مثل: الفيزياء ١-١"></div>
            <div class="field"><label for="lbU">رابط الكتاب</label><input class="in" id="lbU" dir="ltr" placeholder="https://"></div>
            <div class="field"><label for="lbS">المادة</label><select class="in" id="lbS">${K.subjects.map(x => `<option value="${x[0]}">${esc(x[1])}</option>`).join('')}</select></div>
            <div class="field"><label for="lbG">الصف</label><select class="in" id="lbG">${K.grades.map((g, i) => `<option value="${i + 1}">${esc(g)}</option>`).join('')}</select></div>
            <div class="field"><label for="lbM">الفصل الدراسي</label><select class="in" id="lbM"><option value="1">الفصل الدراسي الأول</option><option value="2">الفصل الدراسي الثاني</option></select></div></div>
          <button class="btn sm" id="lbAdd">إضافة الكتاب</button></div>
        <div class="libm-sec"><h4>مجالات الإثراء</h4><div class="libm-chk">${cats.map(c => chk('c:' + c[0], c[2] + ' ' + c[1])).join('')}</div></div>
        <div class="libm-sec"><h4>المصادر (أزل العلامة للإخفاء)</h4><div class="libm-list">${K.resources(d).map(r => `<div class="libm-it">${chk(r.id, r.t)}${d.custom.some(c => c.id === r.id) ? `<button class="btn sm ghost" data-ed="${esc(r.id)}">تعديل</button><button class="btn sm ghost" data-del="${esc(r.id)}" aria-label="حذف ${esc(r.t)}">حذف</button>` : ''}</div>`).join('')}</div></div>
        <div class="libm-sec"><h4>${x ? 'تعديل المصدر' : 'إضافة مادة أو مصدر'}</h4><div class="libm-form">
          <div class="field"><label for="lfT">العنوان</label><input class="in" id="lfT" value="${esc(v.t || '')}"></div>
          <div class="field"><label for="lfU">الرابط</label><input class="in" id="lfU" dir="ltr" placeholder="https://" value="${esc(v.u || '')}"></div>
          <div class="field"><label for="lfD">وصف قصير</label><input class="in" id="lfD" value="${esc(v.d || '')}"></div>
          <div class="field"><label for="lfC">المجال</label><select class="in" id="lfC">${cats.map(c => `<option value="${esc(c[0])}" ${v.cat === c[0] ? 'selected' : ''}>${esc(c[1])}</option>`).join('')}<option value="__new">➕ مجال جديد…</option></select></div>
          <div class="field" id="lfNW" hidden><label for="lfN">اسم المجال الجديد</label><input class="in" id="lfN"></div>
          <div class="field"><label for="lfI">الرمز</label><select class="in" id="lfI"><option value="">رمز المجال</option>${ICONS.map(i => `<option ${v.ic === i ? 'selected' : ''}>${i}</option>`).join('')}</select></div></div>
          <div class="libm-chk">${K.stages.map(s => `<label><input type="checkbox" data-st="${s[0]}" ${(v.stages || []).includes(s[0]) ? 'checked' : ''}> ${s[1]}</label>`).join('')}</div>
          <button class="btn sm" id="lfAdd">${x ? 'تحديث' : 'إضافة'}</button></div>
        <div class="libm-sec"><div class="field"><label for="lfNote">إعلان أعلى المكتبة (اختياري)</label><input class="in" id="lfNote" value="${esc(d.note)}"></div></div>`;
      $$('[data-show]', box()).forEach(e => e.onchange = () => { d.show[e.dataset.show] = e.checked; });
      $$('[data-h]', box()).forEach(e => e.onchange = () => { e.checked ? hid.delete(e.dataset.h) : hid.add(e.dataset.h); });
      $$('[data-ed]', box()).forEach(b => b.onclick = () => { edit = b.dataset.ed; draw(); $('#lfT', box()).focus(); });
      $$('[data-del]', box()).forEach(b => b.onclick = () => { d.custom = d.custom.filter(c => c.id !== b.dataset.del); if (edit === b.dataset.del) edit = null; hid.delete(b.dataset.del); draw(); });
      $('#lfNote', box()).oninput = e => { d.note = e.target.value; };
      $('#lfC', box()).onchange = e => { $('#lfNW', box()).hidden = e.target.value !== '__new'; };
      $('#lfAdd', box()).onclick = () => { if (addItem()) draw(); };
      $$('[data-bdel]', box()).forEach(b => b.onclick = () => { d.books = d.books.filter(x => x.id !== b.dataset.bdel); draw(); });
      $('#lbAdd', box()).onclick = () => { if (addBook()) draw(); };
    }
    function addBook() {
      const t = $('#lbT', box()).value.trim(), u = K.safeUrl($('#lbU', box()).value);
      if (!t || !u) { A.toast('اكتب اسم الكتاب ورابطاً يبدأ بـ https://', 'err'); return false; }
      d.books.push({ id: 'b' + Date.now().toString(36), t, u, s: $('#lbS', box()).value, g: +$('#lbG', box()).value, sem: +$('#lbM', box()).value });
      return true;
    }
    function addItem() {
      const t = $('#lfT', box()).value.trim(), u = K.safeUrl($('#lfU', box()).value);
      if (!t || !u) { A.toast('اكتب العنوان ورابطاً يبدأ بـ https://', 'err'); return false; }
      let cat = $('#lfC', box()).value;
      if (cat === '__new') { const n = $('#lfN', box()).value.trim(); if (!n) { A.toast('اكتب اسم المجال الجديد', 'err'); return false; } cat = 'u' + Date.now().toString(36); d.cats.push({ k: cat, n, ic: '📚' }); }
      const row = { id: edit || 'x' + Date.now().toString(36), t, u, d: $('#lfD', box()).value.trim(), cat, ic: $('#lfI', box()).value, stages: $$('[data-st]', box()).filter(e => e.checked).map(e => e.dataset.st) };
      const i = d.custom.findIndex(c => c.id === row.id); if (i < 0) d.custom.push(row); else d.custom[i] = row; edit = null; return true;
    }
    draw();
    $('#libX', m.el).onclick = () => m.close();
    $('#libS', m.el).onclick = ev => A.run(ev.currentTarget, async () => {
      if ($('#lfT', box()).value.trim() && $('#lfU', box()).value.trim() && !addItem()) return;
      if ($('#lbT', box()).value.trim() && $('#lbU', box()).value.trim() && !addBook()) return;   // كتاب كُتب ولم يُضغط «إضافة»   // مصدر كُتب ولم يُضغط «إضافة»
      d.hidden = [...hid];
      // تُقرأ الإعدادات من القاعدة قبل الحفظ حتى لا يُمحى تعديل أُجري من جهاز آخر
      let cur = S.school.settings || {};
      try { const r = await api.list('schools', { id: S.school.id }, { select: 'settings' }); if (r && r[0] && r[0].settings) cur = r[0].settings; } catch (_) { }
      const settings = { ...cur, library: d };
      const res = await api.updateSchool(S.school.id, { settings }); S.school.settings = (res && res.settings) || settings;
      m.close(); A.toast('حُفظت إعدادات المكتبة', 'ok'); V.library(root);
    });
  }

  V.library = function (root) {
    if (!can()) { root.innerHTML = ''; location.hash = '#/home'; return; }
    root.innerHTML = `<div class="libm-bar">${own() ? '<button class="btn ghost" id="libAdm">⚙️ إدارة المكتبة</button>' : ''}<button class="btn" id="libSh">🔗 رابط الطلاب</button></div><div id="libView"></div>`;
    const b = window.DinaBrand ? window.DinaBrand.get() : {};
    K.mount($('#libView', root), { cfg: ((S.school || {}).settings || {}).library, title: 'مكتبة ' + schoolName(), colors: core() ? { navy: '#0B2545', blue: '#0B5CAD', sky: '#3AB1DB' } : b.colors });
    $('#libSh', root).onclick = shareBox;
    const a = $('#libAdm', root); if (a) a.onclick = () => manage(root);
  };
})();
