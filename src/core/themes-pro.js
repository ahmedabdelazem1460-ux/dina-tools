/* السمات الاحترافية — الإصدار الثاني (2026-12-10)
   ست سمات جديدة تُضاف إلى A.THEMES (المعرّفة في ui-pro.js) وتظهر في «إعدادات المظهر» لكل المستخدمين (قرار المالك: السمات للجميع):
   هادئ احترافي، ثلاثي الأبعاد ناعم، شفق، ورقي دافئ، تباين عالٍ، سينمائي.
   سينمائي مستوحى من فيديو المالك (إطار داكن متوهج، زجاج، بطاقات تتوهج وتميل مع المؤشر) مع إبقاء المحتوى على ورقة فاتحة.
   مبادئ التصميم: ألوان من متغيرات الهوية (--navy/--blue/--sky تتغير مع هوية كل مدرسة)، تباين AA للنصوص،
   حركة قصيرة بمنحنى واحد تحترم «تقليل الحركة»، ولا تغيير على الطباعة أو ملفات التصدير.
   + معاينة مصغّرة لكل سمة داخل نافذة الاختيار بدل المربع اللوني. CSS فقط — لا يمس البيانات. */
(function () {
  const A = window.APP; if (!A || !A.THEMES) return;
  const { $, $$ } = A;
  Object.assign(A.THEMES, {
    calm: { n: 'هادئ احترافي', d: 'مساحات نظيفة وحدود رفيعة وظلال خفيفة', sw: 'linear-gradient(135deg,#F7F9FC 0 60%,#E3EAF4)' },
    neo: { n: 'ثلاثي الأبعاد ناعم', d: 'بطاقات وأزرار بارزة بظلال مزدوجة ناعمة', sw: 'linear-gradient(145deg,#F4F7FB,#D5DEEA)' },
    aurora: { n: 'شفق', d: 'خلفية متدرجة بألوان الهوية وبطاقات صافية', sw: 'linear-gradient(135deg,#BFE6F5,#DCD0F2 55%,#E2F2CF)' },
    paper: { n: 'ورقي دافئ', d: 'ألوان دافئة مريحة للعين في الجلسات الطويلة', sw: 'linear-gradient(135deg,#FBF7F0,#EFE6D6)' },
    contrast: { n: 'تباين عالٍ', d: 'نصوص أوضح وحدود أقوى وتركيز ظاهر', sw: 'linear-gradient(135deg,#fff 0 50%,#082B5A 50%)' },
    cinema: { n: 'سينمائي', d: 'إطار داكن متوهج وقائمة زجاجية ومحتوى فاتح واضح', sw: 'radial-gradient(circle at 30% 20%,#3AB1DB,transparent 45%),radial-gradient(circle at 80% 80%,#B36BD6,transparent 45%),#0A1426' }
  });

  // أيقونات القائمة الهادئة (بدل الكتل الملونة) في السمات المسطحة — محدِّد أقوى من قاعدة ui-pro العامة
  const FLATNAV = ['calm', 'paper', 'contrast'].map(t => `html body[data-th=${t}][data-th] .nav a svg`).join(',');
  const css = document.createElement('style'); css.id = 'themesProCss';
  css.textContent = `
body[data-th]{--ease:cubic-bezier(.2,.8,.2,1)}
${FLATNAV}{background:transparent;box-shadow:none;color:currentColor;padding:4px}
${FLATNAV.split(',').map(s => s.replace(' .nav a svg', ' .nav a.on svg')).join(',')}{background:transparent;color:currentColor}

/* هادئ احترافي */
body[data-th=calm]{background:#F5F7FA}
body[data-th=calm] .card,body[data-th=calm] .kpi:not(.navy){background:#fff;border:1px solid #E2E8F0;box-shadow:0 1px 2px rgba(15,23,42,.04),0 1px 3px rgba(15,23,42,.06)}
body[data-th=calm] .kpi::after{display:none}
body[data-th=calm] .kpi.btnlike:hover{transform:translateY(-1px);box-shadow:0 4px 12px -4px rgba(15,23,42,.14)}
body[data-th=calm] .top{background:var(--navy);box-shadow:0 1px 0 rgba(15,23,42,.08)}
body[data-th=calm] .top::after{height:2px;background:var(--sky)}
body[data-th=calm] .btn{box-shadow:0 1px 2px rgba(15,23,42,.14);transition:background-color .15s var(--ease),box-shadow .15s var(--ease),transform .1s var(--ease)}
body[data-th=calm] .btn:not(.ghost):not(.sky):not(.ok):not(.bad){background:var(--navy)}
body[data-th=calm] .btn:not(.ghost):not(.sky):not(.ok):not(.bad):hover{background:var(--blue)}
body[data-th=calm] .btn.sky{background:var(--sky)}body[data-th=calm] .btn.ok{background:var(--ok)}
body[data-th=calm] .btn.ghost,body[data-th=calm] .btn.bad{box-shadow:0 1px 2px rgba(15,23,42,.05)}
body[data-th=calm] .btn.ghost:hover{background:#F1F5F9}
body[data-th=calm] .btn:active{transform:scale(.98);box-shadow:none}
body[data-th=calm] .tbl th{background:#F8FAFC;border-bottom:1px solid #E2E8F0}
body[data-th=calm] .tbl td{border-bottom-color:#EEF2F6}
body[data-th=calm] .nav a{background:#fff;border-color:#E2E8F0;box-shadow:none}
body[data-th=calm] .nav a.on{background:#EAF2FB;color:var(--navy);border-color:#C9DAEE;box-shadow:none}
body[data-th=calm].ui-side .nav{background:#fff;box-shadow:none;border-inline-end:1px solid #E2E8F0}
body[data-th=calm].ui-side .nav a{background:transparent;border-color:transparent}
body[data-th=calm].ui-side .nav a.on{background:#EAF2FB;box-shadow:inset -3px 0 0 var(--blue)}

/* ثلاثي الأبعاد ناعم */
body[data-th=neo]{background:#E7EDF4}
body[data-th=neo] .card,body[data-th=neo] .kpi:not(.navy){background:linear-gradient(145deg,#F2F6FA,#E5EBF3);border:1px solid rgba(255,255,255,.75);box-shadow:12px 12px 26px -8px rgba(150,166,190,.6),-10px -10px 22px -8px rgba(255,255,255,.95)}
body[data-th=neo] .kpi::after{border-color:rgba(255,255,255,.6)}
body[data-th=neo] .kpi.btnlike{transition:transform .2s var(--ease),box-shadow .2s var(--ease)}
body[data-th=neo] .kpi.btnlike:hover{transform:translateY(-3px)}
body[data-th=neo] .btn.ghost{background:linear-gradient(145deg,#F7FAFD,#E2E9F1);border:1px solid rgba(255,255,255,.8);box-shadow:5px 5px 12px -2px rgba(150,166,190,.55),-4px -4px 10px -2px rgba(255,255,255,.95)}
body[data-th=neo] .btn.ghost:active{box-shadow:inset 3px 3px 7px rgba(150,166,190,.5),inset -3px -3px 7px rgba(255,255,255,.9)}
body[data-th=neo] .field input:not([type=checkbox]):not([type=radio]),body[data-th=neo] .field select,body[data-th=neo] .field textarea{background:#F4F7FB;border-color:#D3DDE9;box-shadow:inset 2px 2px 5px rgba(150,166,190,.35),inset -2px -2px 5px rgba(255,255,255,.9)}
body[data-th=neo] .tbl th{background:#EBF0F6}
body[data-th=neo] .tbl tr:hover td{background:rgba(255,255,255,.55)}
body[data-th=neo] .nav a{background:linear-gradient(145deg,#F3F7FB,#E3E9F1);border-color:rgba(255,255,255,.8);box-shadow:4px 4px 10px -2px rgba(150,166,190,.5),-3px -3px 8px -2px rgba(255,255,255,.9)}
body[data-th=neo] .nav a.on{background:linear-gradient(145deg,#0B3A78,var(--navy));color:#fff}
body[data-th=neo].ui-side .nav{background:#E9EFF5;box-shadow:inset -1px 0 0 rgba(255,255,255,.8),8px 0 24px -16px rgba(150,166,190,.8)}

/* شفق */
body[data-th=aurora]{background:radial-gradient(900px 520px at 100% -5%,rgba(58,177,219,.30),transparent 62%),radial-gradient(800px 520px at -5% 35%,rgba(174,149,218,.26),transparent 62%),radial-gradient(900px 560px at 55% 105%,rgba(186,223,147,.30),transparent 62%),#F1F5FB;background-attachment:fixed}
body[data-th=aurora] .card,body[data-th=aurora] .kpi:not(.navy){background:rgba(255,255,255,.9);border:1px solid rgba(255,255,255,.95);box-shadow:0 1px 2px rgba(8,43,90,.05),0 18px 36px -22px rgba(8,43,90,.35)}
body[data-th=aurora] .top{background:linear-gradient(100deg,var(--navy) 0,var(--blue) 70%,#5B4A9E 130%)}
body[data-th=aurora] .top::after{height:3px;background:linear-gradient(90deg,var(--sky),#AE95DA,#BADF93,var(--sky))}
body[data-th=aurora] .btn:not(.ghost):not(.sky):not(.ok):not(.bad){background:linear-gradient(135deg,var(--blue),var(--navy))}
body[data-th=aurora] .kpi.btnlike:hover,body[data-th=aurora] .card.click:hover{transform:translateY(-2px)}
body[data-th=aurora] .tbl th{background:rgba(241,245,251,.95)}
body[data-th=aurora] .nav a{background:rgba(255,255,255,.75);border-color:rgba(255,255,255,.9)}
body[data-th=aurora] .nav a.on{background:linear-gradient(135deg,var(--blue),var(--navy));border-color:transparent}
body[data-th=aurora].ui-side .nav{background:rgba(255,255,255,.82);border-inline-end:1px solid rgba(255,255,255,.9)}

/* ورقي دافئ */
body[data-th=paper]{background:#F7F3EA}
body[data-th=paper] .card,body[data-th=paper] .kpi:not(.navy){background:#FFFDF8;border:1px solid #E9DFCC;box-shadow:0 1px 2px rgba(92,70,36,.06),0 10px 24px -18px rgba(92,70,36,.35)}
body[data-th=paper] .kpi::after{border-color:#F1E9D9}
body[data-th=paper] .tbl th{background:#FBF6EC;border-bottom-color:#EADFCB}
body[data-th=paper] .tbl td{border-bottom-color:#F0E8D8}
body[data-th=paper] .tbl tr:hover td{background:#FCF8F0}
body[data-th=paper] .btn.ghost{background:#FFFDF8;border-color:#E2D6BF;box-shadow:0 2px 0 #E2D6BF}
body[data-th=paper] .nav a{background:#FFFDF8;border-color:#E9DFCC}
body[data-th=paper] .nav a.on{background:var(--navy);border-color:var(--navy)}
body[data-th=paper].ui-side .nav{background:#FBF7EF;box-shadow:none;border-inline-end:1px solid #E9DFCC}
body[data-th=paper] .field input:not([type=checkbox]):not([type=radio]),body[data-th=paper] .field select,body[data-th=paper] .field textarea{background:#FFFEFB;border-color:#E2D6BF}

/* تباين عالٍ */
body[data-th=contrast]{--muted:#22405F;--faint:#2F4C6E;--border:#8AA4C3;background:#fff}
body[data-th=contrast] .card,body[data-th=contrast] .kpi:not(.navy){background:#fff;border:2px solid #9DB4CF;box-shadow:none}
body[data-th=contrast] .kpi::after{display:none}
body[data-th=contrast] .btn{box-shadow:none;transform:none}
body[data-th=contrast] .btn:not(.ghost):not(.sky):not(.ok):not(.bad){background:var(--navy)}
body[data-th=contrast] .btn.ghost,body[data-th=contrast] .btn.bad{border-width:2px}
body[data-th=contrast] .tbl th{background:#EEF3F9;color:#0B2545;border-bottom:2px solid #8AA4C3}
body[data-th=contrast] .tbl td{border-bottom:1px solid #C3D2E4}
body[data-th=contrast] .nav a{background:#fff;border:2px solid #9DB4CF;color:#0B2545}
body[data-th=contrast] .nav a.on{background:var(--navy);border-color:var(--navy);color:#fff}
body[data-th=contrast] .card a:not(.btn){text-decoration:underline;text-underline-offset:3px}
body[data-th=contrast] :focus-visible{outline:3px solid #0B2545!important;outline-offset:2px!important;box-shadow:0 0 0 6px #FFD84D!important}
body[data-th=contrast] .muted,body[data-th=contrast] .small.muted{color:#2F4C6E!important}

/* سينمائي: إطار داكن متوهج + قائمة زجاجية داكنة + صفحة المحتوى ورقة فاتحة (فيبقى كل المحتوى واضحاً) */
body[data-th=cinema]{background:radial-gradient(900px 600px at 95% -10%,rgba(58,177,219,.28),transparent 60%),radial-gradient(800px 600px at -10% 40%,rgba(126,98,194,.30),transparent 60%),radial-gradient(700px 500px at 60% 115%,rgba(214,90,160,.20),transparent 60%),#070F1E;background-attachment:fixed}
body[data-th=cinema] .top{background:rgba(9,18,36,.78);-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);box-shadow:0 1px 0 rgba(255,255,255,.07)}
body[data-th=cinema] .top::after{height:2px;background:linear-gradient(90deg,var(--sky),#8B6FD6,#D65AA0,var(--sky))}
body[data-th=cinema] main{background:var(--bg);border-radius:26px;margin-top:14px;margin-bottom:14px;box-shadow:0 0 0 1px rgba(255,255,255,.06),0 40px 90px -40px rgba(0,0,0,.9);min-height:calc(100vh - 110px)}
@media (min-width:761px){body[data-th=cinema].ui-side main{margin-inline-end:14px}}
@media (max-width:760px){body[data-th=cinema] main{border-radius:20px;margin:8px}}
body[data-th=cinema] .nav a{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.10);color:#D3DEEE}
body[data-th=cinema] .nav a:hover{background:rgba(255,255,255,.12);color:#fff}
body[data-th=cinema] .nav a.on{background:linear-gradient(135deg,var(--blue),#5B4A9E);border-color:transparent;color:#fff;box-shadow:0 10px 24px -10px rgba(91,74,158,.9),0 0 0 1px rgba(255,255,255,.08) inset}
body[data-th=cinema].ui-side .nav{background:rgba(9,18,36,.72);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-inline-end:1px solid rgba(255,255,255,.07);box-shadow:none}
body[data-th=cinema].ui-side .nav a{background:transparent;border-color:transparent}
body[data-th=cinema] .nav .sfoot{border-color:rgba(255,255,255,.08)!important}
body[data-th=cinema] .nav .sfoot button{color:#C3D1E6;background:transparent;border-color:rgba(255,255,255,.12)}
body[data-th=cinema] .nav .sfoot button:hover{background:rgba(255,255,255,.1);color:#fff}
body[data-th=cinema] .nav .ng-h{color:#D3DEEE;background:transparent}body[data-th=cinema] .nav .ng-h:hover{background:rgba(255,255,255,.1);color:#fff}body[data-th=cinema] .nav .ng-g.has-on>.ng-h{color:#fff}body[data-th=cinema] .nav .ng-b>.ng-in{border-inline-start-color:rgba(255,255,255,.14)}
body[data-th=cinema] .side-fab{background:linear-gradient(135deg,var(--blue),#5B4A9E)}
body[data-th=cinema] .card,body[data-th=cinema] .kpi:not(.navy){border:1px solid rgba(213,225,240,.8);box-shadow:0 1px 2px rgba(8,43,90,.05),0 20px 40px -26px rgba(8,43,90,.45)}

/* بطاقات تفاعلية: إمالة ثلاثية خفيفة وضوء يتبع المؤشر (ثلاثي الأبعاد ناعم، شفق، سينمائي) */
body[data-th=neo] .kpi.btnlike,body[data-th=aurora] .kpi.btnlike,body[data-th=cinema] .kpi.btnlike{transform:perspective(700px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg)) translateY(var(--ty,0));transition:transform .25s var(--ease),box-shadow .25s var(--ease)}
body[data-th=aurora] .kpi.btnlike:not(.navy),body[data-th=cinema] .kpi.btnlike:not(.navy){background-image:radial-gradient(260px circle at var(--mx,50%) var(--my,50%),rgba(58,177,219,var(--glow,0)),transparent 65%)}
body[data-th=neo] .kpi.btnlike:hover,body[data-th=aurora] .kpi.btnlike:hover,body[data-th=cinema] .kpi.btnlike:hover{--ty:-3px;--glow:.16}

/* حركة موحّدة للسمات الجديدة */
body[data-th=calm] .card,body[data-th=neo] .card,body[data-th=aurora] .card,body[data-th=paper] .card{transition:box-shadow .2s var(--ease),transform .2s var(--ease)}
@media (prefers-reduced-motion:reduce){body[data-th] .card,body[data-th] .kpi,body[data-th] .btn{transition:none!important}body[data-th] .kpi.btnlike:hover{transform:none!important}}
@media print{body[data-th=calm] .card,body[data-th=calm] .kpi:not(.navy),body[data-th=neo] .card,body[data-th=neo] .kpi:not(.navy),body[data-th=aurora] .card,body[data-th=aurora] .kpi:not(.navy),body[data-th=paper] .card,body[data-th=paper] .kpi:not(.navy),body[data-th=contrast] .card,body[data-th=contrast] .kpi:not(.navy),body[data-th=cinema] .card,body[data-th=cinema] .kpi:not(.navy){box-shadow:none!important;background:#fff!important}body[data-th=cinema] main{box-shadow:none!important;margin:0!important}}

/* معاينة السمات في نافذة الاختيار */
#thPick .ui-opt{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px}
#thPick .ui-opt button{display:grid;gap:6px;justify-items:stretch;text-align:center;padding:6px;min-height:44px}
#thPick .thp{position:relative;display:block;height:64px;border-radius:10px;overflow:hidden;border:1px solid rgba(8,43,90,.12)}
#thPick .thp i{position:absolute;display:block}
#thPick .thp .t{inset:0 0 auto 0;height:12px;background:var(--navy)}
#thPick .thp .c{inset-inline-start:8px;top:20px;width:58%;height:34px;border-radius:6px;background:#fff}
#thPick .thp .b{inset-inline-end:8px;bottom:9px;width:24%;height:11px;border-radius:5px;background:var(--navy)}
#thPick .thp[data-p=classic]{background:radial-gradient(circle at 1px 1px,rgba(58,177,219,.35) 1px,transparent 1.4px) 0 0/8px 8px,#EEF3FA}
#thPick .thp[data-p=classic] .c{box-shadow:0 3px 8px -3px rgba(8,43,90,.35)}
#thPick .thp[data-p=depth]{background:linear-gradient(180deg,#F3F7FC,#DCE6F2)}
#thPick .thp[data-p=depth] .c{box-shadow:0 8px 14px -6px rgba(8,43,90,.45)}#thPick .thp[data-p=depth] .b{box-shadow:0 3px 0 #04203F}
#thPick .thp[data-p=glass]{background:linear-gradient(135deg,#3AB1DB,#AE95DA 60%,#BADF93)}
#thPick .thp[data-p=glass] .c{background:rgba(255,255,255,.6);border:1px solid rgba(255,255,255,.8)}
#thPick .thp[data-p=pattern]{background:radial-gradient(circle at 30% 30%,#3AB1DB 0 2px,transparent 3px) 0 0/12px 12px,#E9EFF7}
#thPick .thp[data-p=pattern] .c{border-top:3px solid #3AB1DB}
#thPick .thp[data-p=calm]{background:#F5F7FA}#thPick .thp[data-p=calm] .c{border:1px solid #E2E8F0}#thPick .thp[data-p=calm] .t{height:10px}
#thPick .thp[data-p=neo]{background:#E7EDF4}
#thPick .thp[data-p=neo] .c{background:linear-gradient(145deg,#F2F6FA,#E5EBF3);box-shadow:5px 5px 10px -3px rgba(150,166,190,.7),-4px -4px 8px -3px #fff}
#thPick .thp[data-p=aurora]{background:radial-gradient(60px 40px at 100% 0,rgba(58,177,219,.55),transparent),radial-gradient(60px 40px at 0 60%,rgba(174,149,218,.5),transparent),radial-gradient(60px 40px at 60% 100%,rgba(186,223,147,.6),transparent),#F1F5FB}
#thPick .thp[data-p=aurora] .t{background:linear-gradient(100deg,var(--navy),var(--blue),#5B4A9E)}#thPick .thp[data-p=aurora] .c{background:rgba(255,255,255,.9)}
#thPick .thp[data-p=paper]{background:#F7F3EA}#thPick .thp[data-p=paper] .c{background:#FFFDF8;border:1px solid #E9DFCC}
#thPick .thp[data-p=contrast]{background:#fff}#thPick .thp[data-p=contrast] .c{border:2px solid #9DB4CF}#thPick .thp[data-p=contrast] .b{outline:2px solid #FFD84D}
#thPick .thp[data-p=cinema]{background:radial-gradient(50px 40px at 90% 0,rgba(58,177,219,.6),transparent),radial-gradient(50px 40px at 0 80%,rgba(179,107,214,.55),transparent),#0A1426}
#thPick .thp[data-p=cinema] .t{background:rgba(255,255,255,.12)}#thPick .thp[data-p=cinema] .c{background:#F1F5FB;border-radius:8px}#thPick .thp[data-p=cinema] .b{background:linear-gradient(135deg,#005499,#5B4A9E)}
#thPick .ui-opt button.on .thp{outline:3px solid var(--sky);outline-offset:1px}
`;
  document.head.appendChild(css);

  // تحويل مربعات الألوان في نافذة السمات إلى معاينات مصغّرة
  function upgrade(box) {
    $$('#thPick [data-th]', box).forEach(b => {
      if ($('.thp', b)) return;
      const sw = $('.sw', b), p = document.createElement('span');
      p.className = 'thp'; p.dataset.p = b.dataset.th; p.setAttribute('aria-hidden', 'true');
      p.innerHTML = '<i class="t"></i><i class="c"></i><i class="b"></i>';
      if (sw) sw.replaceWith(p); else b.prepend(p);
    });
  }
  // إمالة البطاقة وضوؤها مع حركة المؤشر (أجهزة الفأرة فقط، ويتوقف عند «تقليل الحركة» أو «بدون حركة»)
  const TILT = new Set(['neo', 'aurora', 'cinema']);
  const fine = window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  const still = () => (window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches) || document.body.classList.contains('no-motion');
  let last = null;
  const reset = el => { if (el) { el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); } };
  if (fine) document.addEventListener('pointermove', e => {
    const b = document.body; if (!b || !TILT.has(b.dataset.th) || still()) { reset(last); last = null; return; }
    const el = e.target.closest && e.target.closest('.kpi.btnlike');
    if (el !== last) { reset(last); last = el; }
    if (!el) return;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    el.style.setProperty('--ry', ((x - .5) * 7).toFixed(2) + 'deg'); el.style.setProperty('--rx', ((.5 - y) * 6).toFixed(2) + 'deg');
  }, { passive: true });

  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && (n.id === 'thPick' || (n.querySelector && n.querySelector('#thPick')))) upgrade(n.parentNode || n); })
    .observe(document.documentElement, { childList: true, subtree: true });
})();
