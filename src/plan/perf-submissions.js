/* منصة دينا — «تسليمات المهام الأدائية» لجهة المعلم والإدارة (V.perfsub) — sql/132، صفحة الطالب perfsub.js
   المعلم: مهامه وتسليمات طلابه (نص/رابط/صورة مضغوطة) · المالك والمراجع: كل المهام + إعدادات الاستلام.
   يظهر لغير المالك بمفتاح tfeat('perfsub'). التخزين: نصوص وروابط وصور ≤ ٢٠٠ كيلوبايت داخل القاعدة فقط، وتُحذف تلقائياً بعد مدة الاحتفاظ (الافتراضي ١٢٠ يوماً). */
(function () {
  const A = window.APP, V = window.VIEWS; if (!A || !V) return;
  const { S, api, $, $$, esc, AR } = A;
  A.I.perfsub = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/></svg>';
  const on = () => !!(S.me && (S.me.is_owner || (A.tfeat && A.tfeat('perfsub'))));
  if (A.NAV && !A.NAV.some(n => n[0] === 'perfsub')) { const i = A.NAV.findIndex(n => n[0] === 'prep'); A.NAV.splice(i < 0 ? A.NAV.length : i + 1, 0, ['perfsub', 'تسليمات المهام الأدائية', () => on()]); }
  const fmt = d => d ? (A.fmtDT ? A.fmtDT(d) : new Date(d).toLocaleString('ar-SA')) : '';
  const dm = iso => { const x = new Date(iso + 'T00:00:00'); return isNaN(x) ? '' : AR(`${x.getDate()}/${x.getMonth() + 1}/${x.getFullYear()}`); };
  const rpc = async (n, a) => { if (api.demo) return n === 'perf_sub_overview' ? [] : n === 'perf_sub_entry' ? [] : { ok: true }; const r = await api.rpc(n, a); if (r && r.error) throw new Error(r.error); return r; };
  const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '';
  const stg = () => ((S.school || {}).settings) || {};

  if (!document.getElementById('perfsubcss')) { const st = document.createElement('style'); st.id = 'perfsubcss'; st.textContent = `
.ps-chips{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}
.ps-chips button{font:inherit;font-weight:800;border:1.5px solid #C9D7EC;background:#fff;color:#005499;border-radius:999px;padding:8px 16px;cursor:pointer;min-height:44px}
.ps-chips button[aria-pressed="true"]{background:#082B5A;color:#fff;border-color:#082B5A}
.ps-chips button:focus-visible,.ps-card button:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}
.ps-card{border:1px solid #DCE7F3;border-radius:16px;background:#fff;padding:12px 14px;margin-bottom:10px;display:flex;gap:12px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}
.ps-card.ex{opacity:.75;border-style:dashed}
.ps-card .tx{font-weight:700;line-height:1.7;margin:4px 0}
.ps-n{background:#E6F4EC;color:#1F6B43;border-radius:999px;padding:2px 12px;font-weight:800}
.ps-sub{border:1px solid #DCE7F3;border-radius:14px;padding:10px 12px;margin-bottom:8px;background:#fff}
.ps-sub pre{white-space:pre-wrap;word-break:break-word;font:inherit;margin:6px 0 0}
.ps-sub img{max-width:100%;max-height:260px;border-radius:10px;border:1px solid #D5E1F0;margin-top:6px;cursor:zoom-in}
.ps-ks{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin:0 0 12px}.ps-k{border:1px solid #DCE7F3;border-radius:14px;background:linear-gradient(180deg,#fff,#F5F9FD);padding:10px 12px}.ps-k span{font-size:12.5px;color:#4D6A8F;display:block}.ps-k b{font-size:22px;color:#082B5A}.ps-k small{display:block;font-size:11.5px;color:#4D6A8F}
.ps-tag{display:inline-block;border-radius:999px;padding:1px 9px;font-size:12px;font-weight:700;background:#E4EBF5;color:#4D6A8F;margin-inline-start:6px}.ps-tag.w{background:#FFF4DC;color:#8A5A12}` ; document.head.appendChild(st); }

  V.perfsub = async function (root) {
    if (!on()) { root.innerHTML = ''; location.hash = '#/home'; return; }
    const owner = !!(S.me && S.me.is_owner);
    let list = [], flt = A.LS.get('ps_f') || 'all';
    root.innerHTML = '<div class="card"><div class="spin" role="status" aria-label="جارٍ التحميل"></div></div>';
    // المهمة نفسها في أكثر من حصة لنفس الفصل والمادة في الأسبوع = مهمة واحدة (لا تتكرر في القائمة ولا في العدد)
    const once = L => { const g = new Map(); (L || []).forEach(t => { const k = [t.class, t.subject, t.week, String(t.text || '').trim().replace(/\s+/g, ' ').toLowerCase()].join('|'), o = g.get(k);
      if (!o) g.set(k, { ...t, n: +t.n || 0, lessons: +t.lessons || 1 }); else { o.n += +t.n || 0; o.lessons += +t.lessons || 1; if (t.last_at > (o.last_at || '')) o.last_at = t.last_at; if (t.deadline > o.deadline) { o.deadline = t.deadline; o.expired = t.expired; } } }); return [...g.values()]; };
    try { list = once(await rpc('perf_sub_overview', { p_days: 70 })); } catch (e) { root.innerHTML = `<div class="card">${A.emptyBox ? A.emptyBox('تعذّر تحميل المهام', esc(e.message)) : esc(e.message)}</div>`; return; }
    const draw = () => {
      const L = list.filter(t => flt === 'all' || (flt === 'act' ? !t.expired : t.expired));
      const total = list.reduce((a, t) => a + (+t.n || 0), 0), st = stg();
      root.innerHTML = `<div class="card"><div class="head"><div class="grow"><h2 style="margin:0">تسليمات المهام الأدائية</h2><p class="sub" style="margin:2px 0 0">مهام الأسابيع الأخيرة وما سلّمه الطلاب (${AR(total)} تسليم). الطلاب يسلّمون من رابط الفصل أو حساب الطالب بزر «المهام الأدائية».</p></div></div>
        ${owner ? `<details class="sec-box" style="margin:10px 0"><summary><b>إعدادات الاستلام</b> <span class="small muted">(للمالك فقط)</span></summary>
          <label class="chk"><input type="checkbox" id="psOn" ${st.perfSubmit === false ? '' : 'checked'}> السماح للطلاب بتسليم المهام الأدائية (زر «المهام الأدائية» في رابط الفصل وحساب الطالب)</label>
          <label class="chk"><input type="checkbox" id="psImg" ${st.perfImages === false ? '' : 'checked'}> السماح بإرفاق صورة (تُصغَّر تلقائياً ≤ ٢٠٠ كيلوبايت)</label>
          <div class="field" style="max-width:260px"><label for="psKeep">حذف التسليمات تلقائياً بعد (يوماً)</label><input class="in" id="psKeep" type="number" min="14" max="365" value="${esc(String(st.perfKeepDays || 120))}"></div>
          <button class="btn sm" id="psSave">حفظ الإعدادات</button></details>` : ''}
        ${(() => { const act = list.filter(t => !t.expired).length, none = list.filter(t => !(+t.n)).length, byT = {}; list.forEach(t => { const k = t.teacher || '—', o = byT[k] = byT[k] || { n: 0, sub: 0, none: 0 }; o.n++; o.sub += +t.n || 0; if (!(+t.n)) o.none++; });
          const k = (l, v, s2) => `<div class="ps-k"><span>${l}</span><b>${v}</b>${s2 ? `<small>${s2}</small>` : ''}</div>`;
          return `<div class="ps-ks" role="group" aria-label="مؤشرات المهام الأدائية">${k('المهام الأدائية', AR(list.length), 'مرة لكل فصل ومادة في الأسبوع')}${k('جارية', AR(act))}${k('منتهية', AR(list.length - act))}${k('إجمالي التسليمات', AR(total), list.length ? 'متوسط ' + AR(Math.round(total / list.length * 10) / 10) + ' لكل مهمة' : '')}${k('مهام بلا أي تسليم', AR(none), list.length ? AR(Math.round(none * 100 / list.length)) + '٪' : '')}</div>
            ${Object.keys(byT).length > 1 ? `<details class="sec-box" style="margin:0 0 10px"><summary><b>حسب المعلم</b></summary><div class="scroll"><table class="tbl"><thead><tr><th>المعلم</th><th>المهام</th><th>التسليمات</th><th>بلا تسليم</th></tr></thead><tbody>${Object.entries(byT).sort((a, b) => b[1].n - a[1].n).map(([n, o]) => `<tr><th>${esc(n)}</th><td>${AR(o.n)}</td><td>${AR(o.sub)}</td><td>${AR(o.none)}</td></tr>`).join('')}</tbody></table></div></details>` : ''}`; })()}
        <div class="ps-chips" role="group" aria-label="تصفية المهام">${[['all', 'الكل'], ['act', 'جارية'], ['exp', 'منتهية']].map(([k, n]) => `<button type="button" data-f="${k}" aria-pressed="${flt === k}">${n}</button>`).join('')}</div>
        ${L.length ? L.map(t => `<div class="ps-card ${t.expired ? 'ex' : ''}"><div style="min-width:0;flex:1 1 260px"><div class="small muted"><b>${esc(t.class)}</b> · ${esc(t.subject)} · الأسبوع ${esc(t.week)}${t.lessons > 1 ? ` · <span class="ps-tag">مهمة واحدة لـ ${AR(t.lessons)} حصص</span>` : ''}${(owner || t.teacher) && t.teacher ? ' · ' + esc(t.teacher) : ''}</div><div class="tx">${esc(t.text)}</div><div class="small muted">آخر موعد: ${dm(t.deadline)} ${t.expired ? '<span class="ps-tag">منتهية — ما زال التسليم متاحاً</span>' : '<span class="ps-tag" style="background:#E6F4EC;color:#1F6B43">جارية</span>'}</div></div><div style="text-align:center"><span class="ps-n">${AR(t.n)}</span><div class="small muted" style="margin:2px 0 6px">تسليم</div><button class="btn sm ${+t.n ? '' : 'ghost'}" data-e="${t.id}">عرض التسليمات</button></div></div>`).join('') : (A.emptyBox ? A.emptyBox('لا توجد مهام في هذا التصفية', 'تظهر هنا المهام التي كتبها المعلمون في الخطة الأسبوعية.') : '<p class="muted">لا توجد مهام</p>')}</div>`;
      $$('[data-f]', root).forEach(b => b.onclick = () => { flt = b.dataset.f; A.LS.set('ps_f', flt); draw(); });
      $$('[data-e]', root).forEach(b => b.onclick = () => openEntry(list.find(t => t.id === b.dataset.e), () => rpc('perf_sub_overview', { p_days: 70 }).then(r => { list = once(r); draw(); })));
      const sv = $('#psSave', root); if (sv) sv.onclick = e => A.run(e.currentTarget, async () => {
        const keep = Math.min(365, Math.max(14, +$('#psKeep', root).value || 120));
        const settings = { ...(S.school.settings || {}), perfSubmit: $('#psOn', root).checked, perfImages: $('#psImg', root).checked, perfKeepDays: keep };
        const r = await api.updateSchool(S.school.id, { settings }); S.school.settings = (r && r.settings) || settings; A.toast('حُفظت الإعدادات', 'ok');
      });
    };
    draw();
  };

  async function openEntry(t, after) {
    const m = A.modal(`<h3>${esc(t.subject)} — ${esc(t.class)}</h3><p class="small muted" style="margin:0 0 8px">${esc(t.text)}</p><div id="psB"><div class="spin" role="status" aria-label="جارٍ التحميل"></div></div>`, { cls: 'wide' });
    const box = m.el.querySelector('#psB');
    const draw = async () => {
      let L = []; try { L = await rpc('perf_sub_entry', { p_entry: t.id }) || []; } catch (e) { box.innerHTML = `<div class="pfer">${esc(e.message)}</div>`; return; }
      box.innerHTML = L.length ? L.map(s => `<div class="ps-sub"><div><b>${esc(s.name)}</b>${s.listed ? '' : '<span class="ps-tag w">اسم مكتوب (خارج الكشف)</span>'}${s.late ? '<span class="ps-tag w">متأخر</span>' : ''}<span class="small muted" style="margin-inline-start:8px">${esc(fmt(s.at))}</span></div>
        ${s.info ? `<div class="small muted">${esc(s.info)}</div>` : ''}
        ${s.kind === 'link' ? (safeUrl(s.content) ? `<div style="margin-top:6px"><a href="${esc(safeUrl(s.content))}" target="_blank" rel="noopener noreferrer" dir="ltr">${esc(s.content)}</a></div>` : `<pre>${esc(s.content)}</pre>`) : s.kind === 'text' ? `<pre>${esc(s.content)}</pre>` : `<img src="${esc(s.img)}" alt="صورة تسليم ${esc(s.name)}" data-z>`}
        <div style="margin-top:8px"><button class="btn bad sm" data-del="${s.id}">حذف</button></div></div>`).join('') : '<p class="muted">لا توجد تسليمات بعد.</p>';
      $$('[data-z]', box).forEach(i => i.onclick = () => { const z = A.modal(`<img src="${esc(i.src)}" alt="" style="max-width:100%;border-radius:12px">`, { cls: 'wide' }); });
      $$('[data-del]', box).forEach(b => b.onclick = async () => { if (!await A.confirmBox('حذف هذا التسليم نهائياً؟', 'حذف', true)) return; try { await rpc('perf_sub_delete', { p_id: b.dataset.del }); A.toast('حُذف', 'ok'); await draw(); after && after(); } catch (e) { A.toast(e.message, 'err'); } });
    };
    draw();
  }
})();
