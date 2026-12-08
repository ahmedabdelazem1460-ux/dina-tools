/* منصة دينا — تسليم المهام الأدائية من الطلاب (صفحة مستقلة تُحمَّل في parents.html و me.html)
   زر شبه دائم «المهام الأدائية» ← نافذة بالمهام الجارية والمنتهية (باهتة) مجمّعة حسب المادة ← نموذج تسليم:
   اسم الطالب من كشف الفصل (أو كتابة الاسم والبيانات إن لم يكن موجوداً) + رابط أو نص أو صورة مضغوطة (≤ ٢٠٠ كيلوبايت تقريباً).
   لا ملفات كبيرة ولا تخزين خارجي ← لا أثر على الحدّ المجاني. الدوال: perf_tasks_public / perf_submit (sql/132).
   الإعدادات من المنصة: schools.settings.perfSubmit / perfImages / perfKeepDays. */
(function () {
  const W = window; if (W.DinaPerf) return;
  const AR = s => String(s).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dm = iso => { const x = new Date(iso + 'T00:00:00'); return isNaN(x) ? '' : AR(`${x.getDate()}/${x.getMonth() + 1}/${x.getFullYear()}`); };
  const css = `
  .pfb{position:fixed;inset-inline-end:14px;bottom:14px;z-index:40;display:flex;align-items:center;gap:8px;min-height:48px;padding:10px 16px;border:0;border-radius:999px;background:#2E8B57;color:#fff;font:inherit;font-weight:800;box-shadow:0 8px 22px -8px rgba(8,43,90,.55);cursor:pointer}
  .pfb:hover{background:#27774A}.pfb:focus-visible{outline:3px solid #3AB1DB;outline-offset:3px}
  .pfb .n{background:#fff;color:#1F6B43;border-radius:999px;min-width:24px;height:24px;display:inline-flex;align-items:center;justify-content:center;font-size:13px;padding:0 6px}
  .pfb svg{width:20px;height:20px}
  .pfo{position:fixed;inset:0;z-index:9500;background:rgba(8,43,90,.55);display:flex;align-items:flex-end;justify-content:center}
  .pfs{background:#fff;color:#082B5A;width:min(680px,100%);max-height:92vh;overflow:auto;border-radius:20px 20px 0 0;padding:16px 16px 22px;font-family:inherit;direction:rtl}
  @media(min-width:700px){.pfo{align-items:center}.pfs{border-radius:20px}}
  .pfs h2{margin:0;font-size:19px}.pfs .sub{color:#4D6A8F;font-size:13px;margin:2px 0 12px}
  .pfs .hd{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
  .pfx{border:1.5px solid #C9D7EC;background:#fff;border-radius:12px;min-width:44px;min-height:44px;font:inherit;font-size:20px;cursor:pointer;color:#082B5A}
  .pfx:focus-visible,.pfs button:focus-visible,.pfs input:focus-visible,.pfs select:focus-visible,.pfs textarea:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}
  .pfsub{display:inline-block;background:#082B5A;color:#fff;border-radius:999px;padding:3px 14px;font-weight:800;font-size:14px;margin:12px 0 6px}
  .pft{display:block;width:100%;text-align:start;font:inherit;color:inherit;background:#F4FAF6;border:1.5px solid #BADF93;border-radius:14px;padding:10px 12px;margin:0 0 8px;cursor:pointer;min-height:48px}
  .pft.ex{opacity:.62;background:#F3F5F8;border-color:#D5E1F0;border-style:dashed}.pft.ex:hover,.pft.ex:focus-visible{opacity:1}
  .pft .tx{font-weight:700;line-height:1.7}.pft .mt{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;font-size:12px;color:#4D6A8F}
  .pft .tg{border-radius:999px;padding:1px 9px;font-weight:700;background:#E6F4EC;color:#1F6B43}.pft.ex .tg{background:#E4EBF5;color:#4D6A8F}.pft .tg.dn{background:#FFF4DC;color:#8A5A12}
  .pfs label{display:block;font-weight:700;margin:12px 0 4px;font-size:14px}
  .pfs .in{width:100%;box-sizing:border-box;font:inherit;border:1.5px solid #B9D0EA;border-radius:12px;padding:10px 12px;min-height:46px;background:#fff;color:#082B5A}
  .pfs textarea.in{min-height:96px;resize:vertical}
  .pfk{display:flex;gap:6px;margin:12px 0 0}.pfk button{flex:1;min-height:46px;border:1.5px solid #C9D7EC;background:#fff;border-radius:12px;font:inherit;font-weight:800;color:#005499;cursor:pointer}
  .pfk button[aria-selected=true]{background:#082B5A;color:#fff;border-color:#082B5A}
  .pfgo{width:100%;min-height:50px;margin-top:16px;border:0;border-radius:14px;background:#005499;color:#fff;font:inherit;font-weight:800;font-size:16px;cursor:pointer}
  .pfgo[disabled]{opacity:.6;cursor:wait}
  .pfgh{background:none;border:0;color:#005499;font:inherit;font-weight:700;cursor:pointer;padding:8px 0;min-height:44px}
  .pfm{background:#FFF4DC;color:#8A5A12;border-radius:10px;padding:8px 10px;font-size:13px;margin-top:10px}
  .pfok{background:#E6F4EC;color:#1F6B43;border-radius:14px;padding:16px;text-align:center;font-weight:800;margin-top:12px;line-height:1.8}
  .pfer{background:#FDECEC;color:#9B1C1C;border-radius:10px;padding:8px 10px;font-size:13px;margin-top:10px}
  .pfs .pv{max-width:100%;max-height:200px;border-radius:12px;margin-top:8px;border:1px solid #D5E1F0}
  .pfe{text-align:center;color:#4D6A8F;padding:22px 8px}
  .pf,.pf2{cursor:pointer}.pf:focus-visible,.pf2:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}
  @media (max-width:860px){body:has(.bnav) .pfb{bottom:calc(84px + env(safe-area-inset-bottom))}}
  @media print{.pfb,.pfo{display:none!important}}`;
  const IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/></svg>';

  const S = { cfg: null, data: null, btn: null, open: false, view: 'list', task: null, kind: 'text', img: null, sending: false, msg: '', err: '', done: null };
  const rpc = async (fn, body) => {
    const r = await fetch(`${S.cfg.base}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: S.cfg.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => null); if (!r.ok) throw new Error((j && j.message) || 'تعذّر الاتصال'); return j;
  };
  const whoKey = () => 'dina_perf_who_' + (S.cfg.cls || S.cfg.code || '');
  const whoGet = () => { try { return JSON.parse(localStorage.getItem(whoKey())) || {}; } catch (_) { return {}; } };
  const whoSet = o => { if (S.cfg.pv) return; try { localStorage.setItem(whoKey(), JSON.stringify(o)); } catch (_) { } };

  async function mount(cfg) {
    if (!cfg || !cfg.base || (!cfg.token && !cfg.code) || (!cfg.cls && !cfg.code)) return unmount();
    const same = S.cfg && S.cfg.cls === cfg.cls && S.cfg.code === cfg.code && S.cfg.token === cfg.token, force = cfg.force;
    S.cfg = { ...cfg, force: false }; if (!document.getElementById('pfcss')) { const s = document.createElement('style'); s.id = 'pfcss'; s.textContent = css; document.head.appendChild(s); }
    if (!same) { S.data = null; S.open = false; S.view = 'list'; }
    if (same && S.data && !force && Date.now() - (S.t || 0) < 60000) { drawBtn(); fillPrev(); return; }
    try { S.data = await rpc('perf_tasks_public', { p_token: cfg.token || null, p_class: cfg.cls || null, p_code: cfg.code || null }); } catch (_) { S.data = null; }
    S.t = Date.now();
    if (!S.data || !S.data.enabled) return unmount(true);
    drawBtn(); fillPrev();
  }
  function unmount(keep) { if (S.btn) { S.btn.remove(); S.btn = null; } const o = document.getElementById('pfo'); if (o) o.remove(); S.open = false; if (!keep) S.cfg = null; }
  function drawBtn() {
    const act = (S.data.tasks || []).filter(t => !t.expired).length;
    if (!S.btn) { S.btn = document.createElement('button'); S.btn.type = 'button'; S.btn.className = 'pfb'; S.btn.onclick = () => openSheet(); document.body.appendChild(S.btn); }
    S.btn.setAttribute('aria-label', 'المهام الأدائية وتسليمها' + (act ? ` — ${act} جارية` : ''));
    S.btn.innerHTML = `${IC}<span>المهام الأدائية</span>${act ? `<span class="n">${AR(act)}</span>` : ''}`;
  }
  function openSheet(taskId) {
    S.open = true; S.view = 'list'; S.msg = ''; S.err = ''; S.done = null;
    if (taskId) { const t = findT(taskId); if (t) pick(t); }
    draw();
  }
  function close() { S.open = false; const o = document.getElementById('pfo'); if (o) o.remove(); if (S.btn) S.btn.focus(); }
  function pick(t) { S.task = t; S.view = 'form'; S.kind = 'text'; S.img = null; S.err = ''; S.done = null; }
  function draw() {
    let o = document.getElementById('pfo');
    if (!S.open) { if (o) o.remove(); return; }
    if (!o) { o = document.createElement('div'); o.id = 'pfo'; o.className = 'pfo'; o.onclick = e => { if (e.target === o) close(); }; document.body.appendChild(o); document.addEventListener('keydown', esc_); }
    o.innerHTML = `<div class="pfs" role="dialog" aria-modal="true" aria-labelledby="pfh">${S.view === 'list' ? listHtml() : formHtml()}</div>`;
    bind(o); const f = o.querySelector('[data-focus]') || o.querySelector('button'); if (f && !S._kept) f.focus();
  }
  function esc_(e) { if (e.key === 'Escape' && S.open) close(); else if (!S.open) document.removeEventListener('keydown', esc_); }
  function listHtml() {
    const T = S.data.tasks || [], by = {};
    T.forEach(t => (by[t.subject] = by[t.subject] || []).push(t));
    const head = `<div class="hd"><div><h2 id="pfh">المهام الأدائية</h2><div class="sub">${esc((S.data.class || {}).name || '')} · اختر المهمة ثم سلّم عملك. المهام المنتهية تبقى متاحة (تُسجَّل متأخرة).</div></div><button type="button" class="pfx" data-x aria-label="إغلاق">×</button></div>`;
    if (!T.length) return head + '<div class="pfe">لا توجد مهام أدائية منشورة حالياً.</div>';
    return head + Object.keys(by).map(s => `<div class="pfsub">${esc(s)}</div>` + by[s].map(t => `<button type="button" class="pft ${t.expired ? 'ex' : ''}" data-t="${t.id}"><div class="tx">${esc(t.text)}</div><div class="mt"><span class="tg ${t.expired ? '' : ''}">${t.expired ? 'منتهية' : 'جارية'}</span><span>آخر موعد: ${dm(t.deadline)}${t.due ? ' · ' + esc(t.due) : ''}</span><span>الأسبوع ${esc(t.week)}</span>${t.mine ? `<span class="tg dn">سلّمتَ ${AR(t.mine)}</span>` : ''}</div></button>`).join('')).join('');
  }
  function formHtml() {
    const t = S.task, d = S.data, who = whoGet(), fixed = d.student;
    const back = `<button type="button" class="pfgh" data-back>← كل المهام</button>`;
    if (S.done) return `<div class="hd"><h2 id="pfh">تم استلام التسليم</h2><button type="button" class="pfx" data-x aria-label="إغلاق">×</button></div><div class="pfok">✓ وصل تسليمك لمعلم المادة${S.done.late ? '<br><span style="font-weight:500;font-size:13px">سُجّل بعد الموعد المحدد</span>' : ''}</div><button type="button" class="pfgo" data-again data-focus>تسليم آخر / مهمة أخرى</button>`;
    const roster = d.students || [];
    const sel = fixed ? `<div class="pfm" style="background:#E4EBF5;color:#082B5A">الطالب: <b>${esc(fixed.name)}</b></div>` :
      `<label for="pfst">اسم الطالب / الطالبة</label><select id="pfst" class="in" data-focus><option value="">— اختر اسمك من الكشف —</option>${roster.map(s => `<option value="${s.id}" ${who.id === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}<option value="__other" ${who.other ? 'selected' : ''}>اسمي غير موجود في القائمة</option></select>
       <div id="pfot" ${who.other ? '' : 'hidden'}><label for="pfnm">اكتب اسمك الكامل</label><input id="pfnm" class="in" maxlength="80" value="${esc(who.name || '')}" autocomplete="name"></div>`;
    const imgOk = d.images !== false;
    return `<div class="hd"><div><h2 id="pfh">${esc(t.subject)}</h2><div class="sub">آخر موعد: ${dm(t.deadline)}${t.expired ? ' — منتهية (يُسجَّل التسليم متأخراً)' : ''}</div></div><button type="button" class="pfx" data-x aria-label="إغلاق">×</button></div>
      ${back}<div class="pft" style="cursor:default;opacity:1"><div class="tx">${esc(t.text)}</div>${t.due ? `<div class="mt"><span>${esc(t.due)}</span></div>` : ''}</div>
      ${sel}
      <label for="pfin">بيانات إضافية (الصف/الشعبة أو رقم التواصل — اختياري)</label><input id="pfin" class="in" maxlength="200" value="${esc(who.info || '')}">
      <div class="pfk" role="tablist" aria-label="نوع التسليم"><button type="button" role="tab" data-k="text" aria-selected="${S.kind === 'text'}">نص</button><button type="button" role="tab" data-k="link" aria-selected="${S.kind === 'link'}">رابط</button>${imgOk ? `<button type="button" role="tab" data-k="image" aria-selected="${S.kind === 'image'}">صورة</button>` : ''}</div>
      ${S.kind === 'text' ? '<label for="pfc">اكتب إجابتك أو عملك</label><textarea id="pfc" class="in" maxlength="1500"></textarea>' : S.kind === 'link' ? '<label for="pfc">رابط العمل (Drive أو أي موقع)</label><input id="pfc" class="in" type="url" inputmode="url" dir="ltr" placeholder="https://" maxlength="600"><div class="pfm">تأكد أن الرابط مفتوح لمن لديه الرابط ليتمكن المعلم من الاطلاع عليه.</div>' : `<label for="pff">صورة العمل (تُصغَّر تلقائياً)</label><input id="pff" class="in" type="file" accept="image/*">${S.img ? `<img class="pv" src="${S.img}" alt="معاينة الصورة">` : ''}`}
      ${S.err ? `<div class="pfer" role="alert">${esc(S.err)}</div>` : ''}
      <button type="button" class="pfgo" data-go ${S.sending ? 'disabled' : ''}>${S.sending ? 'جارٍ الإرسال…' : 'إرسال التسليم'}</button>`;
  }
  function bind(o) {
    o.querySelectorAll('[data-x]').forEach(b => b.onclick = close);
    o.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { pick((S.data.tasks || []).find(x => x.id === b.dataset.t)); draw(); });
    const bk = o.querySelector('[data-back]'); if (bk) bk.onclick = () => { S.view = 'list'; draw(); };
    const ag = o.querySelector('[data-again]'); if (ag) ag.onclick = () => { S.view = 'list'; S.done = null; mount({ ...S.cfg, force: true }).then(() => { S.open = true; draw(); }); };
    o.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { keep(o); S.kind = b.dataset.k; draw(); });
    const st = o.querySelector('#pfst'); if (st) st.onchange = () => { o.querySelector('#pfot').hidden = st.value !== '__other'; };
    const f = o.querySelector('#pff'); if (f) f.onchange = async () => { keep(o); try { S.img = await compress(f.files[0]); S.err = ''; } catch (e) { S.img = null; S.err = e.message; } draw(); };
    const go = o.querySelector('[data-go]'); if (go) go.onclick = () => send(o);
    S._form && Object.keys(S._form).forEach(k => { const el = o.querySelector('#' + k); if (el && S._form[k] != null) el.value = S._form[k]; });
    S._form = null;
  }
  // حفظ ما كُتب قبل إعادة الرسم (تبديل النوع/معاينة الصورة)
  function keep(o) { S._form = {}; ['pfst', 'pfnm', 'pfin', 'pfc'].forEach(id => { const el = o.querySelector('#' + id); if (el) S._form[id] = el.value; }); }
  function compress(file) {
    return new Promise((res, rej) => {
      if (!file) return rej(new Error('اختر صورة'));
      if (!/^image\//.test(file.type)) return rej(new Error('الملف ليس صورة'));
      const url = URL.createObjectURL(file), im = new Image();
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('تعذّر قراءة الصورة')); };
      im.onload = () => {
        URL.revokeObjectURL(url);
        let maxd = 1280, q = .78, out = '';
        for (let i = 0; i < 8; i++) {
          const k = Math.min(1, maxd / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
          out = c.toDataURL('image/jpeg', q); if (out.length <= 240000) return res(out);
          if (q > .5) q -= .1; else maxd = Math.round(maxd * .8);
        }
        rej(new Error('الصورة كبيرة، جرّب صورة أبسط'));
      };
      im.src = url;
    });
  }
  async function send(o) {
    if (S.sending) return; if (S.cfg.pv) { S.err = 'وضع المعاينة: لا يُرسل التسليم.'; return draw(); }
    const d = S.data, val = id => { const el = o.querySelector('#' + id); return el ? el.value.trim() : ''; };
    let sid = null, name = '', other = false;
    if (d.student) { name = d.student.name; } else {
      const v = val('pfst'); if (!v) { S.err = 'اختر اسمك من القائمة، أو «اسمي غير موجود».'; keep(o); return draw(); }
      if (v === '__other') { other = true; name = val('pfnm'); if (name.length < 3) { S.err = 'اكتب اسمك الكامل.'; keep(o); return draw(); } } else sid = v;
    }
    const info = val('pfin'), content = S.kind === 'image' ? null : val('pfc');
    if (S.kind !== 'image' && !content) { S.err = S.kind === 'link' ? 'أدخل رابط العمل.' : 'اكتب إجابتك أو عملك.'; keep(o); return draw(); }
    if (S.kind === 'image' && !S.img) { S.err = 'اختر صورة العمل أولاً.'; keep(o); return draw(); }
    S.sending = true; S.err = ''; keep(o); draw();
    try {
      const r = await rpc('perf_submit', { p_token: S.cfg.token || null, p_class: S.cfg.cls || null, p_code: S.cfg.code || null, p_entry: S.task.id, p_student: sid, p_name: name, p_info: info, p_kind: S.kind, p_content: content, p_img: S.kind === 'image' ? S.img : null });
      whoSet({ id: sid, other, name: other ? name : '', info }); S.done = r || { ok: true }; S.img = null; S._form = null;
      mount({ ...S.cfg, force: true });
    } catch (e) { S.err = e.message || 'تعذّر الإرسال'; }
    S.sending = false; if (!S.done) keep(document.getElementById('pfo') || o); draw();
  }
  // ضغط عنصر المهمة داخل الخطة (data-pf=معرّف المهمة) يفتح نموذجها مباشرة
  function bindClicks(root) {
    (root || document).querySelectorAll('[data-pf]').forEach(el => { if (el._pf) return; el._pf = 1; el.setAttribute('role', 'button'); el.tabIndex = 0; el.title = 'اضغط لتسليم المهمة';
      const go = () => { if (!S.data) return; if (findT(el.dataset.pf)) openSheet(el.dataset.pf); else openSheet(); };
      el.onclick = go; el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }; });
  }
  const findT = id => id ? (S.data && S.data.tasks || []).find(t => t.id === id || (t.ids || []).includes(id)) : null;

  // ===== المهمة الأدائية مرة واحدة: نفس المهمة لنفس المادة في الأسبوع (في أكثر من حصة) تُعرض مرة واحدة =====
  const nk = t => String(t || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const hasPf = e => e && e.perf && String(e.perf.text || '').trim();
  function perfGroups(E) {
    const g = new Map();
    (E || []).filter(hasPf).slice().sort((a, b) => a.day - b.day || a.period - b.period).forEach(e => {
      const k = (e.subject || '') + '|' + nk(e.perf.text), o = g.get(k);
      if (o) { o.n++; if (!o.days.includes(e.day)) o.days.push(e.day); if (!o.id && e.perf.id) o.id = e.perf.id; }
      else g.set(k, { k, e, subject: e.subject || '', text: e.perf.text, due: e.perf.due || '', id: e.perf.id || '', n: 1, days: [e.day] });
    });
    return [...g.values()];
  }
  // الحصص التي تُعرض فيها المهمة داخل الخطة: أول حصة فقط لكل مهمة
  function perfFirst(E) { const seen = new Set(), keep = new Set(); (E || []).filter(hasPf).slice().sort((a, b) => a.day - b.day || a.period - b.period).forEach(e => { const k = (e.subject || '') + '|' + nk(e.perf.text); if (!seen.has(k)) { seen.add(k); keep.add(e); } }); return keep; }
  const wcss = `.pfw{position:relative;overflow:hidden;border-radius:18px;padding:14px 14px 10px;margin:0 0 14px;background:linear-gradient(135deg,#0B5E3A 0%,#2E8B57 55%,#4BA36E 100%);color:#fff;box-shadow:0 14px 30px -18px rgba(8,43,90,.75)}
  .pfw::after{content:"";position:absolute;inset-inline-end:-30px;top:-30px;width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,rgba(255,215,120,.45),rgba(255,215,120,0) 70%);pointer-events:none}
  .pfw-h{display:flex;align-items:center;gap:8px;font-weight:800;font-size:17px;margin:0 0 4px}.pfw-h .st{display:inline-flex;width:30px;height:30px;border-radius:50%;background:#FFD778;color:#7A4E00;align-items:center;justify-content:center;font-size:17px;box-shadow:0 0 0 4px rgba(255,215,120,.25)}
  .pfw-h .n{margin-inline-start:auto;background:rgba(255,255,255,.18);border-radius:999px;padding:2px 12px;font-size:13px}
  .pfw-s{font-size:12.5px;opacity:.9;margin:0 0 8px}
  .pfw-i{display:block;width:100%;text-align:start;font:inherit;color:#0B3D24;background:#fff;border:0;border-radius:14px;padding:10px 12px;margin:0 0 8px;box-shadow:0 4px 12px -8px rgba(0,0,0,.4);line-height:1.7}
  .pfw-i[data-pf]{cursor:pointer}.pfw-i[data-pf]:hover{background:#F4FBF6}.pfw-i:focus-visible{outline:3px solid #FFD778;outline-offset:2px}
  .pfw-sj{display:inline-block;background:#082B5A;color:#fff;border-radius:999px;padding:1px 11px;font-size:12.5px;font-weight:800;margin-inline-end:6px}
  .pfw-t{font-weight:800}.pfw-m{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;font-size:12px;color:#3F6B53}.pfw-m span{background:#E6F4EC;border-radius:999px;padding:1px 9px}.pfw-m .go{background:#FFF4DC;color:#8A5A12;font-weight:800}
  .pfw-i.old{opacity:.6;background:#F3F7F4}.pfw-i.old:hover,.pfw-i.old:focus-visible{opacity:1}
  .pfw-wk{display:flex;align-items:center;gap:8px;font-weight:800;font-size:13px;margin:10px 0 6px;opacity:.95}.pfw-wk::after{content:"";flex:1;height:1px;background:rgba(255,255,255,.35)}
  .pfw.past{background:linear-gradient(135deg,#5E7F6D 0%,#7FA08C 100%);opacity:.92}
  .pfw-m .ex{background:#E4EBF5;color:#4D6A8F}.pfw-m .dn{background:#E6F4EC;color:#1F6B43;font-weight:800}
  @media print{.pfw{background:#fff!important;color:#0B3D24;border:2px solid #2E8B57;box-shadow:none}.pfw-h .n,.pfw-m .go{display:none}}
  @media (prefers-reduced-motion:reduce){.pfw-i{transition:none}}`;
  const tOf = id => id ? (S.data && S.data.tasks || []).find(t => t.id === id || (t.ids || []).includes(id)) : null;
  const meta = (t, o) => `${t.due ? `<span>التسليم: ${esc(t.due)}</span>` : ''}${t.deadline ? `<span>آخر موعد: ${dm(t.deadline)}</span>` : ''}${t.expired ? '<span class="ex">انتهى موعدها</span>' : ''}${+t.mine ? '<span class="dn">✓ سلّمت</span>' : ''}${o.submit ? `<span class="go">${t.expired ? 'سلّم متأخراً ←' : 'سلّم المهمة ←'}</span>` : ''}`;
  // مهام الأسابيع السابقة: تظهر بلون خافت تحت بطاقة الأسبوع (من بيانات التسليم المحمّلة)
  function fillPrev() {
    document.querySelectorAll('.pfw-prev').forEach(h => {
      const st = h.dataset.start || '', wk = h.dataset.wk || '', sub = h.dataset.sub === '1';
      const L = (S.data && S.data.tasks || []).filter(t => t.week !== wk && (!st || !t.week_start || String(t.week_start) < st));
      if (!L.length) { h.innerHTML = ''; return; }
      const by = []; L.slice().sort((a, b) => String(b.week_start || '').localeCompare(String(a.week_start || ''))).forEach(t => { let g = by.find(x => x.w === t.week); if (!g) by.push(g = { w: t.week, L: [] }); g.L.push(t); });
      h.innerHTML = `<section class="pfw past" aria-label="مهام الأسابيع السابقة"><div class="pfw-h"><span class="st" aria-hidden="true">★</span><span>مهام الأسابيع السابقة</span><span class="n">${AR(L.length)}</span></div><p class="pfw-s">مرتبطة بأسابيعها وتبقى متاحة للاطلاع${sub ? ' والتسليم المتأخر' : ''}.</p>
        ${by.map(g => `<div class="pfw-wk">الأسبوع ${esc(g.w || '')}</div>${g.L.map(t => `<div class="pfw-i old" ${sub ? `data-pf="${esc(t.id)}"` : ''}><span class="pfw-sj">${esc(t.subject)}</span><span class="pfw-t">${esc(t.text)}</span><div class="pfw-m">${meta(t, { submit: sub })}</div></div>`).join('')}`).join('')}</section>`;
      if (sub) bindClicks(h);
    });
    document.querySelectorAll('.pfw-i[data-cur]').forEach(el => { const t = tOf(el.dataset.cur); if (!t) return; el.classList.toggle('old', !!t.expired); const m = el.querySelector('.pfw-m'); if (m && !m.dataset.done) { m.dataset.done = 1; m.insertAdjacentHTML('beforeend', `${t.deadline ? `<span>آخر موعد: ${dm(t.deadline)}</span>` : ''}${t.expired ? '<span class="ex">انتهى موعدها</span>' : ''}${+t.mine ? '<span class="dn">✓ سلّمت</span>' : ''}`); } });
  }
  function weekCard(E, o) {
    o = o || {}; const G = perfGroups(E);
    const prev = `<div class="pfw-prev" data-wk="${esc(o.week || '')}" data-start="${esc(String(o.start || '').slice(0, 10))}" data-sub="${o.submit ? 1 : 0}"></div>`;
    if (S.data) setTimeout(fillPrev, 0);
    if (!G.length) return prev;
    if (!document.getElementById('pfwcss')) { const st = document.createElement('style'); st.id = 'pfwcss'; st.textContent = wcss; document.head.appendChild(st); }
    const D = o.days || [];
    return `<section class="pfw" aria-label="المهام الأدائية لهذا الأسبوع"><div class="pfw-h"><span class="st" aria-hidden="true">★</span><span>المهام الأدائية لهذا الأسبوع</span><span class="n">${AR(G.length)}</span></div>
      <p class="pfw-s">مهمة واحدة لكل مادة مهما تكررت حصصها${o.submit ? ' · اضغط المهمة لتسليم العمل' : ''}.</p>
      ${G.map(g => `<div class="pfw-i" ${o.submit ? `data-pf="${esc(g.id)}"` : ''} ${g.id ? `data-cur="${esc(g.id)}"` : ''}><span class="pfw-sj">${esc(g.subject)}</span><span class="pfw-t">${esc(g.text)}</span>
        <div class="pfw-m">${g.due ? `<span>التسليم: ${esc(g.due)}</span>` : ''}${g.days.length && D.length ? `<span>${g.days.map(d => esc(D[d] || '')).filter(Boolean).join(' · ')}</span>` : ''}${o.submit ? '<span class="go">سلّم المهمة ←</span>' : ''}</div></div>`).join('')}</section>${prev}`;
  }
  W.DinaPerf = { mount, unmount, open: openSheet, bindClicks, perfGroups, perfFirst, weekCard, fillPrev };
})();
