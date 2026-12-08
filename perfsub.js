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

  .pftabs{display:flex;gap:6px;margin:4px 0 12px;overflow-x:auto}.pftabs button{flex:1;min-height:44px;white-space:nowrap;border:1.5px solid #C9D7EC;background:#fff;border-radius:12px;font:inherit;font-weight:800;color:#005499;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0 10px}
  .pftabs button span{background:#E4EBF5;color:#082B5A;border-radius:999px;min-width:22px;padding:0 6px;font-size:12px}.pftabs button[aria-selected=true]{background:#082B5A;color:#fff;border-color:#082B5A}.pftabs button[aria-selected=true] span{background:#3AB1DB;color:#fff}
  .pfnote{font-size:13px;color:#4D6A8F;margin:0 0 8px}.pfwk{display:flex;align-items:center;gap:8px;font-weight:800;color:#082B5A;font-size:13.5px;margin:12px 0 6px}.pfwk::after{content:"";flex:1;height:1px;background:#D5E1F0}
  .pfc{display:flex;flex-direction:column;gap:5px;width:100%;text-align:start;font:inherit;color:#082B5A;background:#fff;border:1.5px solid #D5E1F0;border-inline-start:5px solid #2E8B57;border-radius:14px;padding:10px 12px;margin:0 0 8px;cursor:pointer;min-height:48px;box-shadow:0 3px 10px -8px rgba(8,43,90,.5);transition:transform .15s,box-shadow .15s}
  .pfc:hover{transform:translateY(-1px);box-shadow:0 8px 18px -12px rgba(8,43,90,.6)}.pfc.ex{border-inline-start-color:#9AAFC9;background:#F8FAFC}.pfc.hw{border-inline-start-color:#E0A526}
  .pc-top{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.pc-sj{background:#082B5A;color:#fff;border-radius:999px;padding:1px 11px;font-size:12.5px;font-weight:800}.pc-ty{background:#E8F4FB;color:#005499;border-radius:999px;padding:1px 9px;font-size:12px;font-weight:700}
  .pc-s{margin-inline-start:auto;border-radius:999px;padding:1px 9px;font-size:12px;font-weight:800}.pc-s.on{background:#E6F4EC;color:#1F6B43}.pc-s.ex{background:#E4EBF5;color:#4D6A8F}.pc-s.dn{background:#FFF4DC;color:#8A5A12}
  .pc-tx{font-weight:700;line-height:1.7;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .pc-mt{display:flex;flex-wrap:wrap;gap:8px;font-size:12px;color:#4D6A8F}.pc-go{margin-inline-start:auto;color:#005499;font-weight:800}
  .pfd{border-radius:18px;padding:16px;margin:6px 0 12px;color:#fff;background:linear-gradient(135deg,#0B5E3A 0%,#2E8B57 60%,#4BA36E 100%);box-shadow:0 14px 28px -18px rgba(8,43,90,.8);position:relative;overflow:hidden}
  .pfd.ex{background:linear-gradient(135deg,#4D6A8F 0%,#7F97B5 100%)}.pfd.hw{background:linear-gradient(135deg,#8A5A12 0%,#C98B1E 100%)}
  .pfd h2{margin:10px 0 0;font-size:18px;line-height:1.7}.pd-top{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.pfd .pc-sj{background:#fff;color:#082B5A}.pd-ty{background:rgba(255,255,255,.2);border-radius:999px;padding:1px 10px;font-size:12.5px;font-weight:700}
  .pd-st{margin-inline-start:auto;width:32px;height:32px;border-radius:50%;background:#FFD778;color:#7A4E00;display:inline-flex;align-items:center;justify-content:center;font-size:18px}
  .pd-rows{margin:0 0 12px;display:grid;gap:6px}.pd-rows div{display:grid;grid-template-columns:minmax(84px,auto) 1fr;gap:10px;background:#F4F8FD;border-radius:12px;padding:8px 12px}.pd-rows dt{font-weight:800;color:#005499}.pd-rows dd{margin:0;line-height:1.7}
  .pd-body{background:#F4F8FD;border-radius:12px;padding:8px 12px;margin:0 0 12px;line-height:1.8}.pd-body p{margin:4px 0}
  .pd-info{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px}.pd-info div{border:1.5px solid #E4EBF5;border-radius:12px;padding:8px 10px;display:flex;flex-direction:column;gap:2px}.pd-info span{font-size:12px;color:#4D6A8F}.pd-info b{font-size:14px;line-height:1.6}
  @media (prefers-reduced-motion:reduce){.pfc{transition:none}.pfc:hover{transform:none}}
  @media print{.pfb,.pfo{display:none!important}}`;
  const IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/></svg>';

  // أنواع المهام (نفس قائمة المنصة A.PERF)
  const TYPES = { folding: 'مطوية', inquiry: 'نشاط استقصاء', explore: 'نشاط استكشاف', present: 'عرض تقديمي', mindmap: 'خريطة معرفية', concept: 'خريطة مفاهيمية', trip: 'رحلة معرفية', research: 'بحث', report: 'تقرير علمي', project: 'مشروع', homework: 'واجب', experiment: 'تجربة علمية', complex: 'مهمة مركبة', general: 'مهمة أدائية' };
  const blank = s => !s || /^[\s\-–—_.ـ]*$/.test(String(s));
  // إزالة «مهمة أدائية:» المكررة في بداية النص (البطاقة تذكرها أصلاً) وتوحيد المسافات
  const clean = t => String(t || '').replace(/^[\s\u{1F300}-\u{1FAFF}☀-➿️]*مهمة\s+أدائية\s*[:：]\s*/u, '').replace(/[ \t]+/g, ' ').trim();
  // تفكيك نص المهمة إلى عنوان وبنود (الصف: … الدرس: … المطلوب: …) لعرض مرتّب
  const LB = ['عنوان المهمة', 'معايير التقييم', 'الصف', 'الدرس', 'الوحدة', 'المطلوب', 'الدرجة', 'التسليم', 'المعايير', 'الأدوات', 'المواد', 'الهدف', 'التعليمات', 'ملاحظة'];
  const LBR = new RegExp('\\s*(' + LB.join('|') + ')\\s*[:：]\\s*', 'g');
  function parse(txt) {
    const s = String(txt || '').replace(/\r/g, '').replace(LBR, '\n$1: ');
    const L = s.split(/\n|\s{3,}| {2}/).map(x => x.trim()).filter(Boolean), rows = [], body = [];
    L.forEach(l => { const m = l.match(new RegExp('^(' + LB.join('|') + '): (.*)$')); if (m && m[2].trim()) rows.push([m[1], m[2].trim()]); else body.push(l); });
    let title = ''; if (body.length && (rows.length || body.length > 1) && body[0].length <= 90) title = body.shift();
    return { title, rows, body };
  }
  const ensureCss = () => { if (!document.getElementById('pfwcss')) { const st = document.createElement('style'); st.id = 'pfwcss'; st.textContent = wcss; document.head.appendChild(st); } };

  const S = { cfg: null, data: null, btn: null, open: false, view: 'list', tab: 'cur', task: null, hwItem: null, hw: [], hwWeek: '', days: [], kind: 'text', img: null, sending: false, msg: '', err: '', done: null };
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
    ensureCss();
    if (!same) { S.data = null; S.open = false; S.view = 'list'; }
    if (same && S.data && !force && Date.now() - (S.t || 0) < 60000) { drawBtn(); fillPrev(); return; }
    try { S.data = await rpc('perf_tasks_public', { p_token: cfg.token || null, p_class: cfg.cls || null, p_code: cfg.code || null }); } catch (_) { S.data = null; }
    S.t = Date.now();
    if (!S.data || !S.data.enabled) return unmount(true);
    drawBtn(); fillPrev();
  }
  function unmount(keep) { if (S.btn) { S.btn.remove(); S.btn = null; } const o = document.getElementById('pfo'); if (o) o.remove(); S.open = false; if (!keep) S.cfg = null; }
  const tasks = () => (S.data && S.data.tasks) || [];
  // الجارية = لم ينتهِ موعدها؛ السابقة = انتهى موعدها (مجمّعة بالأسبوع)
  const curT = () => tasks().filter(t => !t.expired), pastT = () => tasks().filter(t => t.expired);
  const hwList = () => (S.hw || []).filter(e => !blank(e.homework));
  function drawBtn() {
    const act = curT().length;
    if (!S.btn) { S.btn = document.createElement('button'); S.btn.type = 'button'; S.btn.className = 'pfb'; S.btn.onclick = () => openSheet(); document.body.appendChild(S.btn); }
    S.btn.setAttribute('aria-label', 'المهام الأدائية والواجبات' + (act ? ` — ${act} جارية` : ''));
    S.btn.innerHTML = `${IC}<span>المهام والواجبات</span>${act ? `<span class="n">${AR(act)}</span>` : ''}`;
  }
  function openSheet(taskId, tab) {
    S.open = true; S.view = 'list'; S.msg = ''; S.err = ''; S.done = null;
    S.tab = tab || (curT().length ? 'cur' : hwList().length ? 'hw' : pastT().length ? 'past' : 'cur');
    if (taskId) { const t = findT(taskId); if (t) { S.task = t; S.view = 'detail'; S.tab = t.expired ? 'past' : 'cur'; } }
    draw();
  }
  function close() { S.open = false; const o = document.getElementById('pfo'); if (o) o.remove(); if (S.btn) S.btn.focus(); }
  function pick(t) { S.task = t; S.view = 'form'; S.kind = 'text'; S.img = null; S.err = ''; S.done = null; }
  function draw() {
    let o = document.getElementById('pfo');
    if (!S.open) { if (o) o.remove(); return; }
    if (!o) { o = document.createElement('div'); o.id = 'pfo'; o.className = 'pfo'; o.onclick = e => { if (e.target === o) close(); }; document.body.appendChild(o); document.addEventListener('keydown', esc_); }
    const html = S.view === 'list' ? listHtml() : S.view === 'detail' ? detailHtml() : S.view === 'hwd' ? hwDetailHtml() : formHtml();
    o.innerHTML = `<div class="pfs" role="dialog" aria-modal="true" aria-labelledby="pfh">${html}</div>`;
    bind(o); const f = o.querySelector('[data-focus]') || o.querySelector('button'); if (f && !S._kept) f.focus();
    const sc = o.querySelector('.pfs'); if (sc) sc.scrollTop = 0;
  }
  function esc_(e) { if (e.key === 'Escape' && S.open) close(); else if (!S.open) document.removeEventListener('keydown', esc_); }
  const xBtn = '<button type="button" class="pfx" data-x aria-label="إغلاق">×</button>';
  const stChip = t => +t.mine ? '<span class="pc-s dn">✓ سلّمت</span>' : t.expired ? '<span class="pc-s ex">انتهى موعدها</span>' : '<span class="pc-s on">جارية</span>';
  // بطاقة مهمة مختصرة داخل النافذة: اضغطها لعرض التفاصيل
  const card = t => { const P = parse(clean(t.text)); return `<button type="button" class="pfc ${t.expired ? 'ex' : ''}" data-t="${esc(t.id)}" aria-label="تفاصيل مهمة ${esc(t.subject)}">
    <span class="pc-top"><span class="pc-sj">${esc(t.subject)}</span>${TYPES[t.type] ? `<span class="pc-ty">${esc(TYPES[t.type])}</span>` : ''}${stChip(t)}</span>
    <span class="pc-tx">${esc(P.title || clean(t.text))}</span>
    <span class="pc-mt">${t.deadline ? `<span>آخر موعد: ${dm(t.deadline)}</span>` : ''}${blank(t.due) ? '' : `<span>التسليم: ${esc(t.due)}</span>`}<span class="pc-go">التفاصيل ←</span></span></button>`; };
  function listHtml() {
    const C = curT(), P = pastT(), H = hwList();
    const head = `<div class="hd"><div><h2 id="pfh">المهام والواجبات</h2><div class="sub">${esc((S.data.class || {}).name || '')} · اضغط أي مهمة لعرض تفاصيلها وتسليمها.</div></div>${xBtn}</div>`;
    const tabs = [['cur', 'المهام الجارية', C.length], ['past', 'مهام سابقة', P.length]].concat(H.length ? [['hw', 'واجبات الأسبوع', H.length]] : []);
    const tb = `<div class="pftabs" role="tablist" aria-label="عرض">${tabs.map(([k, l, n]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${S.tab === k}">${l}<span>${AR(n)}</span></button>`).join('')}</div>`;
    let body = '';
    if (S.tab === 'hw') {
      const D = S.days || [], by = [];
      H.forEach(e => { let g = by.find(x => x.d === e.day); if (!g) by.push(g = { d: e.day, L: [] }); g.L.push(e); });
      body = `<p class="pfnote">واجبات ${S.hwWeek ? 'الأسبوع ' + esc(S.hwWeek) : 'الأسبوع المعروض'} كما أدخلها المعلمون (للاطلاع).</p>` + by.map(g => `<div class="pfwk">${esc(D[g.d] || '')}</div>` + g.L.map((e, i) => `<button type="button" class="pfc hw" data-hw="${H.indexOf(e)}"><span class="pc-top"><span class="pc-sj">${esc(e.subject || '')}</span><span class="pc-ty">واجب</span></span><span class="pc-tx">${esc(e.homework)}</span><span class="pc-mt">${blank(e.topic) ? '' : `<span>${esc(e.topic)}</span>`}<span class="pc-go">التفاصيل ←</span></span></button>`).join('')).join('');
    } else if (S.tab === 'past') {
      if (!P.length) body = '<div class="pfe">لا توجد مهام سابقة.</div>';
      else { const by = []; P.slice().sort((a, b) => String(b.week_start || '').localeCompare(String(a.week_start || ''))).forEach(t => { let g = by.find(x => x.w === t.week); if (!g) by.push(g = { w: t.week, L: [] }); g.L.push(t); });
        body = `<p class="pfnote">انتهى موعدها، ويمكن الاطلاع عليها${S.data.student ? '' : ''} وتسليمها متأخراً.</p>` + by.map(g => `<div class="pfwk">الأسبوع ${esc(g.w || '')}</div>` + g.L.map(card).join('')).join(''); }
    } else body = C.length ? C.map(card).join('') : `<div class="pfe">لا توجد مهام أدائية جارية حالياً.${P.length ? '<br><button type="button" class="pfgh" data-tab="past">عرض المهام السابقة</button>' : ''}</div>`;
    return head + tb + body;
  }
  // تفاصيل المهمة: عنوان، بنود مرتبة، معلومات التسليم، وزر التسليم
  function detailHtml() {
    const t = S.task, P = parse(clean(t.text)), sub = !S.cfg || S.cfg.submit !== false;
    const info = [['الأسبوع', esc(t.week || '')], ['التسليم', blank(t.due) ? '' : esc(t.due)], ['آخر موعد', t.deadline ? dm(t.deadline) : ''], ['الحالة', +t.mine ? `✓ سلّمت (${AR(t.mine)})` : t.expired ? 'انتهى موعدها — يمكن التسليم متأخراً' : 'جارية']].filter(x => x[1]);
    return `<div class="hd"><button type="button" class="pfgh" data-back>→ كل المهام</button>${xBtn}</div>
      <div class="pfd ${t.expired ? 'ex' : ''}"><div class="pd-top"><span class="pc-sj">${esc(t.subject)}</span>${TYPES[t.type] ? `<span class="pd-ty">${esc(TYPES[t.type])}</span>` : ''}<span class="pd-st" aria-hidden="true">★</span></div>
        <h2 id="pfh">${esc(P.title || 'المهمة الأدائية')}</h2></div>
      ${P.rows.length ? `<dl class="pd-rows">${P.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
      ${P.body.length ? `<div class="pd-body">${P.body.map(l => `<p>${esc(l)}</p>`).join('')}</div>` : ''}
      <div class="pd-info">${info.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>
      ${sub ? `<button type="button" class="pfgo" data-sub data-focus>${t.expired ? 'سلّم المهمة متأخراً' : 'سلّم المهمة'}</button>` : ''}`;
  }
  function hwDetailHtml() {
    const e = S.hwItem, D = S.days || [];
    return `<div class="hd"><button type="button" class="pfgh" data-back>→ الواجبات</button>${xBtn}</div>
      <div class="pfd hw"><div class="pd-top"><span class="pc-sj">${esc(e.subject || '')}</span><span class="pd-ty">واجب</span></div><h2 id="pfh">${esc(e.homework)}</h2></div>
      <div class="pd-info">${[['اليوم', esc(D[e.day] || '')], ['الأسبوع', esc(S.hwWeek || '')], ['الدرس', blank(e.topic) ? '' : esc(e.topic)]].filter(x => x[1]).map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>
      ${blank(e.note) ? '' : `<div class="pd-body"><p>${esc(e.note)}</p></div>`}`;
  }
  function formHtml() {
    const t = S.task, d = S.data, who = whoGet(), fixed = d.student;
    const back = `<button type="button" class="pfgh" data-back>→ تفاصيل المهمة</button>`;
    if (S.done) return `<div class="hd"><h2 id="pfh">تم استلام التسليم</h2><button type="button" class="pfx" data-x aria-label="إغلاق">×</button></div><div class="pfok">✓ وصل تسليمك لمعلم المادة${S.done.late ? '<br><span style="font-weight:500;font-size:13px">سُجّل بعد الموعد المحدد</span>' : ''}</div><button type="button" class="pfgo" data-again data-focus>تسليم آخر / مهمة أخرى</button>`;
    const roster = d.students || [];
    const sel = fixed ? `<div class="pfm" style="background:#E4EBF5;color:#082B5A">الطالب: <b>${esc(fixed.name)}</b></div>` :
      `<label for="pfst">اسم الطالب / الطالبة</label><select id="pfst" class="in" data-focus><option value="">— اختر اسمك من الكشف —</option>${roster.map(s => `<option value="${s.id}" ${who.id === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}<option value="__other" ${who.other ? 'selected' : ''}>اسمي غير موجود في القائمة</option></select>
       <div id="pfot" ${who.other ? '' : 'hidden'}><label for="pfnm">اكتب اسمك الكامل</label><input id="pfnm" class="in" maxlength="80" value="${esc(who.name || '')}" autocomplete="name"></div>`;
    const imgOk = d.images !== false;
    return `<div class="hd"><div><h2 id="pfh">${esc(t.subject)}</h2><div class="sub">آخر موعد: ${dm(t.deadline)}${t.expired ? ' — منتهية (يُسجَّل التسليم متأخراً)' : ''}</div></div><button type="button" class="pfx" data-x aria-label="إغلاق">×</button></div>
      ${back}<div class="pft" style="cursor:default;opacity:1"><div class="tx">${esc(clean(t.text))}</div>${t.due ? `<div class="mt"><span>${esc(t.due)}</span></div>` : ''}</div>
      ${sel}
      <label for="pfin">بيانات إضافية (الصف/الشعبة أو رقم التواصل — اختياري)</label><input id="pfin" class="in" maxlength="200" value="${esc(who.info || '')}">
      <div class="pfk" role="tablist" aria-label="نوع التسليم"><button type="button" role="tab" data-k="text" aria-selected="${S.kind === 'text'}">نص</button><button type="button" role="tab" data-k="link" aria-selected="${S.kind === 'link'}">رابط</button>${imgOk ? `<button type="button" role="tab" data-k="image" aria-selected="${S.kind === 'image'}">صورة</button>` : ''}</div>
      ${S.kind === 'text' ? '<label for="pfc">اكتب إجابتك أو عملك</label><textarea id="pfc" class="in" maxlength="1500"></textarea>' : S.kind === 'link' ? '<label for="pfc">رابط العمل (Drive أو أي موقع)</label><input id="pfc" class="in" type="url" inputmode="url" dir="ltr" placeholder="https://" maxlength="600"><div class="pfm">تأكد أن الرابط مفتوح لمن لديه الرابط ليتمكن المعلم من الاطلاع عليه.</div>' : `<label for="pff">صورة العمل (تُصغَّر تلقائياً)</label><input id="pff" class="in" type="file" accept="image/*">${S.img ? `<img class="pv" src="${S.img}" alt="معاينة الصورة">` : ''}`}
      ${S.err ? `<div class="pfer" role="alert">${esc(S.err)}</div>` : ''}
      <button type="button" class="pfgo" data-go ${S.sending ? 'disabled' : ''}>${S.sending ? 'جارٍ الإرسال…' : 'إرسال التسليم'}</button>`;
  }
  function bind(o) {
    o.querySelectorAll('[data-x]').forEach(b => b.onclick = close);
    o.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { S.task = tasks().find(x => x.id === b.dataset.t); S.view = 'detail'; draw(); });
    o.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { S.tab = b.dataset.tab; S.view = 'list'; draw(); });
    o.querySelectorAll('[data-hw]').forEach(b => b.onclick = () => { S.hwItem = hwList()[+b.dataset.hw]; S.view = 'hwd'; draw(); });
    const sb = o.querySelector('[data-sub]'); if (sb) sb.onclick = () => { pick(S.task); draw(); };
    const bk = o.querySelector('[data-back]'); if (bk) bk.onclick = () => { S.view = S.view === 'form' && S.task ? 'detail' : 'list'; draw(); };
    const ag = o.querySelector('[data-again]'); if (ag) ag.onclick = () => { S.view = 'list'; S.tab = 'cur'; S.done = null; mount({ ...S.cfg, force: true }).then(() => { S.open = true; draw(); }); };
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
  // ضغط عنصر المهمة داخل الخطة (data-pf=معرّف المهمة) يفتح تفاصيلها
  function bindClicks(root) {
    (root || document).querySelectorAll('[data-pf]').forEach(el => { if (el._pf || !el.dataset.pf) return; el._pf = 1; el.setAttribute('role', 'button'); el.tabIndex = 0; el.title = 'اضغط لعرض تفاصيل المهمة';
      const go = () => { if (!S.data) return; openSheet(findT(el.dataset.pf) ? el.dataset.pf : null); };
      el.onclick = go; el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }; });
    (root || document).querySelectorAll('[data-pfpast]').forEach(el => { if (el._pf) return; el._pf = 1; el.onclick = () => { if (S.data) openSheet(null, 'past'); }; });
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
  @media (prefers-reduced-motion:reduce){.pfw-i{transition:none}}
  .pfn{display:flex;align-items:center;gap:10px;background:#F4F8FD;border:1.5px dashed #9AB8DC;border-radius:14px;padding:9px 12px;margin:0 0 14px;color:#082B5A}
  .pfn-i{font-size:20px}.pfn-t{flex:1;display:flex;flex-direction:column;gap:2px;line-height:1.6}.pfn-t b{font-size:14px}.pfn-t small{font-size:12px;color:#4D6A8F}
  .pfn-b{min-height:44px;min-width:64px;border:0;border-radius:12px;background:#082B5A;color:#fff;font:inherit;font-weight:800;cursor:pointer;padding:0 14px}.pfn-b:hover{background:#005499}.pfn-b:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}
  @media print{.pfn{display:none}}`;
  const tOf = id => id ? (S.data && S.data.tasks || []).find(t => t.id === id || (t.ids || []).includes(id)) : null;
  const meta = (t, o) => `${t.due ? `<span>التسليم: ${esc(t.due)}</span>` : ''}${t.deadline ? `<span>آخر موعد: ${dm(t.deadline)}</span>` : ''}${t.expired ? '<span class="ex">انتهى موعدها</span>' : ''}${+t.mine ? '<span class="dn">✓ سلّمت</span>' : ''}${o.submit ? `<span class="go">${t.expired ? 'سلّم متأخراً ←' : 'سلّم المهمة ←'}</span>` : ''}`;
  // مهام الأسابيع السابقة: تنبيه بسيط واحد (عددها وأسابيعها) يفتح قائمتها في النافذة — بدل سردها كاملة في الصفحة
  function fillPrev() {
    ensureCss();
    document.querySelectorAll('.pfw-prev').forEach(h => {
      const st = h.dataset.start || '', wk = h.dataset.wk || '';
      const L = tasks().filter(t => t.week !== wk && (!st || !t.week_start || String(t.week_start) < st));
      if (!L.length) { h.innerHTML = ''; return; }
      const W = []; L.slice().sort((a, b) => String(b.week_start || '').localeCompare(String(a.week_start || ''))).forEach(t => { if (t.week && !W.includes(t.week)) W.push(t.week); });
      const left = S.data.student ? L.filter(t => !+t.mine).length : -1;
      h.innerHTML = `<div class="pfn" role="note"><span class="pfn-i" aria-hidden="true">⏳</span><span class="pfn-t"><b>${L.length === 1 ? 'مهمة أدائية واحدة' : AR(L.length) + ' مهام أدائية'} من أسابيع سابقة</b><small>${W.length === 1 ? 'الأسبوع' : 'الأسابيع'}: ${W.map(esc).join('، ')}${left > 0 ? ` · لم تُسلَّم ${AR(left)}` : left === 0 ? ' · سُلّمت كلها ✓' : ''} · يمكن تسليمها متأخراً</small></span><button type="button" class="pfn-b" data-pfpast>عرض</button></div>`;
      bindClicks(h);
    });
    document.querySelectorAll('.pfw-i[data-cur]').forEach(el => { const t = tOf(el.dataset.cur); if (!t) return; el.classList.toggle('old', !!t.expired); const m = el.querySelector('.pfw-m'); if (m && !m.dataset.done) { m.dataset.done = 1; const go = m.querySelector('.go'); const add = `${t.deadline ? `<span>آخر موعد: ${dm(t.deadline)}</span>` : ''}${t.expired ? '<span class="ex">انتهى موعدها</span>' : ''}${+t.mine ? '<span class="dn">✓ سلّمت</span>' : ''}`; if (go) go.insertAdjacentHTML('beforebegin', add); else m.insertAdjacentHTML('beforeend', add); } });
  }
  function weekCard(E, o) {
    o = o || {}; const G = perfGroups(E);
    // واجبات الأسبوع المعروض: تظهر أيضاً في نافذة زر «المهام والواجبات»
    S.hw = (E || []).filter(e => !blank(e.homework)).slice().sort((a, b) => a.day - b.day || a.period - b.period); S.hwWeek = o.week || ''; S.days = o.days || [];
    if (S.btn && S.data) drawBtn();
    ensureCss();
    const prev = `<div class="pfw-prev" data-wk="${esc(o.week || '')}" data-start="${esc(String(o.start || '').slice(0, 10))}"></div>`;
    if (S.data) setTimeout(fillPrev, 0);
    if (!G.length) return prev;
    const D = o.days || [];
    return `<section class="pfw" aria-label="المهام الأدائية لهذا الأسبوع"><div class="pfw-h"><span class="st" aria-hidden="true">★</span><span>المهام الأدائية لهذا الأسبوع</span><span class="n">${AR(G.length)}</span></div>
      <p class="pfw-s">مهمة واحدة لكل مادة مهما تكررت حصصها · اضغط المهمة لعرض تفاصيلها${o.submit ? ' وتسليمها' : ''}.</p>
      ${G.map(g => { const P = parse(clean(g.text)); return `<div class="pfw-i" ${g.id ? `data-pf="${esc(g.id)}" data-cur="${esc(g.id)}"` : ''}><span class="pfw-sj">${esc(g.subject)}</span><span class="pfw-t">${esc(P.title || clean(g.text))}</span>
        <div class="pfw-m">${g.due && !blank(g.due) ? `<span>التسليم: ${esc(g.due)}</span>` : ''}${g.days.length && D.length ? `<span>${g.days.map(d => esc(D[d] || '')).filter(Boolean).join(' · ')}</span>` : ''}${g.id ? '<span class="go">التفاصيل ←</span>' : ''}</div></div>`; }).join('')}</section>${prev}`;
  }
  W.DinaPerf = { mount, unmount, open: openSheet, bindClicks, perfGroups, perfFirst, weekCard, fillPrev, clean, parse };
})();
