/* منصة دينا — قائمة الطلاب في «إدارة الطلاب»:
   - تصفية متدرجة: القسم ← المرحلة ← الصف ← الفصل (بعدد الطلاب على كل اختيار) + بحث.
   - إحصاءات تفاعلية: البطاقات تفتح التفاصيل أو تطبّق التصفية، ورسم التوزيع قابل للضغط للنزول مستوى.
   - عرض جدول أو قوائم حسب الفصل، مع طباعة القوائم بهوية دينا وExcel (ورقة لكل فصل).
   أزرار تعديل الطالب وإيقافه كما هي (تُربط من app11). */
(function () {
  const A = window.APP; if (!A) return;
  const { S, api, $, $$, esc, AR } = A;
  const LSK = 'stbr';
  const st = (() => { try { return Object.assign({ sec: '', stage: '', grade: '', cls: '', q: '', view: 'table', miss: '' }, JSON.parse(A.LS.get(LSK) || '{}')); } catch (_) { return { sec: '', stage: '', grade: '', cls: '', q: '', view: 'table', miss: '' }; } })();
  const save = () => A.LS.set(LSK, JSON.stringify(st));
  let CLS = null;
  async function allClasses() {
    if (CLS) return CLS; const ids = (S.sections || []).map(s => s.id);
    try { CLS = ids.length ? await api.list('classes', { section_id: ids }) : []; } catch (_) { CLS = []; }
    (S.classes || []).forEach(c => { if (!CLS.some(x => x.id === c.id)) CLS.push(c); });
    return CLS;
  }
  const css = `
  .sb-fl{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:12px 0 8px;padding:12px;border:1px solid #E4EBF5;border-radius:16px;background:linear-gradient(180deg,#F7FAFE,#fff)}
  .sb-fl .field{margin:0}.sb-fl label{font-size:12.5px;font-weight:800;color:#5B7090;display:block;margin-bottom:4px}.sb-fl select.on{border-color:#005499;box-shadow:0 0 0 3px rgba(58,177,219,.18);font-weight:800}
  .sb-other{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:6px 0;padding:8px 12px;border-radius:12px;background:#FFF7E6;border:1px solid #F2D49B;color:#7A4B00;font-size:13px}
  .sb-bars{display:grid;gap:4px;margin:8px 0 4px}.sb-bar{display:flex;align-items:center;gap:10px;width:100%;border:0;background:none;font:inherit;font-size:13px;cursor:pointer;padding:5px 6px;border-radius:10px;color:#082B5A;text-align:start}
  .sb-bar:hover,.sb-bar:focus-visible{background:#F2F7FC;outline:2px solid transparent}.sb-bar:focus-visible{box-shadow:0 0 0 2px #3AB1DB}.sb-bl{flex:0 0 170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}
  .sb-bt{flex:1;display:flex;direction:rtl;justify-content:flex-start;height:14px;border-radius:7px;background:#EEF3F9;overflow:hidden}.sb-bt i{display:block;height:100%;border-radius:7px;background:linear-gradient(90deg,#3AB1DB,#005499);min-width:4px}.sb-bar b{flex:0 0 44px;text-align:end}
  @media (max-width:560px){.sb-bl{flex-basis:96px}.sb-fl{grid-template-columns:1fr 1fr}}
  .sb-tools{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:8px 0}
  .sb-grp{border:1px solid #DCE7F3;border-radius:16px;margin:10px 0;overflow:hidden;background:#fff}
  .sb-grp>header{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 12px;background:linear-gradient(90deg,#F2F7FC,#fff);border-bottom:1px solid #E4EBF5}
  .sb-grp>header h3{margin:0;font-size:15px;color:#082B5A;flex:1}.sb-grp table{margin:0}
  .sb-sec{font-size:11.5px;color:#5B7090}`;
  if (!document.getElementById('app61css')) { const s = document.createElement('style'); s.id = 'app61css'; s.textContent = css; document.head.appendChild(s); }

  A.stuBrowser = async function (el, o) {
    const own = !!(S.me && S.me.is_owner), STU = (o.STU || []).filter(x => own || !x.section_id || x.section_id === S.sectionId), bind = o.bind || (() => { });
    // الأصل: طلاب القسم المختار أعلى الصفحة؛ والمالك يطّلع على الأقسام الأخرى من قائمة «القسم»
    if (o.fresh || !own || st.base !== S.sectionId) Object.assign(st, { sec: S.sectionId || '', stage: '', grade: '', cls: '', miss: '', base: S.sectionId });
    el.innerHTML = '<div class="spinner"></div>';
    const cls = await allClasses();
    const cOf = id => cls.find(c => c.id === id) || (A.cls && A.cls(id)) || {};
    const secName = id => ((S.sections || []).find(x => x.id === id) || {}).name || '—';
    const stage = c => A.stageOf ? A.stageOf(c) : (c.stage || 'أخرى');
    const grade = c => (A.gradeName ? A.gradeName(c.grade_word, c.stage) : c.grade_word) || c.grade_word || 'بلا صف';
    // صف بيانات موحّد لكل طالب
    const R = STU.map(s => { const c = cOf(s.class_id); return { s, c, sec: s.section_id || c.section_id || '', stage: stage(c), grade: grade(c), cls: s.class_id || '' }; });
    const sortCls = (a, b) => (a.sort || 0) - (b.sort || 0) || String(a.name || '').localeCompare(String(b.name || ''), 'ar');
    const draw = () => {
      save();
      const norm = x => (A.normKey ? A.normKey(x || '') : String(x || ''));
      const q = norm(st.q);
      const lv1 = R.filter(r => !st.sec || r.sec === st.sec), lv2 = lv1.filter(r => !st.stage || r.stage === st.stage), lv3 = lv2.filter(r => !st.grade || r.grade === st.grade), lv4 = lv3.filter(r => !st.cls || r.cls === st.cls);
      const missF = r => !st.miss || (st.miss === 'nid' ? !r.s.national_id : st.miss === 'ph' ? !r.s.guardian_phone : st.miss === 'cls' ? !r.c.id : true);
      const list = lv4.filter(r => missF(r) && (!q || norm(r.s.full_name + ' ' + (r.s.student_no || '') + ' ' + (r.s.national_id || '')).includes(q)));
      const cnt = (arr, k) => { const m = new Map(); arr.forEach(r => m.set(r[k], (m.get(r[k]) || 0) + 1)); return m; };
      const secs = (S.sections || []).filter(x => R.some(r => r.sec === x.id)), cS = cnt(R, 'sec');
      const stages = [...cnt(lv1, 'stage').entries()].sort((a, b) => ['KG', 'ابتدائي', 'متوسط', 'ثانوي'].indexOf(a[0]) - ['KG', 'ابتدائي', 'متوسط', 'ثانوي'].indexOf(b[0]));
      const grades = [...cnt(lv2, 'grade').entries()].sort((a, b) => { const ca = lv2.find(r => r.grade === a[0]).c, cb = lv2.find(r => r.grade === b[0]).c; return sortCls(ca, cb); });
      const classes = [...cnt(lv3, 'cls').entries()].map(([id, n]) => [cOf(id), n]).filter(x => x[0].id).sort((a, b) => sortCls(a[0], b[0]));
      const sel = (k, label, items) => `<div class="field"><label for="sbF-${k}">${label}</label><select class="in${st[k] ? ' on' : ''}" id="sbF-${k}" data-fs="${k}">${items.map(([v, l, n]) => `<option value="${esc(v)}" ${st[k] === v ? 'selected' : ''}>${esc(l)} — ${AR(n)}</option>`).join('')}</select></div>`;
      // مستوى الرسم: أدق مستوى لم يُختر بعد
      const level = !st.sec && secs.length > 1 ? ['sec', [...cnt(lv1, 'sec').entries()].map(([k, n]) => [k, secName(k), n])] : !st.stage && stages.length > 1 ? ['stage', stages.map(([k, n]) => [k, k, n])] : !st.grade && grades.length > 1 ? ['grade', grades.map(([k, n]) => [k, k, n])] : !st.cls ? ['cls', classes.map(([c, n]) => [c.id, c.name, n])] : null;
      const mx = level ? Math.max(1, ...level[1].map(x => x[2])) : 1;
      const nCls = new Set(lv4.map(r => r.cls).filter(Boolean)).size, per = nCls ? Math.round(lv4.length / nCls) : 0;
      const byC = [...cnt(lv4, 'cls').entries()].filter(([id]) => id).map(([id, n]) => [cOf(id), n]).sort((a, b) => b[1] - a[1]);
      const noNid = lv4.filter(r => !r.s.national_id).length, noPh = lv4.filter(r => !r.s.guardian_phone).length;
      const crumb = [st.sec && secName(st.sec), st.stage, st.grade, st.cls && cOf(st.cls).name].filter(Boolean);
      el.innerHTML = `
        <div class="grid g4" style="margin:6px 0 4px">
          <button type="button" class="kpi navy btnlike" data-k="all"><span class="more">التفاصيل</span><div class="k">الطلاب ${crumb.length ? 'في الاختيار' : ''}</div><div class="v">${AR(lv4.length)}</div><div class="d">من ${AR(R.length)} في المدرسة</div></button>
          <button type="button" class="kpi btnlike" data-k="cls"><span class="more">التفاصيل</span><div class="k">الفصول</div><div class="v">${AR(nCls)}</div><div class="d">متوسط ${AR(per)} طالب للفصل</div></button>
          <button type="button" class="kpi btnlike" data-k="nid"><span class="more">${st.miss === 'nid' ? 'إلغاء التصفية' : 'عرضهم'}</span><div class="k">بلا رقم هوية</div><div class="v"${noNid ? ' style="color:var(--warn)"' : ''}>${AR(noNid)}</div><div class="d">يلزم للربط بأوراق الاختبارات</div></button>
          <button type="button" class="kpi btnlike" data-k="ph"><span class="more">${st.miss === 'ph' ? 'إلغاء التصفية' : 'عرضهم'}</span><div class="k">بلا جوال ولي أمر</div><div class="v"${noPh ? ' style="color:var(--warn)"' : ''}>${AR(noPh)}</div><div class="d">للتواصل والإشعارات</div></button></div>
        <div class="sb-fl" role="group" aria-label="تصفية الطلاب">
          ${own && secs.length > 1 ? sel('sec', 'القسم', [['', 'كل الأقسام', R.length]].concat(secs.map(x => [x.id, x.name + (x.id === S.sectionId ? ' (المختار)' : ''), cS.get(x.id) || 0]))) : ''}
          ${sel('stage', 'المرحلة', [['', 'كل المراحل', lv1.length]].concat(stages.map(([k, n]) => [k, k, n])))}
          ${sel('grade', 'الصف', [['', 'كل الصفوف', lv2.length]].concat(grades.map(([k, n]) => [k, k, n])))}
          ${sel('cls', 'الفصل', [['', 'كل الفصول', lv3.length]].concat(classes.map(([c, n]) => [c.id, classes.filter(([x]) => x.name === c.name).length > 1 ? c.name + ' · ' + secName(c.section_id).replace(/^قسم\s*/, '') : c.name, n])))}
          <div class="field"><label for="sbQ">بحث</label><input class="in" id="sbQ" value="${esc(st.q)}" placeholder="الاسم أو رقم الطالب أو الهوية"></div></div>
        ${own && st.sec !== (S.sectionId || '') ? `<div class="sb-other" role="status"><span style="flex:1;min-width:220px">👁 تعرض الآن ${st.sec ? `«<b>${esc(secName(st.sec))}</b>»` : '<b>كل الأقسام</b>'} للاطلاع فقط — الإضافة والاستيراد تكون إلى القسم المختار أعلى الصفحة «<b>${esc(secName(S.sectionId))}</b>».</span><button type="button" class="btn ghost sm" id="sbMine">العودة إلى طلاب قسمي</button></div>` : ''}
        ${level && level[1].length > 1 ? `<div class="sec-box"><b>التوزيع حسب ${{ sec: 'القسم', stage: 'المرحلة', grade: 'الصف', cls: 'الفصل' }[level[0]]}</b> <span class="small muted">— اضغط أي شريط للنزول إليه</span><div class="sb-bars">${level[1].map(([k, l, n]) => `<button type="button" class="sb-bar" data-lv="${level[0]}" data-v="${esc(k)}" aria-label="${esc(l)}: ${AR(n)} طالب"><span class="sb-bl">${esc(l)}</span><span class="sb-bt"><i style="width:${Math.round(n / mx * 100)}%"></i></span><b>${AR(n)}</b></button>`).join('')}</div></div>` : ''}
        <div class="sb-tools">
          <div class="rs-seg" role="radiogroup" style="display:flex;border:1.5px solid #DCE7F3;border-radius:12px;overflow:hidden">${[['table', 'جدول'], ['groups', 'قوائم حسب الفصل']].map(([k, l]) => `<button type="button" data-vw="${k}" role="radio" aria-checked="${st.view === k}" style="border:0;padding:6px 12px;font:inherit;cursor:pointer;background:${st.view === k ? '#082B5A' : '#fff'};color:${st.view === k ? '#fff' : '#082B5A'}">${l}</button>`).join('')}</div>
          ${st.miss ? `<span class="pill st-submitted">تصفية: ${st.miss === 'nid' ? 'بلا رقم هوية' : 'بلا جوال ولي أمر'} <button type="button" id="sbMx" aria-label="إلغاء" style="border:0;background:none;cursor:pointer">×</button></span>` : ''}
          <span style="flex:1"></span><button class="btn ghost sm" id="sbP">${A.I.print || ''} طباعة القوائم</button><button class="btn ghost sm" id="sbX">${A.I.down || ''} Excel</button></div>
        ${crumb.length ? `<div class="sb-crumb">العرض: ${crumb.map(x => `<b>${esc(x)}</b>`).join(' ‹ ')} · ${AR(list.length)} طالب ${st.stage || st.grade || st.cls || st.q || st.miss ? '<button class="btn ghost sm" id="sbR">مسح التصفية</button>' : ''}</div>` : `<div class="sb-crumb">${AR(list.length)} طالب</div>`}
        <div id="sbL"></div>`;
      const row = (r, i) => `<tr><td>${AR(i + 1)}</td><td><b>${esc(r.s.full_name)}</b></td>${st.view === 'table' ? `<td>${esc(r.c.name || '—')}${!st.sec && (S.sections || []).length > 1 ? `<div class="sb-sec">${esc(secName(r.sec))}</div>` : ''}</td>` : ''}<td dir="ltr" class="small">${r.s.national_id ? esc(r.s.national_id) : '<span class="faint">—</span>'}</td><td>${esc(r.s.student_no || '')}</td><td class="small">${esc(r.s.guardian_name || '')} <span dir="ltr">${esc(r.s.guardian_phone || '')}</span></td><td class="row" style="gap:4px;flex-wrap:nowrap"><button class="btn ghost sm" data-ed="${r.s.id}">تعديل</button><button class="btn bad sm" data-off="${r.s.id}" title="إيقاف (لا يحذف سجله)">إيقاف</button>${S.me.is_owner && A.peopleRemove ? `<button class="btn ghost sm" data-prm="${r.s.id}" title="دمج طالب مكرر أو حذفه نهائياً">دمج/حذف</button>` : ''}</td></tr>`;
      const head = withCls => `<thead><tr><th>م</th><th>الطالب</th>${withCls ? '<th>الفصل</th>' : ''}<th>رقم الهوية</th><th>رقم الطالب</th><th>ولي الأمر</th><th></th></tr></thead>`;
      const groups = () => { const g = new Map(); list.forEach(r => { (g.get(r.cls) || g.set(r.cls, []).get(r.cls)).push(r); }); return [...g.entries()].map(([id, L]) => [cOf(id), L]).sort((a, b) => sortCls(a[0], b[0])); };
      const L = $('#sbL', el);
      if (!list.length) L.innerHTML = A.emptyBox('لا طلاب في هذا الاختيار');
      else if (st.view === 'table') L.innerHTML = `<div class="scroll" style="max-height:560px"><table class="tbl">${head(true)}<tbody>${list.slice(0, 800).map(row).join('')}</tbody></table></div>${list.length > 800 ? `<p class="small muted">يُعرض أول ٨٠٠ — اختر قسماً أو مرحلة أو استخدم البحث</p>` : ''}`;
      else L.innerHTML = groups().map(([c, G]) => `<section class="sb-grp"><header><h3>${esc(c.name || 'بلا فصل')}</h3><span class="small muted">${esc(secName(c.section_id))} · ${esc(stage(c))}</span><span class="pill">${AR(G.length)} طالب</span><button class="btn ghost sm" data-pc="${c.id || ''}">${A.I.print || ''} طباعة</button></header><div class="scroll"><table class="tbl">${head(false)}<tbody>${G.map(row).join('')}</tbody></table></div></section>`).join('');
      bind(el);
      // التصفية
      $$('[data-fs]', el).forEach(b => b.onchange = () => { const k = b.dataset.fs; st[k] = b.value; const order = ['sec', 'stage', 'grade', 'cls']; order.slice(order.indexOf(k) + 1).forEach(x => st[x] = ''); draw(); const n = $('#sbF-' + k, el); if (n) n.focus(); });
      const MI = $('#sbMine', el); if (MI) MI.onclick = () => { Object.assign(st, { sec: S.sectionId || '', stage: '', grade: '', cls: '' }); draw(); };
      $$('[data-lv]', el).forEach(b => b.onclick = () => { st[b.dataset.lv] = b.dataset.v; draw(); });
      $$('[data-vw]', el).forEach(b => b.onclick = () => { st.view = b.dataset.vw; draw(); });
      let tq; $('#sbQ', el).oninput = e => { clearTimeout(tq); tq = setTimeout(() => { st.q = e.target.value; const pos = e.target.selectionStart; draw(); const n = $('#sbQ', el); n.focus(); try { n.setSelectionRange(pos, pos); } catch (_) { } }, 250); };
      const R2 = $('#sbR', el); if (R2) R2.onclick = () => { Object.assign(st, { sec: own ? st.sec : (S.sectionId || ''), stage: '', grade: '', cls: '', q: '', miss: '' }); draw(); };
      const MX = $('#sbMx', el); if (MX) MX.onclick = () => { st.miss = ''; draw(); };
      // البطاقات التفاعلية
      $$('[data-k]', el).forEach(b => b.onclick = () => { const k = b.dataset.k;
        if (k === 'nid' || k === 'ph') { st.miss = st.miss === k ? '' : k; return draw(); }
        if (!A.attDrill) return;
        if (k === 'cls') return A.attDrill({ title: 'الفصول', sub: crumb.join(' ‹ '), cols: ['الفصل', 'القسم', 'المرحلة', 'الصف', 'عدد الطلاب', 'بلا هوية', 'بلا جوال'], rows: byC.map(([c, n]) => ({ q: c.name, cells: [`<b>${esc(c.name)}</b>`, esc(secName(c.section_id)), esc(stage(c)), esc(grade(c)), AR(n), AR(lv4.filter(r => r.cls === c.id && !r.s.national_id).length), AR(lv4.filter(r => r.cls === c.id && !r.s.guardian_phone).length)] })) });
        A.attDrill({ title: 'الطلاب', sub: crumb.join(' ‹ ') || 'كل المدرسة', cols: ['الطالب', 'الفصل', 'القسم', 'رقم الطالب', 'ولي الأمر', 'الجوال'], rows: lv4.map(r => ({ q: r.s.full_name, cells: [`<b>${esc(r.s.full_name)}</b>`, esc(r.c.name || ''), esc(secName(r.sec)), esc(r.s.student_no || ''), esc(r.s.guardian_name || ''), `<span dir="ltr">${esc(r.s.guardian_phone || '')}</span>`] })) }); });
      // الطباعة والتصدير
      const printLists = only => { const G = groups().filter(([c]) => !only || c.id === only);
        A.printDoc(only ? 'قائمة طلاب ' + (G[0] ? G[0][0].name : '') : 'قوائم الطلاب', crumb.join(' ‹ ') || ((S.school || {}).name || ''), G.map(([c, X]) => `<h3>${esc(c.name || 'بلا فصل')} — ${AR(X.length)} طالب</h3><table><thead><tr><th style="width:36px">م</th><th>اسم الطالب</th><th>رقم الطالب</th><th>ولي الأمر</th><th>الجوال</th><th style="width:22%">ملاحظات</th></tr></thead><tbody>${X.map((r, i) => `<tr><td>${AR(i + 1)}</td><td class="lt"><b>${esc(r.s.full_name)}</b></td><td>${esc(r.s.student_no || '')}</td><td>${esc(r.s.guardian_name || '')}</td><td dir="ltr">${esc(r.s.guardian_phone || '')}</td><td></td></tr>`).join('')}</tbody></table>`).join('')); };
      $('#sbP', el).onclick = () => printLists(null);
      $$('[data-pc]', el).forEach(b => b.onclick = () => printLists(b.dataset.pc));
      $('#sbX', el).onclick = () => { const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] };
        const add = (n, rows) => { const ws = XLSX.utils.json_to_sheet(rows); ws['!views'] = [{ RTL: true }]; XLSX.utils.book_append_sheet(wb, ws, String(n).replace(/[\\/?*[\]:]/g, '-').slice(0, 31) || 'ورقة'); };
        const toRow = (r, i) => ({ م: i + 1, الاسم: r.s.full_name, الفصل: r.c.name || '', القسم: secName(r.sec), المرحلة: r.stage, الصف: r.grade, 'رقم الطالب': r.s.student_no || '', 'رقم الهوية': r.s.national_id || '', 'ولي الأمر': r.s.guardian_name || '', 'جوال ولي الأمر': r.s.guardian_phone || '' });
        add('الكل', list.map(toRow)); const used = new Set(['الكل']); groups().forEach(([c, X]) => { let n = (c.name || 'بلا فصل').slice(0, 28); while (used.has(n)) n += '_'; used.add(n); add(n, X.map(toRow)); });
        XLSX.writeFile(wb, `قوائم الطلاب${crumb.length ? ' - ' + crumb.join(' - ') : ''}.xlsx`.replace(/[\\/:*?"<>|]/g, '-')); };
    };
    draw();
  };
})();
