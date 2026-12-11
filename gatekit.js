/* منصة دينا — لوحة البوابة (النداء والاستئذان) — مكوّن مشترك بين المنصة V.pcall وصفحة الحارس gate.html (sql/134).
   لا يعتمد على APP: يأخذ ناقلاً call(op,args) يستدعي gate_api. البحث بقوائم منبثقة، مسح QR، مؤقت الانتظار،
   إعادة النداء، التسليم، الاستئذان، المفوضون بالصور، الإحصاءات التفاعلية، والعمل دون اتصال. */
(function () {
  const W = window;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s ?? '').replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s+/g, ' ').trim().toLowerCase();
  const uid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const LS = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { } } };
  const ST = {
    requested: ['بانتظار الموافقة', '⏳', 'wait'], approved: ['معتمد — بانتظار النداء', '✅', 'ok'], coming: ['ولي الأمر في الطريق', '🚗', 'ok'],
    called: ['تم النداء — بانتظار الخروج', '📣', 'call'], released: ['خرج من الفصل — في الطريق', '🚶', 'go'], handed: ['سُلّم — بانتظار تأكيد ولي الأمر', '✍️', 'done'],
    done: ['تم التسليم', '🤝', 'done'], rejected: ['مرفوض', '✖', 'no'], cancelled: ['ملغى', '↺', 'off'], recall: ['استعجال', '⚡', 'call'], seen: ['ظهر على شاشة الفصل', '👁', 'go'], late: ['تأخر', '⏱', 'no']
  };
  const OPEN = ['requested', 'approved', 'coming', 'called', 'released'];
  const ERR = { NOPERM: 'ليست لديك صلاحية لهذا الإجراء', OFF: 'النداء غير مفعّل بعد', CLOSED: 'الطلب منتهٍ', STATE: 'تغيّرت حالة الطلب — حُدّثت القائمة', NOTE: 'اكتب سبب الرفض', NEEDREL: 'لم يُؤكَّد خروج الطالب من الفصل بعد', NOURGE: 'الاستعجال غير مفعّل', WAIT: 'أُرسل استعجال قبل قليل — انتظر', NOTFOUND: 'لم يُعثر على الطلب', PIN: 'الرمز غير صحيح', LOCKED: 'أُوقفت المحاولة مؤقتاً — انتظر ١٠ دقائق', BAD_TOKEN: 'الرابط غير صالح — اطلب رابطاً جديداً', AUTH: 'سجّل الدخول أولاً', NAME: 'اكتب الاسم', PHOTO: 'الصورة كبيرة أو غير مدعومة', PINFORM: 'الرمز من ٤ إلى ٨ أرقام' };
  const isNet = e => !navigator.onLine || (e && (e.net || /fetch|network|load failed|timeout|connection/i.test(e.message || '')));

  const CSS = `
.gk,.gk-ov{--n:#082B5A;--b:#005499;--s:#3AB1DB;--g:#2E8B57;--l:#BADF93;--r:#b3261e;color:var(--n);font-family:'GE SS Two',Tahoma,sans-serif}
.gk *,.gk-ov *{box-sizing:border-box}.gk button,.gk input,.gk select,.gk textarea,.gk-ov button,.gk-ov input,.gk-ov select,.gk-ov textarea{font:inherit}
.gk button:focus-visible,.gk-ov button:focus-visible,.gk input:focus-visible,.gk-ov input:focus-visible,.gk select:focus-visible{outline:3px solid var(--s,#3AB1DB);outline-offset:2px}
.gk-top{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}
.gk-find{flex:1 1 260px;display:flex;align-items:center;gap:10px;border:2px solid var(--b);background:#fff;color:var(--b);border-radius:18px;padding:0 16px;min-height:58px;cursor:pointer;font-weight:900;font-size:17px;text-align:start;box-shadow:0 12px 24px -18px rgba(8,43,90,.8)}
.gk-btn{border:0;border-radius:16px;min-height:48px;padding:0 18px;font-weight:900;cursor:pointer;background:linear-gradient(180deg,#0a66b5,var(--b));color:#fff;box-shadow:0 5px 0 -1px #003c6e}
.gk-btn:active{transform:translateY(2px)}.gk-btn[disabled]{opacity:.55;cursor:default}
.gk-btn.g{background:linear-gradient(180deg,#34a26a,var(--g,#2E8B57));box-shadow:0 5px 0 -1px #1b5a37}
.gk-btn.r{background:linear-gradient(180deg,#d0453b,#b3261e);box-shadow:0 5px 0 -1px #7a1812}
.gk-btn.w{background:#fff;color:var(--b,#005499);border:1.5px solid #C9D7EC;box-shadow:0 5px 0 -1px #C9D7EC}
.gk-btn.sm{min-height:44px;padding:0 12px;font-size:13.5px;border-radius:13px}
.gk-sel{min-height:48px;border-radius:14px;border:1.5px solid #C9D7EC;background:#fff;color:var(--n,#082B5A);padding:0 12px;font-weight:800;max-width:100%}
.gk-net{border-radius:99px;padding:6px 14px;font-weight:900;font-size:13px;background:#e3f5ea;color:#12663a}.gk-net.off{background:#fde8e6;color:#9b1c15}.gk-net.q{background:#fff1d6;color:#7a4b00}
.gk-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}
.gk-tabs button{border:1.5px solid #C9D7EC;background:#fff;color:var(--b);border-radius:99px;min-height:44px;padding:0 18px;font-weight:900;cursor:pointer}
.gk-tabs button[aria-selected="true"]{background:var(--n);border-color:var(--n);color:#fff}
.gk-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:10px;margin-bottom:12px}
.gk-k{border:1.5px solid #DCE7F3;background:linear-gradient(180deg,#fff,#f2f7fd);border-radius:18px;padding:10px 12px;text-align:center;cursor:pointer;min-height:84px;color:#41506b;box-shadow:0 14px 24px -22px rgba(8,43,90,.9)}
.gk-k b{display:block;font-size:30px;line-height:1.15;color:var(--n);font-variant-numeric:tabular-nums}
.gk-k.wait b{color:#8a5200}.gk-k.call b{color:#005499}.gk-k.late b{color:var(--r)}.gk-k.done b{color:var(--g)}
.gk-k.late.hot{background:linear-gradient(180deg,#fff,#fde8e6);border-color:#f0b4ae}
.gk-k[aria-pressed="true"]{border-color:var(--n);box-shadow:0 0 0 3px rgba(8,43,90,.18)}
.gk-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr));gap:12px}
.gk-c{position:relative;border:1px solid #DCE7F3;border-inline-start:8px solid var(--c,#3AB1DB);border-radius:18px;background:#fff;padding:12px 14px;box-shadow:0 16px 28px -22px rgba(8,43,90,.8)}
.gk-c.wait{--c:#e29a12}.gk-c.call{--c:#005499}.gk-c.go{--c:#3AB1DB;background:#f2fafe}.gk-c.ok{--c:#2E8B57;background:#f1faf3}.gk-c.done{--c:#2E8B57;background:#f4f9f1}.gk-c.no{--c:#b3261e}.gk-c.off{--c:#93a2b8;opacity:.8}
.gk-c.late{--c:#b3261e;background:linear-gradient(180deg,#fff,#fdeceb);border-color:#f0b4ae}
.gk-c.flash{animation:gkf 1s ease-in-out 4}@keyframes gkf{50%{box-shadow:0 0 0 6px rgba(46,139,87,.45)}}
.gk-c .h{display:flex;gap:8px;align-items:flex-start}.gk-c .h>div{flex:1;min-width:0}
.gk-c .nm{font-size:19px;font-weight:900;line-height:1.35}.gk-c .m{font-size:13px;color:#52627d}
.gk-t{font-variant-numeric:tabular-nums;font-weight:900;font-size:20px;direction:ltr;border-radius:12px;padding:2px 10px;background:#eef4fb;white-space:nowrap}
.gk-c.late .gk-t{background:var(--r);color:#fff}
.gk-tag{display:inline-block;border-radius:99px;padding:1px 10px;font-size:12px;font-weight:900;background:#eef4fb;color:#24507f;margin-top:4px;margin-inline-end:4px}
.gk-tag.lv{background:#f3e9fb;color:#5b2a86}.gk-tag.q{background:#fff1d6;color:#7a4b00}
.gk-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.gk-acts .gk-btn.main{flex:1 1 140px}
.gk-empty{text-align:center;padding:36px 12px;color:#52627d;border:2px dashed #C9D7EC;border-radius:20px;grid-column:1/-1}
.gk-empty i{font-style:normal;font-size:42px;display:block}
.gk-ov{position:fixed;inset:0;z-index:10050;background:rgba(4,20,44,.62);display:grid;place-items:center;padding:12px;font-family:'GE SS Two',Tahoma,sans-serif;color:#082B5A;direction:rtl}
.gk-sh{background:#fff;border-radius:24px;width:min(680px,100%);max-height:min(92vh,880px);display:flex;flex-direction:column;overflow:hidden;box-shadow:0 30px 60px -20px rgba(0,0,0,.6)}
.gk-sh>header{display:flex;gap:10px;align-items:center;padding:12px 16px;background:linear-gradient(160deg,#082B5A,#0a3a73);color:#fff;border-bottom:4px solid #3AB1DB}
.gk-sh>header h3{margin:0;font-size:18px;flex:1;color:#fff}
.gk-x{border:0;background:rgba(255,255,255,.16);color:#fff;border-radius:12px;width:44px;height:44px;cursor:pointer;font-size:20px}
.gk-body{padding:14px 16px;overflow:auto;flex:1}
.gk-foot{padding:10px 16px;border-top:1px solid #E3ECF6;display:flex;gap:8px;flex-wrap:wrap;align-items:center;background:#f7fafd}
.gk-in{width:100%;min-height:52px;border:1.5px solid #C9D7EC;border-radius:14px;padding:8px 14px;background:#fff;color:#082B5A}
.gk-chips{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
.gk-chip{border:1.5px solid #C9D7EC;background:#fff;color:#005499;border-radius:99px;min-height:44px;padding:0 14px;cursor:pointer;font-weight:800}
.gk-chip[aria-pressed="true"]{background:#005499;border-color:#005499;color:#fff}
.gk-row{display:flex;gap:10px;align-items:center;width:100%;text-align:start;border:1px solid #E3ECF6;background:#fff;color:#082B5A;border-radius:14px;padding:8px 12px;margin-bottom:6px;cursor:pointer;min-height:56px}
.gk-row[aria-pressed="true"]{border-color:#2E8B57;background:#eef9f1;box-shadow:0 0 0 2px #2E8B57}
.gk-av{width:40px;height:40px;border-radius:50%;background:#e5f1fb;color:#005499;display:grid;place-items:center;font-weight:900;flex:none;overflow:hidden}.gk-av img{width:100%;height:100%;object-fit:cover}
.gk-row[aria-pressed="true"] .gk-av{background:#2E8B57;color:#fff}
.gk-row small{display:block;color:#52627d}
.gk-sib{border:1.5px solid #BADF93;background:#f4faec;border-radius:14px;padding:8px 12px;margin-bottom:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.gk-dg{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;margin:6px 0}
.gk-p{border:1.5px solid #C9D7EC;background:#fff;color:#082B5A;border-radius:16px;padding:10px 6px;text-align:center;cursor:pointer;min-height:96px}
.gk-p img{width:72px;height:72px;border-radius:50%;object-fit:cover;display:block;margin:0 auto 4px}
.gk-p .gk-av{margin:0 auto 4px;width:52px;height:52px;font-size:22px}
.gk-p[aria-pressed="true"]{border-color:#2E8B57;background:#eef9f1;box-shadow:0 0 0 3px #2E8B57}
.gk-p small{display:block;color:#52627d}
.gk-step{font-weight:900;margin:12px 0 4px;color:#082B5A}
.gk-form{border:1px solid #DCE7F3;border-radius:20px;background:linear-gradient(180deg,#fff,#f5f9fd);padding:14px 16px;max-width:760px}
.gk-who{list-style:none;margin:0;padding:6px 10px;border-radius:12px;background:#F4F8FD;font-size:13px;color:#3d4c68;line-height:1.9}.gk-who b{color:#082B5A}.gk-ls{padding:6px 10px;border-radius:12px;background:#EAF4FF;border:1px solid #CFE2F7;color:#082B5A;font-size:13.5px}.gk-tm{padding:6px 10px;border-radius:12px;background:#E5F3EA;color:#1d5c3a;font-size:13.5px;font-weight:800}.gk-tm small{display:block;font-weight:600;color:#3d4c68;font-size:12px}.gk-rank{width:100%;border-collapse:collapse;font-size:13.5px}.gk-rank th,.gk-rank td{border-bottom:1px solid #E3ECF6;padding:7px 5px;text-align:start}.gk-rank th{background:#f2f7fd}.gk-rank tr:first-child td{background:#F1FAE9;font-weight:900}
.gk-trail{list-style:none;margin:8px 0;padding:0}.gk-trail li{display:flex;gap:10px;padding:6px 0;border-bottom:1px dashed #DCE7F3}.gk-trail li b{min-width:76px;font-variant-numeric:tabular-nums}
.gk-bars{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:12px;margin-bottom:12px}
.gk-box{border:1px solid #DCE7F3;border-radius:18px;padding:12px 14px;background:#fff}
.gk-box h4{margin:0 0 8px;font-size:15px}
.gk-bar{display:grid;grid-template-columns:minmax(80px,38%) 1fr auto;gap:8px;align-items:center;width:100%;border:0;background:none;color:#082B5A;cursor:pointer;min-height:44px;text-align:start;padding:2px 0}
.gk-bar i{height:14px;border-radius:99px;background:#eef4fb;overflow:hidden;display:flex}.gk-bar i s{background:#2E8B57;height:100%}.gk-bar i u{background:#b3261e;height:100%}
.gk-bar span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px}.gk-bar b{font-variant-numeric:tabular-nums}
.gk-bar[aria-pressed="true"] span{font-weight:900;text-decoration:underline}
.gk-scroll{overflow:auto}.gk-tbl{width:100%;border-collapse:collapse;font-size:13.5px;min-width:640px}.gk-tbl th,.gk-tbl td{border-bottom:1px solid #E3ECF6;padding:8px 6px;text-align:start}.gk-tbl th{background:#f2f7fd}
.gk-tbl tr.late td{background:#fdeceb}.gk-tbl tr.done td{background:#f4faf5}.gk-tbl button{border:0;background:none;color:#005499;font-weight:900;cursor:pointer;min-height:44px;text-align:start;padding:0}
.gk-legend{display:flex;gap:12px;flex-wrap:wrap;font-size:12.5px;color:#52627d;margin:0 0 8px}.gk-legend i{display:inline-block;width:12px;height:12px;border-radius:4px;margin-inline-end:4px;vertical-align:-1px}
.gk-toast{position:fixed;inset-inline:12px;bottom:16px;z-index:10080;margin:auto;max-width:460px;border-radius:16px;padding:12px 16px;font-weight:900;background:#082B5A;color:#fff;text-align:center;box-shadow:0 18px 30px -12px rgba(0,0,0,.6);font-family:'GE SS Two',Tahoma,sans-serif}
.gk-toast.ok{background:#1f6b42}.gk-toast.err{background:#9b1c15}
.gk-btn.am{background:linear-gradient(180deg,#f2b233,#d98a00);color:#2a1b00;box-shadow:0 5px 0 -1px #8a5800}
.gk-g{border:1px solid #DCE7F3;border-radius:16px;margin-bottom:8px;background:#fff;overflow:hidden}
.gk-gh{display:flex;gap:8px;align-items:center;padding:4px 8px;background:linear-gradient(180deg,#f8fbfe,#eef4fb)}
.gk-gt{flex:1;display:flex;gap:10px;align-items:center;border:0;background:none;color:#082B5A;font-weight:900;cursor:pointer;min-height:48px;text-align:start}
.gk-gt i{font-style:normal;color:#005499;width:14px}.gk-gt b{background:#082B5A;color:#fff;border-radius:99px;min-width:28px;padding:1px 8px;font-size:12.5px;text-align:center}
.gk-g>.gk-gb{padding:8px 8px 2px}.gk-sr{display:flex;gap:8px;align-items:stretch}.gk-sr .gk-in{flex:1;min-width:0}.gk-mic{flex:0 0 56px;min-height:52px;border-radius:14px;border:2px solid #005499;background:#fff;font-size:22px;cursor:pointer}.gk-mic.on{background:#c0392b;border-color:#c0392b;animation:gkmic 1s infinite alternate}.gk-mic:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}@keyframes gkmic{to{box-shadow:0 0 0 6px rgba(192,57,43,.25)}}@media (prefers-reduced-motion:reduce){.gk-mic.on{animation:none}}
.gk-sec{font-weight:900;color:#005499;margin:12px 4px 6px;border-bottom:2px solid #BADF93;padding-bottom:2px}
.gk-video{width:100%;max-height:50vh;border-radius:16px;background:#000;object-fit:cover}
@media (max-width:600px){.gk-ov{padding:0;place-items:end center}.gk-sh{border-radius:22px 22px 0 0;max-height:96vh;height:96vh}.gk-kpis{grid-template-columns:repeat(3,1fr)}.gk-k b{font-size:24px}.gk-k{font-size:12px;padding:8px 6px}}
@media (prefers-reduced-motion:reduce){.gk-c.flash{animation:none}}
`;
  const style = () => { if (!document.getElementById('gkcss')) { const s = document.createElement('style'); s.id = 'gkcss'; s.textContent = CSS; document.head.appendChild(s); } };

  let AC = null;
  const unlock = () => { try { AC = AC || new (W.AudioContext || W.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (_) { } };
  // الجوال لا يشغّل الصوت قبل لمسة: أي لمسة في الصفحة تفتح قناة الصوت
  if (W.document) ['pointerup', 'touchend', 'keydown'].forEach(ev => W.document.addEventListener(ev, () => { if (!AC || AC.state !== 'running') unlock(); }, { capture: true, passive: true }));
  const tone = notes => { unlock(); if (!AC) return; try { const t = AC.currentTime; notes.forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; o.connect(g); g.connect(AC.destination); g.gain.setValueAtTime(0, t + i * .18); g.gain.linearRampToValueAtTime(.2, t + i * .18 + .02); g.gain.exponentialRampToValueAtTime(.001, t + i * .18 + .5); o.start(t + i * .18); o.stop(t + i * .18 + .55); }); } catch (_) { } };

  function toastEl(msg, kind) { const t = document.createElement('div'); t.className = 'gk-toast ' + (kind || ''); t.setAttribute('role', 'status'); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 3600); }

  function sheet(title, bodyHtml, footHtml, onClose) {
    const prev = document.activeElement, ov = document.createElement('div'); ov.className = 'gk-ov';
    ov.innerHTML = `<div class="gk-sh" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><h3>${esc(title)}</h3><button class="gk-x" aria-label="إغلاق">✕</button></header><div class="gk-body">${bodyHtml}</div>${footHtml ? `<div class="gk-foot">${footHtml}</div>` : ''}</div>`;
    document.body.appendChild(ov);
    const close = () => { ov.remove(); document.removeEventListener('keydown', key); onClose && onClose(); try { prev && prev.focus && prev.focus(); } catch (_) { } };
    const key = e => { if (e.key === 'Escape' && ov === [...document.querySelectorAll('.gk-ov')].pop()) close(); };
    document.addEventListener('keydown', key);
    ov.querySelector('.gk-x').onclick = close; ov.onclick = e => { if (e.target === ov) close(); };
    return { el: ov, body: ov.querySelector('.gk-body'), foot: ov.querySelector('.gk-foot'), close };
  }

  /** o: {call(op,args)->Promise, key, AR, toast, printHtml(title,html), poll(ms), start:'live'|'leave'|'stats'} */
  function mount(root, o) {
    style();
    const AR = o.AR || (s => String(s).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]));
    const toast = o.toast || toastEl, K = 'dina_gate_' + (o.key || 'x');
    const hm = d => d ? new Date(d).toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit' }) : '—';
    const dur = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0') : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    let B = LS.get(K + '_boot'), roster = LS.get(K + '_roster') || [], rows = [], queue = LS.get(K + '_q') || [], tab = o.start || 'live', filt = 'open', gate = LS.get(K + '_gate') || '', online = navigator.onLine, timers = [], dead = false, flashing = {}, known = null, skew = 0;
    const now = () => Date.now() + skew;
    const can = (p, cid) => { const P = B && B.me.perms; if (!P || !(p in P)) return false; return !cid || !P[p] || P[p].includes(cid); };
    const cls = id => (B.classes.find(c => c.id === id) || {});
    const secName = id => (B.sections.find(s => s.id === id) || {}).name || '';
    /* شارة الفصل (لون البنين/البنات + اختصار) عبر clstag.js إن وُجد */
    const ctag = id => { const T = W.DinaClsTag, c = id && B.classes.find(q => q.id === id); if (!T || !c) return '';
      const meta = (W.APP && W.APP.clsMeta && W.APP.clsMeta()) || B.cmeta || {};
      return T.chip(c, { meta, all: B.classes, secName: secName(c.section), secOf: q => secName(q.section) }) + ' '; };
    const stu = id => roster.find(s => s.id === id);
    const saveQ = () => LS.set(K + '_q', queue);
    const raw = async (op, args) => { const r = await o.call(op, args || {}); if (r && r.error) { const e = new Error(ERR[r.error] || r.error); e.code = r.error; throw e; } return r; };
    const $ = s => root.querySelector(s);

    /* ---------- التحميل والمزامنة ---------- */
    async function boot() {
      root.innerHTML = '<div class="gk"><div class="gk-empty"><i>⏳</i>جارٍ التحميل…</div></div>';
      try {
        B = await raw('boot'); skew = new Date(B.now) - Date.now(); online = true;
        LS.set(K + '_boot', B);
        try { rep = await raw('rep_cfg'); if (!rep || !rep.on) rep = null; } catch (_) { rep = null; }
        LS.set(K + '_rep', rep);
        if (can('call') || can('leave') || can('delegates')) { roster = await raw('roster'); LS.set(K + '_roster', roster.map(({ i, ...s }) => s)); }
      } catch (e) { if (e.code || !B) { root.innerHTML = `<div class="gk"><div class="gk-empty"><i>⚠️</i>${esc(e.message || 'تعذّر الاتصال')}</div></div>`; o.onError && o.onError(e); return; } online = false; }
      if (!B.gates.includes(gate)) gate = (B.me.gate && B.gates.includes(B.me.gate)) ? B.me.gate : (B.me.gate || B.gates[0] || '');
      shell(); await refresh();
      timers.push(setInterval(() => { if (!alive()) return; if (document.visibilityState === 'visible') refresh(); }, o.poll || 5000));
      timers.push(setInterval(() => { if (alive()) tick(); }, 1000));
    }
    const alive = () => { if (dead || !root.isConnected) { destroy(); return false; } return true; };
    function destroy() { dead = true; timers.forEach(clearInterval); timers = []; removeEventListener('online', onNet); removeEventListener('offline', onNet); }
    const onNet = () => { online = navigator.onLine; netBadge(); if (online) refresh(); };
    addEventListener('online', onNet); addEventListener('offline', onNet);

    let flushing = false;
    async function flush() {
      if (flushing || !queue.length) return; flushing = true;
      while (queue.length) {
        const q = queue[0];
        try { await raw(q.op, q.args); }
        catch (e) { if (isNet(e)) { online = false; break; } toast('لم يُقبل إجراء محفوظ: ' + e.message, 'err'); }
        queue.shift(); saveQ();
      }
      flushing = false;
    }
    /** صفوف محلية متفائلة للإجراءات المحفوظة دون اتصال */
    function overlay(list) {
      const L = list.map(x => ({ ...x }));
      queue.forEach(q => {
        if (q.op.startsWith('rep_')) return;
        if (q.op === 'act') { const r = L.find(x => (q.args.id && x.id === q.args.id) || (q.args.cid && x.cid === q.args.cid)); if (!r) return; r.local = true;
          if (q.args.act === 'done') { r.status = 'done'; r.done_at = q.args.at; } else if (q.args.act === 'recall') r.recalls = (r.recalls || 0) + 1; else r.status = { approve: 'called', reject: 'rejected', call: 'called', release: 'released', cancel: 'cancelled' }[q.args.act] || r.status; return; }
        q.args.items.forEach(it => {
          if (L.some(x => x.cid === it.cid || (x.student_id === it.student && OPEN.includes(x.status)))) return;
          const s = stu(it.student) || {}, c = cls(s.c), st = q.op === 'call' ? 'called' : 'requested';
          L.unshift({ id: null, cid: it.cid, student_id: it.student, student: s.n, class_id: s.c, class: c.name, section_id: c.section, kind: q.op === 'call' ? 'dismiss' : 'leave', gate: q.args.gate, status: st, reason: q.args.reason, person: q.args.person, at: q.args.at, called_at: st === 'called' ? q.args.at : null, recalls: 0, trail: [{ st: 'requested', at: q.args.at, name: B.me.name }], local: true });
        });
      });
      return L;
    }
    let server = LS.get(K + '_rows') || [];
    async function refresh() {
      await flush();
      try {
        const r = await raw('list'); online = true; skew = new Date(r.now) - Date.now(); server = r.rows; LS.set(K + '_rows', server);
        needLessons([...server.map(x => x.day), ksa(now()).toISOString().slice(0, 10)]).then(g => { if (g && tab === 'live' && !dead) drawLive(); });
      } catch (e) { if (isNet(e)) online = false; else if (e.code === 'PIN' || e.code === 'BAD_TOKEN') { destroy(); o.onError && o.onError(e); return; } }
      rows = overlay(server);
      if (known) {
        rows.forEach(x => {
          const was = known[x.cid || x.id] || known[x.id]; if (!was || was === x.status) return;
          if (was === 'requested' && ['approved', 'called'].includes(x.status)) { flashing[x.id || x.cid] = now() + 5000; tone([660, 880, 1175]); toast('✅ تمت الموافقة على استئذان ' + x.student, 'ok'); }
          if (x.status === 'rejected') { tone([330, 247]); toast('✖ رُفض استئذان ' + x.student, 'err'); }
          if (x.status === 'released') { flashing[x.id || x.cid] = now() + 5000; tone([784, 988]); toast('🚶 خرج ' + x.student + ' من الفصل', 'ok'); }
        });
        // نداء جديد من غيره (ولي أمر أو موظف): صوت وتنبيه لحارس الرابط
        if (o.newCall) { const n = rows.find(x => x.status === 'called' && !known[x.cid || x.id] && !known[x.id] && !x.local && ((x.trail || []).slice(-1)[0] || {}).name !== B.me.name); if (n) { flashing[n.id || n.cid] = now() + 5000; tone([880, 1175, 880, 1175]); toast('📣 نداء: ' + n.student, 'ok'); try { navigator.vibrate && navigator.vibrate([300, 120, 300]); } catch (_) { } } }
        if (can('approve') && rows.some(x => x.status === 'requested' && !known[x.cid || x.id] && !known[x.id])) { tone([523, 659, 523]); toast('📝 طلب استئذان جديد بانتظار موافقتك'); }
      }
      known = {}; rows.forEach(x => { if (x.id) known[x.id] = x.status; if (x.cid) known[x.cid] = x.status; });
      netBadge(); if (tab === 'live') drawLive();
      await repLoad();
    }
    function netBadge() { const e = $('#gkNet'); if (!e) return; e.className = 'gk-net' + (!online ? ' off' : queue.length ? ' q' : ''); e.textContent = !online ? `دون اتصال${queue.length ? ' · ' + AR(queue.length) + ' محفوظ' : ''}` : queue.length ? 'تجري المزامنة ' + AR(queue.length) : 'متصل'; }

    async function send(op, args, okMsg) {
      const a = { ...args, at: new Date(now()).toISOString() };
      if (online && !queue.length) {
        try { const r = await raw(op, a); if (okMsg) toast(okMsg, 'ok'); await refresh(); return r; }
        catch (e) { if (!isNet(e) || B.offline === false) { toast(e.message, 'err'); await refresh(); return null; } online = false; }
      }
      if (B.offline === false) { toast('لا يوجد اتصال — لم يُنفَّذ', 'err'); return null; }
      queue.push({ op, args: { ...a, offline: true } }); saveQ(); rows = overlay(server); netBadge(); if (tab === 'live') drawLive();
      toast('حُفظ على الجهاز — يُرسل تلقائياً عند عودة الاتصال');
      return { ok: true, queued: true };
    }

    /* ---------- الهيكل ---------- */
    function shell() {
      const tabs = [['live', 'المناداة المباشرة'], ...(can('leave') ? [['leave', 'استئذان جديد']] : []), ...(rep ? [['rep', 'التأخر والملاحظات']] : []), ...(can('stats') ? [['stats', 'الإحصاءات']] : [])];
      if (!tabs.some(t => t[0] === tab)) tab = 'live';
      root.innerHTML = `<div class="gk">
        ${B.on ? '' : '<div class="gk-empty" style="margin-bottom:10px"><i>⏸</i>النداء غير مفعّل بعد — فعّله من إعدادات النداء</div>'}
        <div class="gk-top">
          ${can('call') ? '<button class="gk-find" id="gkFind">🔎 بحث ونداء — بالاسم أو الهوية</button>' + (SR() ? '<button class="gk-btn w" id="gkVoice">🎤 نداء بالصوت</button>' : '') + '<button class="gk-btn w" id="gkScan">▣ مسح بطاقة</button>' : ''}
          ${rep && rep.add ? `${can('call') || can('leave') ? '<button class="gk-btn am" id="gkLate">⏰ رصد تأخر</button>' : ''}<button class="gk-btn w" id="gkNote">📝 ملاحظة</button>` : ''}
          ${B.gates.length > 1 ? `<select class="gk-sel" id="gkGate" aria-label="البوابة">${B.gates.map(g => `<option ${g === gate ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>` : gate ? `<span class="gk-net">🚪 ${esc(gate)}</span>` : ''}
          <span class="gk-net" id="gkNet" aria-live="polite"></span>
        </div>
        <div class="gk-tabs" role="tablist">${tabs.map(([k, n]) => `<button role="tab" data-gt="${k}" aria-selected="${k === tab}">${n}</button>`).join('')}</div>
        <div id="gkB"></div></div>`;
      root.querySelectorAll('[data-gt]').forEach(b => b.onclick = () => { unlock(); tab = b.dataset.gt; shell(); view(); });
      if ($('#gkVoice')) $('#gkVoice').onclick = () => { unlock(); picker({ title: 'نداء بالصوت — قل اسم الطالب', ok: n => `📣 إرسال نداء (${AR(n)})`, done: ids => doCall(ids), voice: true }); };
      if ($('#gkFind')) $('#gkFind').onclick = () => { unlock(); picker({ title: 'نداء طالب أو إخوة', ok: n => `📣 إرسال نداء (${AR(n)})`, done: ids => doCall(ids) }); };
      if ($('#gkLate')) $('#gkLate').onclick = () => { unlock(); lateFlow(); };
      if ($('#gkNote')) $('#gkNote').onclick = () => { unlock(); noteFlow(); };
      if ($('#gkScan')) $('#gkScan').onclick = () => { unlock(); scan(code => picker({ title: 'نداء من البطاقة', ok: n => `📣 إرسال نداء (${AR(n)})`, done: ids => doCall(ids), code })); };
      if ($('#gkGate')) $('#gkGate').onchange = e => { gate = e.target.value; LS.set(K + '_gate', gate); };
      netBadge(); view();
    }
    function view() { if (tab === 'live') drawLive(); else if (tab === 'rep') { drawRep(); repLoad(); } else if (tab === 'leave') leaveForm(); else stats(); }

    async function doCall(ids) {
      const r = await send('call', { items: ids.map(id => ({ student: id, cid: uid() })), gate });
      if (!r || r.queued) return;
      const open = (r.items || []).filter(i => i.res === 'open'), sent = (r.items || []).filter(i => i.res !== 'open' && i.res !== 'dup');
      if (sent.length) { tone([880, 1175]); toast('📣 أُرسل النداء (' + AR(sent.length) + ')', 'ok'); }
      if (open.length) toast(open.map(i => (stu(i.student) || {}).n).join('، ') + ' — لديه طلب مفتوح بالفعل', 'err');
    }

    /* ---------- رصد التأخر والملاحظات (sql/136) ---------- */
    let rep = LS.get(K + '_rep'), reps = [], repKnown = null, rf = 'all', rr = 1;
    const day = n => new Date(now() - n * 864e5 + 3 * 36e5).toISOString().slice(0, 10);
    async function repLoad() {
      if (!rep || !(rep.follow || tab === 'rep')) return;
      try { const r = await raw('rep_list', { from: day(tab === 'rep' ? rr - 1 : 0), to: day(0) }); reps = r.rows || []; } catch (_) { return; }
      const fresh = reps.filter(x => x.status === 'new' && !x.mine);
      if (rep.follow) { const add = repKnown ? fresh.filter(x => !repKnown.has(x.id)) : []; if (add.length) { tone([740, 587, 740]); toast((add[0].kind === 'late' ? '⏰ تأخر: ' : '📝 ملاحظة: ') + (add[0].student || add[0].category || add[0].note) + (add.length > 1 ? ' +' + AR(add.length - 1) : ''), 'ok'); }
        repKnown = new Set([...(repKnown || []), ...fresh.map(x => x.id)]); }
      const b = root.querySelector('[data-gt="rep"]'); if (b) b.textContent = 'التأخر والملاحظات' + (rep.follow && fresh.length ? ' (' + AR(fresh.length) + ')' : '');
      if (tab === 'rep') drawRep();
    }
    async function repSend(args, n) {
      const r = await send('rep_add', { ...args, gate }); if (!r || r.queued) return !!r;
      const ok = (r.items || []).filter(i => i.res === 'ok').length, old = (r.items || []).filter(i => i.res === 'already').length;
      if (ok) { tone([880, 1047]); toast((args.kind === 'late' ? '⏰ رُصد التأخر' : '📝 أُرسلت الملاحظة') + (n > 1 ? ' (' + AR(ok) + ')' : '') + ' وأُبلغ المتابعون', 'ok'); }
      if (old) toast(AR(old) + ' — رُصد تأخره اليوم من قبل', 'err');
      repLoad(); return true;
    }
    const names = ids => ids.map(id => { const s = stu(id) || {}; return `<span class="gk-tag">${esc(s.n)} · ${esc(cls(s.c).name || '')}</span>`; }).join('');
    function lateFlow() { picker({ title: '⏰ رصد تأخر — اختر الطالب', ok: n => `متابعة (${AR(n)})`, done: ids => {
      let min = '';
      const m = sheet('⏰ رصد التأخر', `<div>${names(ids)}</div><div class="gk-step">مدة التأخر (اختياري)</div><div class="gk-chips">${[5, 10, 15, 30, 60].map(v => `<button class="gk-chip" data-mi="${v}" aria-pressed="false">${AR(v)} د</button>`).join('')}</div><input class="gk-in" id="ltN" maxlength="300" placeholder="ملاحظة (اختياري)">`, `<button class="gk-btn am" id="ltOk" style="flex:1">⏰ رصد التأخر الآن (${AR(ids.length)})</button>`);
      m.el.querySelectorAll('[data-mi]').forEach(b => b.onclick = () => { min = min === b.dataset.mi ? '' : b.dataset.mi; m.el.querySelectorAll('[data-mi]').forEach(x => x.setAttribute('aria-pressed', x.dataset.mi === min)); });
      m.el.querySelector('#ltOk').onclick = async e => { e.currentTarget.disabled = true; if (await repSend({ kind: 'late', items: ids.map(id => ({ student: id, cid: uid() })), minutes: min, note: m.el.querySelector('#ltN').value.trim() }, ids.length)) m.close(); else e.target.disabled = false; };
    } }); }
    function noteFlow(ids = [], cat = '', text = '') {
      const m = sheet('📝 ملاحظة من البوابة', `<div class="gk-step">النوع</div><div class="gk-chips">${rep.cats.map(c => `<button class="gk-chip" data-ct="${esc(c)}" aria-pressed="${c === cat}">${esc(c)}</button>`).join('')}</div>
        <div class="gk-step">الملاحظة</div><textarea class="gk-in" id="ntT" rows="4" maxlength="600" placeholder="اكتب الملاحظة">${esc(text)}</textarea>
        <div class="gk-step">الطلاب (اختياري)</div><div>${names(ids)}</div><button class="gk-btn w sm" id="ntS">👤 ${ids.length ? 'تغيير الطلاب' : 'اختيار طلاب'}</button>`, '<button class="gk-btn g" id="ntOk" style="flex:1">📨 إرسال الملاحظة</button>');
      const val = () => m.el.querySelector('#ntT').value.trim();
      m.el.querySelectorAll('[data-ct]').forEach(b => b.onclick = () => { cat = cat === b.dataset.ct ? '' : b.dataset.ct; m.el.querySelectorAll('[data-ct]').forEach(x => x.setAttribute('aria-pressed', x.dataset.ct === cat)); });
      m.el.querySelector('#ntS').onclick = () => { const t = val(); m.close(); picker({ title: 'طلاب الملاحظة', ok: n => `اختيار (${AR(n)})`, done: v => noteFlow(v, cat, t) }); };
      m.el.querySelector('#ntOk').onclick = async e => {
        if (!val() && !(ids.length && cat)) return toast('اكتب الملاحظة', 'err');
        const bt = e.currentTarget; bt.disabled = true;
        if (await repSend({ kind: 'note', items: ids.length ? ids.map(id => ({ student: id, cid: uid() })) : [{ cid: uid() }], category: cat, note: val() || cat }, ids.length)) m.close(); else bt.disabled = false;
      };
    }
    function drawRep() {
      const box = $('#gkB'); if (!box) return; box.dataset.v = 'rep';
      const F = { all: ['الكل', () => true, ''], late: ['التأخر', x => x.kind === 'late', 'wait'], note: ['الملاحظات', x => x.kind === 'note', 'call'], new: ['بانتظار المتابعة', x => x.status === 'new', 'late'], done: ['تمت متابعتها', x => x.status === 'done', 'done'] };
      const L = reps.filter(F[rf][1]);
      box.innerHTML = `<div class="gk-chips">${[[1, 'اليوم'], [7, '٧ أيام'], [30, '٣٠ يوماً']].map(([d, n]) => `<button class="gk-chip" data-rr="${d}" aria-pressed="${rr === d}">${n}</button>`).join('')}</div>
        <div class="gk-kpis">${Object.entries(F).map(([k, [n, f, c]]) => `<button class="gk-k ${c}" data-rf="${k}" aria-pressed="${rf === k}"><b>${AR(reps.filter(f).length)}</b>${n}</button>`).join('')}</div>
        <div class="gk-list">${L.map(x => `<article class="gk-c ${x.status === 'done' ? 'done' : x.kind === 'late' ? 'wait' : 'call'}"><div class="h"><div><div class="nm">${esc(x.student || x.category || 'ملاحظة عامة')}</div><div class="m">${ctag(x.class_id)}${esc(x.class || '')}${x.gate ? ' · 🚪 ' + esc(x.gate) : ''}</div></div><span class="gk-t">${esc(hm(x.at))}</span></div>
          <div><span class="gk-tag">${x.kind === 'late' ? '⏰ تأخر' + (x.minutes ? ' ' + AR(x.minutes) + ' د' : '') : '📝 ' + esc(x.category || 'ملاحظة')}</span>${rr > 1 ? `<span class="gk-tag">${esc(x.day)}</span>` : ''}</div>
          ${x.note ? `<div>${esc(x.note)}</div>` : ''}<div class="m">رصدها: ${esc(x.by || '')}</div>${x.status === 'done' ? `<div class="m" style="color:#1f6b42">✓ تابعها ${esc(x.handled || '')}${x.action ? ' — ' + esc(x.action) : ''}</div>` : ''}
          <div class="gk-acts">${rep.follow && x.status === 'new' ? `<button class="gk-btn g sm main" data-rd="${x.id}">✓ تمت المتابعة</button>` : ''}${x.mine && x.status === 'new' && x.day === day(0) ? `<button class="gk-btn w sm" data-rx="${x.id}">حذف (رُصد خطأً)</button>` : ''}</div></article>`).join('') || '<div class="gk-empty"><i>🕊️</i>لا شيء هنا</div>'}</div>`;
      box.querySelectorAll('[data-rr]').forEach(b => b.onclick = () => { rr = +b.dataset.rr; repLoad(); });
      box.querySelectorAll('[data-rf]').forEach(b => b.onclick = () => { rf = b.dataset.rf; drawRep(); });
      const act = async (op, a) => { try { await raw(op, a); toast('تم', 'ok'); } catch (e) { toast(e.message, 'err'); } repLoad(); };
      box.querySelectorAll('[data-rd]').forEach(b => b.onclick = () => { const m = sheet('تمت المتابعة', '<input class="gk-in" id="rdA" maxlength="300" placeholder="الإجراء المتخذ (اختياري)">', '<button class="gk-btn g" id="rdOk" style="flex:1">✓ حفظ</button>'); m.el.querySelector('#rdOk').onclick = () => { const v = m.el.querySelector('#rdA').value.trim(); m.close(); act('rep_done', { id: b.dataset.rd, action: v }); }; });
      box.querySelectorAll('[data-rx]').forEach(b => b.onclick = () => { const m = sheet('حذف الرصد؟', '<p>يُحذف ما رصدته الآن.</p>', '<button class="gk-btn r" id="rxOk" style="flex:1">حذف</button>'); m.el.querySelector('#rxOk').onclick = () => { m.close(); act('rep_del', { id: b.dataset.rx }); }; });
    }

    /* ---------- القائمة المنبثقة للبحث ---------- */
    /* ---------- البحث بالصوت (حيث يدعمه المتصفح) ---------- */
    const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;
    const loose = s => norm(s).replace(/(^| )ال/g, '$1').replace(/(^| )(عبد|ابو|ابن) /g, '$1$2');
    const spoken = s => { const t = String(s).replace(/[.،؟!]/g, ' ').replace(/(^| )(نادي|نادى|نداء|ناد|ابحث عن|إبحث عن|بحث عن|الطالبة|الطالبه|الطالب)(?= |$)/g, ' ').replace(/\s+/g, ' ').trim(); return /^[\d٠-٩ ]+$/.test(t) ? t.replace(/ /g, '') : t; };
    function listen(btn, heard) {
      const R = SR(); if (!R) return;
      if (btn._rec) { btn._rec.stop(); return; }
      const r = btn._rec = new R(); r.lang = 'ar-SA'; r.interimResults = false; r.maxAlternatives = 5;
      const end = () => { btn._rec = null; btn.classList.remove('on'); btn.setAttribute('aria-pressed', 'false'); };
      r.onresult = e => { const alts = [...e.results[0]].map(a => spoken(a.transcript)).filter(Boolean); if (alts.length && btn.isConnected) heard(alts); };
      r.onerror = e => { end(); if (e.error !== 'aborted') toast(/not-allowed|service/.test(e.error) ? 'اسمح للمتصفح باستخدام الميكروفون' : e.error === 'network' ? 'البحث بالصوت يحتاج اتصالاً' : 'لم أسمع الاسم — حاول مرة أخرى', 'err'); };
      r.onend = end;
      try { r.start(); btn.classList.add('on'); btn.setAttribute('aria-pressed', 'true'); } catch (_) { end(); }
    }
    function picker({ title, ok, done, single, code, voice }) {
      let q = '', sec = '', cl = '', sel = new Set(), mode = LS.get(K + '_pkview') || 'group', allOpen = !!LS.get(K + '_pkopen'), opened = new Set(), closed = new Set();
      const m = sheet(title, `<div class="gk-sr"><input class="gk-in" id="pkQ" type="search" autocomplete="off" placeholder="اسم الطالب أو رقم الهوية / الإقامة أو رقم الطالب" aria-label="بحث">${SR() ? '<button class="gk-mic" id="pkMic" aria-label="بحث بالصوت" aria-pressed="false">🎤</button>' : ''}</div><div class="gk-chips" id="pkSec"></div><div class="gk-chips" id="pkCl"></div><div class="gk-chips" id="pkV"></div><div id="pkSib"></div><div id="pkL"></div>`,
        `<button class="gk-btn g" id="pkOk" style="flex:1" disabled></button><button class="gk-btn w" id="pkClr">مسح الاختيار</button>`);
      const inp = m.el.querySelector('#pkQ');
      const byCode = c => { const x = String(c || '').trim().match(/^DINA(FM|PK):([\w-]+)$/i); if (!x) return false; const L = roster.filter(s => x[1].toUpperCase() === 'FM' ? s.f === x[2] : s.id === x[2]); if (!L.length) { toast('البطاقة غير معروفة', 'err'); return false; } if (single) sel = new Set([L[0].id]); else L.forEach(s => sel.add(s.id)); tone([988, 1319]); return true; };
      const match = () => {
        const nq = norm(q), digits = /^\d{3,}$/.test(nq);
        return roster.filter(s => { const c = cls(s.c); if (can('call') || can('leave') || can('delegates')) { if (!(can('call', s.c) || can('leave', s.c) || can('delegates', s.c))) return false; }
          if (sec && c.section !== sec) return false; if (cl && s.c !== cl) return false; if (!nq) return true;
          if (digits) return String(s.i || '').includes(nq) || String(s.no || '').includes(nq);
          const n = loose(s.n); return loose(q).split(' ').every(w => n.includes(w)); });
      };
      const row = s => `<button class="gk-row" data-s="${s.id}" aria-pressed="${sel.has(s.id)}"><span class="gk-av" aria-hidden="true">${sel.has(s.id) ? '✓' : esc((s.n || '؟')[0])}</span><span><b>${esc(s.n)}</b><small>${esc(cls(s.c).name || '')}${B.sections.length > 1 ? ' · ' + esc(secName(cls(s.c).section)) : ''}${rows.some(r => r.student_id === s.id && OPEN.includes(r.status)) ? ' · <b style="color:#005499">في قائمة الانتظار</b>' : ''}</small></span></button>`;
      function draw() {
        m.el.querySelector('#pkSec').innerHTML = B.sections.length > 1 ? [['', 'كل الأقسام'], ...B.sections.map(s => [s.id, s.name])].map(([id, n]) => `<button class="gk-chip" data-se="${id}" aria-pressed="${sec === id}">${esc(n)}</button>`).join('') : '';
        const mine = roster.filter(s => can('call', s.c) || can('leave', s.c) || can('delegates', s.c)), cnt = {}; mine.forEach(s => { cnt[s.c] = (cnt[s.c] || 0) + 1; });
        const C = B.classes.filter(c => cnt[c.id] && (!sec || c.section === sec));
        m.el.querySelector('#pkCl').innerHTML = `<select class="gk-sel" id="pkC" aria-label="الفصل"><option value="">كل الفصول</option>${C.map(c => `<option value="${c.id}" ${c.id === cl ? 'selected' : ''}>${esc(c.name)} (${AR(cnt[c.id])})</option>`).join('')}</select>`;
        const picked = roster.filter(s => sel.has(s.id)), sibs = single ? [] : roster.filter(s => s.f && !sel.has(s.id) && picked.some(p => p.f === s.f));
        m.el.querySelector('#pkSib').innerHTML = (picked.length ? `<div class="gk-chips">${picked.map(s => `<button class="gk-chip" aria-pressed="true" data-un="${s.id}">${esc(s.n)} ✕</button>`).join('')}</div>` : '') + (sibs.length && (B.flow || {}).sib !== 'off' ? `<div class="gk-sib">👨‍👦 <b>إخوة:</b> ${sibs.map(s => `<button class="gk-chip" data-ad="${s.id}">+ ${esc(s.n.split(' ')[0])} · ${esc(cls(s.c).name || '')}</button>`).join('')}<button class="gk-btn g sm" id="pkAll">ضمّ الكل</button></div>` : '');
        const L = match();
        const box = m.el.querySelector('#pkL'), none = `<div class="gk-empty">${q ? 'لا نتائج' : sec || cl ? 'لا طلاب مسجلين هنا' : 'لا طلاب مسجلين'}</div>`;
        const G = [...B.classes.map(c => [c, L.filter(s => s.c === c.id)]), [{ id: '-', name: 'بلا فصل', section: '' }, L.filter(s => !B.classes.some(c => c.id === s.c))]].filter(x => x[1].length);
        G.sort((a, b) => B.sections.findIndex(s => s.id === a[0].section) - B.sections.findIndex(s => s.id === b[0].section));
        const isOpen = id => !!q.trim() || !!cl || G.length === 1 || (allOpen ? !closed.has(id) : opened.has(id));
        m.el.querySelector('#pkV').innerHTML = [['group', 'بالفصول'], ['flat', 'قائمة واحدة']].map(([k, n]) => `<button class="gk-chip" data-vm="${k}" aria-pressed="${mode === k}">${n}</button>`).join('') + (mode === 'group' && G.length > 1 ? '<button class="gk-chip" data-all="1">⬇ فرد الكل</button><button class="gk-chip" data-all="0">⬆ طي الكل</button>' : '');
        if (!L.length) box.innerHTML = none;
        else if (mode === 'flat') box.innerHTML = L.slice(0, 150).map(row).join('') + (L.length > 150 ? `<div class="gk-empty">${AR(L.length - 150)} نتيجة أخرى — دقّق البحث</div>` : '');
        else { let last = null; box.innerHTML = G.map(([c, S2]) => { const head = B.sections.length > 1 && c.section !== last ? `<div class="gk-sec">${esc(secName(c.section))}</div>` : ''; last = c.section; const o = isOpen(c.id), n = S2.filter(s => sel.has(s.id)).length;
          return head + `<div class="gk-g"><div class="gk-gh"><button class="gk-gt" data-g="${c.id}" aria-expanded="${o}"><i aria-hidden="true">${o ? '▾' : '◂'}</i>${ctag(c.id)}${esc(c.name)} <b>${AR(S2.length)}</b>${n ? `<span style="color:#2E8B57">✓ ${AR(n)}</span>` : ''}</button>${single ? '' : `<button class="gk-chip" data-ga="${c.id}">${n === S2.length ? 'إلغاء' : 'تحديد الفصل'}</button>`}</div>${o ? `<div class="gk-gb">${S2.map(row).join('')}</div>` : ''}</div>`; }).join(''); }
        m.el.querySelectorAll('[data-vm]').forEach(b => b.onclick = () => { mode = b.dataset.vm; LS.set(K + '_pkview', mode); draw(); });
        m.el.querySelectorAll('[data-all]').forEach(b => b.onclick = () => { allOpen = b.dataset.all === '1'; LS.set(K + '_pkopen', allOpen); opened.clear(); closed.clear(); draw(); });
        m.el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const id = b.dataset.g, o = isOpen(id); if (o) { opened.delete(id); closed.add(id); } else { opened.add(id); closed.delete(id); } draw(); });
        m.el.querySelectorAll('[data-ga]').forEach(b => b.onclick = () => { const S2 = (G.find(x => x[0].id === b.dataset.ga) || [0, []])[1], full = S2.every(s => sel.has(s.id)); S2.forEach(s => full ? sel.delete(s.id) : sel.add(s.id)); draw(); });
        const bt = m.el.querySelector('#pkOk'); bt.disabled = !sel.size; bt.textContent = ok(sel.size);
        m.el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const id = b.dataset.s; if (sel.has(id)) sel.delete(id); else { if (single) sel.clear(); sel.add(id); const f = (stu(id) || {}).f; if (!single && f && (B.flow || {}).sib === 'auto') roster.filter(s => s.f === f && (can('call', s.c) || can('leave', s.c))).forEach(s => sel.add(s.id)); } draw(); });
        m.el.querySelectorAll('[data-un]').forEach(b => b.onclick = () => { sel.delete(b.dataset.un); draw(); });
        m.el.querySelectorAll('[data-ad]').forEach(b => b.onclick = () => { sel.add(b.dataset.ad); draw(); });
        m.el.querySelectorAll('[data-se]').forEach(b => b.onclick = () => { sec = b.dataset.se; cl = ''; draw(); });
        m.el.querySelector('#pkC').onchange = e => { cl = e.target.value; draw(); };
        const all = m.el.querySelector('#pkAll'); if (all) all.onclick = () => { sibs.forEach(s => sel.add(s.id)); draw(); };
      }
      // الصوت: يجرّب بدائل التعرّف، وإن لم يطابق الاسم كاملاً يأخذ أقرب كلماته
      const heard = alts => {
        const find = t => { q = t; return match().length; };
        let best = alts.find(find);
        if (!best) { const words = loose(alts[0]).split(' ').filter(w => w.length > 1); while (words.length > 1 && !best) { words.pop(); const t = words.join(' '); if (find(t)) best = t; } }
        q = inp.value = best || alts[0];
        const L = match(); if (L.length === 1 && best) { if (single) sel.clear(); sel.add(L[0].id); tone([988, 1319]); }
        draw();
      };
      const mic = m.el.querySelector('#pkMic'); if (mic) mic.onclick = () => listen(mic, heard);
      if (mic && voice) listen(mic, heard);
      inp.oninput = () => { q = inp.value; if (byCode(q)) { inp.value = ''; q = ''; } draw(); };
      inp.onkeydown = e => { if (e.key === 'Enter') { const L = match(); if (!sel.size && L.length === 1) { sel.add(L[0].id); draw(); } else if (sel.size) m.el.querySelector('#pkOk').click(); } };
      m.el.querySelector('#pkOk').onclick = () => { const ids = [...sel]; m.close(); done(ids); };
      m.el.querySelector('#pkClr').onclick = () => { sel.clear(); draw(); };
      if (code) byCode(code);
      draw(); setTimeout(() => inp.focus(), 60);
    }

    /* ---------- مسح QR ---------- */
    function scan(done) {
      let stream = null, stop = false;
      const m = sheet('مسح بطاقة ولي الأمر', `<video class="gk-video" playsinline muted></video><p style="text-align:center;margin:8px 0">وجّه الكاميرا إلى رمز البطاقة</p><label class="gk-btn w" style="display:inline-flex;align-items:center">📷 تصوير الرمز<input type="file" accept="image/*" capture="environment" hidden></label>`, '', () => { stop = true; stream && stream.getTracks().forEach(t => t.stop()); });
      const v = m.el.querySelector('video'), cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
      const read = (src, w, h) => { if (!W.jsQR || !w) return null; const k = Math.min(1, 900 / Math.max(w, h)); cv.width = w * k; cv.height = h * k; cx.drawImage(src, 0, 0, cv.width, cv.height); const d = cx.getImageData(0, 0, cv.width, cv.height), r = W.jsQR(d.data, d.width, d.height); return r && r.data; };
      const hit = c => { if (!/^DINA(FM|PK):/i.test(c)) return toast('ليست بطاقة نداء', 'err'); m.close(); done(c); };
      m.el.querySelector('input').onchange = e => { const f = e.target.files[0]; if (!f) return; const im = new Image(); im.onload = () => { const c = read(im, im.naturalWidth, im.naturalHeight); URL.revokeObjectURL(im.src); c ? hit(c) : toast('لم يُقرأ الرمز — قرّب الصورة', 'err'); }; im.src = URL.createObjectURL(f); };
      if (!W.jsQR && !document.getElementById('gkQr')) { const j = document.createElement('script'); j.id = 'gkQr'; j.src = 'vendor/jsQR.js'; document.head.appendChild(j); }
      if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { v.remove(); return; }
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(s => { if (stop) return s.getTracks().forEach(t => t.stop()); stream = s; v.srcObject = s; v.play(); const loop = () => { if (stop) return; const c = read(v, v.videoWidth, v.videoHeight); if (c && /^DINA(FM|PK):/i.test(c)) return hit(c); setTimeout(loop, 220); }; loop(); })
        .catch(() => { v.remove(); toast('تعذّر فتح الكاميرا — استخدم «تصوير الرمز»', 'err'); });
    }

    /* ---------- معلم الحصة المستأذن منها (التوقيت بـ DinaBell.dayPlan، sql/142) ---------- */
    const LES = {}, ORDP = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة', 'الحادية عشرة', 'الثانية عشرة'];
    const ksa = d => new Date(new Date(d).getTime() + 3 * 36e5);
    async function needLessons(days) {
      const miss = [...new Set(days)].filter(d => d && (!LES[d] || Date.now() - LES[d].got > 6e5)).slice(0, 31); let got = false;
      await Promise.all(miss.map(async d => { const old = LES[d]; LES[d] = Object.assign({}, old, { got: Date.now() }); try { const r = await raw('lessons', { day: d }); LES[d] = { got: Date.now(), data: r, plans: {} }; got = true; } catch (_) { } }));
      return got;
    }
    function lessonOf(x) {
      try {
        const at = x.called_at || x.at, day = x.day || ksa(at).toISOString().slice(0, 10), L = LES[day]; if (!L || !L.data || !W.DinaBell) return null;
        const c = (L.data.classes || {})[x.class_id]; if (!c) return null;
        const se = (L.data.sections || []).find(s => s.id === c.section); if (!se) return null;
        const plan = L.plans[x.class_id] || (L.plans[x.class_id] = W.DinaBell.dayPlan({ bell: se.bell, periods: se.periods, days: se.days }, day, se.disp || [], x.class_id));
        const k = ksa(at), min = k.getUTCHours() * 60 + k.getUTCMinutes(), P = (plan.items || []).filter(i => i.k === 'p');
        let it = P.find(i => min >= i.from && min < i.to), next = false;
        if (!it) { it = P.find(i => i.from > min && i.from - min <= 40 && P.length && min >= P[0].from - 10); next = !!it; }
        const q = it && (c.slots || {})[it.i]; if (!q || !(q.t || q.s)) return null;
        return { period: (next ? 'قبيل الحصة ' : 'الحصة ') + (ORDP[it.i] || AR(it.i + 1)), subject: q.s || '', teacher: q.t || '', cover: !!q.cover };
      } catch (_) { return null; }
    }
    const lessonLine = x => { const l = lessonOf(x); return l ? `<div class="gk-ls">📚 ${l.period}${l.subject ? ' · ' + esc(l.subject) : ''}${l.teacher ? ` — ${l.cover ? 'معلم الاحتياط' : 'المعلم'}: <b>${esc(l.teacher)}</b>` : ''}</div>` : ''; };

    /* ---------- الأزمنة: من الطلب حتى الاستلام ومراحله ---------- */
    const step = (x, ...st) => (x.trail || []).find(q => st.includes(q.st));
    const gap = (a, b) => a && b && new Date(b) >= new Date(a) ? new Date(b) - new Date(a) : null;
    const doneAt = x => ['done', 'handed'].includes(x.status) ? x.done_at || (step(x, 'done', 'handed') || {}).at : null;
    const outAt = x => x.released_at || (step(x, 'released') || {}).at;
    const total = x => gap(x.at, doneAt(x));
    const tx = ms => { if (ms == null) return '—'; const t = Math.round(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), q = t % 60; return AR(h ? `${h} س ${m} د` : m ? `${m} د${q ? ` ${q} ث` : ''}` : `${q} ث`); };
    const times = x => { const T = total(x); if (T == null) return ''; const P = [['النداء بعد', gap(x.at, x.called_at)], ['الخروج من الفصل بعد', gap(x.called_at, outAt(x))], ['الاستلام بعد', gap(outAt(x) || x.called_at, doneAt(x))]].filter(p => p[1] >= 1000); return `<div class="gk-tm">⏱ من الطلب حتى الاستلام: <b>${tx(T)}</b>${P.length ? `<small>${P.map(p => p[0] + ' ' + tx(p[1])).join(' · ')}</small>` : ''}</div>`; };

    /* ---------- اللوحة المباشرة ---------- */
    const since = x => x.status === 'requested' || x.status === 'approved' || x.status === 'coming' ? x.at : x.called_at || x.at;
    const waited = x => (x.done_at ? new Date(x.done_at) : now()) - new Date(x.called_at || x.at);
    const isLate = x => ['requested', 'called', 'released'].includes(x.status) && now() - new Date(since(x)) >= B.late * 60000;
    const FIL = {
      open: ['في الانتظار', x => OPEN.includes(x.status), ''], requested: ['بانتظار الموافقة', x => x.status === 'requested', 'wait'], called: ['تم النداء', x => x.status === 'called' || x.status === 'approved' || x.status === 'coming', 'call'],
      released: ['في الطريق', x => x.status === 'released', 'call'], late: ['متأخر', isLate, 'late'], done: ['اكتمل اليوم', x => ['done', 'handed'].includes(x.status), 'done'], closed: ['مرفوض / ملغى', x => ['rejected', 'cancelled'].includes(x.status), '']
    };
    let lastSig = '';
    function drawLive() {
      const box = $('#gkB'); if (!box) return;
      const counts = Object.fromEntries(Object.entries(FIL).map(([k, [, f]]) => [k, rows.filter(f).length]));
      const L = rows.filter(FIL[filt][1]).sort((a, b) => filt === 'done' || filt === 'closed' ? new Date(b.done_at || b.at) - new Date(a.done_at || a.at) : new Date(since(a)) - new Date(since(b)));
      const sig = JSON.stringify([filt, counts, L.map(x => [x.id || x.cid, x.status, x.recalls, x.local, isLate(x), flashing[x.id || x.cid] > now(), lessonLine(x)])]);
      if (box.dataset.v === 'live' && sig === lastSig) return; lastSig = sig; box.dataset.v = 'live';
      box.innerHTML = `<div class="gk-kpis">${Object.entries(FIL).map(([k, [n, , c]]) => `<button class="gk-k ${c} ${k === 'late' && counts.late ? 'hot' : ''}" data-f="${k}" aria-pressed="${filt === k}"><b>${AR(counts[k])}</b>${n}</button>`).join('')}</div>
        <div class="gk-list">${L.map(card).join('') || `<div class="gk-empty"><i>🕊️</i>لا شيء في «${FIL[filt][0]}»</div>`}</div>`;
      box.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filt = b.dataset.f; drawLive(); });
      box.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { unlock(); const x = rows.find(r => (r.id || r.cid) === b.dataset.k); if (x) action(x, b.dataset.a, b); });
      tick();
    }
    // من فعل ماذا ومتى — من مسار الطلب
    function actors(x) {
      const T = x.trail || [], last = (...s) => T.slice().reverse().find(t => s.includes(t.st));
      const rq = T.find(t => t.st === 'requested'), ap = last('approved'), direct = ap && /مباشر/.test(ap.note || '');
      const L = [], add = (ic, label, t, extra) => { if (t && t.name) L.push(`<li>${ic} ${label}: <b>${esc(t.name)}</b> · ${esc(hm(t.at))}${extra ? ' — ' + esc(extra) : ''}</li>`); };
      if (x.kind === 'leave') {
        add('📝', 'طلب الاستئذان', rq, direct ? 'مباشر بلا موافقة' : '');
        if (!direct) add('✅', 'اعتمده', ap);
      } else add('📣', 'ناداه', last('called') || rq);
      add('⚡', 'استعجله', last('recall'));
      add('🚶', 'أرسله', last('released'));
      add('🤝', 'سلّمه', last('done', 'handed'));
      const no = last('rejected'), off = last('cancelled');
      add('✖', 'رفضه', no, no && no.note);
      add('↺', 'ألغاه', off, off && off.note);
      return L.length ? `<ul class="gk-who">${L.join('')}</ul>` : '';
    }
    function card(x) {
      const s = ST[x.status] || ST.requested, late = isLate(x), k = x.id || x.cid, c = x.class_id;
      const A = [];
      if (x.status === 'requested') { if (can('approve', c)) A.push(['approve', '✓ موافقة', 'g main'], ['reject', 'رفض', 'r']); else if (can('leave', c)) A.push(['cancel', 'إلغاء الطلب', 'w']); }
      if (['approved', 'coming'].includes(x.status) && can('call', c)) A.push(['call', '📣 نداء الآن', 'main']);
      if (['called', 'released'].includes(x.status)) {
        const F = B.flow || {}, rel = B.rel !== false;
        if (can('handover', c) && !(F.need_release && rel && x.status === 'called')) A.push(['done', x.kind === 'leave' ? '✓ إتمام الخروج' : '✓ تأكيد التسليم', 'g main']);
        if (rel && x.status === 'called' && can('release', c)) A.push(['release', '🚶 خرج من الفصل', 'w']);
        if (F.urge !== false && x.status === 'called' && can('call', c)) A.push(['recall', '⚡ استعجال', 'r']);
      }
      if (OPEN.includes(x.status) && x.status !== 'requested' && can('approve', c)) A.push(['cancel', 'إلغاء', 'w']);
      const waitOut = (B.flow || {}).need_release && B.rel !== false && x.status === 'called';
      return `<article class="gk-c ${late ? 'late' : s[2]} ${flashing[k] > now() ? 'flash' : ''}">
        <div class="h"><div><div class="nm">${esc(x.student)}</div><div class="m">${ctag(x.class_id)}${esc(x.class || '')}${x.gate ? ' · 🚪 ' + esc(x.gate) : ''}</div></div>
          ${OPEN.includes(x.status) ? `<span class="gk-t" data-since="${esc(since(x))}" aria-label="مدة الانتظار"></span>` : x.done_at ? `<span class="gk-t" aria-label="من الطلب حتى الاستلام">${AR(dur(total(x) ?? waited(x)))}</span>` : ''}</div>
        <div><span class="gk-tag">${s[1]} ${s[0]}</span>${x.kind === 'leave' ? '<span class="gk-tag lv">استئذان</span>' : ''}${x.recalls ? `<span class="gk-tag q">⚡ ${AR(x.recalls)}</span>` : ''}${x.local ? '<span class="gk-tag q">محفوظ — لم يُرسل</span>' : ''}</div>
        ${x.kind === 'leave' || x.person ? `<div class="m">${x.reason && x.kind === 'leave' ? esc(x.reason) : ''}${x.person ? ' · المستلم: <b>' + esc(x.person) + '</b>' : ''}</div>` : ''}
        ${lessonLine(x)}
        ${actors(x)}
        ${times(x)}
        ${waitOut ? '<div class="m">⏳ التسليم بعد تأكيد خروجه من الفصل</div>' : ''}
        <div class="gk-acts">${A.map(([a, n, cl]) => `<button class="gk-btn sm ${cl}" data-a="${a}" data-k="${k}">${n}</button>`).join('')}<button class="gk-btn w sm" data-a="info" data-k="${k}">السجل</button></div></article>`;
    }
    function tick() {
      root.querySelectorAll('[data-since]').forEach(e => e.textContent = dur(now() - new Date(e.dataset.since)).replace(/\d/g, d => AR(d)));
      if (tab === 'live' && rows.some(x => isLate(x) !== !!root.querySelector(`[data-k="${x.id || x.cid}"]`)?.closest('.gk-c.late') && root.querySelector(`[data-k="${x.id || x.cid}"]`))) drawLive();
    }
    const ref = x => x.id ? { id: x.id } : { cid: x.cid };
    async function action(x, a, btn) {
      if (a === 'info') return info(x);
      if (a === 'reject') return askText('رفض الطلب — ' + x.student, ['لم يتم التحقق من المستلم', 'لدى الطالب اختبار', 'يُرجى مراجعة الإدارة'], v => send('act', { ...ref(x), act: 'reject', note: v }, 'رُفض الطلب'), false, '✖ تأكيد الرفض');
      if (a === 'done') return handover(x);
      if (a === 'cancel') return askText((x.kind === 'leave' ? 'إلغاء الاستئذان — ' : 'إلغاء النداء — ') + x.student, ['أُرسل بالخطأ', 'طلب ولي الأمر'], v => send('act', { ...ref(x), act: 'cancel', note: v }, 'أُلغي'), true, '✓ تأكيد الإلغاء');
      btn.disabled = true;
      await send('act', { ...ref(x), act: a }, a === 'approve' ? 'تمت الموافقة — أُطلق النداء' : a === 'recall' ? '⚡ أُرسل الاستعجال' : a === 'release' ? 'سُجّل خروج الطالب' : '📣 أُرسل النداء');
      if (btn.isConnected) btn.disabled = false;
    }
    function askText(title, quick, done, optional, label) {
      const m = sheet(title, `<div class="gk-step">السبب${optional ? ' (اختياري)' : ''}</div><div class="gk-chips">${quick.map(q => `<button class="gk-chip" data-q>${esc(q)}</button>`).join('')}</div><input class="gk-in" id="atx" maxlength="300" aria-label="السبب">`, `<button class="gk-btn r" id="atok" style="flex:2">${label || 'تأكيد'}</button><button class="gk-btn w" id="atno" style="flex:1">تراجع</button>`);
      const i = m.el.querySelector('#atx'); m.el.querySelectorAll('[data-q]').forEach(b => b.onclick = () => i.value = b.textContent);
      m.el.querySelector('#atno').onclick = m.close;
      m.el.querySelector('#atok').onclick = () => { const v = i.value.trim(); if (!v && !optional) return toast('اكتب السبب', 'err'); m.close(); done(v); };
    }

    /* ---------- المستلمون: الأب، الأم، المفوضون ---------- */
    async function people(sid) { try { return await raw('student', { id: sid }); } catch (_) { return { delegates: [] }; } }
    const PC = () => (B && B.people) || {};
    const QUICK = () => (PC().quick && PC().quick.length) ? PC().quick : ['الأب', 'الأم', 'السائق'];
    const RELS = () => (PC().rels && PC().rels.length) ? PC().rels : ['عم', 'خال', 'أخ', 'جد', 'سائق', 'قريب'];
    const dayAr = d => { try { return new Date(d + 'T12:00:00').toLocaleDateString('ar-SA-u-ca-gregory', { day: 'numeric', month: 'long' }); } catch (_) { return d; } };
    function personCards(info, cur) {
      const ICO = { 'الأب': '👨', 'الأم': '👩', 'السائق': '🚗' };
      const L = QUICK().map(n => [n, n === 'الأب' ? info.guardian || '' : '', ICO[n] || '👤']);
      (info.delegates || []).forEach(d => L.push([d.name, (d.relation || 'مفوض') + (d.until ? ' · حتى ' + dayAr(d.until) : ''), d.photo]));
      (info.recent || []).forEach(n => { if (!L.some(q => q[0] === n)) L.push([n, 'استلم سابقاً', '🕘']); });
      if (cur && !L.some(q => q[0] === cur)) L.push([cur, 'المختار', '👤']);
      return L.map(([n, sub, ic]) => `<button class="gk-p" data-p="${esc(n)}" aria-pressed="${cur === n}">${String(ic || '').startsWith('data:image/') ? `<img src="${esc(ic)}" alt="صورة ${esc(n)}">` : `<span class="gk-av" aria-hidden="true">${ic || '👤'}</span>`}<b>${esc(n)}</b><small>${esc(sub)}</small></button>`).join('')
        + '<button class="gk-p" data-other><span class="gk-av" aria-hidden="true">➕</span><b>شخص آخر</b><small>اسم وصلة قرابة</small></button>';
    }
    function bindPeople(el, set, other) {
      el.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { el.querySelectorAll('[data-p]').forEach(q => q.setAttribute('aria-pressed', q === b)); set(b.dataset.p); });
      const o = el.querySelector('[data-other]'); if (o) o.onclick = () => other && other();
    }
    // صورة مربعة صغيرة من الملف أو الكاميرا
    function photoPick(input, view, done) {
      input.onchange = e => { const f = e.target.files[0]; if (!f) return; const im = new Image(); im.onload = () => { const c = document.createElement('canvas'), n = Math.min(im.naturalWidth, im.naturalHeight); c.width = c.height = 240; c.getContext('2d').drawImage(im, (im.naturalWidth - n) / 2, (im.naturalHeight - n) / 2, n, n, 0, 0, 240, 240); const p = c.toDataURL('image/jpeg', .72); URL.revokeObjectURL(im.src); view.src = p; view.style.display = ''; done(p); }; im.src = URL.createObjectURL(f); };
    }
    const PHOTO = (id, label) => `<label class="gk-btn w" style="display:inline-flex;align-items:center;margin-top:8px">📷 ${label}<input type="file" accept="image/*" id="${id}F" hidden></label> <img id="${id}V" alt="" style="width:56px;height:56px;border-radius:50%;object-fit:cover;vertical-align:middle;display:none">`;
    // شخص آخر: لهذه المرة، أو يُحفظ مفوضاً (دائماً أو حتى تاريخ) بحسب الصلاحية
    function otherPerson(sid, done) {
      const s = sid ? stu(sid) || {} : {}, sibs = sid ? roster.filter(q => q.f && q.f === s.f && q.id !== sid) : [];
      const canSave = !!sid && (can('delegates', s.c) || (!!PC().save && (can('handover', s.c) || can('leave', s.c))));
      const dated = !!(B && B.people);   // الحفظ المؤقت يحتاج تحديث القاعدة
      let rel = '', photo = null, keep = 'once';
      const m = sheet('شخص آخر يستلم' + (s.n ? ' — ' + s.n : ''), `<div class="gk-form"><input class="gk-in" id="opN" placeholder="الاسم الكامل" maxlength="70">
        <div class="gk-step">صلته بالطالب</div><div class="gk-chips">${RELS().map(r => `<button class="gk-chip" data-or aria-pressed="false">${esc(r)}</button>`).join('')}</div>
        <input class="gk-in" id="opP" placeholder="الجوال${PC().phone_req ? '' : ' (اختياري)'}" inputmode="tel" maxlength="20">
        ${canSave ? `<div class="gk-step">الحفظ</div><div class="gk-chips">${[['once', 'هذه المرة فقط'], ['keep', 'حفظ دائماً'], ...(dated ? [['until', 'حتى تاريخ']] : [])].map(([k, n]) => `<button class="gk-chip" data-keep="${k}" aria-pressed="${k === 'once'}">${n}</button>`).join('')}</div>
          <div id="opX" style="display:none"><label id="opUw" style="display:none">ينتهي التفويض في <input class="gk-in" type="date" id="opU"></label>${PHOTO('op', 'صورته')}
            ${sibs.length ? `<label style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox" id="opS" checked style="width:22px;height:22px"> ولإخوته أيضاً (${AR(sibs.length)})</label>` : ''}</div>` : ''}</div>`,
        '<button class="gk-btn g" id="opOk" style="flex:1">✓ اختيار هذا الشخص</button>');
      const q = x => m.el.querySelector(x);
      m.el.querySelectorAll('[data-or]').forEach(b => b.onclick = () => { m.el.querySelectorAll('[data-or]').forEach(z => z.setAttribute('aria-pressed', z === b)); rel = b.textContent; });
      m.el.querySelectorAll('[data-keep]').forEach(b => b.onclick = () => { keep = b.dataset.keep; m.el.querySelectorAll('[data-keep]').forEach(z => z.setAttribute('aria-pressed', z === b)); q('#opX').style.display = keep === 'once' ? 'none' : ''; q('#opUw').style.display = keep === 'until' ? '' : 'none'; });
      if (canSave) photoPick(q('#opF'), q('#opV'), p => photo = p);
      q('#opN').focus();
      q('#opOk').onclick = async e => {
        const name = q('#opN').value.trim(), phone = q('#opP').value.trim();
        if (name.length < 2) return toast('اكتب اسم المستلم', 'err');
        if (!rel) return toast('اختر صلته بالطالب', 'err');
        if (PC().phone_req && phone.replace(/\D/g, '').length < 9) return toast('اكتب رقم الجوال', 'err');
        const until = keep === 'until' ? q('#opU').value : '';
        if (keep === 'until' && !until) return toast('حدّد تاريخ الانتهاء', 'err');
        let label = `${name} (${rel}${keep === 'once' && phone ? ' · ' + phone : ''})`.slice(0, 120);
        if (keep !== 'once') {
          e.currentTarget.disabled = true;
          try { await raw('delegate_save', { student: sid, name, relation: rel, phone, photo, until: until || null, also: q('#opS') && q('#opS').checked ? sibs.map(z => z.id) : [] }); label = name; toast('حُفظ للمرات القادمة', 'ok'); }
          catch (er) { toast('تعذّر الحفظ — سيُسجَّل لهذه المرة', 'err'); }
        }
        m.close(); done(label);
      };
    }
    function handover(x) {
      let person = x.person || '';
      const label = x.kind === 'leave' ? 'إتمام الخروج' : 'تأكيد التسليم';
      const m = sheet(label + ' — ' + x.student, `<p style="margin:0 0 6px">${esc(x.class || '')}${x.kind === 'leave' && x.reason ? ' · ' + esc(x.reason) : ''}</p><div class="gk-step">من استلم الطالب؟</div><div class="gk-dg" id="hoP">${personCards({}, person)}</div><input class="gk-in" id="hoO" placeholder="أو اكتب اسم المستلم" value="${esc(person)}" maxlength="120">`, `<button class="gk-btn g" id="hoOk" style="flex:1">✓ ${label}</button>`);
      const o2 = m.el.querySelector('#hoO'), P = m.el.querySelector('#hoP'), set = v => { person = v; o2.value = v; };
      let inf = {};
      const paint = () => { P.innerHTML = personCards(inf, person); bindPeople(P, set, () => otherPerson(x.student_id, v => { set(v); load(); })); };
      const load = () => people(x.student_id).then(i => { if (!P.isConnected) return; inf = i; paint(); });
      paint(); load(); o2.oninput = () => person = o2.value;
      m.el.querySelector('#hoOk').onclick = async () => { if (!person.trim() && (B.flow || {}).need_person !== false) return toast('اختر المستلم', 'err'); m.close(); await send('act', { ...ref(x), act: 'done', person: person.trim() }, '🤝 وُثّق التسليم'); };
    }
    function info(x) {
      const T = (x.trail || []).map(t => `<li><b>${esc(hm(t.at))}</b><span>${(ST[t.st] || ['', ''])[1]} ${(ST[t.st] || [t.st])[0]}${t.name ? ' — ' + esc(t.name) : ''}${t.note ? ` <small style="color:#52627d">(${esc(t.note)})</small>` : ''}</span></li>`).join('');
      const m = sheet(x.student, `<p style="margin:0">${esc(x.class || '')} · ${x.kind === 'leave' ? 'استئذان' : 'انصراف'}${x.gate ? ' · 🚪 ' + esc(x.gate) : ''}${x.person ? ' · المستلم: ' + esc(x.person) : ''}</p>${lessonLine(x)}<ul class="gk-trail">${T}</ul><div id="inD"><div class="gk-empty">جارٍ تحميل المفوضين…</div></div>`);
      delegates(m.el.querySelector('#inD'), x.student_id);
    }
    async function delegates(el, sid) {
      const i = await people(sid); if (!el.isConnected) return;
      const edit = can('delegates', (stu(sid) || {}).c), s = stu(sid) || {}, sibs = roster.filter(q => q.f && q.f === s.f && q.id !== sid);
      el.innerHTML = `${i.phone ? `<p>📞 ولي الأمر: <a href="tel:${esc(i.phone)}" dir="ltr">${esc(i.phone)}</a></p>` : ''}<div class="gk-step">المفوضون بالاستلام</div><div class="gk-dg">${(i.delegates || []).map(d => `<div class="gk-p">${d.photo ? `<img src="${esc(d.photo)}" alt="صورة ${esc(d.name)}">` : '<span class="gk-av">👤</span>'}<b>${esc(d.name)}</b><small>${esc(d.relation || '')}${d.phone ? ' · ' + esc(d.phone) : ''}${d.until ? ' · حتى ' + esc(dayAr(d.until)) : ''}</small>${edit ? `<button class="gk-chip" data-dd="${d.id}">حذف</button>` : ''}</div>`).join('') || '<div class="gk-empty">لا مفوضين مسجلين</div>'}</div>
        ${edit ? `<div class="gk-form"><div class="gk-step">إضافة مفوض</div><input class="gk-in" id="dgN" placeholder="الاسم الكامل" maxlength="120"><div class="gk-chips">${RELS().map(r => `<button class="gk-chip" data-rel aria-pressed="false">${esc(r)}</button>`).join('')}</div><input class="gk-in" id="dgP" placeholder="الجوال (اختياري)" inputmode="tel" maxlength="20">
          ${PHOTO('dg', 'صورة المفوض')}
          ${sibs.length ? `<label style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox" id="dgS" checked style="width:22px;height:22px"> أضِفه أيضاً لإخوته (${AR(sibs.length)})</label>` : ''}<div style="margin-top:8px"><button class="gk-btn g" id="dgOk">حفظ المفوض</button></div></div>` : ''}`;
      if (!edit) return;
      let photo = null, rel = '';
      el.querySelectorAll('[data-rel]').forEach(b => b.onclick = () => { el.querySelectorAll('[data-rel]').forEach(q => q.setAttribute('aria-pressed', q === b)); rel = b.textContent; });
      photoPick(el.querySelector('#dgF'), el.querySelector('#dgV'), p => photo = p);
      el.querySelector('#dgOk').onclick = async ev => { ev.currentTarget.disabled = true; try { await raw('delegate_save', { student: sid, name: el.querySelector('#dgN').value.trim(), relation: rel, phone: el.querySelector('#dgP').value.trim(), photo, also: el.querySelector('#dgS') && el.querySelector('#dgS').checked ? sibs.map(q => q.id) : [] }); toast('حُفظ المفوض', 'ok'); delegates(el, sid); } catch (e) { toast(e.message, 'err'); ev.target.disabled = false; } };
      el.querySelectorAll('[data-dd]').forEach(b => b.onclick = async () => { try { await raw('delegate_del', { id: b.dataset.dd }); delegates(el, sid); } catch (e) { toast(e.message, 'err'); } });
    }

    /* ---------- استئذان جديد ---------- */
    let lv = { ids: [], person: '', reason: '', other: '' };
    function leaveForm() {
      const box = $('#gkB'); box.dataset.v = 'leave';
      const picked = lv.ids.map(stu).filter(Boolean);
      box.innerHTML = `<div class="gk-form"><div class="gk-step">١ · الطالب</div>
          <div class="gk-chips">${picked.map(s => `<button class="gk-chip" aria-pressed="true" data-un="${s.id}">${esc(s.n)} · ${esc(cls(s.c).name || '')} ✕</button>`).join('')}<button class="gk-btn w sm" id="lvPick">🔎 ${picked.length ? 'إضافة / تغيير' : 'اختيار الطالب'}</button></div>
          <div class="gk-step">٢ · المستلم</div><div class="gk-dg" id="lvP">${personCards({}, lv.person)}</div><input class="gk-in" id="lvO" placeholder="أو اكتب اسم المستلم" value="${esc(lv.person)}" maxlength="120">
          ${picked.length && can('delegates') ? '<button class="gk-btn w sm" id="lvDg" style="margin-top:6px">المفوضون وصورهم</button>' : ''}
          <div class="gk-step">٣ · السبب</div><div class="gk-chips">${B.reasons.map(r => `<button class="gk-chip" data-rs="${esc(r)}" aria-pressed="${lv.reason === r}">${esc(r)}</button>`).join('')}</div><input class="gk-in" id="lvN" placeholder="تفاصيل (اختياري)" value="${esc(lv.other)}" maxlength="160">
          <div style="margin-top:12px"><button class="gk-btn g" id="lvGo" style="width:100%;min-height:60px;font-size:19px">${can('approve') ? '✓ اعتماد الاستئذان وإرسال النداء' : B.direct ? '📣 تسجيل الاستئذان' : '📨 إرسال طلب موافقة'}</button></div></div>`;
      const P = box.querySelector('#lvP'), O = box.querySelector('#lvO'), set = v => { lv.person = v; O.value = v; };
      const other = () => otherPerson((picked[0] || {}).id, v => { lv.person = v; leaveForm(); });
      bindPeople(P, set, other); O.oninput = () => lv.person = O.value; box.querySelector('#lvN').oninput = e => lv.other = e.target.value;
      if (picked.length) people(picked[0].id).then(i => { if (!P.isConnected) return; P.innerHTML = personCards(i, lv.person); bindPeople(P, set, other); });
      box.querySelector('#lvPick').onclick = () => { unlock(); picker({ title: 'اختيار الطالب للاستئذان', ok: n => `اختيار (${AR(n)})`, done: ids => { lv.ids = ids; leaveForm(); } }); };
      box.querySelectorAll('[data-un]').forEach(b => b.onclick = () => { lv.ids = lv.ids.filter(i => i !== b.dataset.un); leaveForm(); });
      box.querySelectorAll('[data-rs]').forEach(b => b.onclick = () => { lv.reason = b.dataset.rs; box.querySelectorAll('[data-rs]').forEach(q => q.setAttribute('aria-pressed', q === b)); });
      const dg = box.querySelector('#lvDg'); if (dg) dg.onclick = () => { const m = sheet('المفوضون — ' + picked[0].n, '<div id="dgW"></div>', '', () => tab === 'leave' && leaveForm()); delegates(m.el.querySelector('#dgW'), picked[0].id); };
      box.querySelector('#lvGo').onclick = async e => {
        if (!lv.ids.length) return toast('اختر الطالب', 'err'); if (!lv.person.trim()) return toast('اختر المستلم', 'err'); if (!lv.reason) return toast('اختر السبب', 'err');
        e.currentTarget.disabled = true;
        const r = await send('leave', { items: lv.ids.map(id => ({ student: id, cid: uid() })), gate, person: lv.person.trim(), reason: lv.reason + (lv.other.trim() ? ' — ' + lv.other.trim() : '') });
        if (r) { const open = (r.items || []).filter(i => i.res === 'open'); if (open.length) toast('يوجد طلب مفتوح لبعض الطلاب', 'err'); else if (!r.queued) toast((r.items || []).some(i => i.res === 'requested') ? '📨 أُرسل طلب الموافقة' : 'اعتُمد وأُطلق النداء', 'ok'); lv = { ids: [], person: '', reason: '', other: '' }; tab = 'live'; filt = 'open'; shell(); }
        else leaveForm();
      };
    }

    /* ---------- الإحصاءات التفاعلية ---------- */
    let range = 'today', from = '', to = '', data = null, pick = null;
    const iso = d => new Date(d + 3 * 36e5).toISOString().slice(0, 10);
    async function stats() {
      const box = $('#gkB'); box.dataset.v = 'stats';
      const t = iso(now()); if (range === 'today') from = to = t; else if (range !== 'custom') { to = t; from = iso(now() - (range === 'week' ? 6 : 29) * 864e5); }
      box.innerHTML = '<div class="gk-empty"><i>⏳</i>جارٍ التحميل…</div>';
      try { data = (await raw('range', { from, to })).rows; } catch (e) { box.innerHTML = `<div class="gk-empty">${esc(isNet(e) ? 'الإحصاءات تحتاج اتصالاً' : e.message)}</div>`; return; }
      await needLessons(data.map(x => x.day));
      pick = pick || { k: 'all' }; drawStats();
    }
    const lateRow = x => x.called_at && !['rejected', 'cancelled'].includes(x.status) && ((x.done_at ? new Date(x.done_at) : x.day === iso(now()) ? now() : new Date(x.called_at)) - new Date(x.called_at)) >= B.late * 60000;
    const isDone = x => ['done', 'handed'].includes(x.status);
    const who = (x, st) => ((x.trail || []).find(q => q.st === st) || {}).name || '';
    const DIM = { class: ['حسب الفصل', x => x.class || '—'], section: ['حسب القسم', x => secName(x.section_id) || '—'], gate: ['حسب البوابة', x => x.gate || 'بلا تحديد'], hour: ['حسب ساعة النداء', x => x.called_at ? new Date(x.called_at).toLocaleTimeString('ar-SA', { hour: 'numeric' }) : null], caller: ['من أرسل النداء', x => who(x, 'called') || null], taker: ['من وثّق التسليم', x => who(x, 'done') || who(x, 'handed') || null], reason: ['أسباب الاستئذان', x => x.kind === 'leave' ? String(x.reason || '—').split(' — ')[0] : null] };
    const KF = { all: ['كل الطلبات', () => true, ''], dismiss: ['انصراف', x => x.kind === 'dismiss', 'call'], leave: ['استئذان', x => x.kind === 'leave', 'wait'], done: ['اكتمل', isDone, 'done'], open: ['لم يُغلق', x => OPEN.includes(x.status), 'call'], late: ['تأخر', lateRow, 'late'], rejected: ['مرفوض', x => x.status === 'rejected', 'late'] };
    const picked = () => pick.k ? data.filter(KF[pick.k][1]) : data.filter(x => DIM[pick.dim][1](x) === pick.val);
    const mins = ms => ms == null ? '' : Math.round(ms / 6000) / 10;
    /* تقرير الأسرع تجاوباً: متوسط زمن كل شخص أو فصل في مرحلته */
    const SPEED = {
      out: ['إرسال الطالب من الفصل', 'المعلم / المرسل', 'من النداء حتى خروج الطالب', x => [(step(x, 'released') || {}).name, gap(x.called_at, outAt(x))]],
      hand: ['التسليم عند البوابة', 'من سلّم', 'من خروج الطالب (أو النداء) حتى الاستلام', x => [(step(x, 'done', 'handed') || {}).name, gap(outAt(x) || x.called_at, doneAt(x))]],
      call: ['الموافقة والنداء', 'من وافق / نادى', 'من الطلب حتى النداء (دون النداء المباشر)', x => { const t = gap(x.at, x.called_at); return [(step(x, 'approved') || step(x, 'called') || {}).name, t >= 3000 ? t : null]; }],
      cls: ['الفصول الأسرع', 'الفصل', 'من النداء حتى خروج الطالب', x => [x.class, gap(x.called_at, outAt(x))]],
      gate: ['البوابات', 'البوابة', 'من الطلب حتى الاستلام', x => [x.gate || 'بلا تحديد', total(x)]],
    };
    let speed = 'out';
    const speedRows = () => { const G = new Map(), f = SPEED[speed][3]; data.forEach(x => { const [n, t] = f(x); if (!n || t == null) return; const g = G.get(n) || { n, c: 0, sum: 0, min: t, max: t }; g.c++; g.sum += t; g.min = Math.min(g.min, t); g.max = Math.max(g.max, t); G.set(n, g); }); return [...G.values()].map(g => ({ ...g, avg: g.sum / g.c })).sort((a, b) => a.avg - b.avg || b.c - a.c); };
    const speedTable = R => `<table class="gk-rank"><thead><tr><th>#</th><th>${SPEED[speed][1]}</th><th>العدد</th><th>المتوسط</th><th>الأسرع</th><th>الأطول</th></tr></thead><tbody>${R.slice(0, 50).map((g, i) => `<tr><td>${['🥇', '🥈', '🥉'][i] || AR(i + 1)}</td><td>${esc(g.n)}</td><td>${AR(g.c)}</td><td>${tx(g.avg)}</td><td>${tx(g.min)}</td><td>${tx(g.max)}</td></tr>`).join('') || '<tr><td colspan="6">لا بيانات كافية في هذه الفترة</td></tr>'}</tbody></table>`;
    const sheetRows = L => L.map(x => ({ 'اليوم': x.day, 'الطالب': x.student, 'الفصل': x.class, 'الحصة': (lessonOf(x) || {}).period || '', 'معلم الحصة': (lessonOf(x) || {}).teacher || '', 'القسم': secName(x.section_id), 'النوع': x.kind === 'leave' ? 'استئذان' : 'انصراف', 'البوابة': x.gate || '', 'السبب': x.kind === 'leave' ? x.reason || '' : '', 'المستلم': x.person || '', 'الحالة': (ST[x.status] || [x.status])[0], 'وقت الطلب': hm(x.at), 'من أرسل النداء': who(x, 'called'), 'وقت النداء': x.called_at ? hm(x.called_at) : '', 'وقت الخروج من الفصل': x.released_at ? hm(x.released_at) : '', 'وقت التسليم': x.done_at ? hm(x.done_at) : '', 'من وثّق التسليم': who(x, 'done') || who(x, 'handed'), 'دقائق من الطلب حتى الاستلام': mins(total(x)), 'دقائق الطلب ← النداء': mins(gap(x.at, x.called_at)), 'دقائق النداء ← الخروج': mins(gap(x.called_at, outAt(x))), 'دقائق الخروج ← الاستلام': mins(gap(outAt(x), doneAt(x))), 'دقائق الانتظار': mins(gap(x.called_at, doneAt(x))), 'تأخر': lateRow(x) ? 'نعم' : '', 'إعادات النداء': x.recalls || 0 }));
    function exportRows(L) {
      if (!L.length) return toast('لا بيانات', 'err');
      const R = sheetRows(L), name = `النداء ${from}${to !== from ? ' - ' + to : ''}`;
      if (W.XLSX) { const ws = XLSX.utils.json_to_sheet(R); ws['!views'] = [{ RTL: true }]; ws['!cols'] = Object.keys(R[0]).map(() => ({ wch: 16 })); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'النداء'); return XLSX.writeFile(wb, name + '.xlsx'); }
      const H = Object.keys(R[0]), csv = '﻿' + [H, ...R.map(r => H.map(h => r[h]))].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = name + '.csv'; a.click();
    }
    const table = L => `<div class="gk-scroll"><table class="gk-tbl"><thead><tr><th>الطالب</th><th>الفصل</th><th>النوع</th><th>الحالة</th><th>الطلب</th><th>النداء</th><th>التسليم</th><th>الطلب ← الاستلام</th><th>المستلم</th></tr></thead><tbody>${L.slice(0, 300).map(x => `<tr class="${lateRow(x) ? 'late' : isDone(x) ? 'done' : ''}"><td><button data-in="${x.id}">${esc(x.student)}</button>${range !== 'today' ? `<div style="font-size:11px;color:#52627d">${esc(x.day)}</div>` : ''}</td><td>${esc(x.class || '')}${(l => l && l.teacher ? `<div style="font-size:11px;color:#52627d">${esc(l.teacher)}</div>` : '')(lessonOf(x))}</td><td>${x.kind === 'leave' ? 'استئذان' : 'انصراف'}</td><td>${(ST[x.status] || [x.status])[0]}</td><td>${hm(x.at)}</td><td>${x.called_at ? hm(x.called_at) : '—'}</td><td>${x.done_at ? hm(x.done_at) : '—'}</td><td>${tx(total(x))}</td><td>${esc(x.person || '—')}</td></tr>`).join('') || '<tr><td colspan="9">لا سجلات</td></tr>'}</tbody></table></div>`;
    function drawStats() {
      const box = $('#gkB'), waits = data.map(total).filter(v => v != null), fast = waits.length ? Math.min(...waits) : null, avg = waits.length ? waits.reduce((a, b) => a + b, 0) / waits.length : null, max = waits.length ? Math.max(...waits) : null;
      const bars = ([dk, [title, f]]) => { const G = new Map(); data.forEach(x => { const v = f(x); if (v == null) return; const g = G.get(v) || { n: 0, late: 0 }; g.n++; if (lateRow(x)) g.late++; G.set(v, g); }); if (!G.size || (dk === 'section' && B.sections.length < 2)) return '';
        let E = [...G.entries()]; if (dk !== 'hour') E.sort((a, b) => b[1].n - a[1].n); const mx = Math.max(...E.map(e => e[1].n));
        return `<div class="gk-box"><h4>${title}</h4>${E.slice(0, 10).map(([v, g]) => `<button class="gk-bar" data-dim="${dk}" data-val="${esc(v)}" aria-pressed="${pick.dim === dk && pick.val === v}"><span title="${esc(v)}">${esc(v)}</span><i><s style="width:${(g.n - g.late) / mx * 100}%"></s><u style="width:${g.late / mx * 100}%"></u></i><b>${AR(g.n)}</b></button>`).join('')}</div>`; };
      const L = picked();
      box.innerHTML = `<div class="gk-chips">${[['today', 'اليوم'], ['week', 'آخر ٧ أيام'], ['month', 'آخر ٣٠ يوماً'], ['custom', 'فترة محددة']].map(([k, n]) => `<button class="gk-chip" data-rg="${k}" aria-pressed="${range === k}">${n}</button>`).join('')}${range === 'custom' ? `<input type="date" class="gk-sel" id="stF" value="${from}" aria-label="من"><input type="date" class="gk-sel" id="stT" value="${to}" aria-label="إلى">` : ''}</div>
        <div class="gk-kpis">${Object.entries(KF).map(([k, [n, f, c]]) => { const v = data.filter(f).length; return `<button class="gk-k ${c} ${k === 'late' && v ? 'hot' : ''}" data-kf="${k}" aria-pressed="${pick.k === k}"><b>${AR(v)}</b>${n}</button>`; }).join('')}
          <div class="gk-k done" style="cursor:default"><b>${avg == null ? '—' : AR(dur(avg))}</b>متوسط الطلب ← الاستلام</div><div class="gk-k done" style="cursor:default"><b>${fast == null ? '—' : AR(dur(fast))}</b>أسرع استلام</div><div class="gk-k" style="cursor:default"><b>${max == null ? '—' : AR(dur(max))}</b>أطول استلام</div></div>
        <div class="gk-legend"><span><i style="background:#2E8B57"></i>ضمن الوقت</span><span><i style="background:#b3261e"></i>تأخر أكثر من ${AR(B.late)} دقائق</span><span>اضغط أي رقم أو شريط لعرض تفاصيله</span></div>
        <div class="gk-box" id="stSpeed"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:6px"><h4 style="margin:0;flex:1">🏆 تقرير الأسرع تجاوباً</h4><button class="gk-btn w sm" id="spX">⬇ Excel</button>${o.printHtml ? '<button class="gk-btn w sm" id="spP">🖨 طباعة</button>' : ''}</div>
          <div class="gk-chips">${Object.entries(SPEED).map(([k, v]) => `<button class="gk-chip" data-sp="${k}" aria-pressed="${speed === k}">${v[0]}</button>`).join('')}</div><div style="font-size:12px;color:#52627d;margin:0 0 6px">يُقاس: ${SPEED[speed][2]} — الترتيب حسب أقل متوسط</div><div class="gk-scroll">${speedTable(speedRows())}</div></div>
        <div class="gk-bars">${Object.entries(DIM).map(bars).join('')}</div>
        <div class="gk-box"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px"><h4 style="margin:0;flex:1">${pick.k ? KF[pick.k][0] : DIM[pick.dim][0] + ': ' + esc(pick.val)} (${AR(L.length)})</h4><button class="gk-btn w sm" id="stX">⬇ Excel</button>${o.printHtml ? '<button class="gk-btn w sm" id="stP">🖨 طباعة</button>' : ''}</div>${table(L)}</div>`;
      box.querySelectorAll('[data-rg]').forEach(b => b.onclick = () => { range = b.dataset.rg; if (range === 'custom') drawStats(); else stats(); });
      ['#stF', '#stT'].forEach(s => { const e = box.querySelector(s); if (e) e.onchange = () => { from = box.querySelector('#stF').value || from; to = box.querySelector('#stT').value || to; stats(); }; });
      box.querySelectorAll('[data-kf]').forEach(b => b.onclick = () => { pick = { k: b.dataset.kf }; drawStats(); });
      box.querySelectorAll('[data-dim]').forEach(b => b.onclick = () => { pick = { dim: b.dataset.dim, val: b.dataset.val }; drawStats(); });
      box.querySelectorAll('[data-in]').forEach(b => b.onclick = () => info(data.find(x => x.id === b.dataset.in)));
      box.querySelector('#stX').onclick = () => exportRows(picked());
      box.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { speed = b.dataset.sp; drawStats(); });
      const spHead = () => ['الترتيب', SPEED[speed][1], 'العدد', 'المتوسط (دقيقة)', 'الأسرع (دقيقة)', 'الأطول (دقيقة)'], spBody = () => speedRows().map((g, i) => [i + 1, g.n, g.c, mins(g.avg), mins(g.min), mins(g.max)]);
      box.querySelector('#spX').onclick = () => { const R = spBody(); if (!R.length) return toast('لا بيانات', 'err'); if (!W.XLSX) return toast('تعذّر التصدير على هذا الجهاز', 'err'); const ws = XLSX.utils.aoa_to_sheet([spHead(), ...R]); ws['!views'] = [{ RTL: true }]; ws['!cols'] = spHead().map(() => ({ wch: 18 })); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'الأسرع تجاوباً'); XLSX.writeFile(wb, `الأسرع تجاوباً ${from}${to !== from ? ' - ' + to : ''}.xlsx`); };
      const sp = box.querySelector('#spP'); if (sp) sp.onclick = () => o.printHtml('الأسرع تجاوباً — ' + SPEED[speed][0], (from === to ? from : from + ' — ' + to) + ' · ' + SPEED[speed][2], `<table class="tbl"><thead><tr>${spHead().map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${spBody().map(r => `<tr>${r.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('') || '<tr><td colspan="6">لا بيانات</td></tr>'}</tbody></table>`);
      const p = box.querySelector('#stP'); if (p) p.onclick = () => o.printHtml('تقرير النداء والاستئذان', from === to ? from : from + ' — ' + to, `<table class="tbl"><thead><tr>${Object.keys(sheetRows(L)[0] || { 'لا بيانات': 1 }).map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${sheetRows(L).map(r => `<tr>${Object.values(r).map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
    }

    boot();
    return { refresh, destroy, open: t => { tab = t; if (B) shell(); }, state: () => ({ B, rows, roster, queue }) };
  }

  W.GateKit = { mount, ST, ERR, sheet, norm, chime: () => tone([880, 1175, 1568]) };
})();
