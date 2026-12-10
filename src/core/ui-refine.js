/* تحسينات واجهة عامة خفيفة (بمبادئ «الخطوط والمسافات والحركة»): أرقام متساوية العرض في الجداول والمؤشرات،
   إيقاع عناوين ومسافات ثابت، تغذية راجعة عند الضغط، تمييز صف الجدول عند المرور، وانتقالات هادئة تحترم «تقليل الحركة».
   CSS فقط — لا يغيّر أي سلوك أو بيانات، ويعمل مع كل السمات. */
(function () {
  if (document.getElementById('uirefcss')) return;
  const st = document.createElement('style'); st.id = 'uirefcss'; st.textContent = `
::selection{background:#CDEBF7;color:#082B5A}
.tbl td,.tbl th,.kpi .v,.pal-k .k b,.pill,.badge{font-variant-numeric:tabular-nums}
.card>h2:first-child,.card .head h2{letter-spacing:-.2px;line-height:1.35}
.card p.sub,.card .sub{line-height:1.7}
.tbl tbody tr{transition:background-color .15s ease}
.tbl tbody tr:hover>td{background:#F6FAFE}
.btn{transition:transform .08s ease,box-shadow .15s ease,background-color .15s ease,border-color .15s ease}
.btn:active:not(:disabled){transform:translateY(1px) scale(.99)}
.btn:disabled{cursor:not-allowed;opacity:.55}
.sec-box{border-radius:14px}
.kpi.btnlike,.kpi[data-k]{transition:transform .15s ease,box-shadow .2s ease}
.kpi.btnlike:hover,.kpi[data-k]:hover{transform:translateY(-2px);box-shadow:0 12px 26px rgba(8,43,90,.12)}
.pill{line-height:1.6}
.empty,.emptybox{line-height:1.8}
@media (prefers-reduced-motion:reduce){.btn,.tbl tbody tr,.kpi.btnlike,.kpi[data-k]{transition:none}.btn:active:not(:disabled){transform:none}.kpi.btnlike:hover,.kpi[data-k]:hover{transform:none}}
`; document.head.appendChild(st);
})();
