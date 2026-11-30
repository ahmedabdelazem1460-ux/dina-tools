/* القاعات الدائمة للتعليم عن بعد — رابط ثابت لدخول الحصة الافتراضية (Meet أو Zoom، الحساب المجاني يكفي).
   • المعلم: صفحة «قاعتي الدائمة» بخطوات مبسطة ثم يلصق رابطه (staff.room_url عبر RPC set_room).
   • المالك: رابط عام + رابط لكل فصل + رابط لكل معلم، من «تخصيص صفحة المعلم» (schools.settings.rooms).
     settings.rooms = { on, mode: 'class'|'teacher'|'general', def, cls: {classId: url}, pub }
   pub = «اعتماد ونشر الروابط الموحدة من الإدارة» (الرابط العام وروابط الفصول): ما لم تُعتمد لا يُعرض لها أي أثر لغير المالك
   (لا في جداول المعلمين ولا لأولياء الأمور)؛ أما قاعة المعلم الدائمة فهي رابطه هو ولا تتأثر بهذه البوابة.
   الأولوية: رابط الحصة نفسها ← رابط الجدول ← الروابط الدائمة (حسب mode). لا يُغيَّر أي رابط موجود؛ تُملأ الفارغة فقط.
   الخادم يطبّق القاعدة نفسها على صفحة أولياء الأمور (sql/124). الميزة مخفية عن غير المالك حتى يفعّل المفتاح tfeat 'rooms'. */
