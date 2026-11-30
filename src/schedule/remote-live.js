/* منصة دينا — متابعة روابط التعليم عن بعد (لحظية)
   - A.rlBox(el): حصص اليوم عن بعد (من جدول استثنائي «معتمد ومنشور» فقط) كأيقونات تتوسع، وفيها زر الدخول بالرابط (يُسجَّل الدخول).
   - A.rlReport(el, {ds}): تقرير لحظي بمن أكمل إدخال روابط حصصه ومن لم يكمل، ليوم أو أسبوع أو فترة أو كامل الجدول، مع طباعة وExcel.
   - لا شيء هنا يُعدّل البيانات؛ كله قراءة. الظهور لغير المالك بمفتاح tfeat('rlive').
   - الروابط الموحدة من الإدارة (A.roomInfo) لا تدخل الحساب إلا بعد اعتمادها ونشرها (rooms.pub). */
(function () {
  const A = window.APP, V = window.VIEWS, { S, api, $, $$, esc, AR, DAYS, PER } = A;
  const tKey = x => x.t || (x.tn ? 'n:' + x.tn : '');
  const tName = x => (x.t && A.personName(x.t)) || x.tn || 'بلا معلم';
  const sName = x => (x.s && A.subjName(x.s)) || x.sn || '—';
  const cName = c => (A._live && A._live.cName ? A._live.cName(c) : String(c));
  const today = () => (A._live && A._live.today ? A._live.today() : A.isoDate(new Date()));
  const can = () => !!(S.me && (S.me.is_owner || (A.tfeat && A.tfeat('rlive'))));
  const urlOk = u => /^https?:\/\/\S+$/i.test(String(u || '').trim());

  // ---- الجداول المنشورة للقسم الحالي ----
  A.rlLoad = async function (secId) {
    const l = (await api.list('display_schedules', { section_id: secId || S.sectionId }).catch(() => [])) || [];
    return l.filter(d => d.published && d.date_from && d.date_to && (d.slots || []).length).sort((a, b) => String(b.published_at || '').localeCompare(String(a.published_at || '')));
  };
  const datesOf = ds => { const M = ds.meta || {}, days = M.days || [0, 1, 2, 3, 4], out = []; const a = A.parseDate(ds.date_from), z = A.parseDate(ds.date_to); for (let x = new Date(a), n = 0; x <= z && n < 400; x.setDate(x.getDate() + 1), n++) { if (days.includes(x.getDay())) out.push({ iso: A.isoDate(x), d: x.getDay() }); } return out; };
  const entries = async ds => { try { return A._liveEntries ? await A._liveEntries.entriesOf([ds.id], [ds]) : ((await api.list('live_entries', { ds_id: ds.id })) || []); } catch (_) { return []; } };
  // الرابط المعتمد لحصة: رابط الحصة ← رابط الفصل ← رابط المعلم في الجدول ← رابط الدرس المكتوب ← القاعة الدائمة (الموحدة تُحتسب بعد اعتمادها)
  const resolve = (ds, x, E) => {
    const L = ds.links || {}, c = (L.cell || {})[`${x.c}|${x.d}|${x.p}`]; if (urlOk(c)) return { url: c, src: 'حصة' };
    const k = (L.cls || {})[x.c]; if (urlOk(k)) return { url: k, src: 'فصل' };
    const t = x.t && (L.tch || {})[x.t]; if (urlOk(t)) return { url: t, src: 'معلم' };
    const e = (E || []).find(y => y.class_id === x.c && y.day === x.d && y.period === x.p); if (e && urlOk(e.link)) return { url: e.link, src: 'درس' };
    const r = A.roomInfo ? A.roomInfo(x.c, x.t, { strict: true }) : { url: '' }; if (urlOk(r.url)) return { url: r.url, src: { class: 'قاعة الفصل', teacher: 'قاعة المعلم', general: 'قاعة عامة' }[r.src] || 'قاعة' };
    return { url: '', src: '' };
  };
  A.rlResolve = resolve;
  const join = (ds, x) => { try { if (api.rpc) api.rpc('log_live_click_staff', { p_ds: ds.id, p_class: x.c, p_day: x.d, p_period: x.p }).catch(() => { }); } catch (_) { } };

  // ---- مربع المتابعة اللحظية: حصص اليوم عن بعد ----
  A.rlBox = async function (el) {
    if (!el || !can()) { if (el) el.innerHTML = ''; return; }
    const day = today(), dw = A.parseDate(day).getDay(), sec = A.section();
    const list = (await A.rlLoad(sec.id)).filter(d => d.date_from <= day && day <= d.date_to && (d.meta && d.meta.days || [0, 1, 2, 3, 4]).includes(dw));
    if (!document.body.contains(el)) return;
    if (!list.length) { el.innerHTML = ''; return; }
    const ds = list[0], E = await entries(ds), slots = ds.slots.filter(x => x.d === dw);
    const cur = A.curPeriod ? A.curPeriod(null) : -1;
    const periods = [...new Set(slots.map(x => x.p))].sort((a, b) => a - b);
    const R = slots.map(x => ({ x, r: resolve(ds, x, E) })), got = R.filter(o => o.r.url).length;
    const byT = {}; R.forEach(o => { const k = tKey(o.x) || '—'; const q = byT[k] = byT[k] || { n: tName(o.x), t: 0, g: 0 }; q.t++; if (o.r.url) q.g++; });
    const T = Object.values(byT), done = T.filter(q => q.g === q.t).length;
    const css = document.getElementById('rlcss') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'rlcss', textContent: `.rl-box{margin-top:12px;border:1px solid #CFE0F2;border-radius:14px;background:#fff;padding:12px 14px}.rl-box h3{margin:0 0 4px;color:#082B5A;font-size:1.02rem}.rl-sum{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.rl-sum .k{flex:1 1 130px;border:1px solid #CFE0F2;border-radius:10px;padding:8px 10px;background:#F4F9FD;font-size:.85rem}.rl-sum .k b{display:block;font-size:1.2rem;color:#082B5A}.rl-sum .k.ok{background:#EEF8F1;border-color:#BADF93}.rl-sum .k.w{background:#FFF7E6;border-color:#F2D58B}.rl-p{border:1px solid #CFE0F2;border-radius:12px;margin:6px 0;background:#fff}.rl-p>summary{cursor:pointer;display:flex;align-items:center;gap:10px;padding:10px 12px;min-height:44px;list-style:none;font-weight:700;color:#082B5A}.rl-p>summary::-webkit-details-marker{display:none}.rl-p>summary:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px;border-radius:12px}.rl-p.cur{border-color:#2E8B57;box-shadow:0 0 0 2px #BADF9366}.rl-ic{width:34px;height:34px;border-radius:50%;background:#005499;color:#fff;display:grid;place-items:center;flex:none;font-size:1rem}.rl-p.cur .rl-ic{background:#2E8B57}.rl-p[open]>summary .rl-ch{transform:rotate(180deg)}.rl-ch{margin-inline-start:auto;transition:transform .2s}.rl-rows{padding:2px 12px 10px;display:grid;gap:6px}.rl-r{display:flex;flex-wrap:wrap;align-items:center;gap:8px;border-top:1px dashed #DCE8F4;padding-top:6px}.rl-r .grow{flex:1 1 180px;min-width:0}.rl-r .src{font-size:.75rem;color:#4a5b70}.rl-no{color:#B54708;font-size:.82rem;font-weight:700}@media(prefers-reduced-motion:reduce){.rl-ch{transition:none}}` }));
    void css;
    el.innerHTML = `<div class="rl-box"><h3>🎥 حصص التعليم عن بعد اليوم — ${esc(ds.label || '')}</h3>
      <p class="small muted" style="margin:0">جدول معتمد ومنشور · يتحدّث تلقائياً. اضغط على الحصة لعرض فصولها ودخولها بروابطها.</p>
      <div class="rl-sum"><div class="k ${got === R.length ? 'ok' : 'w'}"><b>${AR(got)}/${AR(R.length)}</b>حصة لها رابط دخول</div><div class="k ${done === T.length ? 'ok' : 'w'}"><b>${AR(done)}/${AR(T.length)}</b>معلم أكمل روابط حصصه اليوم</div><div class="k"><b>${AR(T.length - done)}</b>معلم لم يكمل</div></div>
      ${periods.map(p => { const rs = R.filter(o => o.x.p === p).sort((a, b) => cName(a.x.c).localeCompare(cName(b.x.c), 'ar')), g = rs.filter(o => o.r.url).length;
        return `<details class="rl-p ${p === cur ? 'cur' : ''}" ${p === cur ? 'open' : ''}><summary><span class="rl-ic" aria-hidden="true">🎥</span><span>${PER[p] || 'الحصة ' + AR(p + 1)}${p === cur ? ' · الآن' : ''}</span><span class="small ${g === rs.length ? '' : 'rl-no'}" style="font-weight:400">${AR(g)}/${AR(rs.length)} بروابط</span><span class="rl-ch" aria-hidden="true">▾</span></summary><div class="rl-rows">${rs.map(o => `<div class="rl-r"><div class="grow"><b>${esc(cName(o.x.c))}</b> · ${esc(sName(o.x))}<div class="small">${esc(tName(o.x))}${o.r.url ? ` <span class="src">· ${esc(o.r.src)}</span>` : ''}</div></div>${o.r.url ? `<a class="btn ok sm" href="${esc(o.r.url)}" target="_blank" rel="noopener" data-rlj="${esc(o.x.c)}|${o.x.d}|${o.x.p}">دخول الحصة</a>` : '<span class="rl-no">لم يُدخل الرابط بعد</span>'}</div>`).join('')}</div></details>`; }).join('')}
      <div class="row" style="gap:6px;margin-top:8px"><button class="btn ghost sm" id="rlRep" type="button">📊 تقرير إنجاز الروابط</button></div></div>`;
    el.querySelectorAll('[data-rlj]').forEach(a => a.addEventListener('click', () => { const [c, d, p] = a.dataset.rlj.split('|'); join(ds, { c, d: +d, p: +p }); }));
    const rb = $('#rlRep', el); if (rb) rb.onclick = () => { A.modal('<div id="rlMo"></div>', { cls: 'wide' }); setTimeout(() => A.rlReport($('#rlMo'), { ds }), 0); };
  };

  // ---- التقرير ----
  A.rlReport = async function (el, o) {
    if (!el) return; o = o || {};
    el.innerHTML = '<div class="spinner"></div>';
    const all = o.ds ? [o.ds] : await A.rlLoad(); if (!all.length) { el.innerHTML = '<p class="small muted">لا يوجد جدول تعليم عن بعد معتمد ومنشور.</p>'; return; }
    let ds = all[0], E = await entries(ds); const st = { scope: 'day', day: '', from: '', to: '', t: '' };
    const init = () => { const D = datesOf(ds), t = today(); st.day = (D.find(x => x.iso >= t) || D[D.length - 1] || {}).iso || ds.date_from; st.from = ds.date_from; st.to = ds.date_to; };
    init();
    const rows = () => {
      const D = datesOf(ds), inR = x => st.scope === 'day' ? x.iso === st.day : st.scope === 'week' ? (() => { const w = A.parseDate(st.day); w.setDate(w.getDate() - w.getDay()); const a = A.isoDate(w); w.setDate(w.getDate() + 6); return x.iso >= a && x.iso <= A.isoDate(w); })() : st.scope === 'range' ? x.iso >= st.from && x.iso <= st.to : true;
      const by = {}; let tot = 0, got = 0;
      D.filter(inR).forEach(({ iso, d }) => ds.slots.filter(x => x.d === d && (!st.t || tKey(x) === st.t)).forEach(x => { const k = tKey(x) || '—', q = by[k] = by[k] || { n: tName(x), t: 0, g: 0, miss: [] }, r = resolve(ds, x, E); q.t++; tot++; if (r.url) { q.g++; got++; } else q.miss.push({ iso, d, p: x.p, c: x.c, s: sName(x) }); }));
      return { R: Object.values(by).sort((a, b) => (a.g / a.t) - (b.g / b.t) || a.n.localeCompare(b.n, 'ar')), tot, got };
    };
    const pc = (a, b) => b ? Math.round(100 * a / b) : 0;
    const lab = () => st.scope === 'day' ? `يوم ${DAYS[A.parseDate(st.day).getDay()]} ${AR(A.dmy(A.parseDate(st.day)))}` : st.scope === 'week' ? `أسبوع ${AR(A.dmy(A.parseDate(st.day)))}` : st.scope === 'range' ? `من ${AR(A.dmy(A.parseDate(st.from)))} إلى ${AR(A.dmy(A.parseDate(st.to)))}` : `كامل الفترة ${AR(A.dmy(A.parseDate(ds.date_from)))} — ${AR(A.dmy(A.parseDate(ds.date_to)))}`;
    const state = q => q.g === q.t ? ['مكتمل', 'st-approved'] : q.g === 0 ? ['لم يبدأ', 'st-returned'] : ['ناقص', 'st-submitted'];
    const table = (R, pr) => `<table class="${pr ? '' : 'tbl'}"><thead><tr><th>المعلم</th><th>الحصص</th><th>بروابط</th><th>بلا رابط</th><th>الإنجاز</th><th>الحالة</th></tr></thead><tbody>${R.map(q => { const s = state(q); return `<tr><td>${esc(q.n)}</td><td>${AR(q.t)}</td><td>${AR(q.g)}</td><td>${AR(q.t - q.g)}</td><td>${AR(pc(q.g, q.t))}٪</td><td><span class="pill ${s[1]}">${s[0]}</span></td></tr>`; }).join('') || '<tr><td colspan="6">لا حصص في هذا النطاق</td></tr>'}</tbody></table>`;
    const teachers = [...new Map(ds.slots.filter(x => tKey(x)).map(x => [tKey(x), tName(x)])).entries()].sort((a, b) => a[1].localeCompare(b[1], 'ar'));
    let tm = null;
    const draw = () => {
      const { R, tot, got } = rows(), D = datesOf(ds), full = R.filter(q => q.g === q.t).length;
      const sel = all.length > 1 ? `<div class="field" style="margin:0"><label for="rlS">الجدول</label><select class="in" id="rlS">${all.map(d => `<option value="${d.id}" ${d.id === ds.id ? 'selected' : ''}>${esc(d.label || d.id)}</option>`).join('')}</select></div>` : '';
      el.innerHTML = `<div class="row" style="gap:8px;flex-wrap:wrap;align-items:end;margin-bottom:10px">${sel}
        <div class="field" style="margin:0"><label>النطاق</label><div class="kpick" id="rlSc">${[['day', 'يوم'], ['week', 'أسبوع'], ['range', 'فترة'], ['all', 'كامل الجدول']].map(([k, l]) => `<button type="button" data-s="${k}" class="${st.scope === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
        ${st.scope === 'day' || st.scope === 'week' ? `<div class="field" style="margin:0"><label for="rlD">${st.scope === 'week' ? 'يوم من الأسبوع' : 'اليوم'}</label><select class="in" id="rlD">${D.map(x => `<option value="${x.iso}" ${x.iso === st.day ? 'selected' : ''}>${DAYS[x.d]} ${AR(A.dmy(A.parseDate(x.iso)))}</option>`).join('')}</select></div>` : ''}
        ${st.scope === 'range' ? `<div class="field" style="margin:0"><label for="rlF">من</label><input class="in" type="date" id="rlF" value="${st.from}" min="${ds.date_from}" max="${ds.date_to}"></div><div class="field" style="margin:0"><label for="rlT">إلى</label><input class="in" type="date" id="rlT" value="${st.to}" min="${ds.date_from}" max="${ds.date_to}"></div>` : ''}
        <div class="field" style="margin:0"><label for="rlM2">المعلم</label><select class="in" id="rlM2"><option value="">كل المعلمين</option>${teachers.map(([k, n]) => `<option value="${esc(k)}" ${k === st.t ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>
        <button class="btn ghost sm" id="rlP" type="button">طباعة / PDF</button><button class="btn ghost sm" id="rlX" type="button">تصدير Excel</button><button class="btn ghost sm" id="rlR" type="button">↻ تحديث</button></div>
        <div class="rl-sum" style="display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px"><div class="k ${got === tot ? 'ok' : 'w'}" style="flex:1 1 140px;border:1px solid #CFE0F2;border-radius:10px;padding:8px 10px"><b style="display:block;font-size:1.2rem">${AR(pc(got, tot))}٪</b>نسبة الحصص التي لها رابط</div><div class="k" style="flex:1 1 140px;border:1px solid #CFE0F2;border-radius:10px;padding:8px 10px"><b style="display:block;font-size:1.2rem">${AR(got)}/${AR(tot)}</b>حصة بروابط</div><div class="k" style="flex:1 1 140px;border:1px solid #CFE0F2;border-radius:10px;padding:8px 10px"><b style="display:block;font-size:1.2rem">${AR(full)}/${AR(R.length)}</b>معلم أكمل روابطه</div><div class="k" style="flex:1 1 140px;border:1px solid #CFE0F2;border-radius:10px;padding:8px 10px"><b style="display:block;font-size:1.2rem">${AR(R.length - full)}</b>معلم لم يكمل</div></div>
        <div class="scroll">${table(R)}</div>
        ${st.t && R[0] && R[0].miss.length ? `<details class="dz-det" open><summary>حصص بلا رابط (${AR(R[0].miss.length)})</summary><ul class="small">${R[0].miss.map(m => `<li>${DAYS[m.d]} ${AR(A.dmy(A.parseDate(m.iso)))} · ${PER[m.p] || 'الحصة ' + AR(m.p + 1)} · ${esc(cName(m.c))} — ${esc(m.s)}</li>`).join('')}</ul></details>` : ''}
        <p class="small muted">«بروابط» = للحصة رابط دخول (حصة، فصل، معلم، رابط درس، أو قاعة دائمة بعد اعتمادها). يتحدّث التقرير تلقائياً كل نصف دقيقة. ${esc(lab())}</p>`;
      const g = id => $(id, el);
      $$('#rlSc button', el).forEach(b => b.onclick = () => { st.scope = b.dataset.s; draw(); });
      if (g('#rlS')) g('#rlS').onchange = async e => { ds = all.find(d => d.id === e.target.value) || ds; E = await entries(ds); init(); draw(); };
      if (g('#rlD')) g('#rlD').onchange = e => { st.day = e.target.value; draw(); };
      if (g('#rlF')) g('#rlF').onchange = e => { st.from = e.target.value; draw(); }; if (g('#rlT')) g('#rlT').onchange = e => { st.to = e.target.value; draw(); };
      g('#rlM2').onchange = e => { st.t = e.target.value; draw(); };
      g('#rlR').onclick = async () => { E = await entries(ds); draw(); A.toast('تم التحديث', 'ok'); };
      g('#rlP').onclick = () => { const x = rows(); A.printDoc('تقرير إنجاز روابط التعليم عن بعد — ' + (ds.label || ''), lab(), table(x.R, true)); };
      g('#rlX').onclick = () => { if (!window.XLSX) return; const x = rows(), ws = XLSX.utils.json_to_sheet(x.R.map(q => ({ 'المعلم': q.n, 'الحصص': q.t, 'بروابط': q.g, 'بلا رابط': q.t - q.g, 'الإنجاز %': pc(q.g, q.t), 'الحالة': state(q)[0] }))), wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'الروابط'); XLSX.writeFile(wb, 'تقرير-روابط-التعليم-عن-بعد.xlsx'); };
    };
    draw();
    clearInterval(el._rlT); el._rlT = setInterval(async () => { if (!document.body.contains(el)) { clearInterval(el._rlT); return; } if (document.hidden || el.contains(document.activeElement) && /INPUT|SELECT/.test((document.activeElement || {}).tagName || '')) return; try { E = await entries(ds); draw(); } catch (_) { } }, 30000);
    void tm;
  };

  // ---- «عرض الجداول والإسنادات»: يظهر أعلى الصفحة متى وُجد جدول عن بعد منشور يشمل اليوم (بالتغليف، دون المساس بالأصل) ----
  const tv0 = V.ttviews;
  if (tv0) V.ttviews = async function (root) {
    const r = await tv0.apply(this, arguments);
    try {
      if (can() && root && !(root.querySelector && root.querySelector('#rlTv'))) {
        const h = document.createElement('div'); h.id = 'rlTv'; root.insertBefore(h, root.firstChild);
        A.rlBox(h).catch(() => { });
      }
    } catch (e) { console.warn(e); }
    return r;
  };
})();
