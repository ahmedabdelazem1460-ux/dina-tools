/* منصة دينا / مدارسيرا — القائمة الجانبية المنظَّمة (أقسام قابلة للطي) + «إدارة النظام» صفحة واحدة
   - لا تحذف أي صفحة ولا تغيّر أي رابط: الأساسي (core.renderNav) يرسم البنود كما هي، وهذه الوحدة تعيد ترتيبها في أقسام.
   - بنود الإدارة (الإدارة، المسميات والصلاحيات، تخصيص صفحة المعلم، التجهيز، النشاط، الأرشيف، المحذوفات، المطوّر، المعلم التجريبي، الدعم)
     تُجمع في بند واحد «إدارة النظام» (V.sysadmin) بصفحة بطاقات، وكل صفحة منها تُظهر شريط تنقّل للعودة والتبديل.
   - مرنة: المالك يعيد تسمية الأقسام وترتيبها وينقل البنود بينها (schools.settings.nav)، وكل مستخدم يحتفظ بما فتحه/طواه على جهازه.
   - الشكل: انتقالات ناعمة للأقسام والصفحات، ويحترم «بدون حركة» وprefers-reduced-motion. */
(function () {
  const A = window.APP, V = window.VIEWS;
  if (!A || !V) return;
  const { S, $, $$, esc, AR, api } = A;
  const own = () => !!(S.me && S.me.is_owner);
  // على المنصة الأم دائماً؛ على المنصات التابعة (دينا) للمالك، ولغيره بعد تفعيل «navgroups» من «تخصيص صفحة المعلم»
  const ON = () => (window.APP_CONFIG || {}).db === 'core' || own() || !!(A.tfeat && A.tfeat('navgroups'));
  A.navOn = ON;

  // ---------- الأقسام الافتراضية ----------
  const SVG = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const GI = {
    today: SVG('<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18"/><path d="M9 15l2 2 4-4"/>'),
    teach: SVG('<path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M8 7h7M8 11h5"/>'),
    assess: SVG('<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>'),
    students: SVG('<path d="M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>'),
    comm: SVG('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>'),
    tt: SVG('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 21V9"/>'),
    quality: SVG('<path d="M12 2l3 6.5 7 .9-5 4.9 1.2 7L12 18l-6.2 3.3L7 14.3 2 9.4l7-.9z"/>'),
    insights: SVG('<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>'),
    platform: SVG('<path d="M3 21h18M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/>'),
    other: SVG('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'),
    sys: SVG('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    chev: SVG('<path d="M6 9l6 6 6-6"/>')
  };
  // لكل قسم لونان (فاتح/داكن) يشترك فيهما الشريط الجانبي والصفحة الرئيسية
  // التنظيم ٢ (2026-12-11): أقسام بعناوين فرعية، كل بند في قسم واحد منطقي، وقسم مستقل للتقارير والتحليلات وآخر لأولياء الأمور
  const DEF_GROUPS = [
    { k: 'today', label: 'اليوم الدراسي', ca: '#3AB1DB', cb: '#005499', keys: ['board', 'tnow', 'attendance', 'standby', 'duty', 'pcall', 'myroom'] },
    { k: 'teach', label: 'التخطيط والتدريس', ca: '#5BC48A', cb: '#2E8B57', keys: ['|الخطط', 'my', 'prep', 'classes', 'perfsub', 'weeks', 'export', '|المحتوى التعليمي', 'library', 'resources', 'enc', 'assistant', '|أدوات الفصل', 'wboard', 'slides', 'poll', 'games', 'labs'] },
    { k: 'assess', label: 'الاختبارات والتقييم', ca: '#C2AEEB', cb: '#7E62C2', keys: ['hwf', 'assess', 'qbank', 'bankhub', 'xsch', 'lijan', 'records'] },
    { k: 'students', label: 'شؤون الطلاب', ca: '#F2C66D', cb: '#C98A12', keys: ['|بيانات الطلاب', 'stumgmt', 's360', 'stucodes', '|السلوك والتوجيه', 'bhadmin', 'refer', 'deputy', 'counsel', 'clarify', '|الرعاية والمقاييس', 'compass', 'gifted'] },
    { k: 'comm', label: 'أولياء الأمور والتواصل', ca: '#84B7E3', cb: '#082B5A', keys: ['notify', 'pmsg', 'preq', 'posts', 'pitems', 'pview'] },
    { k: 'tt', label: 'الجداول والأنصبة', ca: '#5ED0C9', cb: '#0D8A85', keys: ['studio', 'timetable', 'ttviews', 'nisab', 'plan', 'builder'] },
    { k: 'quality', label: 'الإشراف والجودة', ca: '#F09A8E', cb: '#D0564A', keys: ['|المتابعة والإشراف', 'dash', 'track', 'supervision', 'visits', 'forms', 'myforms', 'myreports', '|شؤون الموظفين', 'accountability', 'mytasks', 'staffwork', 'hr'] },
    { k: 'insights', label: 'التقارير والتحليلات', ca: '#8FB8F0', cb: '#2F5FA8', keys: ['reports', 'analysis', 'noor'] },
    { k: 'platform', label: 'لوحة المنصة', ca: '#9AA9BC', cb: '#40526A', keys: ['schools'] }
  ];
  const TOP = ['home'];                       // تبقى بلا قسم أعلى القائمة
  // بنود «إدارة النظام» ووصف كل بطاقة
  const HUB = [
    ['admin', 'المستخدمون والهيكل', 'الأقسام والفصول والمعلمون والأسابيع والفصول الدراسية'],
    ['roles', 'المسميات والصلاحيات', 'الأدوار وما يراه كل مسمّى وما يستطيع فعله'],
    ['secgroups', 'تجميع الأقسام والصلاحيات', 'أي الأقسام تُجمع معاً، ومن يرى أقساماً أخرى'],
    ['tui', 'تخصيص صفحة المعلم', 'الميزات الظاهرة للمعلمين وصفحتهم الرئيسية'],
    ['setup', 'تجهيز المدرسة والهوية', 'الاسم والشعار والألوان واستيراد المعلمين والطلاب'],
    ['activity', 'النشاط والدخول', 'سجل العمليات وآخر دخول لكل مستخدم'],
    ['archive', 'الأرشيف', 'الأسابيع والخطط المؤرشفة'],
    ['trash', 'المحذوفات', 'استعادة ما حُذف خلال فترة الحفظ'],
    ['support', 'الدعم الفني والبلاغات', 'إرسال بلاغ أو اقتراح ومتابعة الرد'],
    ['testt', 'المعلم التجريبي', 'تجربة المنصة كما يراها المعلم'],
    ['dev', 'لوحة المطوّر', 'التصفح بحساب مستخدم آخر والأدوات التقنية']
  ];
  const HUB_KEYS = HUB.map(h => h[0]);

  // ---------- الإعدادات: للمدرسة (المالك) + لكل مستخدم ----------
  const cfg = () => ((S.school || {}).settings || {}).nav || {};
  const LSK = 'ng_open';
  const openSet = () => { try { return new Set(JSON.parse(localStorage.getItem(LSK) || '[]')); } catch (_) { return new Set(); } };
  const saveOpen = s => { try { localStorage.setItem(LSK, JSON.stringify([...s])); } catch (_) { } };
  const mode = () => cfg().mode || 'multi'; // multi: عدة أقسام مفتوحة | one: قسم واحد

  // ترتيب محفوظ قديم + أقسام أُضيفت بعده: القسم الجديد يأخذ مكانه الافتراضي بعد سابقه لا آخر القائمة
  function mergeOrder(saved) {
    const ord = saved.filter(k => DEF_GROUPS.some(g => g.k === k));
    DEF_GROUPS.forEach((g, i) => { if (ord.includes(g.k)) return; const prev = DEF_GROUPS.slice(0, i).reverse().find(x => ord.includes(x.k)); ord.splice(prev ? ord.indexOf(prev.k) + 1 : 0, 0, g.k); });
    return ord;
  }
  function groups() {
    const c = cfg(), lab = c.labels || {}, hid = c.hidden || [], mv = c.move || {};
    let gs = DEF_GROUPS.map(g => ({ ...g, label: lab[g.k] || g.label, keys: g.keys.filter(k => k[0] === '|' || !mv[k]) }));
    Object.entries(mv).forEach(([k, gk]) => { const g = gs.find(x => x.k === gk); if (g && !g.keys.includes(k)) g.keys.push(k); });
    if (Array.isArray(c.order)) { const ord = mergeOrder(c.order); gs.sort((a, b) => ord.indexOf(a.k) - ord.indexOf(b.k)); }
    return gs.filter(g => !hid.includes(g.k));
  }
  // يستثني «إدارة النظام» نفسه: ظهوره يعتمد على هذه القائمة، وكان حسابه يستدعي نفسه بلا نهاية حتى يمتلئ المكدس (أثقل ما في فتح المنصة)
  const visibleNav = () => (A.NAV || []).filter(n => { if (n[0] === 'sysadmin') return false; try { return A.navOK(n); } catch (_) { return false; } });
  const hubVisible = () => { const ok = visibleNav().map(n => n[0]); return HUB.filter(h => ok.includes(h[0])); };
  const hubOn = () => hubVisible().length >= 2;

  // ---------- بند «إدارة النظام» ----------
  if (A.I && !A.I.sysadmin) A.I.sysadmin = GI.sys;
  if (A.NAV && !A.NAV.some(n => n[0] === 'sysadmin')) A.NAV.push(['sysadmin', 'إدارة النظام', () => ON() && hubOn()]);

  // ---------- الأنماط ----------
  const css = document.createElement('style'); css.id = 'ng-css';
  css.textContent = `
  .nav .ng-g{display:flex;flex-direction:column}
  .nav .ng-h{display:flex;align-items:center;gap:10px;width:100%;border:0;background:none;font:inherit;font-weight:800;color:var(--muted);padding:10px 12px;border-radius:12px;cursor:pointer;text-align:start;letter-spacing:.1px;transition:background .18s,color .18s}
  .nav .ng-h:hover{background:var(--pale);color:var(--navy)}
  .nav .ng-h:focus-visible{outline:3px solid var(--sky);outline-offset:1px}
  .nav .ng-h svg{width:20px;height:20px;flex:none}
  .nav .ng-h>svg:first-child{color:var(--gc,currentColor)}
  body[data-th]:not([data-th=classic]) .nav .ng-g[style] .ng-in>a:not(.on) svg{--ic1:var(--gca);--ic2:var(--gc)}
  body[data-th]:not([data-th=classic]) .nav .ng-g[style] .ng-in>a:not(.on):hover svg{box-shadow:0 8px 14px -6px var(--gc)}
  .nav .ng-g.has-on>.ng-in,.nav .ng-g.has-on .ng-in{border-inline-start-color:var(--gc,var(--border))}
  .nav .ng-h .ng-l{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .nav .ng-h .ng-c{margin-inline-start:auto;width:18px;height:18px;transition:transform .25s cubic-bezier(.2,.8,.2,1)}
  .nav .ng-g.open>.ng-h .ng-c{transform:rotate(180deg)}
  .nav .ng-g.has-on>.ng-h{color:var(--navy)}
  .nav .ng-h .ng-n{background:#C4321F;color:#fff;border-radius:10px;font-size:11px;min-width:18px;height:18px;display:none;place-items:center;padding:0 5px}
  .nav .ng-g:not(.open)>.ng-h .ng-n:not(:empty){display:grid}
  .nav .ng-b{display:grid;grid-template-rows:0fr;transition:grid-template-rows .28s cubic-bezier(.2,.8,.2,1)}
  .nav .ng-g.open>.ng-b{grid-template-rows:1fr}
  .nav .ng-b>.ng-in{overflow:hidden;min-height:0;display:flex;flex-direction:column;gap:2px;padding-inline-start:10px;margin-inline-start:12px;border-inline-start:2px solid var(--border)}
  .nav .ng-g.open>.ng-b>.ng-in{padding-block:2px 6px}
  .nav .ng-in>a{opacity:0;transform:translateX(6px);transition:opacity .22s,transform .22s,background .18s}
  [dir=rtl] .nav .ng-in>a{transform:translateX(-6px)}
  .nav .ng-g.open .ng-in>a{opacity:1;transform:none}
  .nav .ng-sub{font-size:11px;font-weight:800;color:var(--muted);opacity:.85;padding:8px 12px 2px;letter-spacing:.2px}
  .nav .ng-sep{height:1px;background:var(--border);margin:6px 8px}
  body.ui-side .nav{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
  body.ui-side.side-icons .nav .ng-h,body.ui-side.side-auto:not(:has(.nav:hover)):not(:has(.nav:focus-within)) .nav .ng-h,body.ui-side.side-icons .nav .ng-sub,body.ui-side.side-auto:not(:has(.nav:hover)):not(:has(.nav:focus-within)) .nav .ng-sub{display:none}
  body.ui-side.side-icons .nav .ng-b,body.ui-side.side-auto:not(:has(.nav:hover)):not(:has(.nav:focus-within)) .nav .ng-b{grid-template-rows:1fr}
  body.ui-side.side-icons .nav .ng-in,body.ui-side.side-auto:not(:has(.nav:hover)):not(:has(.nav:focus-within)) .nav .ng-in{border:0;margin:0;padding:0}
  body.ui-side.side-icons .nav .ng-in>a,body.ui-side.side-auto:not(:has(.nav:hover)):not(:has(.nav:focus-within)) .nav .ng-in>a{opacity:1;transform:none}
  body:not(.ui-side) .nav .ng-g{position:relative}
  body:not(.ui-side) .nav .ng-h{white-space:nowrap;padding:10px 12px;border:1px solid var(--border);background:rgba(255,255,255,.6)}
  body:not(.ui-side) .nav .ng-b{position:absolute;top:calc(100% + 6px);inset-inline-start:0;z-index:40;min-width:240px;background:var(--card,#fff);border-radius:14px;box-shadow:0 18px 40px -18px rgba(8,43,90,.45);border:1px solid var(--border)}
  body:not(.ui-side) .nav .ng-g:not(.open)>.ng-b{visibility:hidden}
  body:not(.ui-side) .nav .ng-b>.ng-in{border:0;margin:0;padding:6px}
  .ng-crumb{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 14px;padding:8px 10px;border-radius:14px;background:var(--card,#fff);border:1px solid var(--border);animation:ngIn .3s ease both}
  .ng-crumb .ng-back{display:inline-flex;align-items:center;gap:6px;font-weight:800;color:var(--navy);text-decoration:none;padding:6px 10px;border-radius:10px;background:var(--pale)}
  .ng-crumb .ng-back svg{width:16px;height:16px}
  .ng-crumb .ng-chips{display:flex;flex-wrap:wrap;gap:6px}
  .ng-crumb .ng-chips a{font-size:13px;font-weight:700;color:var(--muted);text-decoration:none;padding:6px 10px;border-radius:999px;border:1px solid var(--border);transition:background .18s,color .18s}
  .ng-crumb .ng-chips a:hover{background:var(--pale);color:var(--navy)}
  .ng-crumb .ng-chips a.on{background:var(--navy);border-color:var(--navy);color:#fff}
  .ng-crumb a:focus-visible{outline:3px solid var(--sky);outline-offset:2px}
  .sa-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px}
  .sa-card{display:flex;gap:12px;align-items:flex-start;padding:16px;border-radius:18px;background:var(--card,#fff);border:1px solid var(--border);text-decoration:none;color:var(--ink);transition:transform .22s cubic-bezier(.2,.8,.2,1),box-shadow .22s,border-color .22s;animation:ngIn .35s ease both}
  .sa-card:hover{transform:translateY(-3px);box-shadow:0 18px 34px -20px rgba(8,43,90,.5);border-color:var(--sky)}
  .sa-card:focus-visible{outline:3px solid var(--sky);outline-offset:2px}
  .sa-card .sa-i{flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;color:#fff;background:linear-gradient(145deg,var(--sky),var(--blue));box-shadow:0 8px 16px -10px rgba(8,43,90,.8)}
  .sa-card .sa-i svg{width:22px;height:22px}
  .sa-card b{display:block;font-size:15px;margin-bottom:3px}.sa-card span{font-size:13px;color:var(--muted);line-height:1.6}
  .sa-card.sa-x .sa-i{background:linear-gradient(145deg,#F2C66D,#C98A12)}
  .ng-ed .ng-er{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto auto;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--border)}
  .ng-ed .ng-er:last-child{border:0}
  .ng-ed .ng-mv{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;align-items:center;padding:4px 0}
  @media (min-width:1181px) and (max-width:1600px){.top .ttl{min-width:0;flex:0 1 auto;overflow:hidden}.top .ttl,.top .ttl small{text-overflow:ellipsis;overflow:hidden}.top .pick{min-width:0;flex:0 1 auto}.top .pick select{min-width:0;max-width:170px}.top #ub{min-width:0;flex:0 1 auto}.top #ub .small{max-width:90px!important}}
  @media (min-width:1181px) and (max-width:1440px){.top .pick label{display:none}.top .ttl small{display:none}}
  @keyframes ngIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
  main.ng-enter>*{animation:ngIn .32s cubic-bezier(.2,.8,.2,1) both}
  main.ng-enter>*:nth-child(2){animation-delay:.04s}main.ng-enter>*:nth-child(3){animation-delay:.08s}main.ng-enter>*:nth-child(n+4){animation-delay:.11s}
  .sa-grid .sa-card:nth-child(2){animation-delay:.03s}.sa-grid .sa-card:nth-child(3){animation-delay:.06s}.sa-grid .sa-card:nth-child(4){animation-delay:.09s}.sa-grid .sa-card:nth-child(n+5){animation-delay:.12s}
  body.no-motion .nav .ng-b,body.no-motion .nav .ng-in>a,body.no-motion .nav .ng-c,body.no-motion main.ng-enter>*,body.no-motion .sa-card,body.no-motion .ng-crumb{transition:none!important;animation:none!important}
  @media (prefers-reduced-motion:reduce){.nav .ng-b,.nav .ng-in>a,.nav .ng-c,main.ng-enter>*,.sa-card,.ng-crumb{transition:none!important;animation:none!important}}
  .sheet .ng-sh{grid-column:1/-1;font-size:12px;font-weight:800;color:var(--muted);padding:10px 4px 2px;border-top:1px solid var(--border);margin-top:4px}
  .sheet .ng-sh:first-child{border:0;margin:0}`;
  document.head.appendChild(css);

  // ---------- بناء القائمة ----------
  let busy = false;
  function regroup() {
    const nav = $('#nav'); if (!nav || busy || !ON()) return;
    const flat = [...nav.children].filter(e => e.tagName === 'A' && !e.dataset.ngd && /^#\//.test(e.getAttribute('href') || ''));
    if (!flat.length) return;                       // سبق التنظيم ولم يُعد الأساسي الرسم
    busy = true;
    try {
      const byKey = {}; flat.forEach(a => { byKey[a.getAttribute('href').slice(2)] = a; });
      const used = new Set(), hub = hubOn(), cur = S.view;
      const frag = document.createDocumentFragment();
      const placed = new Set();
      const take = k => { const a = byKey[k]; if (a && !used.has(k)) { used.add(k); placed.add(a); return a; } return null; };
      TOP.forEach(k => { const a = take(k); if (a) frag.appendChild(a); });
      if (hub) HUB_KEYS.forEach(k => used.add(k));
      const isOn = k => k === cur || (k === 'sysadmin' && hub && HUB_KEYS.includes(cur));
      const op = openSet(), first = !localStorage.getItem(LSK);
      const build = (g, items, icon) => {
        const wrap = document.createElement('div'); wrap.className = 'ng-g'; wrap.dataset.g = g.k;
        const onHere = items.some(x => x.tagName === 'A' && isOn(x.getAttribute('href').slice(2)));
        const open = onHere || op.has(g.k) || (first && g.k === 'today');
        wrap.classList.toggle('open', open); wrap.classList.toggle('has-on', onHere);
        const cnt = items.reduce((s, x) => s + (x.querySelector && x.querySelector('.cnt') ? (+(x.querySelector('.cnt').textContent.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))) || 0) : 0), 0);
        const id = 'ngb-' + g.k;
        if (g.cb) { wrap.style.setProperty('--gc', g.cb); wrap.style.setProperty('--gca', g.ca || g.cb); }
        wrap.innerHTML = `<button type="button" class="ng-h" aria-expanded="${open}" aria-controls="${id}" title="${esc(g.label)}">${icon || GI[g.k] || GI.other}<span class="ng-l">${esc(g.label)}</span><span class="ng-n" aria-label="عناصر تحتاج إجراء">${cnt ? AR(cnt) : ''}</span><span class="ng-c">${GI.chev}</span></button><div class="ng-b" id="${id}" role="group" aria-label="${esc(g.label)}"><div class="ng-in"></div></div>`;
        const inn = wrap.querySelector('.ng-in'); items.forEach(x => inn.appendChild(x));
        if (!open) items.forEach(x => x.tagName === 'A' && x.setAttribute('tabindex', '-1'));
        return wrap;
      };
      groups().forEach(g => {
        const items = []; let pendSub = null;
        g.keys.forEach(k => {
          if (k[0] === '|') { pendSub = k.slice(1); return; }
          const a = take(k); if (!a) return;
          if (pendSub) { const s = document.createElement('div'); s.className = 'ng-sub'; s.textContent = pendSub; items.push(s); pendSub = null; }
          items.push(a);
        });
        const links = items.filter(x => x.tagName === 'A');
        if (!links.length) return;
        if (links.length === 1 && g.k !== 'platform') { frag.appendChild(links[0]); return; } // قسم ببند واحد: يظهر البند مباشرة
        frag.appendChild(build(g, items));
      });
      // ما لم يُصنَّف (ميزات جديدة لاحقاً) — لا يضيع أي بند
      const rest = flat.filter(a => { const k = a.getAttribute('href').slice(2); return !used.has(k) && k !== 'sysadmin'; });
      if (rest.length) { rest.forEach(a => { used.add(a.getAttribute('href').slice(2)); placed.add(a); }); if (rest.length === 1) frag.appendChild(rest[0]); else frag.appendChild(build({ k: 'other', label: 'أخرى' }, rest)); }
      // إدارة النظام في الأسفل
      const sa = byKey.sysadmin;
      if (sa) { const sep = document.createElement('div'); sep.className = 'ng-sep'; frag.appendChild(sep); placed.add(sa); if (HUB_KEYS.includes(cur)) { sa.classList.add('on'); sa.setAttribute('aria-current', 'page'); } frag.appendChild(sa); }
      else if (!hub) HUB_KEYS.forEach(k => { const a = byKey[k]; if (a && !used.has(k)) { used.add(k); placed.add(a); frag.appendChild(a); } });
      // أبقِ ما أضافته الوحدات الأخرى (البحث أعلى القائمة، أزرار المظهر أسفلها) في مكانه
      const gs = nav.querySelector('#gsSide'), sf = nav.querySelector('.sfoot');
      flat.forEach(a => { if (placed.has(a)) a.dataset.ngd = 1; else a.remove(); });
      if (gs && gs.nextSibling) gs.after(frag); else if (sf) nav.insertBefore(frag, sf); else nav.appendChild(frag);
      if (sf) nav.appendChild(sf);
      nav.setAttribute('aria-label', 'القائمة الرئيسية');
    } finally { busy = false; }
  }

  // فتح/طي الأقسام (بالفأرة ولوحة المفاتيح)
  document.addEventListener('click', e => {
    const h = e.target.closest('#nav .ng-h'); if (!h) return;
    const g = h.parentElement, k = g.dataset.g, s = openSet(), willOpen = !g.classList.contains('open');
    if (willOpen && mode() === 'one') $$('#nav .ng-g.open').forEach(o => { if (o !== g) { o.classList.remove('open'); o.querySelector('.ng-h').setAttribute('aria-expanded', 'false'); s.delete(o.dataset.g); $$('.ng-in>a', o).forEach(a => a.setAttribute('tabindex', '-1')); } });
    g.classList.toggle('open', willOpen); h.setAttribute('aria-expanded', willOpen);
    $$('.ng-in>a', g).forEach(a => willOpen ? a.removeAttribute('tabindex') : a.setAttribute('tabindex', '-1'));
    willOpen ? s.add(k) : s.delete(k); if (!s.size) s.add('_'); saveOpen(s);
  });
  // في القائمة العلوية: يُغلق القسم المفتوح عند الضغط خارجه
  document.addEventListener('click', e => { if (document.body.classList.contains('ui-side') || e.target.closest('#nav .ng-g')) return; $$('#nav .ng-g.open').forEach(o => { if (!o.classList.contains('has-on')) { o.classList.remove('open'); o.querySelector('.ng-h').setAttribute('aria-expanded', 'false'); } }); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !document.body.classList.contains('ui-side')) $$('#nav .ng-g.open').forEach(o => o.classList.remove('open')); });

  // ---------- شريط التنقّل داخل صفحات «إدارة النظام» + انتقال الصفحات ----------
  const BACK = SVG('<path d="M9 18l6-6-6-6"/>');
  function crumb() {
    const main = $('#main'); if (!main) return;
    const want = hubOn() && HUB_KEYS.includes(S.view);
    const old = main.querySelector(':scope > .ng-crumb');
    if (!want) { if (old) old.remove(); return; }
    if (old && old.dataset.v === S.view) return; // موجود: لا نتسابق مع وحدات أخرى على أول مكان
    if (old) old.remove();
    const items = hubVisible();
    const d = document.createElement('nav'); d.className = 'ng-crumb'; d.dataset.v = S.view; d.setAttribute('aria-label', 'صفحات إدارة النظام');
    d.innerHTML = `<a class="ng-back" href="#/sysadmin">${BACK}إدارة النظام</a><div class="ng-chips">${items.map(([k, l]) => `<a href="#/${k}" class="${k === S.view ? 'on' : ''}" ${k === S.view ? 'aria-current="page"' : ''}>${esc(l)}</a>`).join('')}</div>`;
    main.prepend(d);
  }
  let lastView = null;
  function enter() {
    const main = $('#main'); if (!main || S.view === lastView) return; lastView = S.view;
    main.classList.remove('ng-enter'); void main.offsetWidth; main.classList.add('ng-enter');
    clearTimeout(enter.t); enter.t = setTimeout(() => main.classList.remove('ng-enter'), 700);
  }

  // ---------- القائمة السفلية في الجوال: «المزيد» مقسّم بالأقسام ----------
  function groupSheet(sh) {
    if (sh.dataset.ng) return; sh.dataset.ng = 1;
    const links = [...sh.querySelectorAll(':scope > a')]; if (!links.length) return;
    const byKey = {}; links.forEach(a => { byKey[a.getAttribute('href').slice(2)] = a; });
    const hub = hubOn(), used = new Set(); if (hub) HUB_KEYS.forEach(k => used.add(k));
    const out = [];
    const add = (label, ks) => { const ls = ks.filter(k => byKey[k] && !used.has(k)); if (!ls.length) return; if (label) { const h = document.createElement('div'); h.className = 'ng-sh'; h.textContent = label; out.push(h); } ls.forEach(k => { used.add(k); out.push(byKey[k]); }); };
    add('', TOP);
    groups().forEach(g => add(g.label, g.keys.filter(k => k[0] !== '|')));
    add('أخرى', links.map(a => a.getAttribute('href').slice(2)).filter(k => k !== 'sysadmin'));
    if (byKey.sysadmin) add('', ['sysadmin']); else if (!hub) add('', HUB_KEYS);
    links.forEach(a => { if (!out.includes(a)) a.remove(); });
    out.forEach(x => sh.appendChild(x));
  }

  // ---------- صفحة «إدارة النظام» ----------
  V.sysadmin = function (root) {
    if (!hubOn()) { root.innerHTML = ''; location.hash = '#/home'; return; }
    const items = hubVisible();
    const ic = k => (A.I && A.I[k]) || GI.sys;
    root.innerHTML = `<div class="ph"><div><h2>إدارة النظام</h2><p class="muted" style="margin:4px 0 0">كل إعدادات المدرسة وأدواتها في مكان واحد.</p></div></div>
      <div class="sa-grid">${items.map(([k, l, d]) => `<a class="sa-card" href="#/${k}"><span class="sa-i">${ic(k)}</span><span><b>${esc((A.NAV.find(n => n[0] === k) || [])[1] || l)}</b><span>${esc(d)}</span></span></a>`).join('')}
      ${own() ? `<a class="sa-card sa-x" href="#" id="ngEdit" role="button"><span class="sa-i">${GI.other}</span><span><b>ترتيب القائمة الجانبية</b><span>إعادة تسمية الأقسام وترتيبها ونقل البنود بينها لكل المدرسة</span></span></a>` : ''}</div>`;
    const ed = $('#ngEdit', root); if (ed) ed.onclick = e => { e.preventDefault(); editor(); };
  };

  // ---------- محرّر ترتيب القائمة (للمالك، يُحفظ للمدرسة كلها) ----------
  function editor() {
    const c = JSON.parse(JSON.stringify(cfg()));
    c.labels = c.labels || {}; c.hidden = c.hidden || []; c.move = c.move || {};
    let order = mergeOrder(Array.isArray(c.order) ? c.order : []);
    const navName = k => ((A.NAV || []).find(n => n[0] === k) || [])[1] || k;
    const allKeys = [...new Set(DEF_GROUPS.flatMap(g => g.keys).filter(k => k[0] !== '|'))].filter(k => (A.NAV || []).some(n => n[0] === k));
    const homeOf = k => c.move[k] || (DEF_GROUPS.find(g => g.keys.includes(k)) || {}).k;
    const gName = k => c.labels[k] || (DEF_GROUPS.find(g => g.k === k) || {}).label;
    const m = A.modal(`<h3>ترتيب القائمة الجانبية</h3><p class="small muted" style="margin-top:-4px">يُطبَّق على كل مستخدمي المدرسة. كل مستخدم يرى من الأقسام ما يخصّه فقط، ولا تُحذف أي صفحة.</p>
      <div class="ng-ed"><div class="field"><label>الأقسام</label><div id="ngL"></div></div>
      <div class="field"><label>فتح الأقسام</label><select class="in" id="ngM"><option value="multi">يمكن فتح أكثر من قسم</option><option value="one">قسم واحد في كل مرة</option></select></div>
      <details class="field"><summary style="cursor:pointer;font-weight:800">نقل البنود بين الأقسام</summary><div id="ngV" style="margin-top:8px"></div></details></div>
      <div class="acts"><button class="btn ghost" id="ngR">استعادة الافتراضي</button><button class="btn" id="ngS">حفظ</button></div>`, { cls: 'wide' });
    const L = $('#ngL', m.el), Vv = $('#ngV', m.el);
    $('#ngM', m.el).value = c.mode || 'multi';
    const draw = () => {
      L.innerHTML = order.map((k, i) => `<div class="ng-er" data-k="${k}"><span style="width:22px;height:22px;color:var(--navy)">${GI[k] || GI.other}</span><input class="in" value="${esc(gName(k))}" aria-label="اسم القسم"><button class="btn ghost sm" data-up ${i ? '' : 'disabled'} aria-label="أعلى">▲</button><button class="btn ghost sm" data-dn ${i < order.length - 1 ? '' : 'disabled'} aria-label="أسفل">▼</button><label class="small" style="display:flex;gap:4px;align-items:center;white-space:nowrap"><input type="checkbox" data-hd ${c.hidden.includes(k) ? '' : 'checked'}> ظاهر</label></div>`).join('');
      Vv.innerHTML = allKeys.map(k => `<div class="ng-mv"><span>${esc(navName(k))}</span><select class="in" data-mv="${k}">${order.map(g => `<option value="${g}" ${homeOf(k) === g ? 'selected' : ''}>${esc(gName(g))}</option>`).join('')}</select></div>`).join('');
    };
    draw();
    L.addEventListener('input', e => { const r = e.target.closest('.ng-er'); if (r && e.target.matches('input.in')) c.labels[r.dataset.k] = e.target.value.trim(); });
    L.addEventListener('click', e => {
      const r = e.target.closest('.ng-er'); if (!r) return; const i = order.indexOf(r.dataset.k);
      if (e.target.closest('[data-up]') && i > 0) { [order[i - 1], order[i]] = [order[i], order[i - 1]]; draw(); }
      if (e.target.closest('[data-dn]') && i < order.length - 1) { [order[i + 1], order[i]] = [order[i], order[i + 1]]; draw(); }
      if (e.target.matches('[data-hd]')) { const k = r.dataset.k; c.hidden = e.target.checked ? c.hidden.filter(x => x !== k) : [...new Set([...c.hidden, k])]; }
    });
    Vv.addEventListener('change', e => { const k = e.target.dataset.mv; if (!k) return; const def = (DEF_GROUPS.find(g => g.keys.includes(k)) || {}).k; if (e.target.value === def) delete c.move[k]; else c.move[k] = e.target.value; });
    const save = async v => {
      const settings = { ...(S.school.settings || {}) };
      if (v) settings.nav = v; else delete settings.nav;
      const r = await api.updateSchool(S.school.id, { settings }); S.school.settings = (r && r.settings) || settings;
      m.close(); A.renderNav && A.renderNav(); A.toast('حُفظ ترتيب القائمة', 'ok');
    };
    $('#ngR', m.el).onclick = e => A.run(e.currentTarget, () => save(null));
    $('#ngS', m.el).onclick = e => A.run(e.currentTarget, () => {
      Object.keys(c.labels).forEach(k => { const d = (DEF_GROUPS.find(g => g.k === k) || {}).label; if (!c.labels[k] || c.labels[k] === d) delete c.labels[k]; });
      return save({ labels: c.labels, order, hidden: c.hidden, move: c.move, mode: $('#ngM', m.el).value });
    });
  }
  A.navEditor = editor;
  A.navGroups = groups;
  A.NAV_HUB = HUB_KEYS;
  A.NAV_GI = GI;
  A.navHubOn = hubOn;
  // الأكثر استخداماً (لكل مستخدم على جهازه) — تعرضه الصفحة الرئيسية
  const FK = () => 'ng_freq_' + ((S.realMe || S.me || {}).id || '');
  A.navFreq = () => { try { return JSON.parse(localStorage.getItem(FK()) || '{}'); } catch (_) { return {}; } };
  const bump = () => { const k = S.view; if (!S.me || S.realMe || !k || k === 'home' || k === 'sysadmin') return; const f = A.navFreq(); f[k] = (f[k] || 0) + 1; const ks = Object.keys(f); if (ks.length > 60) ks.sort((a, b) => f[a] - f[b]).slice(0, ks.length - 60).forEach(x => delete f[x]); try { localStorage.setItem(FK(), JSON.stringify(f)); } catch (_) { } };
  let lastBump = null;
  window.addEventListener('hashchange', () => setTimeout(() => { if (S.view !== lastBump) { lastBump = S.view; bump(); } }, 60));

  // ---------- الربط ----------
  const navObs = new MutationObserver(() => { regroup(); crumb(); });
  const mainObs = new MutationObserver(() => { crumb(); enter(); });
  const bodyObs = new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.classList.contains('ovl')) { const sh = n.querySelector('.sheet[aria-label="المزيد"]'); if (sh && ON()) groupSheet(sh); } })));
  function hook() {
    const nav = $('#nav'); if (nav && !nav.dataset.ng) { nav.dataset.ng = 1; navObs.observe(nav, { childList: true }); }
    const main = $('#main'); if (main && !main.dataset.ng) { main.dataset.ng = 1; mainObs.observe(main, { childList: true }); }
    regroup(); crumb();
  }
  bodyObs.observe(document.body, { childList: true });
  const after0 = window.APP_AFTER_SHELL;
  window.APP_AFTER_SHELL = () => { if (after0) after0(); hook(); };
  window.addEventListener('hashchange', () => setTimeout(crumb, 0));
  if ($('#nav')) hook();
})();
