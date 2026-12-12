// إعدادات الاتصال بقاعدة البيانات (المفاتيح العامة فقط — آمنة للنشر؛ الحماية عبر صلاحيات الصفوف RLS)
// قاعدتان منفصلتان تماماً:
//   dina = قاعدة مدارس دينا (الافتراضية دائماً — لا يتغير شيء لمنصة دينا)
//   core = المنصة الأم (التجربة + المدارس الجديدة + لوحة مالك المنصة)
// الاختيار: ?db=core أو ?db=dina في الرابط (يُحفظ على الجهاز)، أو نطاق المنصة الأم في CORE_HOSTS.
(function () {
  var DBS = {
    dina: { supabaseUrl: 'https://dwibkkrzykqgsgyrrggp.supabase.co', supabaseKey: 'sb_publishable_HuzqZLhAp-c1UhnapvBQvQ_CuZB6mf3' },
    core: { supabaseUrl: 'https://jpdxzhpszcvzajmcjprm.supabase.co', supabaseKey: 'sb_publishable_PRSYVU-uzARBu1VejEvtjw_7jG7nnVT' }
  };
  // نطاقات المنصة الأم (تُضاف هنا عند ربط النطاق أو Cloudflare Pages)
  var CORE_HOSTS = [/almenasa/i, /madarisera/i];
  // نطاقات منصة دينا على بنية المنصة الأم (مثل dina.madarisera.com): تستخدم قاعدة دينا دائماً مهما كان المحفوظ على الجهاز
  var DINA_HOSTS = [/^dina\./i, /^dinaschool/i];
  var db = 'dina', h = (location.hostname || '');
  try {
    var q = new URLSearchParams(location.search).get('db');
    if (q === 'core' || q === 'dina') localStorage.setItem('dwp_db', q);
    var saved = localStorage.getItem('dwp_db');
    if (saved === 'core' || saved === 'dina') db = saved;
  } catch (e) {}
  if (DINA_HOSTS.some(function (r) { return r.test(h); })) { db = 'dina'; try { localStorage.setItem('dwp_db', 'dina'); } catch (e) {} }
  else if (CORE_HOSTS.some(function (r) { return r.test(h); })) {
    try { if (localStorage.getItem('dwp_db') !== 'dina') db = 'core'; } catch (e) { db = 'core'; }
  }
  window.APP_CONFIG = { supabaseUrl: DBS[db].supabaseUrl, supabaseKey: DBS[db].supabaseKey, db: db };
  // فتح أسرع: يبدأ الاتصال بقاعدة البيانات (DNS + TLS) أثناء تنزيل الحزمة بدل انتظار أول طلب
  try { var pc = document.createElement('link'); pc.rel = 'preconnect'; pc.href = DBS[db].supabaseUrl; pc.crossOrigin = 'anonymous'; document.head.appendChild(pc); } catch (e) {}
  // هوية المنصة الأم قبل الدخول (شاشة الدخول وما قبل تحميل المدرسة) — بعد الدخول تُطبَّق هوية المدرسة نفسها
  // هوية مدارسيرا (المنصة الأم) — شاشة الدخول وتطبيق الجوال، والافتراضي لأي مدرسة لم تضبط هويتها بعد
  var MADA = { name: 'مدارسيرا', short: 'مدارسيرا', nameEn: 'Madarisera', shortEn: 'Madarisera', app: 'مدارسيرا', platform: 'مدارسيرا — منصة إدارة المدارس',
    logo: './assets/madarisera/logo.svg', logoWhite: './assets/madarisera/logo_white.svg', mark: './assets/madarisera/mark.svg',
    colors: { navy: '#0B2545', blue: '#0B5CAD', sky: '#3AB1DB', green: '#0DA9A6' }, signers: {} };
  window.MADARISERA_BRAND = MADA;
  if (db === 'core') {
    window.APP_CONFIG.brand = MADA;
    // تطبيق الجوال وأيقونة المتصفح بهوية مدارسيرا (لا هوية دينا) — يُضبط قبل أن يطلب المتصفح التثبيت
    // شاشة الفصل (call.html) وبوابة المدرسة (gate.html) تطبيقان مستقلان بملف تعريف وأيقونات خاصة بهوية مدارسيرا — لا يُستبدلان بتطبيق المنصة الرئيسي
    var subApp = null, SUB = { call: 'شاشة الفصل', gate: 'البوابة' };
    var swapHead = function () {
      var set = function (sel, attr, val, make) { var el = document.querySelector(sel); if (!el && make) { el = document.createElement(make.tag); Object.keys(make.attrs).forEach(function (k) { el.setAttribute(k, make.attrs[k]); }); document.head.appendChild(el); } if (el) el.setAttribute(attr, val); };
      if (subApp === null) { var mf = document.querySelector('link[rel="manifest"]'), mm = mf && /(call|gate)(-madarisera)?\.webmanifest/.exec(mf.getAttribute('href') || ''); subApp = mm ? mm[1] : ''; }
      if (subApp) set('link[rel="manifest"]', 'href', subApp + '-madarisera.webmanifest'); // بلا إنشاء: آيفون يحذفه عمداً في الصفحة
      else set('link[rel="manifest"]', 'href', 'manifest-madarisera.webmanifest', { tag: 'link', attrs: { rel: 'manifest' } });
      set('link[rel="apple-touch-icon"]', 'href', subApp ? 'assets/madarisera/app-' + subApp + '-192.png' : 'assets/madarisera/apple-touch-icon.png', { tag: 'link', attrs: { rel: 'apple-touch-icon' } });
      set('link[rel="icon"]', 'href', 'assets/madarisera/mark.svg', { tag: 'link', attrs: { rel: 'icon', type: 'image/svg+xml' } });
      set('meta[name="theme-color"]', 'content', '#0B2545', { tag: 'meta', attrs: { name: 'theme-color' } });
      set('meta[name="apple-mobile-web-app-title"]', 'content', subApp ? SUB[subApp] : 'مدارسيرا', { tag: 'meta', attrs: { name: 'apple-mobile-web-app-title' } });
      if (/دينا/.test(document.title)) document.title = subApp ? (subApp === 'gate' ? 'بوابة المدرسة' : SUB[subApp]) + ' — مدارسيرا' : 'مدارسيرا — منصة إدارة المدارس';
    };
    if (document.head) swapHead(); document.addEventListener('DOMContentLoaded', swapHead);
  }
  window.APP_DBS = DBS; // للوحة مالك المنصة: الاطلاع على المنصات التابعة (قراءة فقط)
  // شارة صغيرة عند العمل على المنصة الأم حتى لا تختلط بمنصة دينا
  if (db === 'core') document.addEventListener('DOMContentLoaded', function () {
    var b = document.createElement('span');
    b.id = 'dbBadge'; b.className = 'nobrand'; b.setAttribute('role', 'note');
    b.textContent = 'مدارسيرا'; b.title = 'أنت على مدارسيرا (قاعدة منفصلة تماماً عن قاعدة دينا)';
    var st = document.createElement('style');
    st.textContent = '#dbBadge{position:fixed;bottom:8px;left:8px;z-index:10002;background:#0DA9A6;color:#fff;font:600 12px/1 inherit;padding:6px 10px;border-radius:999px;opacity:.92;pointer-events:none}@media (max-width:900px){#dbBadge{display:none}}@media print{#dbBadge{display:none}}';
    document.head.appendChild(st); document.body.appendChild(b);
  });
})();
