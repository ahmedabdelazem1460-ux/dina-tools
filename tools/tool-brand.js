/* هوية الأدوات المستقلة (tools/*.html) — تتبع هوية المنصة/المدرسة الحالية.
   على دينا (الافتراضي) لا يتغير شيء إطلاقاً. على مدارسيرا أو مدرسة أخرى: الشعار والاسم وبيانات التواصل من هويتها لا من هوية دينا.
   يُحمَّل بعد ../config.js و ../brand.js. */
(function () {
  'use strict';
  var D = window.DinaBrand; if (!D) return;
  try { var sb = JSON.parse(localStorage.getItem('dina_brand') || 'null'); if (sb && typeof sb === 'object') D.set(sb); } catch (e) { }
  var fixPath = function (p) { p = String(p || ''); return /^(\.\/)?assets\//.test(p) ? '../' + p.replace(/^\.\//, '') : p; };
  if (!D.isDina()) { var g = D.get(), up = {}; ['logo', 'logoWhite', 'mark'].forEach(function (k) { if (g[k]) up[k] = fixPath(g[k]); }); D.set(Object.assign({}, g, up)); }
  var TB = window.ToolBrand = {
    isDina: function () { return D.isDina(); },
    name: function () { return D.get().name || D.DINA.name; },
    short: function () { return D.get().short || D.DINA.short; },
    // k: logo | logoWhite | mark — رابط صالح من داخل tools/
    logo: function (k) { return fixPath(D.logoOf(k || 'logo')); },
    // بيانات التواصل الافتراضية لدينا فقط؛ لغيرها فارغة (تُكتب من الإعدادات)
    contact: function (dinaDefault) { return D.isDina() ? dinaDefault : ((D.get().contact) || ''); }
  };
  document.addEventListener('error', function (e) { var i = e.target; if (i && i.tagName === 'IMG') { var s = i.getAttribute('src') || ''; if (/^(\.\/)?assets\//.test(s)) i.setAttribute('src', fixPath(s)); else if (/\/tools\/assets\//.test(i.src)) i.src = i.src.replace('/tools/assets/', '/assets/'); } }, true);
  function go() {
    if (D.isDina()) return;
    var n = D.get().name;
    document.querySelectorAll('[data-dina-only]').forEach(function (x) { x.remove(); });
    document.querySelectorAll('input[type=text],input:not([type])').forEach(function (i) { if (i.value === D.DINA.name) { i.value = n; i.dispatchEvent(new Event('input', { bubbles: true })); } });
    document.querySelectorAll('img[src*="assets/"]').forEach(function (i) { var s = i.getAttribute('src'); if (/^(\.\/)?assets\/madarisera|^(\.\/)?assets\/school/.test(s)) i.setAttribute('src', fixPath(s)); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