(function () {
  const A = window.APP, V = window.VIEWS; if (!A) return;
  const { S, api, $, $$, esc } = A;
  const AR = A.AR || (n => String(n));
  const urlOk = u => /^https:\/\/[^\s]+$/i.test((u || '').trim());
  const norm = s => (A.normKey ? A.normKey(s || '') : String(s || '').trim());
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (_) { return ''; } };
  const kind = u => { const h = host(u); return h === 'meet.google.com' ? 'meet' : (h === 'zoom.us' || h.endsWith('.zoom.us') || h.endsWith('.zoom.com') || h === 'zoom.com') ? 'zoom' : h ? 'other' : ''; };
  const KIND_L = { meet: 'Google Meet', zoom: 'Zoom', other: 'رابط آخر' };

  const cfg = () => {
    const r = ((S.school || {}).settings || {}).rooms || {};
    return { on: !!r.on, mode: ['class', 'teacher', 'general'].includes(r.mode) ? r.mode : 'class', def: r.def || '', cls: r.cls || {}, pub: !!r.pub };
  };
  const staffRow = id => (S.staff || []).find(p => p.id === id) || null;
  const teacherLink = id => (staffRow(id) || {}).room_url || '';

  // الرابط الدائم لفصل (ولمعلم إن عُرف) مع مصدره: class | teacher | general — الروابط الموحدة (الفصل/العام) لا يراها غير المالك قبل اعتمادها (pub)
  A.roomInfo = (classId, staffId, o) => {
    const r = cfg(); if (!r.on) return { url: '', src: '' };
    const adm = r.pub || (!(o && o.strict) && !!(S.me && S.me.is_owner));
    const c = adm ? ((r.cls || {})[classId] || '') : '', t = staffId ? teacherLink(staffId) : '', g = adm ? (r.def || '') : '';
    const order = r.mode === 'general' ? [['general', g], ['class', c], ['teacher', t]] : r.mode === 'teacher' ? [['teacher', t], ['class', c], ['general', g]] : [['class', c], ['teacher', t], ['general', g]];
    const hit = order.find(x => urlOk(x[1])); return hit ? { url: hit[1], src: hit[0] } : { url: '', src: '' };
  };
  A.roomFor = (classId, staffId) => A.roomInfo(classId, staffId).url;

  // حفظ رابط معلم (المعلم لنفسه أو المالك لأي معلم)
  A.setRoom = async (staffId, url) => {
    const u = (url || '').trim(); if (u && !urlOk(u)) throw new Error('الرابط يجب أن يبدأ بـ https://');
    try { await api.rpc('set_room', { p_staff: staffId, p_url: u || null }); }
    catch (e) { if (!(new URLSearchParams(location.search).get('demo'))) throw e; } // وضع التجربة: حفظ محلي فقط
    const p = staffRow(staffId); if (p) p.room_url = u || null;
  };

  // ---- ملء الروابط الفارغة في الجداول المعروضة (لا يغيّر أي رابط موجود) ----
  const liveTable0 = A.liveTable;
  if (liveTable0) A.liveTable = function (s, o) {
    try {
      if (!s || !cfg().on || !A.tfeat('rooms')) return liveTable0.apply(this, arguments);
      const me = o && o.teacher && S.me ? S.me.id : null;
      const cells = (s.cells || []).map(y => (y.link || !y.c) ? y : { ...y, link: A.roomFor(y.c, y.t || me) || y.link });
      const cs = new Set(cells.map(y => y.c).filter(Boolean));
      const cls_link = s.cls_link || (cs.size === 1 ? A.roomFor([...cs][0], null) : '');
      return liveTable0.call(this, { ...s, cells, cls_link }, o);
    } catch (e) { console.warn(e); return liveTable0.apply(this, arguments); }
  };

  const CSS = `.rm-card{margin:12px 0;padding:16px;border:1px solid #CFE0F2;border-radius:14px;background:#fff}
.rm-card h3,.rm-pg h2{margin:0 0 4px;color:#082B5A}.rm-md,.rm-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
.rm-md label,.rm-tabs button{display:flex;align-items:center;gap:6px;padding:8px 14px;border:1px solid #CFE0F2;border-radius:10px;cursor:pointer;min-height:44px;background:#fff;font:inherit;color:#082B5A}
.rm-md input{accent-color:#005499;width:18px;height:18px}.rm-md label:has(input:checked),.rm-tabs button[aria-selected=true]{background:#EAF3FB;border-color:#005499;font-weight:700}
.rm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px;margin-top:8px}
.rm-grid label{display:flex;flex-direction:column;gap:3px;font-size:13px}.rm-card .in.bad,.rm-pg .in.bad{border-color:#C53030}
.rm-card summary{cursor:pointer;font-weight:700;color:#005499;padding:8px 0;min-height:44px;display:flex;align-items:center}
.rm-steps{counter-reset:s;list-style:none;margin:10px 0;padding:0;display:grid;gap:8px}
.rm-steps li{counter-increment:s;display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-radius:12px;background:#F3F7FC}
.rm-steps li::before{content:counter(s);flex:none;width:28px;height:28px;border-radius:50%;background:#005499;color:#fff;display:grid;place-items:center;font-weight:700}
.rm-note{margin:8px 0;padding:10px 12px;border-radius:10px;background:#FFF8E6;border:1px solid #F1D58A;font-size:13px;color:#5B4300}
.rm-cur{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 12px;border-radius:12px;background:#EAF6EF;border:1px solid #BADF93;margin:10px 0}
.rm-cur b{color:#2E8B57}.rm-pill{padding:2px 10px;border-radius:999px;background:#082B5A;color:#fff;font-size:12px}
.rm-card :focus-visible,.rm-pg :focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}
@media (prefers-reduced-motion:reduce){.rm-card *,.rm-pg *{transition:none!important}}`;
  if (!document.getElementById('rmCss')) { const st = document.createElement('style'); st.id = 'rmCss'; st.textContent = CSS; document.head.appendChild(st); }

  // ---- صفحة المعلم: «قاعتي الدائمة» ----
  const STEPS = {
    meet: {
      title: 'Google Meet', steps: [
        'افتح <b dir="ltr">meet.google.com</b> بحساب Google الخاص بك (الحساب المجاني يكفي).',
        'اضغط <b>اجتماع جديد</b> ثم اختر <b>إنشاء اجتماع لوقت لاحق</b>.',
        'انسخ الرابط الذي يظهر لك؛ شكله <span dir="ltr">meet.google.com/abc-defg-hij</span>.',
        'الصق الرابط في الخانة أدناه واضغط <b>حفظ</b>.'],
      note: 'يبقى الرابط صالحاً ما دمت تدخل منه مرة واحدة على الأقل كل ٣٦٥ يوماً. للحساب المجاني حد زمني للاجتماع الواحد حسب باقة Google، فالتزم به.'
    },
    zoom: {
      title: 'Zoom', steps: [
        'سجّل الدخول إلى <b dir="ltr">zoom.us</b> (الحساب المجاني يكفي).',
        'افتح صفحة <b>الملف الشخصي (Profile)</b> وابحث عن <b>الرقم/الرابط الشخصي للاجتماع (Personal Meeting ID)</b>.',
        'انسخ <b>الرابط الشخصي</b>؛ شكله <span dir="ltr">zoom.us/j/1234567890</span>.',
        'الصق الرابط في الخانة أدناه واضغط <b>حفظ</b>.'],
      note: 'الرابط الشخصي ثابت لا يتغير. في الحساب المجاني مدة كل جلسة ٤٠ دقيقة؛ عند انتهائها ادخل بالرابط نفسه لتبدأ جلسة جديدة. لا تتجاوز حدود حسابك.'
    }
  };
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="12" height="12" rx="2"/><path d="M15 10l6-3v10l-6-3z"/></svg>';
  A.I = A.I || {}; A.I.myroom = ICON;
  const on = () => !!S.me && cfg().on && !!A.tfeat && A.tfeat('rooms');
  if (A.NAV && !A.NAV.some(n => n[0] === 'myroom')) { const i = A.NAV.findIndex(n => n[0] === 'my'); A.NAV.splice(i < 0 ? A.NAV.length : i + 1, 0, ['myroom', 'قاعتي الدائمة', () => on()]); }

  V.myroom = function (root) {
    if (!on()) { root.innerHTML = ''; location.hash = '#/home'; return; }
    let tab = kind(teacherLink(S.me.id)) === 'zoom' ? 'zoom' : 'meet';
    const draw = () => {
      const cur = teacherLink(S.me.id), k = kind(cur), g = STEPS[tab];
      root.innerHTML = `<div class="rm-pg"><h2>قاعتي الدائمة</h2>
        <p class="small muted" style="margin:0">رابط واحد ثابت لحصصك الافتراضية، يظهر لطلابك تلقائياً كزر «دخول الحصة». تنشئه مرة واحدة وتستخدمه دائماً.</p>
        ${cur ? `<div class="rm-cur" aria-live="polite"><b>رابطك الحالي</b><span class="rm-pill">${esc(KIND_L[k] || '')}</span><a href="${esc(cur)}" target="_blank" rel="noopener noreferrer" dir="ltr">${esc(cur)}</a></div>` : ''}
        <div class="card" style="padding:16px"><div class="rm-tabs" role="tablist" aria-label="اختر المنصة">${Object.entries(STEPS).map(([key, s]) => `<button type="button" role="tab" data-t="${key}" aria-selected="${key === tab}">${s.title}</button>`).join('')}</div>
          <ol class="rm-steps">${g.steps.map(x => `<li><span>${x}</span></li>`).join('')}</ol>
          <div class="rm-note">${esc(g.note)}</div>
          <div class="field"><label for="rmUrl">رابط قاعتك الدائمة</label><input class="in" id="rmUrl" dir="ltr" value="${esc(cur)}" placeholder="${tab === 'meet' ? 'https://meet.google.com/…' : 'https://zoom.us/j/…'}"></div>
          <div class="row" style="gap:8px;margin-top:10px;align-items:center;flex-wrap:wrap"><button type="button" class="btn" id="rmSv">حفظ</button><button type="button" class="btn ghost" id="rmTest">جرّب الرابط</button>${cur ? '<button type="button" class="btn ghost" id="rmDel">إزالة الرابط</button>' : ''}<span class="small" id="rmMsg" aria-live="polite"></span></div></div></div>`;
      $$('[data-t]', root).forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
      const inp = $('#rmUrl', root), flag = () => inp.classList.toggle('bad', !!inp.value.trim() && !urlOk(inp.value));
      inp.oninput = flag;
      $('#rmTest', root).onclick = () => { const v = inp.value.trim(); if (!urlOk(v)) { $('#rmMsg', root).textContent = 'الصق رابطاً يبدأ بـ https:// أولاً'; flag(); return; } window.open(v, '_blank', 'noopener,noreferrer'); };
      $('#rmSv', root).onclick = ev => A.run(ev.currentTarget, async () => {
        const v = inp.value.trim(); if (!urlOk(v)) { $('#rmMsg', root).textContent = 'الرابط يجب أن يبدأ بـ https://'; flag(); A.toast('تحقق من الرابط', 'err'); return; }
        await A.setRoom(S.me.id, v); A.toast('حُفظت قاعتك الدائمة', 'ok'); draw();
      });
      const del = $('#rmDel', root); if (del) del.onclick = async () => { if (!(await A.confirmBox('إزالة رابط قاعتك الدائمة؟', 'إزالة', true))) return; await A.run(null, async () => { await A.setRoom(S.me.id, ''); A.toast('أُزيل الرابط', 'ok'); draw(); }); };
    };
    draw();
  };

  // ---- بطاقة المالك في «تخصيص صفحة المعلم» ----
  const allCls = () => (S.allClasses && S.allClasses.length ? S.allClasses : S.classes) || [];
  const secName = c => ((S.sections || []).find(s => s.id === c.section_id) || {}).name || '';
  const staff = () => (S.staff || []).filter(p => p.active !== false && !p.is_owner).sort((a, b) => (a.full_name || '').localeCompare(b.full_name || '', 'ar'));

  const prev = V.tui;
  if (prev) V.tui = function (root) {
    const r = prev.apply(this, arguments);
    if (!S.me || !S.me.is_owner || S.realMe) return r;
    const hostEl = root.querySelector('.card') || root; if (hostEl.querySelector('#rmCard')) return r;
    const st0 = cfg(); const d = { on: st0.on, mode: st0.mode, def: st0.def, cls: { ...st0.cls }, pub: st0.pub }, tch = {};
    staff().forEach(p => { tch[p.id] = p.room_url || ''; });
    const classes = allCls(), multi = new Set(classes.map(c => norm(c.name))).size !== classes.length;
    const lab = c => (multi && secName(c) ? secName(c) + ' — ' : '') + c.name;
    const box = document.createElement('section'); box.className = 'rm-card'; box.id = 'rmCard'; box.setAttribute('aria-labelledby', 'rmH');
    box.innerHTML = `<h3 id="rmH">القاعات الدائمة للتعليم عن بعد</h3>
      <p class="small muted" style="margin:0">رابط ثابت لدخول الحصة الافتراضية يظهر كزر «دخول الحصة». أي رابط يوضع داخل الجدول نفسه يتقدّم على هذه الروابط. يضع كل معلم رابطه بنفسه من صفحة «قاعتي الدائمة» (بعد تفعيل الميزة له من قائمة «الميزات الجديدة»)، وتستطيع تعبئته عنه من هنا.</p>
      <label class="chk" style="margin-top:8px"><input type="checkbox" id="rmOn" ${d.on ? 'checked' : ''}> تفعيل القاعات الدائمة</label>
      <label class="chk" style="margin-top:6px"><input type="checkbox" id="rmPub" ${d.pub ? 'checked' : ''}> اعتماد ونشر الروابط الموحدة (العام وروابط الفصول)</label>
      <p class="small muted" style="margin:2px 0 0">ما لم تعتمدها لا يظهر لها أي أثر عند المعلمين ولا عند أولياء الأمور، فتجهّزها هنا براحتك. تظهر فقط في جدول عن بعد منشور بعد اعتمادها.</p>
      <div class="rm-md" role="radiogroup" aria-label="أي رابط يُقدَّم">${[['general', 'الرابط العام أولاً'], ['class', 'رابط الفصل أولاً'], ['teacher', 'رابط المعلم أولاً']].map(([k, l]) => `<label><input type="radio" name="rmMode" value="${k}" ${d.mode === k ? 'checked' : ''}> ${l}</label>`).join('')}</div>
      <div class="field"><label for="rmDef">الرابط العام (قاعتي أنا — تُربط به الفصول أو يُستخدم عند غياب رابط أخص)</label><input class="in" id="rmDef" dir="ltr" value="${esc(d.def)}" placeholder="https://meet.google.com/…"></div>
      <details><summary>روابط الفصول (${AR(classes.length)})</summary>
        <p class="small muted">للصق دفعة واحدة: سطر لكل فصل — اسم الفصل ثم الرابط${multi ? '، ويُفضّل ذكر القسم قبل الاسم (مثل: قسم البنات أول ابتدائي أ)' : ''}.</p>
        <textarea class="in" id="rmBc" rows="4" dir="auto" placeholder="رابع ابتدائي أ | https://meet.google.com/abc-defg-hij"></textarea>
        <div class="row" style="gap:8px;margin-top:6px;flex-wrap:wrap"><button type="button" class="btn sm" id="rmBcGo">تطبيق</button><button type="button" class="btn ghost sm" id="rmFill">ربط كل الفصول الفارغة بالرابط العام</button><span class="small" id="rmBcR" aria-live="polite"></span></div>
        <div class="rm-grid">${classes.map(c => `<label><span>${esc(lab(c))}</span><input class="in" dir="ltr" data-c="${c.id}" value="${esc(d.cls[c.id] || '')}" placeholder="https://…" aria-label="رابط ${esc(lab(c))}"></label>`).join('')}</div></details>
      <details><summary>روابط المعلمين (${AR(staff().length)})</summary>
        <p class="small muted">للصق دفعة واحدة: سطر لكل معلم — اسم المعلم ثم الرابط.</p>
        <textarea class="in" id="rmBt" rows="4" dir="auto" placeholder="اسم المعلم | https://zoom.us/j/…"></textarea><div class="row" style="gap:8px;margin-top:6px"><button type="button" class="btn sm" id="rmBtGo">تطبيق</button><span class="small" id="rmBtR" aria-live="polite"></span></div>
        <div class="rm-grid">${staff().map(p => `<label><span>${esc(p.full_name)}</span><input class="in" dir="ltr" data-t="${p.id}" value="${esc(tch[p.id])}" placeholder="https://…" aria-label="رابط ${esc(p.full_name)}"></label>`).join('')}</div></details>
      <div class="row" style="gap:8px;margin-top:12px;align-items:center"><button type="button" class="btn" id="rmSave">حفظ</button><span class="small" id="rmMsg" aria-live="polite"></span></div>`;
    hostEl.insertBefore(box, hostEl.children[1] || null);

    const flag = i => i.classList.toggle('bad', !!i.value.trim() && !urlOk(i.value));
    $('#rmOn', box).onchange = e => { d.on = e.target.checked; };
    $('#rmPub', box).onchange = e => { d.pub = e.target.checked; };
    $$('[name=rmMode]', box).forEach(i => i.onchange = () => { d.mode = i.value; });
    $('#rmDef', box).oninput = e => { d.def = e.target.value.trim(); flag(e.target); };
    $$('[data-c]', box).forEach(i => i.oninput = () => { const v = i.value.trim(); if (v) d.cls[i.dataset.c] = v; else delete d.cls[i.dataset.c]; flag(i); });
    $$('[data-t]', box).forEach(i => i.oninput = () => { tch[i.dataset.t] = i.value.trim(); flag(i); });
    $('#rmFill', box).onclick = () => { if (!urlOk(d.def)) { $('#rmBcR', box).textContent = 'أدخل الرابط العام أولاً'; return; } let n = 0; classes.forEach(c => { if (!d.cls[c.id]) { d.cls[c.id] = d.def; const i = $(`[data-c="${c.id}"]`, box); i.value = d.def; n++; } }); $('#rmBcR', box).textContent = `رُبط ${AR(n)} فصل بالرابط العام`; };

    // لصق جماعي: مطابقة الاسم بعد توحيده؛ إن تكرر الاسم بين القسمين لا يُطبَّق إلا إذا ذُكر القسم
    const bulk = (txt, items, nameOf, apply, out) => {
      let n = 0; const miss = [];
      txt.split('\n').map(x => x.trim()).filter(Boolean).forEach(line => {
        const m = line.match(/(https:\/\/\S+)/i); if (!m) { miss.push(line.slice(0, 24)); return; }
        const nm = norm(line.replace(m[1], '').replace(/[|,،\t:]+/g, ' ').trim()); if (!nm) return;
        let hit = items.filter(x => norm(nameOf(x, true)) === nm); if (hit.length !== 1) hit = items.filter(x => norm(nameOf(x, false)) === nm);
        if (hit.length !== 1) hit = items.filter(x => norm(nameOf(x, true)).includes(nm) || nm.includes(norm(nameOf(x, true))));
        if (hit.length === 1) { apply(hit[0], m[1]); n++; } else miss.push(nm.slice(0, 24));
      });
      out.textContent = `طُبّق على ${AR(n)}` + (miss.length ? ` — لم يُطابَق: ${miss.slice(0, 4).join('، ')}${miss.length > 4 ? '…' : ''}` : '');
    };
    $('#rmBcGo', box).onclick = () => bulk($('#rmBc', box).value, classes, (c, withSec) => (withSec ? secName(c) + ' ' : '') + c.name,
      (c, u) => { d.cls[c.id] = u; const i = $(`[data-c="${c.id}"]`, box); i.value = u; flag(i); }, $('#rmBcR', box));
    $('#rmBtGo', box).onclick = () => bulk($('#rmBt', box).value, staff(), p => p.full_name,
      (p, u) => { tch[p.id] = u; const i = $(`[data-t="${p.id}"]`, box); i.value = u; flag(i); }, $('#rmBtR', box));

    $('#rmSave', box).onclick = ev => A.run(ev.currentTarget, async () => {
      const bad = [d.def, ...Object.values(d.cls), ...Object.values(tch)].filter(v => v && !urlOk(v));
      if (bad.length) { $('#rmMsg', box).textContent = `يوجد ${AR(bad.length)} رابط غير صالح — يجب أن يبدأ بـ https://`; A.toast('تحقق من الروابط المعلّمة بالأحمر', 'err'); return; }
      const old = S.school.settings || {}, settings = { ...old, rooms: { on: d.on, mode: d.mode, def: d.def, cls: d.cls, pub: d.pub } };
      const res = await api.updateSchool(S.school.id, { settings }); S.school.settings = (res && res.settings) || settings;
      for (const p of staff()) { if ((p.room_url || '') !== (tch[p.id] || '')) await A.setRoom(p.id, tch[p.id]); }
      $('#rmMsg', box).textContent = 'حُفظت القاعات الدائمة'; A.toast('حُفظت القاعات الدائمة', 'ok');
    });
    return r;
  };
})();
