/* تجميع الأقسام والصلاحيات (sql/160) — صفحة للمالك «#/secgroups»:
   (١) مجموعات الأقسام (schools.settings.secgroups): الأقسام داخل مجموعة واحدة يرى منسوبوها بعضهم وطلابهم ومناوباتهم ومساءلاتهم،
       مثل «الأهلي بنين + العالمي بنين». القسم خارج كل المجموعات يبقى على القاعدة الافتراضية (البنين معاً والبنات معاً).
   (٢) من يُمنح التجميع: لكل موظف «أقسامه فقط» أو «أقسام محددة» (settings.xscope) أو «كل الأقسام» (settings.xsec).
   الحماية الفعلية في القاعدة (sec_ok)، وهذه الصفحة تحفظ الإعدادات بزر «حفظ» صريح مع رسالة تأكيد. */
(function () {
  const A = window.APP, V = window.VIEWS; if (!A || !V) return;
  const { S, $, $$, esc, AR, api } = A;
  const own = () => !!(S.me && (S.realMe || S.me).is_owner);
  const ST = () => ((S.school || {}).settings || {});
  const secs = () => (S.allSections || S.sections || []).filter(x => !S.school || !x.school_id || x.school_id === S.school.id);
  const gender = s => /بنات|طالبات|Girls|girls/.test(((s && s.name) || '') + ' ' + ((s && s.short_name) || '')) ? 'f' : 'm';
  const secName = id => ((secs().find(x => x.id === id) || {}).name) || '—';

  // ---------- النطاق الممنوح لشخص ----------
  A.secScopeOf = id => { const st = ST(); if ((st.xsec || []).includes(id)) return 'all'; const x = (st.xscope || {})[id]; return Array.isArray(x) && x.length ? x.slice() : 'own'; };
  A.xsecOK = () => !!(S.me && (S.me.is_owner || A.secScopeOf(S.me.id) !== 'own'));
  // نفس القاعدة التي تطبقها القاعدة: هل القسمان في مجموعة واحدة؟
  A.secSame = (a, b) => { if (!a || !b) return false; if (a === b) return true; const gs = Array.isArray(ST().secgroups) ? ST().secgroups : [];
    const inAny = id => gs.some(g => (g.sections || []).includes(id)); if (inAny(a) || inAny(b)) return gs.some(g => (g.sections || []).includes(a) && (g.sections || []).includes(b));
    const sa = secs().find(x => x.id === a), sb = secs().find(x => x.id === b); return gender(sa) === gender(sb); };

  // واجهة اختيار النطاق داخل نافذة الموظف (تُستخدم في «المعلمون والصلاحيات») وفي هذه الصفحة
  A.secScopeHTML = (id, pre, sc0) => { const sc = sc0 === undefined ? A.secScopeOf(id) : sc0, list = secs(), v = sc === 'all' ? 'all' : sc === 'own' ? 'own' : 'some';
    return `<div class="sx-box" data-sx="${esc(id)}"><label class="sx-l" for="${pre || 'sx'}_${esc(id)}">نطاق الرؤية بين الأقسام</label>
      <select class="in sx-sel" id="${pre || 'sx'}_${esc(id)}" data-sxm>${[['own', 'أقسامه فقط (وما يُجمَّع معها)'], ['some', 'أقسامه + أقسام محددة'], ['all', 'كل الأقسام']].map(([k, l]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <div class="sx-secs" ${v === 'some' ? '' : 'hidden'}>${list.map(s => `<label class="chk"><input type="checkbox" data-sxs="${s.id}" ${Array.isArray(sc) && sc.includes(s.id) ? 'checked' : ''}> ${esc(s.name)}</label>`).join('')}</div></div>`; };
  A.secScopeWire = box => { $$('.sx-box', box).forEach(b => { const sel = b.querySelector('[data-sxm]'), sync = () => { b.querySelector('.sx-secs').hidden = sel.value !== 'some'; }; sel.addEventListener('change', sync); sync(); }); };
  // يقرأ الاختيارات ويعيد settings جديدة (لا يحفظ)
  A.secScopeRead = (box, settings) => { const st = { ...settings }, xsec = new Set(st.xsec || []), xscope = { ...(st.xscope || {}) };
    $$('.sx-box', box).forEach(b => { const id = b.dataset.sx, v = (b.querySelector('[data-sxm]') || {}).value || 'own';
      xsec.delete(id); delete xscope[id];
      if (v === 'all') xsec.add(id); else if (v === 'some') { const l = $$('[data-sxs]:checked', b).map(i => i.dataset.sxs); if (!l.length) throw new Error('اختر قسماً واحداً على الأقل في «أقسام إضافية محددة»'); xscope[id] = l; } });
    st.xsec = [...xsec]; st.xscope = xscope; return st; };

  if (!document.getElementById('sgcss')) { const s = document.createElement('style'); s.id = 'sgcss'; s.textContent = `
.sx-box{border:1.5px solid #DCE6F2;border-radius:14px;padding:12px;margin-top:10px;background:#FAFCFF}.sx-l{display:block;font-weight:800;color:#082B5A;margin-bottom:6px}.sx-sel{max-width:320px}.sg-tbl .sx-box{border:0;padding:0;background:none}.sx-secs[hidden]{display:none!important}.sg-tbl .sx-l{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.sx-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-top:8px}
.sx-opt{display:flex;gap:8px;align-items:flex-start;border:1.5px solid #DCE6F2;border-radius:12px;padding:9px 10px;background:#fff;cursor:pointer}
.sx-opt:has(input:checked){border-color:#3AB1DB;background:#EAF6FC}.sx-opt small{display:block;color:#4D6A8F;font-size:12px;line-height:1.6}
.sx-secs{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:10px;padding:10px;border-radius:10px;background:#fff;border:1px dashed #C9D8EA}
.sg-grp{border:1.5px solid #DCE6F2;border-radius:16px;padding:12px;background:#fff;box-shadow:0 6px 18px rgba(8,43,90,.06)}
.sg-grp .row{gap:8px}.sg-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.sg-chip{display:inline-flex;gap:6px;align-items:center;border:1.5px solid #DCE6F2;border-radius:999px;padding:6px 12px;cursor:pointer;background:#F7FAFD;font-weight:700}
.sg-chip:has(input:checked){background:#082B5A;color:#fff;border-color:#082B5A}.sg-chip input{accent-color:#3AB1DB}
.sg-prev{display:grid;gap:6px;margin-top:8px}.sg-prev div{background:#F4F8FC;border-radius:10px;padding:8px 12px}
.sg-save{position:sticky;bottom:0;z-index:5;display:flex;gap:10px;align-items:center;justify-content:flex-end;padding:12px;margin:16px -4px 0;background:rgba(255,255,255,.94);backdrop-filter:blur(6px);border-top:1px solid #E3EBF5;border-radius:0 0 16px 16px}
.sg-dirty{color:#B45309;font-weight:700}
.st-sum{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}.st-sum .chip{border:1.5px solid #DCE6F2;background:#fff;border-radius:999px;padding:6px 12px;font:inherit;font-weight:700;cursor:pointer;color:#082B5A}.st-sum .chip.on{background:#082B5A;color:#fff;border-color:#082B5A}.st-sum .chip:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}.sg-tbl td{vertical-align:top}.sg-tbl .sx-box{margin-top:0}
`; document.head.appendChild(s); }

  if (A.NAV && !A.NAV.some(n => n[0] === 'secgroups')) { const i = A.NAV.findIndex(n => n[0] === 'roles'); A.NAV.splice(i < 0 ? A.NAV.length : i + 1, 0, ['secgroups', 'تجميع الأقسام والصلاحيات', () => own()]); }

  V.secgroups = function (root) {
    if (!own()) { root.innerHTML = `<div class="card">${A.emptyBox ? A.emptyBox('للمالك فقط') : 'للمالك فقط'}</div>`; return; }
    const list = secs(); let groups = JSON.parse(JSON.stringify(Array.isArray(ST().secgroups) ? ST().secgroups : [])); let dirty = false;
    const local = { xsec: new Set(ST().xsec || []), xscope: JSON.parse(JSON.stringify(ST().xscope || {})) };
    const scopeOf = id => local.xsec.has(id) ? 'all' : (Array.isArray(local.xscope[id]) && local.xscope[id].length ? local.xscope[id] : (local.xscope[id] ? [] : 'own'));
    const readRow = b => { const id = b.dataset.sx, v = (b.querySelector('[data-sxm]') || {}).value || 'own'; local.xsec.delete(id); delete local.xscope[id]; if (v === 'all') local.xsec.add(id); else if (v === 'some') local.xscope[id] = $$('[data-sxs]:checked', b).map(i => i.dataset.sxs); };
    const staff = (S.staffAll || S.staff || []).filter(p => p.active !== false && !p.is_owner).sort((a, b) => (a.full_name || '').localeCompare(b.full_name || '', 'ar'));
    const memSecs = id => (S.memberships || []).filter(m => m.staff_id === id).map(m => m.section_id);
    const mark = () => { dirty = true; const d = $('#sgDirty', root); if (d) d.textContent = '● تغييرات غير محفوظة'; };
    const preview = () => { const gsSave = groups; const sameWith = id => list.filter(o => o.id !== id && (() => { const inAny = x => gsSave.some(g => (g.sections || []).includes(x)); if (inAny(id) || inAny(o.id)) return gsSave.some(g => (g.sections || []).includes(id) && (g.sections || []).includes(o.id)); return gender(list.find(x => x.id === id)) === gender(o); })());
      return list.map(s => { const w = sameWith(s.id); return `<div><b>${esc(s.name)}</b>: ${w.length ? 'يرى معه ' + w.map(x => '«' + esc(x.name) + '»').join('، ') : 'منفصل — يرى نفسه فقط'}</div>`; }).join(''); };
    const draw = () => {
      root.innerHTML = `<div class="card"><div class="head"><div class="grow"><h2 style="margin:0">تجميع الأقسام والصلاحيات</h2><p class="sub" style="margin:4px 0 0">حدّد أي الأقسام تُجمع معاً، ومن يُمنح رؤية أقسام أخرى. لا يرى أحد شيئاً من قسم خارج نطاقه (الطلاب والمناوبة والمساءلات وقوائم الموظفين).</p></div></div>
        <h3 style="margin-top:8px">١) مجموعات الأقسام</h3>
        <p class="small muted">الأقسام داخل مجموعة واحدة يرى منسوبوها بعضهم. القسم الذي لا تضعه في أي مجموعة يتبع القاعدة الافتراضية: أقسام البنين معاً، وأقسام البنات معاً.</p>
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:10px"><button class="btn sm" id="sgAdd" type="button">＋ مجموعة</button><button class="btn ghost sm" id="sgAuto" type="button">اقتراح: البنين معاً والبنات معاً</button><button class="btn ghost sm" id="sgEach" type="button">كل قسم منفصل</button>${groups.length ? '<button class="btn ghost sm" id="sgClear" type="button">إلغاء المجموعات (العودة للافتراضي)</button>' : ''}</div>
        <div class="grid g2" style="align-items:start">${groups.map((g, i) => `<div class="sg-grp" data-g="${i}"><div class="row"><label class="sr-only" for="sgN${i}">اسم المجموعة</label><input class="in" id="sgN${i}" data-gn="${i}" value="${esc(g.name || '')}" placeholder="اسم المجموعة، مثل: البنين (أهلي + عالمي)"><button class="btn ghost sm bad" data-gd="${i}" type="button" aria-label="حذف المجموعة">حذف</button></div>
          <div class="sg-chips">${list.map(s => `<label class="sg-chip"><input type="checkbox" data-gs="${i}" value="${s.id}" ${(g.sections || []).includes(s.id) ? 'checked' : ''}>${esc(s.name)}</label>`).join('')}</div></div>`).join('') || '<p class="small muted">لا توجد مجموعات — تعمل القاعدة الافتراضية الآن.</p>'}</div>
        <details class="sec-box" style="margin-top:12px" open><summary><b>معاينة: من يرى من بعد الحفظ</b></summary><div class="sg-prev" id="sgPrev">${preview()}</div></details>
        <h3 style="margin-top:22px">٢) من يُمنح التجميع</h3>
        <p class="small muted">اختر لكل شخص نطاقه: أقسامه فقط، أو أقسام إضافية محددة، أو كل الأقسام. المالك يرى كل شيء دائماً.</p>
        <div class="row" style="gap:8px;margin-bottom:10px;flex-wrap:wrap"><input class="in" id="sgQ" placeholder="بحث بالاسم" style="max-width:260px"><select class="in" id="sgF" style="max-width:220px" aria-label="تصفية بالقسم"><option value="">كل الأقسام</option>${list.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select><select class="in" id="sgO" style="max-width:220px" aria-label="تصفية بالنطاق"><option value="">كل النطاقات</option><option value="x">الممنوحون فقط</option></select></div>
        <div class="scroll"><table class="tbl sg-tbl"><thead><tr><th>الموظف</th><th>أقسامه</th><th style="min-width:360px">النطاق</th></tr></thead><tbody id="sgB"></tbody></table></div>
        <div class="sg-save"><span id="sgDirty" class="sg-dirty">${dirty ? '● تغييرات غير محفوظة' : ''}</span><button class="btn" id="sgGo" type="button">حفظ الإعدادات</button></div></div>`;
      const rows = () => { const q = A.normKey ? A.normKey($('#sgQ', root).value) : $('#sgQ', root).value, f = $('#sgF', root).value, o = $('#sgO', root).value;
        $('#sgB', root).innerHTML = staff.filter(p => (!q || (A.normKey ? A.normKey(p.full_name) : p.full_name).includes(q)) && (!f || memSecs(p.id).includes(f)) && (!o || scopeOf(p.id) !== 'own'))
          .map(p => `<tr><td><b>${esc(p.full_name)}</b>${p.title ? `<br><span class="small muted">${esc(p.title)}</span>` : ''}</td><td class="small">${memSecs(p.id).map(secName).map(esc).join('، ') || '<span class="muted">بلا قسم</span>'}</td><td>${A.secScopeHTML(p.id, 'sg', scopeOf(p.id))}</td></tr>`).join('') || `<tr><td colspan="3">${A.emptyBox ? A.emptyBox('لا نتائج') : 'لا نتائج'}</td></tr>`;
        A.secScopeWire($('#sgB', root)); $$('#sgB input, #sgB select', root).forEach(i => i.addEventListener('change', () => { readRow(i.closest('.sx-box')); mark(); })); };
      $('#sgQ', root).oninput = rows; $('#sgF', root).onchange = rows; $('#sgO', root).onchange = rows; rows();
      const regroup = () => { $('#sgPrev', root).innerHTML = preview(); };
      $$('[data-gn]', root).forEach(i => i.oninput = () => { groups[+i.dataset.gn].name = i.value; mark(); });
      $$('[data-gs]', root).forEach(i => i.onchange = () => { const g = groups[+i.dataset.gs]; g.sections = $$(`[data-gs="${i.dataset.gs}"]:checked`, root).map(x => x.value);
        if (i.checked) groups.forEach((o, k) => { if (k !== +i.dataset.gs && (o.sections || []).includes(i.value)) { o.sections = o.sections.filter(x => x !== i.value); const c = root.querySelector(`[data-gs="${k}"][value="${i.value}"]`); if (c) c.checked = false; } });
        mark(); regroup(); });
      $$('[data-gd]', root).forEach(b => b.onclick = () => { collect(); groups.splice(+b.dataset.gd, 1); mark(); draw(); });
      $('#sgAdd', root).onclick = () => { collect(); groups.push({ id: 'g' + Date.now().toString(36), name: '', sections: [] }); mark(); draw(); };
      $('#sgAuto', root).onclick = () => { collect(); const m = list.filter(s => gender(s) === 'm'), f = list.filter(s => gender(s) === 'f'); groups = [m.length && { id: 'gm', name: 'أقسام البنين', sections: m.map(s => s.id) }, f.length && { id: 'gf', name: 'أقسام البنات', sections: f.map(s => s.id) }].filter(Boolean); mark(); draw(); };
      $('#sgEach', root).onclick = () => { collect(); groups = list.map(s => ({ id: 'g' + s.id.slice(0, 8), name: s.name, sections: [s.id] })); mark(); draw(); };
      const cl = $('#sgClear', root); if (cl) cl.onclick = () => { collect(); groups = []; mark(); draw(); };
      $('#sgGo', root).onclick = e => A.run(e.currentTarget, async () => {
        collect();
        const clean = groups.map((g, i) => ({ id: g.id || 'g' + i, name: (g.name || '').trim() || ('مجموعة ' + (i + 1)), sections: [...new Set(g.sections || [])] })).filter(g => g.sections.length);
        const empty = Object.keys(local.xscope).filter(k => !(local.xscope[k] || []).length);
        if (empty.length) throw new Error('اختر قسماً واحداً على الأقل لـ«أقسام إضافية محددة» عند: ' + empty.map(k => ((staff.find(p => p.id === k) || {}).full_name) || '').join('، '));
        const st = { ...ST(), secgroups: clean, xsec: [...local.xsec], xscope: local.xscope };
        const r = await api.updateSchool(S.school.id, { settings: st }); S.school.settings = (r && r.settings) || st;
        groups = JSON.parse(JSON.stringify(clean)); dirty = false; draw();
        A.toast(`تم حفظ تجميع الأقسام والصلاحيات — ${AR(clean.length)} مجموعة، و${AR((S.school.settings.xsec || []).length + Object.keys(S.school.settings.xscope || {}).length)} ممنوح`, 'ok');
      });
    };
    const collect = () => { $$('[data-gn]', root).forEach(i => { if (groups[+i.dataset.gn]) groups[+i.dataset.gn].name = i.value; }); };
    draw();
  };
})();
