/* منصة دينا — تحميل المكتبات الثقيلة (Excel وPDF والصور وZIP ≈ 1.5 م.ب) بعد فتح المنصة لا قبله.
   تُحمَّل في الخلفية بعد ظهور الصفحة، وإن احتاجها زرّ قبل اكتمالها تُحمَّل فوراً عند أول استخدام
   (الاسم العام window.XLSX وغيره يبقى كما هو فلا يتغير أي كود يستخدمه). */
(function () {
  var LIBS = { XLSX: 'vendor/xlsx.full.min.js', html2canvas: 'vendor/html2canvas.min.js', jspdf: 'vendor/jspdf.umd.min.js', JSZip: 'vendor/jszip.min.js' };
  var done = {};
  function fix(k, v) { Object.defineProperty(window, k, { configurable: true, enumerable: true, writable: true, value: v }); }
  function loadNow(k) { // تحميل فوري عند أول استخدام قبل اكتمال التحميل في الخلفية
    if (done[k]) return; done[k] = 1;
    try { var x = new XMLHttpRequest(); x.open('GET', LIBS[k], false); x.send(null); if (x.status >= 200 && x.status < 300) (0, eval)(x.responseText + '\n//# sourceURL=' + LIBS[k]); } catch (e) { console.error('[dina] lib ' + k, e); }
    if (Object.getOwnPropertyDescriptor(window, k).get) fix(k, undefined);
  }
  Object.keys(LIBS).forEach(function (k) {
    if (window[k]) return;
    Object.defineProperty(window, k, { configurable: true, enumerable: true, get: function () { loadNow(k); return window[k]; }, set: function (v) { done[k] = 1; fix(k, v); } });
  });
  function bg() { Object.keys(LIBS).forEach(function (k, i) { setTimeout(function () { if (done[k]) return; var s = document.createElement('script'); s.src = LIBS[k]; s.onload = function () { done[k] = 1; }; document.body.appendChild(s); }, i * 400); }); }
  window.addEventListener('load', function () { setTimeout(function () { (window.requestIdleCallback || setTimeout)(bg, { timeout: 4000 }); }, 2500); });
  window.DinaLibs = { load: function (k) { if (LIBS[k]) return window[k]; } };
})();
