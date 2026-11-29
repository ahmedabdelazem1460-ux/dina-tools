/* منصة دينا — عرض «بنود أولياء الأمور» (مراجعات، أسئلة، ملفات، روابط، فيديو، اختبارات…)
   مشترك بين: parents.html (خطط أبنائي)، family.html (بوابة ولي الأمر)، ومعاينة المنصة.
   window.DinaItems = { DEF, cfgOf(cfg), html(data, o), bind(root, data, o), printItem(it, cfg, withAns) } */
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const AR = s => String(s ?? '').replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const safe = u => { u = String(u || '').trim(); return /^https?:\/\//i.test(u) || /^(student|parents|play|poll|scale)\.html/.test(u) || /^data:(image\/(png|jpe?g|gif|webp)|application\/pdf);/i.test(u) ? u : ''; };
  const LET = ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح'];
  const QT = { mcq: 'اختيار من متعدد', multi: 'اختيار متعدد', tf: 'صواب وخطأ', short: 'إجابة قصيرة', essay: 'مقالي', blank: 'أكمل الفراغ', match: 'توصيل', order: 'ترتيب' };
  // الفئات الافتراضية — يعدّلها المالك من الإعدادات (الاسم، الرمز، اللون، الترتيب، الإظهار)
  const DEF = {
    title: 'مراجعات وأسئلة ومرفقات', place: 'after', layout: 'tabs', openN: 2, ans: 'btn', print: true, download: true, pdf: true, dates: true, subject: true, count: true,
    cats: [
      { k: 'review', n: 'مراجعات', ic: '📚', c: '#005499', on: true },
      { k: 'questions', n: 'أسئلة وتدريبات', ic: '❓', c: '#6B4FA3', on: true },
      { k: 'tasks', n: 'واجبات ومهام', ic: '📝', c: '#8A5A12', on: true },
      { k: 'files', n: 'ملفات ومرفقات', ic: '📎', c: '#082B5A', on: true },
      { k: 'media', n: 'فيديو وصور', ic: '🎬', c: '#B4472F', on: true },
      { k: 'tips', n: 'إرشادات لولي الأمر', ic: '💡', c: '#23704A', on: true },
      { k: 'events', n: 'فعاليات ومناسبات', ic: '📅', c: '#3AB1DB', on: true },
    ],
  };
  const ENCCAT = { k: 'enc', n: 'موسوعة دينا', ic: '🎓', c: '#082B5A', on: true };
  const XSCAT = { k: 'xs', n: 'جداول الاختبارات', ic: '🗓️', c: '#005499', on: true };
  const cfgOf = c => { c = c || {}; const o = { ...DEF, ...c }; o.cats = Array.isArray(c.cats) && c.cats.length ? c.cats : DEF.cats; if (!o.cats.some(x => x.k === 'enc')) o.cats = [ENCCAT, ...o.cats]; if (!o.cats.some(x => x.k === 'xs')) o.cats = [XSCAT, ...o.cats]; return o; };
  const catOf = (cfg, k) => cfg.cats.find(x => x.k === k) || { k, n: 'أخرى', ic: '📌', c: '#4D6A8F', on: true };
  const ext = n => (String(n || '').split('?')[0].split('.').pop() || '').toLowerCase();
  const FI = { pdf: '📕', doc: '📘', docx: '📘', xls: '📗', xlsx: '📗', ppt: '📙', pptx: '📙', zip: '🗜️', mp3: '🎧', m4a: '🎧', mp4: '🎬' };
  const size = b => !b ? '' : b > 1048576 ? AR((b / 1048576).toFixed(1)) + ' م.ب' : AR(Math.max(1, Math.round(b / 1024))) + ' ك.ب';
  const ytId = u => { const m = String(u || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : ''; };
  const fmtD = d => { try { const x = new Date(d + 'T12:00:00'); return AR(`${x.getDate()}/${x.getMonth() + 1}/${x.getFullYear()}`); } catch (_) { return ''; } };

  const CSS = `
.pi-wrap{margin:14px 0}
.pi-hd{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 2px 10px}
.pi-hd h3{margin:0;font-size:18px;color:#082B5A;flex:1}
.pi-chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
.pi-chips button{border:1.5px solid #D5E1F0;background:#fff;border-radius:999px;padding:6px 12px;min-height:40px;font:inherit;font-weight:700;font-size:13.5px;color:#4D6A8F;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.pi-chips button[aria-pressed="true"]{background:var(--pc,#082B5A);border-color:var(--pc,#082B5A);color:#fff}
.pi-chips button:focus-visible,.pi-it summary:focus-visible,.pi-btn:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}
.pi-cat{margin:14px 0 8px;display:flex;align-items:center;gap:8px;font-weight:800;color:var(--pc,#082B5A)}
.pi-cat::after{content:"";flex:1;height:2px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--pc,#082B5A))}
.pi-it{background:#fff;border:1px solid #D5E1F0;border-radius:16px;margin-bottom:10px;box-shadow:0 10px 24px -20px rgba(8,43,90,.55);overflow:hidden;border-inline-start:5px solid var(--pc,#082B5A)}
.pi-it>summary{list-style:none;cursor:pointer;padding:12px 14px;display:flex;gap:10px;align-items:flex-start}
.pi-it>summary::-webkit-details-marker{display:none}
.pi-ic{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;font-size:20px;flex:none;background:color-mix(in srgb,var(--pc,#082B5A) 12%,#fff)}
.pi-tt{flex:1;min-width:0}.pi-tt b{display:block;font-size:15.5px;color:#082B5A;line-height:1.5}
.pi-meta{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}
.pi-meta span{font-size:12px;font-weight:700;border-radius:999px;padding:1px 9px;background:#EEF3FA;color:#4D6A8F}
.pi-meta .pi-pin{background:#FFF4DC;color:#8A5A12}
.pi-ch{flex:none;transition:transform .2s;color:#4D6A8F;margin-top:8px}.pi-it[open] .pi-ch{transform:rotate(180deg)}
.pi-bd{padding:0 14px 14px}
.pi-body{white-space:pre-line;line-height:1.8;color:#0b1f3a;margin:0 0 10px}
.pi-att{display:grid;gap:8px}
.pi-a{display:flex;align-items:center;gap:10px;border:1px solid #E1E9F4;border-radius:12px;padding:8px 10px;background:#F8FBFE;flex-wrap:wrap}
.pi-a .pi-n{flex:1;min-width:150px;font-weight:700;color:#082B5A;word-break:break-word}.pi-a .pi-n small{display:block;font-weight:500;color:#5F7896}
.pi-a .pi-fi{font-size:22px}
.pi-btn{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:6px 12px;border-radius:10px;border:1.5px solid #D5E1F0;background:#fff;color:#082B5A;font:inherit;font-weight:700;font-size:13.5px;cursor:pointer;text-decoration:none}
.pi-btn.pri{background:#082B5A;border-color:#082B5A;color:#fff}.pi-btn.ok{background:#2E8B57;border-color:#2E8B57;color:#fff}
.pi-imgs{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}
.pi-imgs img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:10px;border:1px solid #E1E9F4;cursor:zoom-in;background:#EEF3FA}
.pi-xs{margin:0 0 14px;border-radius:20px;overflow:hidden;border:1px solid #BFD6EC;box-shadow:0 14px 30px -20px rgba(8,43,90,.7);background:#fff}
.pi-xs>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:12px;padding:14px 16px;color:#fff;background:linear-gradient(120deg,#082B5A,#005499 70%,#3AB1DB)}
.pi-xs>summary::-webkit-details-marker{display:none}.pi-xs>summary:focus-visible{outline:3px solid #BADF93;outline-offset:-3px}
.pi-xs .ic{font-size:30px}.pi-xs .tt{flex:1;display:flex;flex-direction:column;gap:2px;min-width:0}.pi-xs .tt b{font-size:17px}.pi-xs .tt span{font-size:13px;opacity:.9}.pi-xs .ch{transition:transform .2s}.pi-xs[open] .ch{transform:rotate(180deg)}
.xs-bd{padding:12px 14px 14px}.xs-nx{background:#E9F7EE;color:#1F6B44;border:1px solid #BADF93;border-radius:12px;padding:9px 12px;font-weight:800;margin-bottom:10px}
.xs-pg{height:8px;background:#E3ECF6;border-radius:99px;overflow:hidden;margin-bottom:12px}.xs-pg i{display:block;height:100%;background:linear-gradient(90deg,#2E8B57,#BADF93);border-radius:99px}
.xs-l{display:grid;gap:10px}.xs-r{display:grid;grid-template-columns:92px 1fr;border-radius:16px;overflow:hidden;border:1px solid #D5E3F2;background:#F6FAFE}
.xs-r .dt{background:linear-gradient(180deg,#082B5A,#005499);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:10px 4px;text-align:center;gap:1px}
.xs-r .dt .dy{font-weight:800;font-size:14px}.xs-r .dt b{font-size:28px;line-height:1.1}.xs-r .dt .mo{font-size:12px;opacity:.95}.xs-r .dt small{font-size:10.5px;opacity:.8;margin-top:3px}
.xs-r .bd{padding:10px 14px;min-width:0}.xs-r .sj{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-weight:800;font-size:16px;color:#082B5A}
.xs-r .xtg{margin-inline-start:auto;font-size:12px;font-weight:800;background:#3AB1DB;color:#04263F;border-radius:999px;padding:3px 10px}
.xs-r ul{margin:6px 0 0;padding:0;list-style:none;display:grid;gap:4px}.xs-r li{overflow-wrap:anywhere;white-space:normal;font-size:14px;color:#23405F;line-height:1.7}.xs-r li b{color:#005499}.xs-ab{margin:6px 0 0;color:#5F7896;font-size:13.5px}
.xs-r.past{opacity:.62}.xs-r.past .dt{background:#6E86A3}.xs-r.past .tg{background:#D5E3F2;color:#355777}
.xs-r.today{border:2px solid #2E8B57;box-shadow:0 0 0 4px rgba(46,139,87,.15)}.xs-r.today .dt{background:linear-gradient(180deg,#1F6B44,#2E8B57)}.xs-r.today .tg{background:#2E8B57;color:#fff}
.xs-r.next{border:2px solid #3AB1DB}.xs-r.gen{background:linear-gradient(120deg,#EEF8E4,#F6FAFE)}.xs-r.gen .dt{background:linear-gradient(180deg,#2E8B57,#4FA877)}
.xs-nt{margin-top:14px;padding:10px 14px;background:#F2F8EC;border-radius:14px}.xs-nt b{display:inline-block;background:#BADF93;color:#17421F;border-radius:8px;padding:2px 12px}.xs-nt ul{margin:8px 0 0;padding-inline-start:20px;color:#2B4A66;font-size:13.5px;line-height:1.9}
@media (max-width:420px){.xs-r{grid-template-columns:76px 1fr}.xs-r .dt b{font-size:24px}}
@media (prefers-reduced-motion:reduce){.pi-xs .ch{transition:none}}
.pi-enc{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-bottom:10px}
.pi-ec{border-radius:18px;background:linear-gradient(165deg,#EAF5FC,#fff 60%);border:1px solid #CFE3F3;box-shadow:0 10px 22px -16px rgba(8,43,90,.6);overflow:hidden;display:flex;flex-direction:column}
.pi-ec .e{font-size:34px;padding:12px 12px 0}.pi-ec b{display:block;padding:2px 12px 8px;color:#082B5A;font-size:15px;line-height:1.5}
.pi-ec a{display:flex;align-items:center;justify-content:center;min-height:42px;margin-top:auto;background:#082B5A;color:#fff;font-weight:800;font-size:13px;text-decoration:none;padding:6px 8px;text-align:center}
.pi-ec a+a{background:#005499;margin-top:0}.pi-ec a:focus-visible{outline:3px solid #3AB1DB;outline-offset:-3px}
.pi-vid{position:relative;border-radius:12px;overflow:hidden;background:#0b1f3a;aspect-ratio:16/9}
.pi-vid iframe,.pi-vid video{position:absolute;inset:0;width:100%;height:100%;border:0}
.pi-vid button{position:absolute;inset:0;border:0;background:#0b1f3a center/cover;color:#fff;font:inherit;font-weight:800;font-size:16px;cursor:pointer;display:grid;place-items:center}
.pi-vid button span{background:rgba(8,43,90,.85);border-radius:999px;padding:10px 18px}
.pi-txt{background:#F5F9FD;border-radius:12px;padding:10px 12px;white-space:pre-line;line-height:1.8}
.pi-qs{border:1px solid #E1E9F4;border-radius:14px;padding:10px;background:#FBFDFF}
.pi-qs-h{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px}.pi-qs-h b{flex:1;color:#082B5A}
.pi-q{border-top:1px dashed #D5E1F0;padding:10px 2px}
.pi-q:first-of-type{border-top:0}
.pi-q .pi-qb{font-weight:700;line-height:1.8;color:#0b1f3a}.pi-q .pi-qn{display:inline-grid;place-items:center;min-width:26px;height:26px;border-radius:8px;background:#082B5A;color:#fff;font-size:13px;margin-inline-end:6px}
.pi-q .pi-qt{font-size:11.5px;color:#6B4FA3;font-weight:700}
.pi-q img{max-width:100%;max-height:260px;border-radius:10px;margin:6px 0;display:block}
.pi-opts{display:grid;gap:6px;margin:6px 0}
.pi-opt{display:flex;gap:8px;align-items:flex-start;border:1.5px solid #E1E9F4;border-radius:10px;padding:7px 10px;background:#fff;cursor:pointer;font:inherit;text-align:start;min-height:40px;color:#0b1f3a}
.pi-opt .pi-l{font-weight:800;color:#005499}
.pi-opt.ok{border-color:#2E8B57;background:#E5F4EA}.pi-opt.no{border-color:#C0392B;background:#FCEDEA}
.pi-ans{display:none;margin-top:6px;background:#E5F4EA;color:#1F5E3B;border-radius:10px;padding:7px 10px;font-weight:700;line-height:1.7}
.pi-ans.on{display:block}.pi-ans .pi-ex{font-weight:500;color:#23704A;display:block;margin-top:2px}
.pi-acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;padding-top:10px;border-top:1px solid #EEF3FA}
.pi-empty{padding:16px;text-align:center;color:#5F7896}
.pi-lb{position:fixed;inset:0;background:rgba(5,20,45,.88);z-index:9999;display:grid;place-items:center;padding:16px}
.pi-lb img{max-width:100%;max-height:88vh;border-radius:12px}
.pi-lb button{position:absolute;top:14px;inset-inline-end:14px;width:44px;height:44px;border-radius:50%;border:0;background:#fff;font-size:22px;cursor:pointer}
@media (prefers-reduced-motion:reduce){.pi-ch{transition:none}}
@media print{.pi-acts,.pi-chips,.pi-btn{display:none!important}.pi-it{break-inside:avoid;box-shadow:none}.pi-ans{display:block}}`;
  function injectCss() { if (document.getElementById('pi-css')) return; const s = document.createElement('style'); s.id = 'pi-css'; s.textContent = CSS; document.head.appendChild(s); }

  // ---- الأسئلة
  function keyOf(q) { const o = q.options || [];
    if (q.qtype === 'mcq' || q.qtype === 'multi') return o.map((x, i) => x.ok ? `${LET[i]}) ${x.t}` : '').filter(Boolean).join(' ، ') || '—';
    if (q.qtype === 'tf') return q.answer || '—';
    if (q.qtype === 'blank') return o.map(x => String(x.t || '').split('|')[0]).join(' ، ') || String(q.answer || '').split('|')[0] || '—';
    if (q.qtype === 'match') return o.map(x => `${x.t} ← ${x.m}`).join(' ، ');
    if (q.qtype === 'order') return o.map((x, i) => `${AR(i + 1)}. ${x.t}`).join(' ، ');
    return String(q.answer || '').split('|')[0] || (q.qtype === 'essay' ? 'إجابة مفتوحة' : '—'); }
  function qHtml(q, n, mode, forPrint) {
    const o = q.options || [], show = mode === 'always';
    let opts = '';
    if (q.qtype === 'mcq' || q.qtype === 'multi') opts = `<div class="pi-opts">${o.map((x, i) => forPrint ? `<div class="pi-opt"><span class="pi-l">${LET[i]})</span><span>${esc(x.t)}</span></div>` : `<button type="button" class="pi-opt" data-qo="${x.ok ? 1 : 0}"><span class="pi-l">${LET[i]})</span><span>${esc(x.t)}</span></button>`).join('')}</div>`;
    else if (q.qtype === 'tf') opts = `<div class="pi-opts" style="grid-template-columns:1fr 1fr">${['صواب', 'خطأ'].map(t => forPrint ? `<div class="pi-opt">${t}</div>` : `<button type="button" class="pi-opt" data-qo="${String(q.answer || '').trim().startsWith(t[0]) ? 1 : 0}">${t}</button>`).join('')}</div>`;
    else if (q.qtype === 'match') { const R = o.map((x, i) => ({ m: x.m, i })); if (R.length > 1) R.push(R.shift());
      opts = `<div class="pi-opts" style="grid-template-columns:1fr 1fr">${o.map((x, i) => `<div class="pi-opt"><span class="pi-l">${AR(i + 1)}</span><span>${esc(x.t)}</span></div><div class="pi-opt"><span class="pi-l">${LET[i]})</span><span>${esc((R[i] || {}).m)}</span></div>`).join('')}</div>`; }
    else if (q.qtype === 'order') { const R = o.slice(); if (R.length > 1) R.push(R.shift()); opts = `<div class="pi-opts">${R.map((x, i) => `<div class="pi-opt"><span class="pi-l">${LET[i]})</span><span>${esc(x.t)}</span></div>`).join('')}</div>`; }
    const body = q.qtype === 'blank' ? esc(q.body).replace(/_{3,}|\.{4,}|…{2,}|\[\s*\]/g, '<span style="display:inline-block;min-width:70px;border-bottom:2px solid #84B7E3">&nbsp;</span>') : esc(q.body);
    const ans = mode === 'never' ? '' : `<div class="pi-ans ${show || forPrint === 'ans' ? 'on' : ''}">الإجابة: ${esc(keyOf(q))}${q.explanation ? `<span class="pi-ex">${esc(q.explanation)}</span>` : ''}</div>`;
    const btn = !forPrint && mode === 'btn' ? `<button type="button" class="pi-btn" data-qa style="margin-top:6px">إظهار الإجابة</button>` : '';
    return `<div class="pi-q"><div class="pi-qb"><span class="pi-qn">${AR(n)}</span>${body} <span class="pi-qt">(${QT[q.qtype] || ''})</span></div>${q.image_url && safe(q.image_url) ? `<img src="${esc(q.image_url)}" alt="صورة السؤال ${AR(n)}" loading="lazy">` : ''}${opts}${btn}${forPrint === true ? '' : ans}</div>`;
  }
  function qsHtml(a, mode, forPrint) {
    const qs = a.qs || [];
    return `<div class="pi-qs">${forPrint ? '' : `<div class="pi-qs-h"><b>❓ ${esc(a.name || 'أسئلة')} <span style="font-weight:500;color:#5F7896">(${AR(qs.length)} سؤال)</span></b>${mode === 'btn' ? '<button type="button" class="pi-btn" data-qall>إظهار كل الإجابات</button>' : ''}</div>`}${qs.map((q, i) => qHtml(q, i + 1, mode, forPrint)).join('')}</div>`;
  }

  // ---- المرفق
  function attHtml(a, cfg, it, i) {
    const dl = cfg.download !== false && (it.opts || {}).download !== false;
    const mode = (it.opts || {}).ans || cfg.ans || 'btn';
    if (a.t === 'text') return `<div class="pi-txt">${esc(a.body)}</div>`;
    if (a.t === 'questions') return qsHtml(a, mode, false);
    if (a.t === 'images') return `<div class="pi-imgs">${(a.list || []).filter(x => safe(x.url)).map(x => `<img src="${esc(x.url)}" alt="${esc(x.name || it.title)}" loading="lazy" data-lb="${esc(x.url)}">`).join('')}</div>`;
    if (a.t === 'video') { const y = ytId(a.url), u = safe(a.url); if (!u) return '';
      return y ? `<div class="pi-vid"><button type="button" data-yt="${y}" style="background-image:url(https://i.ytimg.com/vi/${y}/hqdefault.jpg)"><span>▶ تشغيل: ${esc(a.name || 'الفيديو')}</span></button></div>`
        : /\.(mp4|webm|ogg)(\?|$)/i.test(u) ? `<div class="pi-vid"><video src="${esc(u)}" controls preload="none"></video></div>` : `<div class="pi-a"><span class="pi-fi">🎬</span><span class="pi-n">${esc(a.name || 'فيديو')}</span><a class="pi-btn pri" href="${esc(u)}" target="_blank" rel="noopener">مشاهدة</a></div>`; }
    if (a.t === 'quiz') return `<div class="pi-a"><span class="pi-fi">🧩</span><span class="pi-n">${esc(a.name || 'اختبار إلكتروني')}<small>${esc(a.sub || 'يحلّه الطالب من الجوال')}</small></span><a class="pi-btn ok" href="student.html?q=${encodeURIComponent(a.code || '')}" target="_blank" rel="noopener">حلّ الآن</a></div>`;
    const u = safe(a.url); if (!u) return '';
    if (a.t === 'link' || a.t === 'resource') return `<div class="pi-a"><span class="pi-fi">${a.t === 'resource' ? '📖' : '🔗'}</span><span class="pi-n">${esc(a.name || u)}${a.sub ? `<small>${esc(a.sub)}</small>` : ''}</span><a class="pi-btn pri" href="${esc(u)}" target="_blank" rel="noopener">فتح</a></div>`;
    // ملف
    const e = ext(a.name || u), isImg = /^(png|jpe?g|gif|webp)$/.test(e);
    if (isImg) return `<div class="pi-imgs"><img src="${esc(u)}" alt="${esc(a.name || '')}" loading="lazy" data-lb="${esc(u)}"></div>`;
    return `<div class="pi-a"><span class="pi-fi">${FI[e] || '📄'}</span><span class="pi-n">${esc(a.name || 'ملف')}<small>${esc([e.toUpperCase(), size(a.size)].filter(Boolean).join(' · '))}</small></span><a class="pi-btn pri" href="${esc(u)}" target="_blank" rel="noopener">عرض</a>${dl ? `<a class="pi-btn" href="${esc(u)}" download="${esc(a.name || '')}" target="_blank" rel="noopener">تنزيل</a>` : ''}</div>`;
  }
  function encCard(it) { const a = (it.att || []).filter(x => safe(x.url)); return `<div class="pi-ec" data-pi="${esc(it.id)}"><div class="e" aria-hidden="true">${esc((it.opts || {}).ic || '📚')}</div><b>${esc(it.title)}</b>${a.map(x => `<a href="${esc(safe(x.url))}" target="_blank" rel="noopener">${esc(x.name || 'فتح')}</a>`).join('')}</div>`; }
  // ===== جدول اختبارات الفترة الثانية (cat=xs): جدول زمني مميّز لكل صف =====
  const MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const SI = { 'الرياضيات': '🧮', 'لغتي': '✍️', 'العلوم': '🔬', 'اللغة الإنجليزية': '🇬🇧', 'الدراسات الاجتماعية': '🌍', 'الدراسات الإسلامية': '🕌', 'المهارات الرقمية': '💻', 'التقنية الرقمية': '💻', 'المهارات الحياتية': '💡', 'الكفايات اللغوية': '📖', 'الأحياء': '🧬', 'الكيمياء': '⚗️', 'الفيزياء': '⚛️', 'التاريخ': '🏛️', 'التفكير الناقد': '🧠', 'البحث ومصادر المعلومات': '🔎', 'علم الأرض والفضاء': '🪐', 'المهارات الإدارية': '📊' };
  const todayIso = () => { try { return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Riyadh' }); } catch (_) { return new Date().toISOString().slice(0, 10); } };
  const dayDiff = (iso, t) => Math.round((new Date(iso + 'T12:00:00') - new Date(t + 'T12:00:00')) / 864e5);
  function xsCard(it) {
    injectCss(); const X = (it.opts || {}).xs || {}, rows = (X.rows || []), t = todayIso(), gr = String(it.title || '').split('—').pop().trim();
    const done = rows.filter(r => r.g && r.g < t).length, nx = rows.find(r => r.g && r.g >= t);
    const badge = nx ? (() => { const d = dayDiff(nx.g, t); return d === 0 ? 'اختبار اليوم: ' + nx.s : d === 1 ? 'غداً: ' + nx.s : 'الاختبار القادم بعد ' + AR(d) + ' أيام: ' + nx.s; })() : (rows.length ? 'انتهت الاختبارات — بالتوفيق' : '');
    const li = r => r.ab ? `<p class="xs-ab">مقرر القدرات العامة (كمي – لفظي) — لا مقرر دراسي محدد</p>` : `<ul>${(r.p || []).map(([h, x]) => `<li>${h ? `<b>${esc(h)}</b> ` : ''}<span>${esc(x)}</span></li>`).join('')}</ul>`;
    const rw = rows.map(r => { const d = r.g ? dayDiff(r.g, t) : 9, st = d < 0 ? 'past' : d === 0 ? 'today' : (nx && nx.g === r.g ? 'next' : ''), x = r.g ? new Date(r.g + 'T12:00:00') : null;
      const tag = d < 0 ? '<span class="xtg">✓ انتهى</span>' : d === 0 ? '<span class="xtg">اليوم</span>' : d === 1 ? '<span class="xtg">غداً</span>' : st === 'next' ? `<span class="xtg">بعد ${AR(d)} أيام</span>` : '';
      return `<div class="xs-r ${st} ${r.ab ? 'gen' : ''}"><div class="dt"><span class="dy">${esc(r.d || '')}</span><b>${x ? AR(x.getDate()) : ''}</b><span class="mo">${x ? MON[x.getMonth()] : ''}</span><small>${esc(AR(r.h || ''))}هـ</small></div>
        <div class="bd"><div class="sj"><span aria-hidden="true">${r.ab ? '🎯' : (SI[r.s] || '📘')}</span>${esc(r.s)}${tag}</div>${li(r)}</div></div>`; }).join('');
    return `<details class="pi-xs" data-pi="${esc(it.id)}" open><summary><span class="ic" aria-hidden="true">🗓️</span><span class="tt"><b>جدول اختبارات الفترة الثانية</b><span>${esc(gr)}${X.t ? ' · ' + esc(AR(X.t)) : ''}</span></span><span class="ch" aria-hidden="true">▾</span></summary>
      <div class="xs-bd">${badge ? `<div class="xs-nx" role="status">${esc(badge)}</div>` : ''}${rows.length ? `<div class="xs-pg" role="img" aria-label="أُنجز ${AR(done)} من ${AR(rows.length)}"><i style="width:${Math.round(done / rows.length * 100)}%"></i></div>` : ''}
        <div class="xs-l">${rw}</div>${(X.n || []).length ? `<div class="xs-nt"><b>ملاحظات هامة</b><ul>${X.n.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>` : ''}
        <div class="pi-acts"><button type="button" class="pi-btn" data-pp="0">🖨 طباعة الجدول</button></div></div></details>`;
  }
  // ===== طباعة الجدول: تصميم يعدّه المدير (opts.xs.pr) ويطبعه ولي الأمر كما هو =====
  const XTH = { dina: ['#082B5A', '#8FB9E6', '#B5E0EA', '#BADF93'], green: ['#1F6B44', '#BFE3CC', '#E6F4EB', '#BADF93'], gray: ['#2B2B2B', '#E3E3E3', '#F5F5F5', '#DDDDDD'], sky: ['#005499', '#9ED3EE', '#D3EDF8', '#BADF93'] };
  const XDEF = { hdr: ['المملكة العربية السعودية', 'وزارة التعليم', 'الإدارة العامة للتعليم بمحافظة جدة', 'مدارس دينا العالمية الأهلية'], title: '', sub: '', logo: 1, logoR: '', theme: 'dina', col: '', hij: 1, greg: 1, orient: 'p', fs: 1, zebra: 1, ntitle: 'ملاحظات هامة', signs: [['مدير المدرسة', 'إبراهيم حسن الفيفي']], foot: '', extra: '', deco: 1 };
  const xsPr = it => ({ ...XDEF, ...(((it.opts || {}).xs || {}).pr || {}) });
  const abs = u => { try { return new URL(u, location.href).href; } catch (_) { return u; } };
  function xsDoc(it, prOverride) {
    const X = (it.opts || {}).xs || {}, P = { ...xsPr(it), ...(prOverride || {}) }, gr = String(it.title || '').split('—').pop().trim();
    const th = XTH[P.theme] || XTH.dina, c1 = P.col && /^#[0-9a-f]{6}$/i.test(P.col) ? P.col : th[0], c2 = th[1], c3 = th[2], c4 = th[3], land = P.orient === 'l', fs = Math.max(.8, Math.min(1.4, +P.fs || 1));
    const title = P.title || ('جدول اختبارات الفترة الثانية (' + gr + ')'), safeU = u => /^https?:\/\//i.test(u || '') || /^[\w./-]+\.(png|jpe?g|svg|webp)$/i.test(u || '') ? abs(u) : '';
    const rowsH = (X.rows || []).map((r, i) => `<tr class="${r.ab ? 'ab' : (P.zebra ? (i % 2 ? 'z2' : 'z1') : '')}"><td class="d">${esc(r.d || '')}</td>${P.hij || P.greg ? `<td class="t">${P.hij ? '<bdi dir="ltr">' + esc(AR(r.h || '')) + '</bdi>هـ' : ''}${P.hij && P.greg ? '<br>' : ''}${P.greg ? '<bdi dir="ltr">' + esc(AR((r.g || '').split('-').map(Number).join('/'))) + '</bdi>م' : ''}</td>` : ''}${r.ab ? `<td class="m" colspan="2">${esc(r.s)}</td>` : `<td class="m">${esc(r.s)}</td><td class="c">${(r.p || []).map(([h, x]) => (h ? '<b>' + esc(h) + '</b><br>' : '') + esc(AR(x))).join('<br>')}</td>`}</tr>`).join('');
    const css = `@font-face{font-family:'GE SS Two';src:url(${abs('fonts/gess-two-medium.woff2')}) format('woff2');font-weight:400}@font-face{font-family:'GE SS Two';src:url(${abs('fonts/gess-two-bold.woff2')}) format('woff2');font-weight:700}
@page{size:A4 ${land ? 'landscape' : 'portrait'};margin:0}*{box-sizing:border-box}html,body{margin:0;background:#fff}body{font-family:'GE SS Two',Tahoma,sans-serif;color:#0B2447;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pg{position:relative;width:${land ? '297mm' : '210mm'};height:${land ? '210mm' : '297mm'};padding:${land ? '8mm 14mm 14mm' : '8mm 14mm 16mm'};overflow:hidden;font-size:${(13.5 * fs).toFixed(1)}px}
.dc{position:absolute;pointer-events:none}.dc.a{top:0;left:0;width:46%;height:46px;background:linear-gradient(90deg,${c2},${c1});border-radius:0 0 100% 0/0 0 100% 0;opacity:.9}.dc.b{top:0;right:0;width:30%;height:30px;background:${c2};border-radius:0 0 0 100%/0 0 0 100%;opacity:.7}
.dc.c{bottom:0;left:0;width:55%;height:44px;background:linear-gradient(90deg,${c1},${c2});border-radius:0 100% 0 0/0 100% 0 0}.dc.d{bottom:0;right:0;width:32%;height:28px;background:${c2};border-radius:100% 0 0 0/100% 0 0 0;opacity:.75}
.hd{position:relative;display:grid;grid-template-columns:1fr 2fr 1fr;align-items:center;gap:10px;padding-bottom:8px;border-bottom:2px solid ${c1};margin-top:${P.deco ? '10px' : '0'}}.hd img{max-height:${land ? '64px' : '78px'};max-width:100%;object-fit:contain}.hd .mid{text-align:center;font-weight:700;line-height:1.7;font-size:${(13 * fs).toFixed(1)}px}.hd .l{text-align:left}.hd .r{text-align:right}
h1{margin:12px 0 6px;text-align:center;font-size:${(19 * fs).toFixed(1)}px;color:${c1}}.sem{width:max-content;max-width:100%;margin:0 auto 10px;background:${c4};padding:4px 22px;border-radius:5px;font-weight:700;color:#17421F;text-align:center}.sub{text-align:center;margin:-2px 0 8px;color:#355777}
table{width:100%;border-collapse:collapse;margin-top:6px}th{background:${c1};color:#fff;padding:8px;border:1px solid #fff;font-size:${(15 * fs).toFixed(1)}px}td{border:1.5px solid #fff;padding:${land ? '3px 8px' : '4px 8px'};text-align:center;vertical-align:middle;line-height:1.6}tr{break-inside:avoid}
tr.z1 td{background:${c2}}tr.z2 td{background:${c3}}tr.ab td{background:${c4}}tr:not(.z1):not(.z2):not(.ab) td{background:${c3}}td.d,td.m{font-weight:700}td.m span{font-weight:400;font-size:.9em}td.c b{color:${c1}}
.nt{margin-top:14px;break-inside:avoid}.nt b{display:inline-block;background:${c4};color:#17421F;border-radius:5px;padding:2px 16px}.nt ul{margin:8px 0 0;padding-inline-start:22px;line-height:1.9;font-size:${(13 * fs).toFixed(1)}px}.ex{margin-top:10px;white-space:pre-line;line-height:1.9;font-size:${(13 * fs).toFixed(1)}px}
.sg{display:flex;gap:40px;justify-content:flex-start;margin-top:18px;padding-inline-start:8%;break-inside:avoid}.sg div{text-align:center;font-weight:700;color:${c1};line-height:2}.ft{position:absolute;bottom:${land ? '5mm' : '8mm'};left:0;right:0;text-align:center;font-size:11px;color:#355777}`;
    const hdr = `<div class="hd"><div class="r">${P.logoR && safeU(P.logoR) ? `<img src="${esc(safeU(P.logoR))}" alt="">` : ''}</div><div class="mid">${(P.hdr || []).map(x => esc(x)).join('<br>')}</div><div class="l">${P.logo ? `<img src="${abs('assets/logo.svg')}" alt="شعار المدرسة">` : ''}</div></div>`;
    const fit = `<script>(function(){function f(){var p=document.querySelector('.pg'),n=p&&p.querySelector('.in');if(!n)return;n.style.transform='';n.style.width='';var c=getComputedStyle(p),a=p.clientHeight-parseFloat(c.paddingTop)-parseFloat(c.paddingBottom),h=n.offsetHeight;if(h>a){var z=Math.max(.5,a/h*.99);n.style.transformOrigin='top right';n.style.transform='scale('+z+')';n.style.width=(100/z)+'%';}}addEventListener('load',f);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(f);})();<\/script>`;
    const html = `<div class="pg">${P.deco ? '<i class="dc a"></i><i class="dc b"></i><i class="dc c"></i><i class="dc d"></i>' : ''}<div class="in">${hdr}<h1>${esc(title)}</h1>${P.sub ? `<div class="sub">${esc(P.sub)}</div>` : ''}${X.t ? `<div class="sem">${esc(AR(X.t))}</div>` : ''}
      <table><thead><tr><th>اليوم</th>${P.hij || P.greg ? '<th>التاريخ</th>' : ''}<th>المادة</th><th>المقرر الدراسي</th></tr></thead><tbody>${rowsH}</tbody></table>
      ${(X.n || []).length ? `<div class="nt"><b>${esc(P.ntitle || 'ملاحظات هامة')}</b><ul>${X.n.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>` : ''}${P.extra ? `<div class="ex">${esc(P.extra)}</div>` : ''}
      ${(P.signs || []).length ? `<div class="sg">${P.signs.map(([a, b]) => `<div>${esc(a)}<br>${esc(b)}</div>`).join('')}</div>` : ''}</div>${P.foot ? `<div class="ft">${esc(P.foot)}</div>` : ''}</div>${fit}`;
    return { css, html, title, land };
  }
  function xsPrint(it) {
    const d = xsDoc(it), w = window.open('', '_blank'); if (!w) { alert('اسمح بالنوافذ المنبثقة للطباعة'); return; }
    w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(d.title)}</title><style>${d.css}</style></head><body>${d.html}</body></html>`); w.document.close();
    const go = () => { try { w.focus(); w.print(); } catch (_) { } }; const imgs = [...w.document.images]; let n = imgs.length; if (!n) return setTimeout(go, 400);
    const one = () => { if (--n <= 0) setTimeout(go, 300); }; imgs.forEach(i => i.complete ? one() : (i.onload = i.onerror = one)); setTimeout(go, 3500);
  }
  // يجمع بنود الموسوعة المتتالية في شبكة بطاقات ويعرض البقية بالشكل المعتاد
  function listHtml(arr, cfg, n0) { arr = arr.filter(i => i.cat === 'xs' && (i.opts || {}).xs).concat(arr.filter(i => i.cat === 'enc'), arr.filter(i => !(i.cat === 'xs' && (i.opts || {}).xs) && i.cat !== 'enc')); let n = n0 || 0, out = '', buf = []; const fl = () => { if (buf.length) { out += `<div class="pi-enc">${buf.join('')}</div>`; buf = []; } };
    arr.forEach(it => { if (it.cat === 'xs' && ((it.opts || {}).xs)) { fl(); out += xsCard(it); } else if (it.cat === 'enc') buf.push(encCard(it)); else { fl(); out += itemHtml(it, cfg, n++ < (+cfg.openN || 0)); } }); fl(); return out; }
  function itemHtml(it, cfg, open) {
    const c = catOf(cfg, it.cat), att = it.att || [];
    const meta = [it.pinned ? '<span class="pi-pin">مثبّت</span>' : '', cfg.subject && it.subject ? `<span>${esc(it.subject)}</span>` : '', it.week ? `<span>الأسبوع ${esc(it.week)}</span>` : '',
      cfg.dates && it.from ? `<span>${fmtD(it.from)}${it.to ? ' ← ' + fmtD(it.to) : ''}</span>` : '', cfg.count && att.length ? `<span>${AR(att.length)} مرفق</span>` : ''].join('');
    const hasQ = att.some(a => a.t === 'questions');
    return `<details class="pi-it" style="--pc:${esc(c.c)}" data-pi="${esc(it.id)}" ${open ? 'open' : ''}><summary><span class="pi-ic" aria-hidden="true">${esc(c.ic)}</span><span class="pi-tt"><b>${esc(it.title)}</b><span class="pi-meta">${meta}</span></span><span class="pi-ch" aria-hidden="true">▾</span></summary>
      <div class="pi-bd">${it.body ? `<p class="pi-body">${esc(it.body)}</p>` : ''}<div class="pi-att">${att.map((a, i) => attHtml(a, cfg, it, i)).join('')}</div>
      ${cfg.print !== false ? `<div class="pi-acts"><button type="button" class="pi-btn" data-pp="0">🖨 طباعة</button>${hasQ && ((it.opts || {}).ans || cfg.ans) !== 'never' ? '<button type="button" class="pi-btn" data-pp="1">🖨 طباعة بالإجابات</button>' : ''}${cfg.pdf !== false ? '<button type="button" class="pi-btn" data-pp="pdf">PDF</button>' : ''}</div>` : ''}</div></details>`;
  }
  // data = {cfg, items}  o = {cat (المختار), preview}
  function html(data, o) {
    injectCss(); o = o || {};
    const cfg = cfgOf(data && data.cfg), on = new Set(cfg.cats.filter(c => c.on !== false).map(c => c.k));
    const items = ((data && data.items) || []).filter(it => on.has(it.cat) || !cfg.cats.some(c => c.k === it.cat));
    if (!items.length) return o.preview ? `<div class="pi-wrap"><div class="pi-empty">لا توجد بنود ظاهرة لهذا الفصل الآن.</div></div>` : '';
    const used = cfg.cats.filter(c => c.on !== false && items.some(i => i.cat === c.k)); if (items.some(i => !cfg.cats.some(c => c.k === i.cat))) used.push(catOf(cfg, '__'));
    const sel = o.cat && used.some(c => c.k === o.cat) ? o.cat : 'all';
    let n = 0; const one = c => items.filter(i => c.k === '__' ? !cfg.cats.some(x => x.k === i.cat) : i.cat === c.k);
    const body = cfg.layout === 'tabs'
      ? listHtml(sel === 'all' ? items : one(used.find(c => c.k === sel)), cfg)
      : used.map(c => `<div class="pi-cat" style="--pc:${esc(c.c)}"><span aria-hidden="true">${esc(c.ic)}</span>${esc(c.n)} <span style="font-weight:500;color:#5F7896">(${AR(one(c).length)})</span></div>${listHtml(one(c), cfg)}`).join('');
    return `<section class="pi-wrap" aria-label="${esc(cfg.title)}"><div class="pi-hd"><h3>${esc(cfg.title)} <span style="font-weight:500;font-size:14px;color:#5F7896">(${AR(items.length)})</span></h3></div>
      ${cfg.layout === 'tabs' && used.length > 1 ? `<div class="pi-chips" role="group" aria-label="تصفية حسب النوع"><button type="button" data-pc="all" aria-pressed="${sel === 'all'}">الكل</button>${used.map(c => `<button type="button" data-pc="${esc(c.k)}" aria-pressed="${sel === c.k}" style="--pc:${esc(c.c)}"><span aria-hidden="true">${esc(c.ic)}</span>${esc(c.n)}</button>`).join('')}</div>` : ''}${body}</section>`;
  }
  // طباعة بند بهوية المدرسة
  function docBody(it, cfg, withAns) {
    const att = it.att || [];
    if (it.cat === 'xs' && (it.opts || {}).xs) { const X = it.opts.xs;
      return `<p style="font-weight:800;text-align:center;background:#BADF93;padding:6px;border-radius:6px">${esc(AR(X.t || ''))}</p><table class="xs-t"><thead><tr><th>اليوم</th><th>التاريخ</th><th>المادة</th><th>المقرر الدراسي</th></tr></thead><tbody>${(X.rows || []).map(r => `<tr><td>${esc(r.d || '')}</td><td>${esc(AR(r.h || ''))}هـ<br>${esc(AR((r.g || '').split('-').reverse().map(Number).join('/')))}م</td><td><b>${esc(r.s)}</b></td><td>${r.ab ? 'القدرات العامة (كمي – لفظي)' : (r.p || []).map(([h, x]) => (h ? '<b>' + esc(h) + '</b> ' : '') + esc(x)).join('<br>')}</td></tr>`).join('')}</tbody></table>
        <div style="margin-top:12px"><b style="background:#BADF93;padding:3px 10px;border-radius:6px">ملاحظات هامة</b><ul>${(X.n || []).map(n => `<li>${esc(n)}</li>`).join('')}</ul></div><p style="margin-top:18px;font-weight:800">مدير المدرسة<br>إبراهيم حسن الفيفي</p>`; }
    return `${it.body ? `<p style="white-space:pre-line;line-height:1.9">${esc(it.body)}</p>` : ''}${att.map(a => {
      if (a.t === 'questions') return `<h3 style="margin:14px 0 6px">${esc(a.name || 'الأسئلة')}</h3>` + (a.qs || []).map((q, i) => qHtml(q, i + 1, withAns ? 'always' : 'never', withAns ? 'ans' : true)).join('');
      if (a.t === 'text') return `<div class="pi-txt">${esc(a.body)}</div>`;
      if (a.t === 'images') return `<div class="pi-imgs">${(a.list || []).filter(x => safe(x.url)).map(x => `<img src="${esc(x.url)}" alt="" crossorigin="anonymous">`).join('')}</div>`;
      if (a.t === 'quiz') return `<p>🧩 ${esc(a.name || 'اختبار إلكتروني')} — رمز: <b dir="ltr">${esc(a.code || '')}</b></p>`;
      const u = safe(a.url); return u ? `<p>${a.t === 'video' ? '🎬' : a.t === 'file' ? '📄' : '🔗'} ${esc(a.name || '')} <span dir="ltr" style="font-size:11px;color:#5F7896;word-break:break-all">${esc(u)}</span></p>` : '';
    }).join('')}`;
  }
  async function printItem(it, cfg, mode) {
    if (it.cat === 'xs' && (it.opts || {}).xs) return xsPrint(it);
    cfg = cfgOf(cfg); const c = catOf(cfg, it.cat), withAns = mode === '1';
    const css = `<style>${CSS}.pi-q{break-inside:avoid}.pi-opt{border:1px solid #D5E1F0}.xs-t{width:100%;border-collapse:collapse}.xs-t th{background:#082B5A;color:#fff;padding:7px}.xs-t td{border:1px solid #9DB6D3;padding:6px 8px;text-align:center;line-height:1.7}.xs-t tr:nth-child(odd) td{background:#EAF3FB}.xs-t tr{break-inside:avoid}</style>`;
    const title = it.title + (withAns ? ' — بالإجابات' : ''), sub = [c.n, it.subject, it.week ? 'الأسبوع ' + it.week : ''].filter(Boolean).join(' · ');
    if (window.DinaLive && window.DinaLive.exportDoc) return window.DinaLive.exportDoc(mode === 'pdf' ? 'pdf' : 'print', title, sub, css + docBody(it, cfg, withAns), title);
    const w = window.open('', '_blank'); if (!w) return;
    w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(title)}</title>${css}<style>body{font-family:'GE SS Two',Tahoma,sans-serif;padding:24px;color:#082B5A}h1{margin:0 0 4px}</style></head><body><h1>${esc(title)}</h1><div style="color:#5F7896;margin-bottom:12px">${esc(sub)}</div>${docBody(it, cfg, withAns)}<script>onload=()=>setTimeout(()=>print(),300)<\/script></body></html>`); w.document.close();
  }
  // ربط التفاعل. o = {onCat(k), onSeen(id)}
  function bind(root, data, o) {
    o = o || {}; const cfg = cfgOf(data && data.cfg), items = (data && data.items) || [];
    root.querySelectorAll('[data-pc]').forEach(b => b.onclick = () => o.onCat && o.onCat(b.dataset.pc));
    root.querySelectorAll('details.pi-it').forEach(d => d.addEventListener('toggle', () => { if (d.open && !d._seen) { d._seen = 1; o.onSeen && o.onSeen(d.dataset.pi); } }));
    root.querySelectorAll('[data-qo]').forEach(b => b.onclick = () => { const q = b.closest('.pi-q'); b.classList.add(b.dataset.qo === '1' ? 'ok' : 'no'); if (b.dataset.qo === '1') q.querySelectorAll('.pi-opt').forEach(x => x.disabled = true); });
    root.querySelectorAll('[data-qa]').forEach(b => b.onclick = () => { const a = b.closest('.pi-q').querySelector('.pi-ans'); if (!a) return; a.classList.toggle('on'); b.textContent = a.classList.contains('on') ? 'إخفاء الإجابة' : 'إظهار الإجابة'; });
    root.querySelectorAll('[data-qall]').forEach(b => b.onclick = () => { const box = b.closest('.pi-qs'), on = !b._on; b._on = on; box.querySelectorAll('.pi-ans').forEach(a => a.classList.toggle('on', on)); box.querySelectorAll('[data-qa]').forEach(x => x.textContent = on ? 'إخفاء الإجابة' : 'إظهار الإجابة'); b.textContent = on ? 'إخفاء كل الإجابات' : 'إظهار كل الإجابات'; });
    root.querySelectorAll('[data-yt]').forEach(b => b.onclick = () => { const f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`; f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.title = 'فيديو'; b.replaceWith(f); });
    root.querySelectorAll('[data-lb]').forEach(im => im.onclick = () => { const d = document.createElement('div'); d.className = 'pi-lb'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'عرض الصورة'); d.innerHTML = `<img src="${esc(im.dataset.lb)}" alt=""><button type="button" aria-label="إغلاق">×</button>`; const x = () => { d.remove(); removeEventListener('keydown', k); im.focus(); }, k = e => { if (e.key === 'Escape') x(); }; d.onclick = e => { if (e.target === d || e.target.tagName === 'BUTTON') x(); }; addEventListener('keydown', k); document.body.appendChild(d); d.querySelector('button').focus(); });
    root.querySelectorAll('[data-pp]').forEach(b => b.onclick = async () => { const it = items.find(x => x.id === b.closest('[data-pi]').dataset.pi); if (!it) return; b.disabled = true; try { await printItem(it, cfg, b.dataset.pp); } catch (e) { } finally { b.disabled = false; } });
  }
  window.DinaItems = { DEF, cfgOf, catOf, html, bind, printItem, keyOf, injectCss, xsCard, xsDoc, xsPr, XDEF, XTH };
})();
