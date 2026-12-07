/* منصة دينا — اليوم الدراسي والجدول الزمني (لحساب المالك داخل استوديو الجداول)
   لكل قسم: أيام الدراسة، عدد الحصص، جداول زمنية مسمّاة (بداية اليوم، مدة كل حصة، وقت الانتقال، فسحات تختلف حسب الصفوف)،
   تفعيل جدول لفترة محددة ثم العودة تلقائياً للجدول الأساسي، الإجازات بالتاريخ، وملصق «الجدول الزمني لليوم الدراسي» للطباعة والصورة.
   يُحفظ في sections.bell — ولا يمس خطط المعلمين. */
(function () {
  const A = window.APP, V = window.VIEWS, { S, api, $, $$, esc, AR, DAYS, PER } = A;
  const uid = () => Math.random().toString(36).slice(2, 9);
  const toMin = t => { const [h, m] = String(t || '07:00').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
  const hhmm = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const fmt = (m, b) => { const h24 = Math.floor(m / 60) % 24, mm = String(m % 60).padStart(2, '0'); if (b && b.h24) return AR(String(h24).padStart(2, '0') + ':' + mm); const h = h24 % 12 || 12; return `${AR(h + ':' + mm)} ${h24 < 12 ? 'ص' : 'م'}`; };
  const isoToday = () => A.isoDate(new Date());
  const dAR = iso => { const [y, m, d] = String(iso || '').split('-'); return d ? AR(`${+d}/${+m}/${y}`) : ''; };
  // نفس فصول شاشة اللوحة: النشطة فقط، بلا الفصل التجريبي، بترتيبها
  const allCls = () => ((S.allClasses && S.allClasses.length ? S.allClasses : S.classes) || []).filter(c => c.active !== false && !c.is_test).sort((a, b) => (a.sort || 0) - (b.sort || 0));
  // توقيت اليوم: عند وجود فسحات/صلاة خاصة ببعض الصفوف يُعرض جدول «الحصة × الفئة» بنفس حساب الملصق وترتيب فئاته
  const brIco = x => /صلا/.test(x.label || '') ? '🕌' : '☕';
  const stripOne = (items, f) => `<div class="bl-strip" role="list">${items.map(x => `<div role="listitem" class="bl-it ${x.k}" style="flex:${Math.max(1, x.dur)}" title="${x.k === 'p' ? 'الحصة ' + (x.i + 1) : esc(x.label || 'انتقال')} ${f(x.from)} – ${f(x.to)}">${x.k === 'p' ? `<b>${AR(x.i + 1)}</b><small>${f(x.from)}</small>` : x.k === 'b' ? `<b>${brIco(x)}</b><small>${esc(x.label || 'الفسحة')}</small>` : ''}</div>`).join('')}</div>`;
  const dayMx = pl => { const DB = window.DinaBell; if (!DB || !DB.matrix || !pl || !pl.sched) return null; const P = pl.items.filter(x => x.k === 'p').length; return P ? DB.matrix(pl.sched, P, allCls()) : null; };
  const dayEnd = (pl, M) => M ? Math.max(...M.cols.map(c => c.end)) : pl.end;
  const rng = (c, f) => `<span style="white-space:nowrap">${f(c.from)} – ${f(c.to)}</span>`;
  const dayBreaks = (pl, M, f) => {
    if (!M) { const br = pl.items.filter(x => x.k === 'b'); return br.length ? br.map(x => `${esc((x.label || 'الفسحة').trim())} ${rng(x, f)}`).join('، ') : 'بلا فسحة'; }
    return M.rows.filter(r => r.k === 'b').map(r => { const on = r.cells.map((c, k) => c ? [k, c] : null).filter(Boolean), same = on.length === M.cols.length && on.every(([, c]) => c.from === on[0][1].from && c.to === on[0][1].to);
      return `${brIco(r)} ${esc(r.label.trim())} ${same ? rng(on[0][1], f) + ' (للجميع)' : on.map(([k, c]) => `الفئة ${AR(k + 1)} ${rng(c, f)}`).join('، ')}`; }).join(' · ');
  };
  const mxTable = (M, f) => `<div class="scroll" style="margin-top:6px"><table class="tbl bl-mx" style="font-size:13px"><thead><tr><th>الحصة</th>${M.cols.map((c, k) => `<th class="cat">الفئة ${AR(k + 1)}<div class="small" style="font-weight:400;opacity:.85">${esc(shortCls(c.classes))}</div></th>`).join('')}</tr></thead><tbody>${M.rows.map(r => `<tr${r.k === 'b' ? ' style="background:#EEF7E6"' : ''}><th style="white-space:nowrap">${r.k === 'p' ? 'الحصة ' + (PER[r.i] || AR(r.i + 1)) : `${brIco(r)} ${esc(r.label.trim())}`}</th>${r.cells.map(c => `<td style="white-space:nowrap;text-align:center">${c ? rng(c, f) : '<span class="muted">—</span>'}</td>`).join('')}</tr>`).join('')}<tr style="font-weight:800"><th>✓ نهاية اليوم</th>${M.cols.map(c => `<td style="text-align:center">${f(c.end)}</td>`).join('')}</tr></tbody></table></div>`;
  const dayView = (pl, f) => { const M = dayMx(pl); return M ? mxTable(M, f) : stripOne(pl.items, f); };
  const DEF_FOOT = (window.DinaBrand ? DinaBrand.slogan() : 'رحلتهم الكبرى... تبدأ من هنا'), DEF_TITLE = 'الجدول الزمني لليوم الدراسي';
  const defSched = (name) => ({ id: uid(), name: name || 'الجدول الأساسي', tag: '', title: DEF_TITLE, foot: DEF_FOOT, start: '07:00', dur: 45, pass: 0, show: true, h24: false, perDur: {}, breaks: [{ id: uid(), after: 3, dur: 20, label: 'الفسحة', classes: [] }] });
  const norm = raw => {
    const b = JSON.parse(JSON.stringify(raw || {}));
    if (!Array.isArray(b.schedules) || !b.schedules.length) b.schedules = [defSched()];
    b.schedules.forEach(s => { s.perDur = s.perDur || {}; s.breaks = s.breaks || []; if (s.show === undefined) s.show = true; s.title = s.title || DEF_TITLE; s.foot = s.foot == null ? DEF_FOOT : s.foot; });
    if (!b.schedules.some(s => s.id === b.def)) b.def = b.schedules[0].id;
    b.acts = Array.isArray(b.acts) ? b.acts : []; b.holidays = Array.isArray(b.holidays) ? b.holidays : [];
    return b;
  };
  const bellOf = sec => norm((sec || A.section() || {}).bell);
  const actOn = (b, d) => b.acts.find(a => a.from && a.to && a.from <= d && d <= a.to && b.schedules.some(s => s.id === a.sid));
  const dayAdj = (b, s, d) => window.DinaBell && window.DinaBell.forDay ? window.DinaBell.forDay(b, s, window.DinaBell.dowOf(d)) : s;
  // الجدول الساري في تاريخ d بتوقيت يومه — وbaseSched نفسه بتوقيته العام (للجداول الأسبوعية والمحرر)
  const activeSched = (b, d = isoToday()) => dayAdj(b, baseSched(b, d), d);
  const baseSched = (b, d = isoToday()) => { const pn = window.DinaBell && window.DinaBell.pinOn(b, d); if (pn && pn.kind === 'sched') { const ps = b.schedules.find(s => s.id === pn.id); if (ps) return ps; } const a = actOn(b, d); return b.schedules.find(s => s.id === (a ? a.sid : b.def)) || b.schedules[0]; };
  const applies = (br, cid) => !(br.classes || []).length || (cid && br.classes.includes(cid));
  // الخط الزمني لجدول + فصل (الفسحات المقيّدة بصفوف تظهر لتلك الصفوف فقط)
  function timeline(s, P, cid) {
    const out = []; let t = toMin(s.start);
    for (let p = 0; p < P; p++) {
      const d = +s.perDur[p] || +s.dur || 45; out.push({ k: 'p', i: p, from: t, to: t + d, dur: d }); t += d;
      if (p === P - 1) { (s.breaks || []).filter(b => +b.after === P && applies(b, cid)).forEach(b => { const bd = +b.dur || 0; out.push({ k: 'b', label: b.label || 'الصلاة', from: t, to: t + bd, dur: bd, end: true }); t += bd; }); break; }
      const brs = s.breaks.filter(b => +b.after === p + 1 && applies(b, cid));
      if (brs.length) brs.forEach(b => { const bd = +b.dur || 0; out.push({ k: 'b', label: b.label || 'الفسحة', from: t, to: t + bd, dur: bd }); t += bd; });
      else if (+s.pass > 0) { out.push({ k: 't', from: t, to: t + +s.pass, dur: +s.pass }); t += +s.pass; }
    }
    return { items: out, start: toMin(s.start), end: t };
  }
  // أيام هذا الجدول وعدد حصص كل يوم (منفصلة عن إعداد القسم، ولا تتجاوزه)
  const actDays = (s, sec) => { const n = (sec || A.section()).days || 5, all = Array.from({ length: n }, (_, i) => i); return Array.isArray(s.days) && s.days.length ? all.filter(d => s.days.includes(d)) : all; };
  const schedP = (s, sec, d) => { const P = (sec || A.section()).periods || 7, base = Math.min(P, +s.np || P); return d == null ? base : Math.min(P, +(s.perDay || {})[d] || base); };
  const maxP = (s, sec) => s && s.dayRule !== undefined ? schedP(s, sec, s.dayRule) : Math.max(1, ...actDays(s, sec).map(d => schedP(s, sec, d)));
  A.bell = { norm, bellOf, activeSched, baseSched, timeline, fmt, actDays, schedP, maxP, posterHTML: (...a) => posterHTML(...a), printPoster: (...a) => printPoster(...a), pngPoster: (...a) => pngPoster(...a) };
  // توقيت اليوم الموحّد مع شاشة اللوحة (bellcore.js): إجازة ← استثنائي منشور ← تفعيل بتاريخ ← أساسي
  const DISP = {}, DISPT = {};
  A.bell.loadDisp = async (sid, force) => { sid = sid || S.sectionId; if (!sid) return []; if (!force && DISP[sid] && Date.now() - DISPT[sid] < 120000) return DISP[sid]; try { DISP[sid] = (await api.list('display_schedules', { section_id: sid })) || []; } catch (_) { DISP[sid] = DISP[sid] || []; } DISPT[sid] = Date.now(); return DISP[sid]; };
  A.bell.dispOf = sid => DISP[sid || S.sectionId];
  A.bell.dayPlan = (sec, iso, cid) => { sec = sec || A.section(); if (!window.DinaBell || !sec) return null; if (!DISP[sec.id]) A.bell.loadDisp(sec.id); return window.DinaBell.dayPlan(sec, iso || isoToday(), DISP[sec.id] || [], cid); };
  // تكامل لحظي: أي تعديل على التوقيت أو الجداول الاستثنائية يصل لكل الأجهزة المفتوحة فوراً
  const bellChanged = (sid, why) => {
    try { window.dispatchEvent(new CustomEvent('dina-bell', { detail: { sid, why } })); } catch (_) { }
    if (A._syncLiveTimes && why === 'sec') { try { A._syncLiveTimes(); } catch (_) { } }
    if (sid && sid !== S.sectionId) return;
    const v = S.view, inBell = v === 'studio' && A.LS.get('studio_t') === 'bell';
    if (inBell) { if (!document.querySelector('.bl-sv-st.wait') && !document.querySelector('.ovl')) A.route(); return; }
    if (v === 'board' || v === 'attendance') { if (!document.querySelector('.ovl') && !(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) A.route(); A.toast('تحدّث التوقيت المعتمد للقسم', 'ok'); }
  };
  A.bell.changed = bellChanged;
  { const prevAW = window.APP_AFTER_WEEK;
    window.APP_AFTER_WEEK = async function () {
      if (prevAW) await prevAW.apply(this, arguments);
      if (S._bellSub || !api.subscribe || !S.school) return; S._bellSub = 1;
      try {
        let tm = null; const soon = (sid, why) => { clearTimeout(tm); tm = setTimeout(() => bellChanged(sid, why), 700); };
        api.subscribe('bell-sec-' + S.school.id, 'sections', 'school_id=eq.' + S.school.id, p => { const r = p && p.new; if (!r || !r.id) return; const sec = (S.sections || []).find(x => x.id === r.id); if (!sec) return; if (JSON.stringify(sec.bell || null) === JSON.stringify(r.bell || null) && sec.periods === r.periods && sec.days === r.days) return; Object.assign(sec, { bell: r.bell, periods: r.periods, days: r.days }); soon(r.id, 'sec'); });
        api.subscribe('bell-ds-' + S.school.id, 'display_schedules', 'school_id=eq.' + S.school.id, p => { const r = (p && (p.new && p.new.id ? p.new : p.old)) || {}; Object.keys(DISP).forEach(k => { if (!r.section_id || k === r.section_id) delete DISP[k]; }); soon(r.section_id || null, 'ds'); });
      } catch (_) { }
    };
  }
  /* التحكم في التوقيت المعتمد للعرض (اللوحة اليومية + حضور الحصص + رؤوس الجداول)
     o = { bell: كائن الجدول الزمني (يُعدَّل), save: async bell => حفظ, done: () => بعد الحفظ } — لحساب المالك */
  A.bell.pinCtl = async (el, sec, o) => {
    const DB = window.DinaBell; if (!el || !DB) return;
    const b = o.bell, disp = await A.bell.loadDisp(sec.id, true), td = isoToday(), dow = DB.dowOf(td);
    const nD = sec.days || 5, wkEnd = DB.addDays(td, dow < nD ? nD - 1 - dow : nD - 1 + 7 - dow);
    const sx = () => ({ bell: b, periods: sec.periods, days: sec.days });
    const cur = DB.dayPlan(sx(), td, disp, null), pin = b.pin && b.pin.id ? b.pin : null;
    const pinName = pin ? (pin.kind === 'sched' ? (b.schedules.find(x => x.id === pin.id) || {}).name : (disp.find(x => x.id === pin.id) || {}).label) : '';
    const tS = s => fmt(toMin(s.start), s);
    const opt = (v, t, sel) => `<option value="${v}" ${sel ? 'selected' : ''}>${esc(t)}</option>`;
    el.innerHTML = `<div class="pin-ctl">
      <div class="pin-now"><span>التوقيت المعتمد للعرض الآن:</span> <b>${esc(cur.name || '—')}</b> ${pin ? `<span class="pill st-sub">معتمد يدوياً${pin.to ? ' حتى ' + dAR(pin.to) : ' حتى تغييره'}</span>` : '<span class="pill st-ok">تلقائي</span>'}</div>
      <div class="pin-row">
        <div class="field"><label for="pcS">اختر الجدول المعتمد</label><select class="in" id="pcS">
          ${opt('auto', 'تلقائي — حسب الأولوية (الإجازة ← الاستثنائي المنشور ← المفعّل لفترة ← الأساسي)', !pin)}
          <optgroup label="الجداول الزمنية">${b.schedules.map(s => opt('s:' + s.id, `${(s.name || '').trim()} — يبدأ ${tS(s)}${s.id === b.def ? ' (الأساسي)' : ''}`, pin && pin.kind === 'sched' && pin.id === s.id)).join('')}</optgroup>
          ${disp.length ? `<optgroup label="الجداول الاستثنائية">${disp.slice().sort((x, y) => String(y.date_from).localeCompare(String(x.date_from))).map(d => opt('d:' + d.id, `${d.label} — ${dAR(d.date_from)} إلى ${dAR(d.date_to)}${d.published ? '' : ' (غير منشور)'}${(d.meta && d.meta.times && d.meta.times[0]) ? ' — يبدأ ' + AR(d.meta.times[0][0]) : ''}`, pin && pin.kind === 'disp' && pin.id === d.id)).join('')}</optgroup>` : ''}
        </select></div>
        <div class="field" id="pcRw"><label for="pcR">مدة الاعتماد</label><select class="in" id="pcR">
          ${opt('ever', 'حتى أغيّره', pin && !pin.to)}${opt('today', 'اليوم فقط (' + dAR(td) + ')')}${opt('week', 'حتى نهاية الأسبوع (' + dAR(wkEnd) + ')', pin && pin.to === wkEnd)}${opt('ds', 'فترة الجدول الاستثنائي')}${opt('custom', 'فترة محددة…', pin && pin.to && pin.to !== wkEnd)}
        </select></div>
        <div class="field pc-dt" hidden><label for="pcF">من</label><input class="in" type="date" id="pcF" value="${(pin && pin.from) || td}"></div>
        <div class="field pc-dt" hidden><label for="pcT">إلى</label><input class="in" type="date" id="pcT" value="${(pin && pin.to) || wkEnd}"></div>
        <div class="field"><label>&nbsp;</label><button class="btn sm" id="pcGo">اعتماد وعرض توقيته</button></div>
      </div>
      <div class="pin-pv" id="pcPv" aria-live="polite"></div></div>`;
    const g = id => el.querySelector(id), selV = () => g('#pcS').value;
    const range = () => { const r = g('#pcR').value, v = selV(); if (r === 'today') return [td, td]; if (r === 'week') return [td, wkEnd]; if (r === 'custom') return [g('#pcF').value || td, g('#pcT').value || '']; if (r === 'ds' && v.startsWith('d:')) { const d = disp.find(x => x.id === v.slice(2)); return d ? [d.date_from, d.date_to] : [td, '']; } return [td, '']; };
    const build = () => { const v = selV(); if (v === 'auto') return null; const [from, to] = range(); return { kind: v.startsWith('s:') ? 'sched' : 'disp', id: v.slice(2), from, to: to || null, at: new Date().toISOString(), by: S.me && S.me.id }; };
    const pv = () => {
      const v = selV(), isD = v.startsWith('d:'); g('#pcRw').hidden = v === 'auto'; el.querySelectorAll('.pc-dt').forEach(x => x.hidden = v === 'auto' || g('#pcR').value !== 'custom');
      const dsO = g('#pcR').querySelector('[value="ds"]'); dsO.disabled = !isD; if (!isD && g('#pcR').value === 'ds') g('#pcR').value = 'ever';
      const nb = JSON.parse(JSON.stringify(b)); const np = build(); if (np) nb.pin = np; else delete nb.pin;
      const day = np && np.from && np.from > td ? np.from : td, pl = DB.dayPlan({ bell: nb, periods: sec.periods, days: sec.days }, day, disp, null), ps = pl.items.filter(x => x.k === 'p'), f = m => fmt(m, pl.sched || {});
      const M = dayMx(pl), same = o.hasToday && day === td && JSON.stringify(pl.items) === JSON.stringify(cur.items) && pl.name === cur.name;
      g('#pcPv').innerHTML = `<span class="small muted">${day === td ? 'سيظهر اليوم' : 'سيظهر يوم ' + dAR(day)}:</span> <b>${esc(pl.name || DB.SRC[pl.src] || '')}</b> ${ps.length ? `· ${f(pl.start)} – ${f(dayEnd(pl, M))} · ${AR(ps.length)} حصص · ${dayBreaks(pl, M, f)}` : `· ${esc(DB.SRC[pl.src] || '')}`}${pl.warn.length ? `<div class="small" style="color:#C0392B">${esc(pl.warn.join(' — '))}</div>` : ''}${ps.length ? (same ? '<div class="small muted" style="margin-top:4px">التوقيت التفصيلي في «اللوحة اليوم» أدناه.</div>' : dayView(pl, f)) : ''}`;
    };
    ['#pcS', '#pcR', '#pcF', '#pcT'].forEach(id => g(id).onchange = pv); pv();
    g('#pcGo').onclick = ev => A.run(ev.currentTarget, async () => {
      const np = build(); if (np && np.to && np.to < np.from) throw new Error('تاريخ النهاية قبل البداية');
      const nm = np ? (np.kind === 'sched' ? (b.schedules.find(x => x.id === np.id) || {}).name : (disp.find(x => x.id === np.id) || {}).label) : 'التوقيت التلقائي';
      if (!(await A.confirmBox(`اعتماد «${esc(nm)}» للعرض في ${esc(sec.name)}${np ? (np.to ? ` من ${dAR(np.from)} إلى ${dAR(np.to)}` : ' حتى تغييره') : ''}؟<br><span class="small muted">يظهر توقيته في شاشة اللوحة اليومية وحضور الحصص ورؤوس الجداول. لا يُحذف أي جدول ولا تتغيّر الخطط، ويمكن الرجوع للتلقائي في أي وقت.</span>`, 'اعتماد'))) return;
      if (np) b.pin = np; else delete b.pin;
      await o.save(b); A.toast(np ? 'اعتُمد التوقيت للعرض' : 'عاد التوقيت التلقائي', 'ok'); if (o.done) o.done();
    });
  };
  // وقت الحصة في رؤوس الجداول (إن كان الإظهار مفعّلاً في الجدول الساري اليوم)
  /* فئات التوقيت: عند وجود فسحة/صلاة خاصة ببعض الصفوف تختلف أوقات الحصص بين الفصول، فلا يصح حساب التوقيت «بلا فصل».
     cids: معرّف فصل، أو قائمة معرّفات، أو لا شيء (كل فصول القسم). يعيد {s, P, groups:[{cids, label, tl}]} — مطابق للملصق. */
  const stgOf = c => { const t = (c.stage || '') + ' ' + (c.name || ''); return /ابتدائ/.test(t) ? 'ابتدائي' : /متوسط/.test(t) ? 'متوسط' : /ثانو/.test(t) ? 'ثانوي' : (c.stage || ''); };
  const secCls = sec => ((S.allClasses && S.allClasses.length ? S.allClasses : S.classes) || []).filter(c => c.active !== false && !c.is_test && (!c.section_id || !sec || c.section_id === sec.id));
  A.bell.pGroups = (cids, sec, s) => {
    sec = sec || A.section(); const X = A.bell, b = X.bellOf(sec); s = s || X.baseSched(b); if (!s) return null; const P = X.maxP(s, sec);
    const ids = cids == null ? null : [].concat(cids).filter(Boolean), all = secCls(sec), byId = new Map(all.map(c => [c.id, c]));
    const cl = ids ? ids.map(id => byId.get(id) || A.cls && A.cls(id) || { id, name: '' }) : all;
    if (!cl.length) return { s, P, groups: [{ cids: [], label: '', tl: X.timeline(s, P, null) }] };
    const M = new Map(); cl.forEach(c => { const k = (s.breaks || []).filter(br => applies(br, c.id)).map(br => br.id || (br.after + '|' + br.label)).sort().join(','); if (!M.has(k)) M.set(k, []); M.get(k).push(c); });
    const G = [...M.values()].map(g => ({ cids: g.map(c => c.id), cls: g, tl: X.timeline(s, P, g[0].id) }));
    // اسم الفئة: مراحلها (ابتدائي / متوسط وثانوي) وإلا أسماء فصولها
    const st = G.map(g => [...new Set(g.cls.map(stgOf).filter(Boolean))].join(' و'));
    const uniq = st.every(x => x) && new Set(st).size === st.length;
    G.forEach((g, i) => { g.label = G.length < 2 ? '' : uniq ? st[i] : g.cls.map(c => c.name).join('، '); delete g.cls; });
    return { s, P, groups: G };
  };
  // أوقات الحصة p لمجموعة فصول: [{from, to, txt, label}] — عنصر واحد بلا اسم إن تطابقت الأوقات
  A.bell.pRanges = (p, cids, sec, s0) => { try {
    const R = A.bell.pGroups(cids, sec, s0); if (!R) return []; const out = [];
    R.groups.forEach(g => { const it = g.tl.items.find(x => x.k === 'p' && x.i === p); if (!it) return; const o = out.find(x => x.from === it.from && x.to === it.to); if (o) o.lbl.push(g.label); else out.push({ from: it.from, to: it.to, txt: A.bell.fmt(it.from, R.s) + ' – ' + A.bell.fmt(it.to, R.s), lbl: [g.label] }); });
    return out.map(x => ({ from: x.from, to: x.to, txt: x.txt, label: out.length > 1 ? x.lbl.filter(Boolean).join(' و') : '' }));
  } catch (_) { return []; } };
  /* ---------- اليوم المميز (توقيت خاص ليوم من الأسبوع) ----------
     كل ما يعرض يوماً بعينه يأخذ توقيته من هنا، وأيقونة ⏱ بجانب اسم اليوم تفتح جدوله كاملاً. */
  const daySched = (d, sec, b) => { sec = sec || A.section(); b = b || bellOf(sec); const s = baseSched(b); return window.DinaBell ? window.DinaBell.forDay(b, s, d) : s; };
  const spDays = (sec, b) => { sec = sec || A.section(); b = b || bellOf(sec); const s = baseSched(b); if (!s || !s.dayTimes) return []; return actDays(s, sec).filter(d => s.dayTimes[d] && window.DinaBell.forDay(b, s, d) !== s); };
  // بداية ونهاية اليوم المميز لمجموعة فصول (أطول فئة — بفسحها وصلاتها)
  const idsOf = c => { const l = [].concat(c || []).filter(Boolean); return l.length ? l : null; };
  const daySpan = (d, cids, sec, b) => { cids = idsOf(cids); const e = daySched(d, sec, b), R = A.bell.pGroups(cids, sec, e); return R ? { s: e, from: Math.min(...R.groups.map(g => g.tl.start)), to: Math.max(...R.groups.map(g => g.tl.end)), P: R.P, groups: R.groups } : null; };
  A.bell.daySched = daySched; A.bell.spDays = spDays; A.bell.daySpan = daySpan;
  A.bell.dayBadge = (d, cids, sec) => { try {
    if (!spDays(sec).includes(d)) return ''; const x = daySpan(d, cids, sec); if (!x) return '';
    const c = [].concat(cids || []).filter(Boolean);
    return `<button type="button" class="spd" data-spd="${d}" data-spc="${c.join(',')}" aria-label="يوم ${DAYS[d]} بتوقيت خاص — اعرض جدوله" title="توقيت خاص — اضغط لعرض جدول اليوم">⏱<small dir="rtl">${fmt(x.from, x.s)} – ${fmt(x.to, x.s)}</small></button>`;
  } catch (_) { return ''; } };
  // جدول اليوم المميز: الحصة × الفئة بفسحها وصلاتها
  A.bell.dayTable = (d, cids, sec, b) => {
    sec = sec || A.section(); const x = daySpan(d, cids, sec, b); if (!x) return ''; const f = m => fmt(m, x.s);
    const G = x.groups, rows = [];
    for (let p = 0; p < x.P; p++) {
      rows.push({ k: 'p', i: p, cells: G.map(g => g.tl.items.find(y => y.k === 'p' && y.i === p) || null) });
      const after = G.map(g => { const k = g.tl.items.findIndex(y => y.k === 'p' && y.i === p); const out = []; for (let n = k + 1; k >= 0 && n < g.tl.items.length && g.tl.items[n].k !== 'p'; n++) if (g.tl.items[n].k === 'b') out.push(g.tl.items[n]); return out; });
      if (after.some(a => a.length)) rows.push({ k: 'b', label: [...new Set(after.flat().map(y => (y.label || 'الفسحة').trim()))].join(' / '), cells: after.map(a => a.length ? { from: a[0].from, to: a[a.length - 1].to } : null) });
    }
    const cell = c => c ? `<span style="white-space:nowrap">${f(c.from)} – ${f(c.to)}</span>` : '<span class="muted">—</span>';
    return `<div class="scroll"><table class="tbl spd-t"><thead><tr><th>الحصة</th>${G.map(g => `<th>${esc(G.length > 1 ? g.label : 'الوقت')}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr class="${r.k === 'b' ? 'brk' : ''}"><th>${r.k === 'p' ? 'الحصة ' + (PER[r.i] || AR(r.i + 1)) : `${/صلا/.test(r.label) ? '🕌' : '☕'} ${esc(r.label)}`}</th>${r.cells.map(c => `<td>${cell(c)}</td>`).join('')}</tr>`).join('')}<tr class="end"><th>نهاية اليوم</th>${G.map(g => `<td><b>${f(g.tl.end)}</b></td>`).join('')}</tr></tbody></table></div>`;
  };
  A.bell.dayModal = (d, cids, sec, b) => {
    sec = sec || A.section(); b = b || bellOf(sec); const x = daySpan(d, cids, sec, b); if (!x) return;
    const base = A.bell.pGroups(idsOf(cids), sec, baseSched(b)), bEnd = base ? Math.max(...base.groups.map(g => g.tl.end)) : null, bStart = base ? Math.min(...base.groups.map(g => g.tl.start)) : null;
    const f = m => fmt(m, x.s), diff = bEnd != null && (bEnd !== x.to || bStart !== x.from) ? `باقي الأيام: ${f(bStart)} – ${f(bEnd)}` : 'نفس بداية ونهاية باقي الأيام';
    const m = A.modal(`<h3>⏱ جدول يوم ${DAYS[d]} <span class="pill st-warn">توقيت خاص</span></h3><p class="sub">${esc(sec.name)} · ${f(x.from)} – ${f(x.to)} · ${AR(x.P)} حصص · ${diff}</p>${A.bell.dayTable(d, cids, sec, b)}<div class="acts"><button class="btn" type="button" data-pr>${A.I.print || ''} طباعة ملصق اليوم</button>${S.me && S.me.is_owner && S.view !== 'studio' ? '<button class="btn ghost" type="button" data-edit>تعديل التوقيت</button>' : ''}</div>`, { cls: 'wide' });
    const one = [].concat(cids || []).filter(Boolean);
    m.el.querySelector('[data-pr]').onclick = () => printPoster(posterHTML(sec, daySched(d, sec, b), one.length === 1 ? one[0] : '', d), 'توقيت يوم ' + DAYS[d] + ' — ' + sec.name);
    const ed = m.el.querySelector('[data-edit]'); if (ed) ed.onclick = () => { m.close(); A.LS.set('studio_t', 'bell'); location.hash = '#/studio'; };
  };
  document.addEventListener('click', ev => { const t = ev.target.closest && ev.target.closest('[data-spd]'); if (!t) return; ev.preventDefault(); ev.stopPropagation(); A.bell.dayModal(+t.dataset.spd, (t.dataset.spc || '').split(',').filter(Boolean)); }, true);
  if (!document.getElementById('spdCss')) { const st = document.createElement('style'); st.id = 'spdCss'; st.textContent = '.spd{display:inline-flex;align-items:center;gap:4px;margin:3px 2px 0;min-height:28px;padding:2px 8px;border:1px solid #E8B931;border-radius:999px;background:#FFF4D6;color:#6B4A05;font:inherit;font-size:12px;font-weight:700;cursor:pointer;line-height:1.3;white-space:nowrap}.spd small{font-size:10.5px;font-weight:600;color:inherit}.spd:hover{background:#FFE9AD}.spd:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}.tvg th .spd{display:flex;width:max-content;margin-inline:auto}.tvg-m th .spd small{display:none}.spd-t td,.spd-t th{text-align:center}.spd-t tbody th{text-align:start;white-space:nowrap}.spd-t tr.brk th,.spd-t tr.brk td{background:#EEF7E6;color:#1F5C35}.spd-t tr.end th,.spd-t tr.end td{background:#082B5A;color:#fff}@media print{.spd{border-color:#B8860B}}'; document.head.appendChild(st); }
  // سطر مختصر يصف الأيام ذات التوقيت الخاص
  A.bell.dayNote = (s, sec) => { try { sec = sec || A.section(); const b = bellOf(sec); if (!s || !s.dayTimes) return '';
    return actDays(s, sec).filter(d => s.dayTimes[d]).map(d => { const e = window.DinaBell.forDay(b, s, d); if (e === s) return ''; const R = A.bell.pGroups(null, sec, e); return `${DAYS[d]}: من ${fmt(toMin(e.start), e)} إلى ${fmt(Math.max(...R.groups.map(g => g.tl.end)), e)}`; }).filter(Boolean).join(' · ');
  } catch (_) { return ''; } };
  // الفسح والصلاة لمجموعة فصول: [{after (رقم آخر حصة قبلها 0-based), label, t, from, to, part}] — part = اسم الفئة إن خصّت بعضها
  A.bell.pBreaks = (cids, sec, s0) => { try {
    const R = A.bell.pGroups(cids, sec, s0); if (!R) return []; const out = [], n = R.groups.length;
    R.groups.forEach(g => { let last = -1; g.tl.items.forEach(x => { if (x.k === 'p') { last = x.i; return; } if (x.k !== 'b' || last < 0) return;
      const lb = (x.label || 'الفسحة').trim(), o = out.find(y => y.after === last && y.label === lb && y.from === x.from && y.to === x.to);
      if (o) o.g.push(g.label); else out.push({ after: last, label: lb, from: x.from, to: x.to, t: A.bell.fmt(x.from, R.s) + ' – ' + A.bell.fmt(x.to, R.s), g: [g.label] }); }); });
    return out.map(b => ({ after: b.after, label: b.label, from: b.from, to: b.to, t: b.t, part: n > 1 && b.g.length < n ? b.g.filter(Boolean).join(' و') : '' }));
  } catch (_) { return []; } };
  // نهاية اليوم الدراسي الفعلية (أطول فئة)
  A.bell.dayEnd = (sec, s) => { const R = A.bell.pGroups(null, sec, s); return R ? Math.max(...R.groups.map(g => g.tl.end)) : null; };
  A.bell.stageLabel = stgOf;
  // وقت الحصة في رؤوس الجداول (إن كان الإظهار مفعّلاً في الجدول الساري اليوم) — cid: فصل أو قائمة فصول أو لا شيء (كل الفصول)
  A.ptime = (p, cid) => { try { const sec = A.section(); if (!sec || !sec.bell || !sec.bell.schedules) return ''; const s = baseSched(bellOf(sec)); if (!s || !s.show) return '';
    return A.bell.pRanges(p, cid, sec).map(r => `<small class="ptm" dir="rtl">${r.label ? `<em class="ptm-g">${esc(r.label)}</em> ` : ''}${r.txt}</small>`).join(''); } catch (_) { return ''; } };

  // ---------- الملصق ----------
  const CLOCK = '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  const ICO = {
    sun: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#005499" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    flag: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#005499" stroke-width="2" stroke-linecap="round"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
    book: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#005499" stroke-width="2" stroke-linecap="round"><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 5v16"/></svg>',
    time: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#005499" stroke-width="2" stroke-linecap="round"><path d="M6 2h12M6 22h12M7 2c0 6 10 6 10 10S7 16 7 22M17 2c0 3-2 4-5 6"/></svg>',
  };
  const ic = svg => `background:#E4EBF5 url(&quot;data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))}&quot;) center/26px 26px no-repeat`;
  // الملصق حسب الفئات (عند وجود فسحات أو صلاة خاصة ببعض الصفوف)
  const shortCls = l => { const by = {}; l.forEach(c => { const g = A.stageOf ? A.stageOf(c) : ''; (by[g] = by[g] || []).push(c.name); }); return Object.entries(by).map(([g, n]) => n.join('، ')).join(' · '); };
  function mxHTML(M, s) {
    const f = m => fmt(m, s), cell = c => c ? `<b>${f(c.from)}</b><i>–</i><b>${f(c.to)}</b>` : '<span class="bp-na">—</span>';
    return `<div class="bp-mx"><table><thead><tr><th class="bp-mh">الحصة</th>${M.cols.map((c, k) => `<th><span class="bp-cat">الفئة ${AR(k + 1)}</span><small>${esc(shortCls(c.classes))}</small></th>`).join('')}</tr></thead>
      <tbody>${M.rows.map(r => `<tr class="${r.k === 'b' ? 'bp-mb' : ''}"><th>${r.k === 'p' ? `<span class="bp-n">${AR(r.i + 1)}</span> الحصة ${PER[r.i] || AR(r.i + 1)}` : `${/صلا/.test(r.label) ? '🕌' : '☕'} ${esc(r.label)}`}</th>${r.cells.map(c => `<td>${r.k === 'b' && c && c.label !== r.label ? `<em>${esc(c.label)}</em>` : ''}${cell(c)}</td>`).join('')}</tr>`).join('')}
      <tr class="bp-me"><th>✓ نهاية اليوم</th>${M.cols.map(c => `<td><b>${f(c.end)}</b></td>`).join('')}</tr></tbody></table></div>`;
  }
  function posterHTML(sec, s, cid, day) {
    const one = day != null, P = maxP(s, sec), dd = one ? [day] : actDays(s, sec), tl = timeline(s, P, cid), durs = tl.items.filter(x => x.k === 'p').map(x => x.dur), same = durs.every(d => d === durs[0]);
    const cls = cid ? (allCls().find(c => c.id === cid) || {}).name : '';
    const row = it => {
      if (it.k === 't') return `<div class="bp-row bp-pass"><span class="bp-tm">${fmt(it.from, s)}</span><span class="bp-dot"></span><span class="bp-lb">انتقال · ${AR(it.dur)} د</span></div>`;
      const cl = it.k === 'b' ? 'bp-brk' : '';
      const lb = it.k === 'b' ? esc(it.label) : `الحصة ${PER[it.i] || AR(it.i + 1)}`;
      return `<div class="bp-row ${cl}"><span class="bp-tm"><b>${fmt(it.from, s)}</b><i>إلى</i><b>${fmt(it.to, s)}</b></span><span class="bp-dot">${it.k === 'b' ? (/صلا/.test(it.label || '') ? '🕌' : '☕') : AR(it.i + 1)}</span><span class="bp-lb"><b>${lb}</b><i>${AR(it.dur)} دقيقة</i></span></div>`;
    };
    const MX = !cid && window.DinaBell ? window.DinaBell.matrix(s, P, allCls()) : null;
    const sp = one || s.dayRule !== undefined ? [] : dd.filter(d => s.dayTimes && s.dayTimes[d] && window.DinaBell.forDay(bellOf(sec), s, d) !== s);
    const n = tl.items.length + 1 + sp.length * 2, dense = n > 14 ? (n > 18 ? ' bp-xdense' : ' bp-dense') : '';
    return `<div class="bposter${dense}" dir="rtl">
      <div class="bp-top"><img src="assets/logo.svg" alt="مدارس دينا العالمية">${s.tag ? `<span class="bp-tag">${esc(s.tag)}</span>` : ''}</div>
      <div class="bp-title"><span class="bp-clock">${CLOCK}</span><h1>${esc(s.title || DEF_TITLE)}</h1></div>
      <p class="bp-sub">${esc(sec.name)}${cls ? ' · ' + esc(cls) : ''}${one ? ' · يوم ' + DAYS[day] + ' (توقيت خاص)' : s.name && s.name !== 'الجدول الأساسي' ? ' · ' + esc(s.name) : ''}<br><span class="bp-days">${one ? 'يتكرر كل ' + DAYS[day] : 'أيام الدراسة: '}${one ? '' : dd.length === (sec.days || 5) ? `${DAYS[dd[0]]} – ${DAYS[dd[dd.length - 1]]}` : dd.map(d => DAYS[d]).join('، ')}${!one && dd.some(d => schedP(s, sec, d) !== P) ? ' · ' + dd.filter(d => schedP(s, sec, d) !== P).map(d => `${DAYS[d]} ${AR(schedP(s, sec, d))} حصص`).join('، ') : ''}</span></p>
      <div class="bp-stats">
        <div><span style="${ic(ICO.sun)}"></span><i>بداية اليوم</i><b>${fmt(tl.start, s)}</b></div>
        <div><span style="${ic(ICO.flag)}"></span><i>نهاية اليوم</i><b>${fmt(MX ? Math.max(...MX.cols.map(c => c.end)) : tl.end, s)}</b></div>
        <div><span style="${ic(ICO.book)}"></span><i>عدد الحصص</i><b>${AR(P)} حصص</b></div>
        <div><span style="${ic(ICO.time)}"></span><i>مدة الحصة</i><b>${same ? AR(durs[0]) + ' دقيقة' : 'متفاوتة'}</b></div></div>
      ${MX ? mxHTML(MX, s) : `<div class="bp-line">${tl.items.map(row).join('')}
        <div class="bp-row bp-end"><span class="bp-tm"><b>${fmt(tl.end, s)}</b></span><span class="bp-dot">✓</span><span class="bp-lb"><b>نهاية اليوم الدراسي</b></span></div></div>`}
      ${sp.length ? `<div class="bp-sd"><b>⏱ أيام بتوقيت خاص</b>${sp.map(d => { const x = daySpan(d, cid || null, sec); if (!x) return ''; const br = A.bell.pBreaks(cid || null, sec, x.s); return `<div><strong>${DAYS[d]}:</strong> ${fmt(x.from, x.s)} – ${fmt(x.to, x.s)} · ${AR(x.P)} حصص${br.length ? ' · ' + br.map(y => `${esc(y.label)}${y.part ? ' (' + esc(y.part) + ')' : ''} ${fmt(y.from, x.s)}`).join(' | ') : ' · بلا فسحة'}</div>`; }).join('')}</div>` : ''}
      <div class="bp-foot"><svg viewBox="0 0 800 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40 C 160 0 300 70 460 38 C 600 10 700 30 800 18 L800 120 L0 120 Z" fill="#3AB1DB" opacity=".55"/><path d="M0 60 C 170 18 320 92 480 56 C 620 26 720 52 800 36 L800 120 L0 120 Z" fill="#082B5A"/></svg><p>${esc(s.foot || '')}</p></div>
    </div>`;
  }
  const POSTER_CSS = `.bposter{width:794px;min-height:1123px;box-sizing:border-box;background:#fff;color:#082B5A;font-family:'GE SS Two','Tajawal',sans-serif;position:relative;overflow:hidden;padding:34px 46px 150px;background-image:radial-gradient(circle at 92% 6%,#E4EBF5 0 120px,transparent 121px),radial-gradient(circle at 4% 40%,#EEF3FA 0 90px,transparent 91px)}
    .bp-top{display:flex;align-items:center;justify-content:space-between;gap:12px}.bp-top img{height:76px}.bp-tag{background:#3AB1DB;color:#fff;border-radius:999px;padding:8px 22px;font-weight:800;font-size:18px}
    .bp-title{margin:26px auto 4px;display:flex;align-items:center;gap:14px;justify-content:center;background:#082B5A;color:#fff;border-radius:999px;padding:12px 30px;width:fit-content;box-shadow:0 10px 24px -10px rgba(8,43,90,.6)}.bp-title h1{margin:0;font-size:30px;font-weight:800}.bp-clock{color:#3AB1DB;display:flex}
    .bp-sub{text-align:center;color:#005499;margin:8px 0 18px;font-size:16px;line-height:1.7}.bp-days{font-size:14px;color:#4D6A8F}
    .bp-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:22px}.bp-stats div{border:2px solid #84B7E3;border-radius:18px;padding:12px 8px;text-align:center;background:#fff}.bp-stats span{display:inline-flex;width:46px;height:46px;border-radius:50%;background:#E4EBF5;color:#005499;align-items:center;justify-content:center}.bp-stats i{display:block;font-style:normal;color:#4D6A8F;font-size:14px;margin-top:6px}.bp-stats b{display:block;font-size:21px;margin-top:2px}
    .bp-line{position:relative;padding:0 6px}.bp-line:before{content:'';position:absolute;top:18px;bottom:18px;right:50%;margin-right:-1.5px;width:3px;background:linear-gradient(#3AB1DB,#082B5A);border-radius:3px}
    .bp-row{display:grid;grid-template-columns:1fr 54px 1fr;align-items:center;gap:14px;margin:7px 0;position:relative}
    .bp-tm{justify-self:end;display:flex;gap:8px;align-items:center;background:#E4EBF5;border-radius:999px;padding:8px 18px;font-size:19px;direction:rtl}.bp-tm b{font-weight:800}.bp-tm i{font-style:normal;color:#4D6A8F;font-size:14px}
    .bp-dot{width:46px;height:46px;border-radius:50%;background:#fff;border:3px solid #3AB1DB;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:19px;justify-self:center;z-index:1}
    .bp-lb{justify-self:start;display:flex;flex-direction:column}.bp-lb b{font-size:21px;font-weight:800}.bp-lb i{font-style:normal;color:#4D6A8F;font-size:14px}
    .bp-pass{margin:0}.bp-pass .bp-tm{background:none;padding:0 18px;font-size:14px;color:#4D6A8F}.bp-pass .bp-dot{width:14px;height:14px;border-width:2px;background:#84B7E3}.bp-pass .bp-lb{font-size:14px;color:#4D6A8F}
    .bp-brk .bp-tm{background:#FFF4DC;color:#8A5A12}.bp-brk .bp-dot{border-color:#E8B931;background:#FFF8E1}.bp-brk .bp-lb b{color:#8A5A12}
    .bp-end .bp-tm{background:#082B5A;color:#fff}.bp-end .bp-dot{background:#082B5A;border-color:#082B5A;color:#fff}
    .bp-dense .bp-row{margin:4px 0}.bp-dense .bp-dot{width:40px;height:40px;font-size:17px}.bp-dense .bp-tm{padding:6px 16px;font-size:17px}.bp-dense .bp-lb b{font-size:19px}
    .bp-xdense .bp-row{margin:2px 0}.bp-xdense .bp-dot{width:34px;height:34px;font-size:15px}.bp-xdense .bp-tm{padding:4px 14px;font-size:15px}.bp-xdense .bp-lb b{font-size:17px}.bp-xdense .bp-lb i{font-size:12px}
    .bp-mx{margin:4px 0 0}.bp-mx table{width:100%;border-collapse:separate;border-spacing:0 5px;font-size:15px}.bp-mx th,.bp-mx td{padding:7px 8px;text-align:center;background:#F2F7FC}.bp-mx thead th{background:#082B5A;color:#fff;border-radius:10px;vertical-align:top}.bp-mx thead small{display:block;font-weight:400;font-size:11px;line-height:1.5;color:#CFE6F7;margin-top:2px}.bp-cat{font-weight:800;font-size:15px}
    .bp-mx tbody th{text-align:right;color:#082B5A;font-weight:800;border-radius:0 10px 10px 0;white-space:nowrap}.bp-mx tbody td:last-child{border-radius:10px 0 0 10px}.bp-mx td b{color:#005499}.bp-mx td i{font-style:normal;color:#8AA3BF;margin:0 4px}.bp-n{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#005499;color:#fff;font-size:13px;margin-inline-end:6px}
    .bp-mx tr.bp-mb th,.bp-mx tr.bp-mb td{background:#EAF6DF}.bp-mx tr.bp-mb th{color:#2E8B57}.bp-mx em{display:block;font-style:normal;font-size:11px;color:#2E8B57}.bp-na{color:#B7C6D6}.bp-mx tr.bp-me th,.bp-mx tr.bp-me td{background:#082B5A;color:#fff}.bp-mx tr.bp-me td b{color:#fff}
    .bp-sd{margin-top:12px;border:2px dashed #E8B931;background:#FFF8E1;border-radius:14px;padding:8px 14px;font-size:13px;line-height:1.8;color:#5a3d05;position:relative;z-index:1}.bp-sd>b{font-size:15px}
    .bp-foot{position:absolute;left:0;right:0;bottom:0;height:130px}.bp-foot svg{position:absolute;inset:0;width:100%;height:100%}.bp-foot p{position:absolute;left:0;right:0;bottom:22px;margin:0;text-align:center;color:#fff;font-size:26px;font-weight:800}`;
  const FONT_CSS = `@font-face{font-family:'GE SS Two';font-weight:400 500;src:url(fonts/gess-two-medium.woff2)}@font-face{font-family:'GE SS Two';font-weight:600 900;src:url(fonts/gess-two-bold.woff2)}`;
  if (!document.getElementById('bpCss')) { const st = document.createElement('style'); st.id = 'bpCss'; st.textContent = POSTER_CSS; document.head.appendChild(st); }

  function printPoster(html, title) {
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:-9999px;width:900px;height:1200px;border:0'; document.body.appendChild(f);
    const base = location.href.replace(/[^/]*$/, '').split('#')[0];
    f.contentDocument.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><base href="${base}"><title>${esc(title)}</title><style>${FONT_CSS}@page{size:A4 portrait;margin:0}html,body{margin:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}${POSTER_CSS}.bposter{width:210mm;min-height:297mm;height:297mm}</style></head><body>${html}</body></html>`);
    f.contentDocument.close();
    const go = () => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 3000); };
    const d = f.contentDocument, imgs = [...d.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }));
    Promise.race([Promise.all([d.fonts ? d.fonts.ready : 0, ...imgs]), new Promise(r => setTimeout(r, 1500))]).then(go);
  }
  async function pngPoster(html, name) {
    if (!window.html2canvas) throw new Error('أداة الصورة غير محمّلة');
    const w = document.createElement('div'); w.style.cssText = 'position:fixed;left:-10000px;top:0'; w.innerHTML = html; document.body.appendChild(w);
    try { if (document.fonts) await document.fonts.ready; const el = w.firstElementChild; await Promise.all([...el.querySelectorAll('img')].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
      const c = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', useCORS: true }); await new Promise(r => c.toBlob(b => { A.download(b, name + '.png'); r(); }, 'image/png'));
    } finally { w.remove(); }
  }

  // ---------- الواجهة ----------
  V.bell = function (root) {
    if (!S.me.is_owner) { root.innerHTML = ''; if (location.hash !== '#/home') location.hash = '#/home'; return; }
    const sec = A.section(); let b = bellOf(sec);
    let cur = A.LS.get('bell_s_' + sec.id); if (!b.schedules.some(s => s.id === cur)) cur = b.def;
    let pvCls = '', pvDay = null, dirty = false, saving = null, dayOpen = false;
    const S0 = () => b.schedules.find(s => s.id === cur);
    const save = async (quiet) => {
      const r = await api.updateSection(sec.id, { bell: b }); Object.assign(sec, r); dirty = false; if (A._syncLiveTimes) A._syncLiveTimes();
      setSt('✓ حُفظ واعتُمد · ' + A.fmtDT(new Date().toISOString()) + ' — يظهر الآن في اللوحة والجداول والحضور', 'ok');
      if (!quiet) A.toast('حُفظت الإعدادات', 'ok');
    };
    const setSt = (t, c) => { $$('#blSt, .bl-sv-st', root).forEach(x => { x.textContent = t; x.className = (x.id === 'blSt' ? 'rec-st ' : 'bl-sv-st ') + (c || ''); }); };
    let later = () => { dirty = true; setSt('تعديلات غير محفوظة — تُحفظ تلقائياً…', 'wait'); clearTimeout(saving); saving = setTimeout(() => save(true).catch(e => setSt('تعذّر الحفظ: ' + e.message, 'bad')), 1200); };
    const today = isoToday(), act = actOn(b, today), live = activeSched(b, today);

    root.innerHTML = `<div class="card bl">
      <div class="head"><div class="grow"><h2>اليوم الدراسي والجدول الزمني — ${esc(sec.name)}</h2><p class="sub" style="margin:2px 0 0">حدد أيام الدراسة وعدد الحصص، وأنشئ جداول زمنية مسمّاة، وفعّل أيّها لفترة محددة ثم يعود الجدول الأساسي تلقائياً.</p></div><span class="rec-st ok" id="blSt" role="status" aria-live="polite">${sec.bell && sec.bell.schedules ? 'محفوظ' : 'لم يُحفظ بعد'}</span></div>
      <div class="bl-now ${act ? 'tmp' : ''}"><b>الساري اليوم:</b> ${esc(live.name)}${act ? ` <span class="small">(مؤقت${act.label ? ' — ' + esc(act.label) : ''} حتى ${dAR(act.to)}، ثم يعود «${esc((b.schedules.find(s => s.id === b.def) || {}).name)}»)</span>` : ' <span class="small muted">(الأساسي)</span>'}</div>

      <section class="bl-sec bl-chk" id="blChk" aria-live="polite"><h3>فحص التوقيت وما ستعرضه اللوحة اليومية</h3><div class="small muted">جارٍ الفحص…</div></section>

      <section class="bl-sec"><h3>أيام الدراسة والحصص</h3>
        <div class="grid g3"><div class="field"><label for="blDays">أيام الدراسة في الأسبوع</label><select class="in" id="blDays">${[4, 5, 6].map(n => `<option value="${n}" ${sec.days === n ? 'selected' : ''}>${AR(n)} أيام (${DAYS[0]} – ${DAYS[n - 1]})</option>`).join('')}</select></div>
        <div class="field"><label for="blPer">عدد الحصص اليومية</label><input class="in" type="number" id="blPer" min="1" max="12" value="${sec.periods || 7}"></div>
        <div class="field"><label>&nbsp;</label><button class="btn sm" id="blDP">حفظ الأيام والحصص</button></div></div>
        <p class="small muted" style="margin:0">ينطبق على جدول الحصص والخطط الأسبوعية لهذا القسم. تقليل العدد لا يحذف أي خطة مدخلة، لكن الحصص الزائدة تختفي من العرض.</p></section>

      <section class="bl-sec"><h3>الجداول الزمنية</h3>
        <div class="bl-chips" role="tablist">${b.schedules.map(s => `<button role="tab" data-sc="${s.id}" class="${s.id === cur ? 'on' : ''}" aria-selected="${s.id === cur}">${esc(s.name)}${s.id === b.def ? ' <span class="pill st-ok">أساسي</span>' : ''}${act && act.sid === s.id ? ' <span class="pill st-sub">ساري الآن</span>' : ''}${b.pin && b.pin.kind === 'sched' && b.pin.id === s.id ? ' <span class="pill st-warn">معتمد للعرض</span>' : ''}</button>`).join('')}
          <button class="btn ghost sm" id="blNew">+ جدول جديد</button><button class="btn ghost sm" id="blDup">نسخ الحالي</button></div>
        <div id="blEd"></div></section>

      <section class="bl-sec"><h3>تفعيل جدول لفترة محددة</h3><p class="small muted" style="margin:0 0 8px">مثل: رمضان، الاختبارات، التعليم عن بعد. خلال الفترة يُستخدم الجدول المختار، وبعد انتهائها يعود الأساسي تلقائياً دون أي تدخل.</p><div id="blActs"></div></section>

      <section class="bl-sec"><h3>الإجازات بالتاريخ</h3><p class="small muted" style="margin:0 0 8px">أضف الإجازة مرة واحدة ثم «تطبيق على الأسابيع» لتظهر أيامها إجازةً في الأسابيع المطابقة (لا تُحذف أي إجازة موجودة ولا أي خطة).</p><div id="blHol"></div></section>
    </div>
    <div class="card bl-pv"><div class="head"><div class="grow"><h2>ملصق الجدول الزمني</h2><p class="sub" style="margin:2px 0 0">معاينة حية لما سيُطبع — A4 بهوية دينا.</p></div>
      <div class="row" style="gap:6px;flex-wrap:wrap"><select class="in" id="blPvC" aria-label="الملصق لصف" style="width:auto"><option value="">كل الفئات</option>${allCls().map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select><button class="btn sm" id="blPrint">${A.I.print || ''} طباعة / PDF</button><button class="btn ghost sm" id="blPng">${A.I.down || ''} صورة PNG</button></div></div>
      <div id="blPvD" class="bl-pvd"></div><div class="bl-stage"><div class="bl-scale" id="blPv"></div></div></div>`;

    const pvHTML = () => { const s = S0(); return pvDay == null ? posterHTML(sec, s, pvCls) : posterHTML(sec, window.DinaBell.forDay(b, s, pvDay), pvCls, pvDay); };
    const drawPv = () => {
      const s = S0(), sp = actDays(s, sec).filter(d => s.dayTimes && s.dayTimes[d]); if (pvDay != null && !sp.includes(pvDay)) pvDay = null;
      const bar = $('#blPvD', root); if (bar) { bar.innerHTML = sp.length ? `<button type="button" data-pvd="" class="${pvDay == null ? 'on' : ''}" aria-pressed="${pvDay == null}">الأيام العادية</button>${sp.map(d => `<button type="button" data-pvd="${d}" class="sp ${pvDay === d ? 'on' : ''}" aria-pressed="${pvDay === d}">⏱ ${DAYS[d]}</button>`).join('')}` : '';
        $$('[data-pvd]', bar).forEach(x => x.onclick = () => { pvDay = x.dataset.pvd === '' ? null : +x.dataset.pvd; drawPv(); }); }
      $('#blPv', root).innerHTML = pvHTML(); fitPv(); };
    const fitPv = () => { const st = $('.bl-stage', root), sc = $('#blPv', root); if (!st || !sc) return; const k = Math.min(1, (st.clientWidth - 4) / 794); sc.style.transform = `scale(${k})`; st.style.height = Math.ceil(((sc.firstElementChild || {}).offsetHeight || 1123) * k) + 'px'; };
    const ro = new ResizeObserver(fitPv); ro.observe($('.bl-stage', root));

    // ---- توقيت خاص ليوم من الأسبوع (يتكرر أسبوعياً ولا يغيّر باقي الأيام) ----
    // بداية ونهاية جدول: للصف المختار في المعاينة، وإلا لأطول فئة (حتى لا تسقط الفسح المخصصة لصفوف)
    const span = e => { if (pvCls) { const t = timeline(e, maxP(e, sec), pvCls); return { start: t.start, end: t.end }; } const R = A.bell.pGroups(null, sec, e); return { start: Math.min(...R.groups.map(g => g.tl.start)), end: Math.max(...R.groups.map(g => g.tl.end)) }; };
    const dayRulesHTML = (s, dd) => {
      const R = s.dayTimes || {}, others = b.schedules.filter(x => x.id !== s.id), SP = sec.periods || 7, n = dd.filter(d => R[d]).length;
      return `<details class="bl-det bl-day" ${n || dayOpen ? 'open' : ''}><summary>⏱ توقيت مختلف ليوم معيّن في الأسبوع ${n ? `<span class="pill st-warn">${AR(n)} ${n === 1 ? 'يوم' : 'أيام'}</span>` : '<span class="small muted">(مثل: الخميس حصص أقصر أو بداية متأخرة)</span>'}</summary>
        ${dd.map(d => { const r = R[d], mode = !r ? '' : r.use ? 'u:' + r.use : 'own', e = window.DinaBell.forDay(b, s, d), t = span(r ? e : Object.assign({}, s, { dayRule: d })), bm = !r || !r.breaks ? 'same' : r.breaks.length ? 'own' : 'none';
          return `<div class="bl-dr ${r ? 'on' : ''}"><div class="bl-drh"><b>${DAYS[d]}</b><select class="in" data-dm="${d}" aria-label="توقيت يوم ${DAYS[d]}"><option value="" ${!mode ? 'selected' : ''}>مثل باقي الأيام</option><option value="own" ${mode === 'own' ? 'selected' : ''}>توقيت خاص بهذا اليوم</option>${others.map(o => `<option value="u:${o.id}" ${mode === 'u:' + o.id ? 'selected' : ''}>مثل جدول «${esc(o.name)}»</option>`).join('')}</select><span class="small" data-ds="${d}">${fmt(t.start, e)} – ${fmt(t.end, e)}</span></div>
          ${mode === 'own' ? `<div class="bl-drb" data-dd="${d}">
              <label>يبدأ <input class="in" type="time" data-dk="start" value="${esc(r.start || s.start)}"></label>
              <label>مدة الحصة <input class="in" type="number" min="10" max="120" data-dk="dur" value="${+r.dur || 45}"></label>
              <label>الانتقال <input class="in" type="number" min="0" max="20" data-dk="pass" value="${+r.pass || 0}"></label>
              <label>عدد الحصص <select class="in" data-dk="np">${Array.from({ length: SP }, (_, i) => `<option value="${i + 1}" ${(+r.np || schedP(s, sec, d)) === i + 1 ? 'selected' : ''}>${AR(i + 1)}</option>`).join('')}</select></label>
              <div class="bl-drbr"><label>الفسح والصلاة <select class="in" data-dbm aria-label="فسح يوم ${DAYS[d]}"><option value="same" ${bm === 'same' ? 'selected' : ''}>مثل باقي الأيام (تتبع أي تعديل)</option><option value="own" ${bm === 'own' ? 'selected' : ''}>خاصة بهذا اليوم</option><option value="none" ${bm === 'none' ? 'selected' : ''}>بلا فسحة ولا صلاة</option></select></label>${(r.breaks || []).map((br, k) => `<div data-bi="${k}"><input class="in" data-bk="label" value="${esc(br.label || '')}" aria-label="اسم الفاصل"><label>بعد الحصة <select class="in" data-bk="after">${Array.from({ length: +r.np || SP }, (_, i) => `<option value="${i + 1}" ${+br.after === i + 1 ? 'selected' : ''}>${AR(i + 1)}</option>`).join('')}</select></label><label>المدة <input class="in" type="number" min="5" max="90" data-bk="dur" value="${+br.dur || 15}"></label><button type="button" class="btn ghost sm" data-bdc>${(br.classes || []).length ? `لـ ${AR(br.classes.length)} فصل` : 'لجميع الصفوف'}</button><button type="button" class="btn bad sm" data-bdx aria-label="حذف الفاصل">×</button></div>`).join('')}${bm === 'own' ? '<button type="button" class="btn ghost sm" data-bda>+ فسحة / صلاة لهذا اليوم</button>' : ''}<div class="bl-drtb" data-dtb="${d}">${A.bell.dayTable(d, pvCls || null, sec, b)}</div></div>
              <details><summary class="small">مدة مختلفة لحصة معينة في هذا اليوم</summary><div class="bl-pd">${Array.from({ length: +r.np || SP }, (_, p) => `<label><span>${PER[p] || AR(p + 1)}</span><input class="in" type="number" min="10" max="120" data-dpd="${p}" value="${(r.perDur || {})[p] || ''}" placeholder="${+r.dur || 45}"></label>`).join('')}</div></details>
            </div>` : ''}</div>`; }).join('')}</details>`;
    };
    const bindDayRules = (ed, s) => {
      const det = $('.bl-day', ed); if (det) det.addEventListener('toggle', () => { dayOpen = det.open; });
      const sum = d => { const e = window.DinaBell.forDay(b, s, d), t = span(e), el = $(`[data-ds="${d}"]`, ed); if (el) el.textContent = fmt(t.start, e) + ' – ' + fmt(t.end, e); const tb = $(`[data-dtb="${d}"]`, ed); if (tb) tb.innerHTML = A.bell.dayTable(d, pvCls || null, sec, b); };
      $$('[data-dm]', ed).forEach(sel => sel.onchange = () => {
        const d = +sel.dataset.dm, v = sel.value; s.dayTimes = s.dayTimes || {};
        if (!v) delete s.dayTimes[d];
        else if (v === 'own') s.dayTimes[d] = { start: s.start, dur: +s.dur || 45, pass: +s.pass || 0, np: schedP(s, sec, d), perDur: Object.assign({}, s.perDur) };
        else s.dayTimes[d] = { use: v.slice(2) };
        if (!Object.keys(s.dayTimes).length) delete s.dayTimes;
        dayOpen = true; later(); drawEd(); drawPv();
      });
      $$('[data-dd]', ed).forEach(box => {
        const d = +box.dataset.dd, r = s.dayTimes[d], redo = () => { later(); drawEd(); drawPv(); }, touch = () => { later(); drawPv(); sum(d); };
        $$('[data-dk]', box).forEach(i => i.onchange = () => { const k = i.dataset.dk; r[k] = k === 'start' ? i.value : +i.value; if (k === 'np') redo(); else touch(); });
        const copyBase = () => { const np = +r.np || schedP(s, sec, d), c = JSON.parse(JSON.stringify(window.DinaBell.forDay(b, Object.assign({}, s, { dayTimes: { [d]: { np } } }), d).breaks || [])); return c.length ? c : [{ id: uid(), after: Math.min(3, np), dur: 15, label: 'الفسحة', classes: [] }]; };
        $('[data-dbm]', box).onchange = e => { const v = e.target.value; if (v === 'same') delete r.breaks; else r.breaks = v === 'none' ? [] : copyBase(); redo(); };
        $$('[data-bi]', box).forEach(row => { const br = r.breaks[+row.dataset.bi];
          $('[data-bdc]', row).onclick = () => pickClasses(br, redo);
          $$('[data-bk]', row).forEach(i => i.onchange = () => { br[i.dataset.bk] = i.dataset.bk === 'label' ? i.value : +i.value; touch(); });
          $('[data-bdx]', row).onclick = () => { r.breaks.splice(+row.dataset.bi, 1); redo(); }; });
        const add = $('[data-bda]', box); if (add) add.onclick = () => { (r.breaks = r.breaks || []).push({ id: uid(), after: Math.min(3, +r.np || 3), dur: 15, label: 'الفسحة', classes: [] }); redo(); };
        $$('[data-dpd]', box).forEach(i => i.onchange = () => { r.perDur = r.perDur || {}; if (i.value) r.perDur[i.dataset.dpd] = +i.value; else delete r.perDur[i.dataset.dpd]; touch(); });
      });
    };
    if (!document.getElementById('blDayCss')) { const st = document.createElement('style'); st.id = 'blDayCss'; st.textContent = '.bl-day{border:1px solid var(--border);border-radius:var(--r-sm);padding:8px 10px;margin-top:10px}.bl-dr{border:1px solid var(--border);border-radius:var(--r-sm);padding:8px;margin-top:8px}.bl-dr.on{border-color:#E8B931;background:var(--exb,#FFF8E1)}.bl-drh,.bl-drb,.bl-drbr>div{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.bl-drh b{min-width:70px}.bl-drh select{width:auto;flex:1;min-width:180px}.bl-drb{margin-top:8px}.bl-drb label{display:flex;align-items:center;gap:6px;margin:0}.bl-drb .in{width:auto}.bl-drb input[type=number]{width:80px}.bl-drbr,.bl-drb details{flex-basis:100%}.bl-drbr{display:flex;flex-direction:column;gap:6px;align-items:flex-start}.bl-drtb{align-self:stretch;overflow:auto}.bl-pvd{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.bl-pvd:empty{display:none}.bl-pvd button{font:inherit;font-size:13px;min-height:34px;padding:4px 14px;border-radius:999px;border:1px solid var(--border);background:transparent;color:inherit;cursor:pointer}.bl-pvd button.sp{border-color:#E8B931}.bl-pvd button.on{background:#082B5A;border-color:#082B5A;color:#fff}.bl-pvd button:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}'; document.head.appendChild(st); }
    // ---- محرر الجدول الزمني ----
    const drawEd = () => {
      const s = S0(), SP = sec.periods || 7, P = maxP(s, sec), ed = $('#blEd', root), tl = span(s), dd = actDays(s, sec);
      ed.innerHTML = `<div class="grid g3">
          <div class="field"><label for="eN">اسم الجدول</label><input class="in" id="eN" value="${esc(s.name)}"></div>
          <div class="field"><label for="eTag">شارة أعلى الملصق (اختياري)</label><input class="in" id="eTag" value="${esc(s.tag || '')}" placeholder="مثال: للتعليم عن بعد" list="eTagL"><datalist id="eTagL"><option>للتعليم الحضوري</option><option>للتعليم عن بعد</option><option>دوام شهر رمضان</option><option>أيام الاختبارات</option><option>الدوام الشتوي</option></datalist></div>
          <div class="field"><label for="eTi">عنوان الملصق</label><input class="in" id="eTi" value="${esc(s.title || '')}"></div>
          <div class="field"><label for="eSt">بداية اليوم الدراسي</label><input class="in" type="time" id="eSt" value="${esc(s.start)}"></div>
          <div class="field"><label for="eDu">مدة الحصة (دقيقة)</label><input class="in" type="number" id="eDu" min="10" max="120" value="${+s.dur || 45}"></div>
          <div class="field"><label for="ePa">وقت الانتقال بين الحصص (دقيقة)</label><input class="in" type="number" id="ePa" min="0" max="20" value="${+s.pass || 0}"></div>
          <div class="field"><label for="eFo">عبارة التذييل</label><input class="in" id="eFo" value="${esc(s.foot || '')}"></div>
          <div class="field"><label class="chk" style="margin-top:26px"><input type="checkbox" id="eSh" ${s.show ? 'checked' : ''}> إظهار أوقات الحصص في الجداول</label></div>
          <div class="field"><label class="chk" style="margin-top:26px"><input type="checkbox" id="e24" ${s.h24 ? 'checked' : ''}> نظام ٢٤ ساعة</label></div></div>
        <div class="bl-days"><h4 style="margin:12px 0 6px">أيام هذا الجدول وحصصه <span class="small muted">— مستقلة لكل جدول (مثل التعليم عن بعد بست حصص)</span></h4>
          <div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end"><div class="field" style="margin:0"><label for="eNp">عدد الحصص في هذا الجدول</label><select class="in" id="eNp">${Array.from({ length: SP }, (_, i) => `<option value="${i + 1}" ${schedP(s, sec) === i + 1 ? 'selected' : ''}>${AR(i + 1)} حصص</option>`).join('')}</select></div><span class="small muted">الحد الأعلى ${AR(SP)} حسب إعداد القسم أعلاه.</span></div>
          <div class="bl-dg">${Array.from({ length: sec.days || 5 }, (_, d) => `<div class="bl-d ${dd.includes(d) ? 'on' : ''}"><label class="chk"><input type="checkbox" data-dy="${d}" ${dd.includes(d) ? 'checked' : ''}> ${DAYS[d]}</label><select class="in" data-dp="${d}" aria-label="حصص ${DAYS[d]}" ${dd.includes(d) ? '' : 'disabled'}>${Array.from({ length: schedP(s, sec) }, (_, i) => `<option value="${i + 1}" ${schedP(s, sec, d) === i + 1 ? 'selected' : ''}>${AR(i + 1)} حصص</option>`).join('')}</select></div>`).join('')}</div></div>
        <details class="bl-det"><summary>مدة مختلفة لحصة معينة <span class="small muted">(اتركها فارغة لتأخذ المدة العامة)</span></summary><div class="bl-pd">${Array.from({ length: P }, (_, p) => `<label><span>${PER[p] || AR(p + 1)}</span><input class="in" type="number" min="10" max="120" data-pd="${p}" value="${s.perDur[p] || ''}" placeholder="${+s.dur || 45}"></label>`).join('')}</div></details>
        ${dayRulesHTML(s, dd)}
        <h4 style="margin:14px 0 6px">الفسحات والصلاة <span class="small muted">— يمكن أن تختلف حسب الصفوف</span></h4>
        <div class="bl-brs">${s.breaks.map(br => `<div class="bl-br" data-br="${br.id}">
            <input class="in" data-k="label" value="${esc(br.label || '')}" aria-label="الاسم" placeholder="الفسحة">
            <label>بعد الحصة <select class="in" data-k="after">${Array.from({ length: P }, (_, p) => `<option value="${p + 1}" ${+br.after === p + 1 ? 'selected' : ''}>${PER[p] || AR(p + 1)}${p === P - 1 ? ' (آخر حصة)' : ''}</option>`).join('')}${+br.after > P ? `<option value="${br.after}" selected>${PER[br.after - 1] || AR(br.after)} — غير موجودة في هذا الجدول</option>` : ''}</select></label>
            <label>المدة <input class="in" type="number" min="5" max="90" data-k="dur" value="${+br.dur || 20}" style="width:76px"> د</label>
            <button class="btn ghost sm" data-bc>${(br.classes || []).length ? `لـ ${AR(br.classes.length)} فصل` : 'لجميع الصفوف'}</button>
            <button class="btn bad sm" data-bx aria-label="حذف">×</button></div>`).join('') || '<p class="small muted">لا توجد فسحات.</p>'}</div>
        <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><button class="btn ghost sm" id="eAddB">+ فسحة / صلاة</button><button class="btn ghost sm" id="eAddPr">+ صلاة بعد ${PER[P - 1] ? 'الحصة ' + PER[P - 1] : 'آخر حصة'}</button>${P < SP ? `<span class="small muted">هذا الجدول ${AR(P)} حصص — لإظهار الحصة ${PER[SP - 1] || AR(SP)} وما بعدها اختر «${AR(SP)} حصص» من «عدد الحصص في هذا الجدول».</span>` : ''}<span class="grow"></span>
          ${s.id !== b.def ? '<button class="btn ok sm" id="eDef">اجعله الأساسي</button><button class="btn bad sm" id="eDel">حذف الجدول</button>' : ''}</div>
        <div class="bl-sv" role="status"><span class="bl-sv-st ${dirty ? 'wait' : 'ok'}">${dirty ? 'تعديلات غير محفوظة — تُحفظ تلقائياً…' : '✓ محفوظ ومعتمد — يظهر في اللوحة والجداول والحضور'}</span><button class="btn ok sm" id="eSave">حفظ واعتماد التوقيت</button></div>
        <div class="bl-sum small">اليوم: من <b>${fmt(tl.start, s)}</b> إلى <b>${fmt(tl.end, s)}</b> · ${AR(Math.round((tl.end - tl.start) / 6) / 10)} ساعة${pvCls ? ` · محسوب لـ ${esc((allCls().find(c => c.id === pvCls) || {}).name || '')}` : ''}</div>`;
      const bind = (id, k, num) => { const i = $('#' + id, ed); i.oninput = () => { s[k] = i.type === 'checkbox' ? i.checked : num ? +i.value : i.value; if (k === 'name') { const ch = $(`[data-sc="${s.id}"]`, root); if (ch) ch.firstChild.textContent = i.value; } later(); drawPv(); if (num || k === 'start') sumOnly(); }; };
      bindDayRules(ed, s);
      $('#eNp', ed).onchange = e => { s.np = +e.target.value; Object.keys(s.perDay || {}).forEach(k => { if (s.perDay[k] >= s.np) delete s.perDay[k]; }); later(); drawEd(); drawPv(); };
      $$('[data-dy]', ed).forEach(c => c.onchange = () => { const on = $$('[data-dy]', ed).filter(x => x.checked).map(x => +x.dataset.dy); if (!on.length) { c.checked = true; A.toast('اختر يوماً واحداً على الأقل', 'err'); return; } s.days = on.length === (sec.days || 5) ? null : on; later(); drawEd(); drawPv(); });
      $$('[data-dp]', ed).forEach(c => c.onchange = () => { s.perDay = s.perDay || {}; if (+c.value >= schedP(s, sec)) delete s.perDay[c.dataset.dp]; else s.perDay[c.dataset.dp] = +c.value; later(); drawPv(); });
      bind('eN', 'name'); bind('eTag', 'tag'); bind('eTi', 'title'); bind('eSt', 'start'); bind('eDu', 'dur', true); bind('ePa', 'pass', true); bind('eFo', 'foot'); bind('eSh', 'show'); bind('e24', 'h24');
      $$('[data-pd]', ed).forEach(i => i.oninput = () => { if (i.value) s.perDur[i.dataset.pd] = +i.value; else delete s.perDur[i.dataset.pd]; later(); drawPv(); sumOnly(); });
      $$('[data-br]', ed).forEach(row => { const br = s.breaks.find(x => x.id === row.dataset.br);
        $$('[data-k]', row).forEach(i => i.oninput = i.onchange = () => { br[i.dataset.k] = i.dataset.k === 'label' ? i.value : +i.value; later(); drawPv(); sumOnly(); });
        $('[data-bx]', row).onclick = () => { s.breaks.splice(s.breaks.indexOf(br), 1); later(); drawEd(); drawPv(); };
        $('[data-bc]', row).onclick = () => pickClasses(br, () => { later(); drawEd(); drawPv(); }); });
      $('#eSave', ed).onclick = ev => A.run(ev.currentTarget, async () => { clearTimeout(saving); await save(true); A.toast('حُفظ التوقيت واعتُمد — يظهر الآن في اللوحة اليومية والجداول وحضور الحصص', 'ok'); });
      $('#eAddPr', ed).onclick = () => { if (s.breaks.some(x => +x.after === P && /صلا/.test(x.label || ''))) return A.toast('الصلاة مضافة بعد آخر حصة مسبقاً', 'err'); s.breaks.push({ id: uid(), after: P, dur: 20, label: 'صلاة الظهر', classes: [] }); later(); drawEd(); drawPv(); };
      $('#eAddB', ed).onclick = () => { s.breaks.push({ id: uid(), after: Math.min(P - 1, 4), dur: 15, label: s.breaks.length ? 'الصلاة' : 'الفسحة', classes: [] }); later(); drawEd(); drawPv(); };
      const df = $('#eDef', ed); if (df) df.onclick = () => { b.def = s.id; later(); V.bell(root); };
      const dl = $('#eDel', ed); if (dl) dl.onclick = async () => { if (!(await A.confirmBox(`حذف الجدول «${esc(s.name)}»؟ تُلغى فترات التفعيل المرتبطة به.`, 'حذف', true))) return; b.schedules = b.schedules.filter(x => x !== s); b.acts = b.acts.filter(a => a.sid !== s.id); cur = b.def; A.LS.set('bell_s_' + sec.id, cur); await save(); V.bell(root); };
    };
    const sumOnly = () => { const s = S0(), tl = span(s), el = $('.bl-sum', root); if (el) el.innerHTML = `اليوم: من <b>${fmt(tl.start, s)}</b> إلى <b>${fmt(tl.end, s)}</b> · ${AR(Math.round((tl.end - tl.start) / 6) / 10)} ساعة`; };

    function pickClasses(br, done) {
      const cs = allCls(), groups = {}; cs.forEach(c => { const g = A.stageOf ? A.stageOf(c) : 'الصفوف'; (groups[g] = groups[g] || []).push(c); });
      const m = A.modal(`<h3>الصفوف التي تشملها «${esc(br.label || 'الفسحة')}»</h3><p class="sub">اترك الكل غير محدد لتشمل جميع الصفوف. اختر صفوفاً بعينها إذا اختلف وقت فسحتها.</p>
        ${Object.entries(groups).map(([g, l]) => `<fieldset class="bl-fs"><legend><label class="chk"><input type="checkbox" data-g="${esc(g)}"> ${esc(g)}</label></legend><div class="perm-grid">${l.map(c => `<label class="chk"><input type="checkbox" value="${c.id}" data-gc="${esc(g)}" ${(br.classes || []).includes(c.id) ? 'checked' : ''}> ${esc(c.name)}</label>`).join('')}</div></fieldset>`).join('')}
        <div class="acts"><button class="btn ghost" id="pcAll">جميع الصفوف</button><button class="btn" id="pcOk">اعتماد</button></div>`);
      const el = m.el; $$('[data-g]', el).forEach(g => { const kids = $$(`[data-gc="${CSS.escape(g.dataset.g)}"]`, el); g.checked = kids.length && kids.every(k => k.checked); g.onchange = () => kids.forEach(k => k.checked = g.checked); });
      el.querySelector('#pcAll').onclick = () => { br.classes = []; m.close(); done(); };
      el.querySelector('#pcOk').onclick = () => { br.classes = $$('[data-gc]:checked', el).map(i => i.value); m.close(); done(); };
    }

    // ---- فترات التفعيل ----
    const actSt = a => a.to < today ? ['منتهية', 'st-empty'] : a.from <= today ? ['سارية الآن', 'st-ok'] : ['قادمة', 'st-sub'];
    const drawActs = () => {
      const box = $('#blActs', root);
      box.innerHTML = `${b.acts.length ? `<div class="scroll"><table class="tbl"><thead><tr><th>الجدول</th><th>من</th><th>إلى</th><th>الوصف</th><th>الحالة</th><th></th></tr></thead><tbody>${b.acts.slice().sort((x, y) => x.from.localeCompare(y.from)).map(a => { const [t, c] = actSt(a); return `<tr data-ac="${a.id}"><td><select class="in" data-k="sid">${b.schedules.map(s => `<option value="${s.id}" ${s.id === a.sid ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></td><td><input class="in" type="date" data-k="from" value="${esc(a.from)}"></td><td><input class="in" type="date" data-k="to" value="${esc(a.to)}"></td><td><input class="in" data-k="label" value="${esc(a.label || '')}" placeholder="مثال: رمضان"></td><td><span class="pill ${c}">${t}</span></td><td><button class="btn bad sm" data-x aria-label="حذف">×</button></td></tr>`; }).join('')}</tbody></table></div>` : '<p class="small muted" style="margin:0">لا توجد فترات — الجدول الأساسي يعمل دائماً.</p>'}
        <button class="btn ghost sm" id="acAdd" style="margin-top:8px" ${b.schedules.length < 2 ? 'disabled title="أنشئ جدولاً ثانياً أولاً"' : ''}>+ تفعيل جدول لفترة</button>`;
      $$('[data-ac]', box).forEach(tr => { const a = b.acts.find(x => x.id === tr.dataset.ac);
        $$('[data-k]', tr).forEach(i => i.onchange = () => { a[i.dataset.k] = i.value; if (a.to < a.from) { A.toast('تاريخ النهاية قبل البداية', 'err'); return; } later(); drawActs(); });
        $('[data-x]', tr).onclick = () => { b.acts = b.acts.filter(x => x !== a); later(); drawActs(); }; });
      const ad = $('#acAdd', box); if (ad) ad.onclick = () => { const other = b.schedules.find(s => s.id !== b.def) || b.schedules[0]; const d = new Date(); d.setDate(d.getDate() + 6); b.acts.push({ id: uid(), sid: other.id, from: today, to: A.isoDate(d), label: other.tag || other.name }); later(); drawActs(); };
    };

    // ---- الإجازات ----
    const drawHol = () => {
      const box = $('#blHol', root);
      box.innerHTML = `${b.holidays.length ? `<div class="scroll"><table class="tbl"><thead><tr><th>من</th><th>إلى</th><th>المناسبة</th><th>الأسابيع المطابقة</th><th></th></tr></thead><tbody>${b.holidays.slice().sort((x, y) => x.from.localeCompare(y.from)).map(h => `<tr data-ho="${h.id}"><td><input class="in" type="date" data-k="from" value="${esc(h.from)}"></td><td><input class="in" type="date" data-k="to" value="${esc(h.to)}"></td><td><input class="in" data-k="label" value="${esc(h.label || '')}" placeholder="مثال: إجازة اليوم الوطني"></td><td class="small">${esc(hits(h).map(x => x.w.word).filter((v, i, a) => a.indexOf(v) === i).join('، ') || '—')}</td><td><button class="btn bad sm" data-x aria-label="حذف">×</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="small muted" style="margin:0">لا توجد إجازات مسجلة.</p>'}
        <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><button class="btn ghost sm" id="hoAdd">+ إجازة</button>${b.holidays.length ? '<button class="btn sm" id="hoApply">تطبيق على الأسابيع</button>' : ''}</div>`;
      $$('[data-ho]', box).forEach(tr => { const h = b.holidays.find(x => x.id === tr.dataset.ho);
        $$('[data-k]', tr).forEach(i => i.onchange = () => { h[i.dataset.k] = i.value; if (h.to < h.from) h.to = h.from; later(); drawHol(); });
        $('[data-x]', tr).onclick = () => { b.holidays = b.holidays.filter(x => x !== h); later(); drawHol(); }; });
      $('#hoAdd', box).onclick = () => { b.holidays.push({ id: uid(), from: today, to: today, label: 'إجازة' }); later(); drawHol(); };
      const ap = $('#hoApply', box); if (ap) ap.onclick = ev => A.run(ev.currentTarget, applyHol);
    };
    // أيام الأسابيع التي تقع في إجازة
    const hits = h => { const out = []; (S.weeks || []).forEach(w => { if (!w.start_date) return; const s0 = A.parseDate(w.start_date); for (let i = 0; i < (sec.days || 5); i++) { const d = new Date(s0); d.setDate(s0.getDate() + i); const iso = A.isoDate(d); if (h.from <= iso && iso <= h.to) out.push({ w, day: i }); } }); return out; };
    async function applyHol() {
      if (dirty) await save(true);
      const per = new Map(); b.holidays.forEach(h => hits(h).forEach(({ w, day }) => { const l = per.get(w) || per.set(w, []).get(w); if (!l.some(x => x.day === day)) l.push({ day, label: h.label || 'إجازة' }); }));
      let n = 0, wk = 0;
      for (const [w, add] of per) { const cur0 = (w.holidays || []).slice(), fresh = add.filter(x => !cur0.some(y => y.day === x.day)); if (!fresh.length) continue; const r = await api.updateWeek(w.id, { holidays: cur0.concat(fresh).sort((x, y) => x.day - y.day) }); Object.assign(w, r); n += fresh.length; wk++; }
      A.toast(n ? `أُضيف ${AR(n)} يوم إجازة في ${AR(wk)} أسبوع` : 'الأسابيع محدّثة مسبقاً — لا جديد', 'ok'); drawHol();
    }

    // ---- ربط عام ----
    $$('[data-sc]', root).forEach(c => c.onclick = () => { cur = c.dataset.sc; A.LS.set('bell_s_' + sec.id, cur); $$('[data-sc]', root).forEach(x => { x.classList.toggle('on', x === c); x.setAttribute('aria-selected', x === c); }); drawEd(); drawPv(); });
    $('#blNew', root).onclick = () => { const s = defSched('جدول ' + AR(b.schedules.length + 1)); s.breaks = []; b.schedules.push(s); cur = s.id; A.LS.set('bell_s_' + sec.id, cur); save(true).then(() => V.bell(root)); };
    $('#blDup', root).onclick = () => { const s = JSON.parse(JSON.stringify(S0())); s.id = uid(); s.name = s.name + ' (نسخة)'; s.breaks.forEach(x => x.id = uid()); b.schedules.push(s); cur = s.id; A.LS.set('bell_s_' + sec.id, cur); save(true).then(() => V.bell(root)); };
    $('#blDP', root).onclick = ev => A.run(ev.currentTarget, async () => {
      const days = +$('#blDays', root).value, periods = Math.max(1, Math.min(12, +$('#blPer', root).value || 7));
      if (periods < (sec.periods || 7) && !(await A.confirmBox(`تقليل الحصص من ${AR(sec.periods)} إلى ${AR(periods)}؟<br><span class="small muted">لا تُحذف أي خطة، لكن الحصص بعد ${AR(periods)} لن تظهر.</span>`, 'تأكيد'))) return;
      if (days < (sec.days || 5) && !(await A.confirmBox(`تقليل أيام الدراسة إلى ${AR(days)}؟<br><span class="small muted">لا تُحذف أي خطة، لكن الأيام الزائدة لن تظهر.</span>`, 'تأكيد'))) return;
      const r = await api.updateSection(sec.id, { days, periods }); Object.assign(sec, r);
      b.schedules.forEach(s => s.breaks.forEach(br => { if (+br.after > periods) br.after = periods; }));
      A.toast('حُفظت الأيام والحصص', 'ok'); V.bell(root);
    });
    $('#blPvC', root).onchange = e => { pvCls = e.target.value; drawPv(); sumOnly(); };
    $('#blPrint', root).onclick = () => { A.toast('يجهّز الملصق للطباعة…'); printPoster(pvHTML(), 'الجدول الزمني — ' + sec.name + (pvDay == null ? '' : ' — ' + DAYS[pvDay])); };
    $('#blPng', root).onclick = ev => A.run(ev.currentTarget, () => pngPoster(pvHTML(), `الجدول الزمني — ${sec.name} — ${S0().name}${pvDay == null ? '' : ' — ' + DAYS[pvDay]}`));
    const off = () => { if (!document.body.contains(root) || !$('#blEd', root)) { ro.disconnect(); window.removeEventListener('hashchange', off); if (dirty) save(true).catch(() => {}); } };
    window.addEventListener('hashchange', off);
    // ---- فحص التعارضات + توقيت الأيام القادمة (نفس حساب شاشة اللوحة) ----
    let chkT = null, showAll = false;
    const SRCC = { holiday: 'st-empty', off: 'st-empty', disp: 'st-sub', act: 'st-warn', def: 'st-ok', none: 'st-bad' };
    const drawChk = async () => {
      const box = $('#blChk', root); if (!box || !window.DinaBell) return;
      const DB = window.DinaBell, disp = await A.bell.loadDisp(sec.id), sx = { bell: b, periods: sec.periods, days: sec.days };
      const iss = DB.check(sx, disp, today, 14), nb = iss.filter(x => x.lv === 'bad').length, nw = iss.filter(x => x.lv === 'warn').length;
      const days = []; for (let k = 0, iso = today; days.length < 10 && k < 21; k++, iso = DB.addDays(today, k)) { const pl = DB.dayPlan(sx, iso, disp, null); if (pl.src === 'off' && pl.name === 'يوم غير دراسي') continue; days.push(pl); }
      const tp = DB.dayPlan(sx, today, disp, null), f = m => fmt(m, tp.sched || {});
      const tM = dayMx(tp), strip = tp.items.length ? dayView(tp, f) : `<div class="small muted">${esc(DB.SRC[tp.src] || '')}${tp.name ? ' — ' + esc(tp.name) : ''}</div>`;
      const nonRem = b.schedules.filter(s => !/بعد/.test(s.name + ' ' + (s.tag || '')));
      const defS = b.schedules.find(s => s.id === b.def) || {};
      const fixDef = /بعد/.test((defS.name || '') + ' ' + (defS.tag || '')) && nonRem.length ? `<div class="bl-fix"><label for="blFxD">الجدول الأساسي الصحيح:</label><select class="in" id="blFxD" style="width:auto">${nonRem.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select><button class="btn sm" id="blFxDo">اعتماده أساسياً</button><span class="small muted">يبقى «${esc((defS.name || '').trim())}» محفوظاً ويمكن تفعيله لفترة محددة.</span></div>` : '';
      const unclear = b.schedules.filter(s => /^جدول\s*[٠-٩0-9]+$/.test((s.name || '').trim()));
      const fixNm = unclear.map(s => `<div class="bl-fix"><label for="blFxN${s.id}">تسمية «${esc(s.name)}»:</label><input class="in" id="blFxN${s.id}" data-fxn="${s.id}" placeholder="مثل: الحضوري — يبدأ ${esc(s.start || '')}" style="width:auto;min-width:220px"><button class="btn ghost sm" data-fxs="${s.id}">حفظ الاسم</button></div>`).join('');
      const L = showAll ? iss : iss.slice(0, 6);
      box.innerHTML = `<h3>فحص التوقيت وما ستعرضه اللوحة اليومية <span class="pill ${nb ? 'st-bad' : nw ? 'st-warn' : 'st-ok'}">${nb ? AR(nb) + ' تعارض' : nw ? AR(nw) + ' ملاحظة' : 'مرتّب ✓'}</span></h3>
        <div id="blPin"></div>
        <div class="bl-today"><div class="small"><b>اللوحة اليوم:</b> <span class="pill ${SRCC[tp.src]}">${esc(DB.SRC[tp.src])}</span> ${esc(tp.name || '')}${tp.items.length ? ` · من <b>${f(tp.start)}</b> إلى <b>${f(dayEnd(tp, tM))}</b> · ${AR(tp.items.filter(x => x.k === 'p').length)} حصص${tM ? ' · لكل فئة توقيتها — مطابق للملصق' : ''}` : ''}</div>${strip}</div>
        ${iss.length ? `<ul class="bl-iss">${L.map(x => `<li class="${x.lv}">${AR(esc(x.t))}</li>`).join('')}</ul>${iss.length > 6 ? `<button class="btn ghost sm" id="blChkMore">${showAll ? 'عرض أقل' : 'عرض الكل (' + AR(iss.length) + ')'}</button>` : ''}` : '<p class="small" style="color:#2E8B57;margin:6px 0">لا تعارض ولا تداخل — التوقيت مرتّب.</p>'}
        ${fixDef}${fixNm}
        <details class="bl-next"><summary>توقيت الأيام الدراسية القادمة كما سيظهر في اللوحة</summary><div class="scroll"><table class="tbl"><thead><tr><th>اليوم</th><th>التاريخ</th><th>المصدر</th><th>الجدول</th><th>البداية</th><th>النهاية</th><th>الحصص</th><th>الفسحة</th></tr></thead><tbody>${days.map(d => { const ps = d.items.filter(x => x.k === 'p'), dM = dayMx(d), g = m => fmt(m, d.sched || {}); return `<tr class="${d.iso === today ? 'cur' : ''}"><td>${DAYS[d.dow] || ''}</td><td>${dAR(d.iso)}</td><td><span class="pill ${SRCC[d.src]}">${esc(DB.SRC[d.src])}</span></td><td>${esc(d.name || '')}</td><td>${ps.length ? g(d.start) : '—'}</td><td>${ps.length ? g(dayEnd(d, dM)) : '—'}</td><td>${ps.length ? AR(ps.length) : '—'}</td><td class="small">${ps.length ? dayBreaks(d, dM, g) : '—'}</td></tr>`; }).join('')}</tbody></table></div>
        <p class="small muted" style="margin:6px 0 0">الأولوية في اللوحة والحضور: الإجازة ← الجدول الاستثنائي المنشور (من «جداول العرض الاستثنائية») ← الجدول المفعّل لفترة ← الجدول الأساسي.</p></details>`;
      if (S.me.is_owner) A.bell.pinCtl($('#blPin', box), sec, { bell: b, hasToday: true, save: async () => { await save(true); }, done: () => V.bell(root) });
      const mo = $('#blChkMore', box); if (mo) mo.onclick = () => { showAll = !showAll; drawChk(); };
      const fd = $('#blFxDo', box); if (fd) fd.onclick = ev => A.run(ev.currentTarget, async () => { const id = $('#blFxD', box).value, s = b.schedules.find(x => x.id === id); if (!(await A.confirmBox(`اعتماد «${esc(s.name)}» جدولاً أساسياً لـ${esc(sec.name)}؟<br><span class="small muted">لا يُحذف أي جدول، ويمكن التراجع من شارة «أساسي».</span>`, 'اعتماد'))) return; b.def = id; await save(true); A.toast('اعتُمد الجدول الأساسي', 'ok'); V.bell(root); });
      $$('[data-fxs]', box).forEach(bt => bt.onclick = ev => A.run(ev.currentTarget, async () => { const id = bt.dataset.fxs, v = ($(`[data-fxn="${id}"]`, box).value || '').trim(); if (!v) throw new Error('اكتب اسماً واضحاً'); const s = b.schedules.find(x => x.id === id); s.name = v; await save(true); A.toast('حُفظ الاسم', 'ok'); V.bell(root); }));
    };
    const chkLater = () => { clearTimeout(chkT); chkT = setTimeout(drawChk, 500); };
    { const _l = later; later = () => { _l(); chkLater(); }; }
    drawChk();
    drawEd(); drawActs(); drawHol(); drawPv();
  };
})();
