/* السمات الاحترافية — الإصدار الثالث «اتجاهات التصميم» (2026-12-11، اختيار المالك من صفحة المعاينة: الثمانية كلها)
   ثماني سمات كاملة تُضاف إلى A.THEMES بعد ui-pro.js وthemes-pro.js:
     teal فيروزي هادئ · sands رمال مكة · prism شفق زجاجي · night ليل فيروزي ·
     swiss أبيض سويسري · clay طين ثلاثي الأبعاد · bento بنتو حيوي · royal ملكي كحلي وذهبي
   كل سمة = متغيرات ألوان المنصة (--navy/--bg/--card/...) + الشريط العلوي والقائمة والأزرار والبطاقات والجداول والحقول
   + نمط أيقونات + زوايا + حركة دخول الصفحات والتبويبات والنوافذ والقوائم + تفاعل عند المرور واللمس.
   «خيارات السمة» داخل «إعدادات المظهر» (لكل مستخدم، وللمالك جعلها افتراضية للمدرسة settings.uithopt):
     الوضع الليلي (حسب السمة/يتبع الجهاز/دائمًا/أبدًا) — يعمل مع أي سمة بقلب ألوان الصفحة مع إبقاء الصور والشعار والشريط العلوي كما هي،
     نمط الأيقونات (خطية/ثنائية اللون/عريضة/مربعات ملونة)، الزوايا (حادة/متوسطة/دائرية)، قوة الحركة (كاملة/هادئة).
   تحترم «تقليل الحركة» في الجهاز و«بدون حركة» في المظهر، ولا تمس الطباعة أو ملفات التصدير أو البيانات.
   البنية لمن يبني فوقها: DIRS (تعريف كل سمة) → themeCSS(k, t) (القواعد المشتركة) + t.x (لمسات السمة) → apply() (سمات body). */
(function () {
  const A = window.APP; if (!A || !A.THEMES) return;
  const { S, api, $, $$, esc } = A;

  const DIRS = {
    teal: {
      n: 'فيروزي هادئ', d: 'هدوء ومساحات نظيفة بلمسة فيروزية مريحة للعين', ico: 'line', mo: 'up',
      v: '--navy:#0B5E5D;--blue:#0E7C7B;--sky:#14B8A6;--pale:#E0F4F1;--line:#9ED8D0;--mid:#3FB8AA;--soft:#7CCFC4;--bg:#F2FAF9;--card:#fff;--ink:#0F2E2E;--muted:#46605F;--faint:#587170;--border:#D5ECE9;--r:18px;--r-sm:12px;--sh1:0 1px 2px rgba(14,124,123,.06),0 4px 12px -4px rgba(14,124,123,.1);--sh2:0 1px 2px rgba(14,124,123,.06),0 10px 28px -12px rgba(14,124,123,.22);--th-ring:rgba(20,184,166,.22)',
      bg: 'radial-gradient(900px 420px at 100% -10%,rgba(20,184,166,.1),transparent 60%),#F2FAF9',
      top: 'linear-gradient(180deg,#0E6A69,#0B4F4E)', tl: 'linear-gradient(90deg,#14B8A6,#5EEAD4,#14B8A6)',
      btn: 'linear-gradient(180deg,#0F8584,#0B6B6A)', bsh: '0 1px 0 rgba(255,255,255,.18) inset,0 6px 14px -6px rgba(14,124,123,.55)', bpress: 'scale(.97)',
      nav: '#fff', ni: 'var(--muted)', nh: '#E0F4F1', nhi: '#0B5E5D', non: '#E0F4F1', noni: '#0B5E5D', nbar: '#14B8A6', ntop: '#0E7C7B',
      kd: 'linear-gradient(160deg,#0E7C7B,#0B4F4E)', tq: 'linear-gradient(135deg,#0B4F4E,#0E7C7B 60%,#14B8A6)',
      sw: 'linear-gradient(135deg,#F2FAF9 0 55%,#14B8A6 55% 70%,#0E7C7B 70%)',
      x: B => `${B} .kpi.btnlike:hover{transform:translateY(-4px);box-shadow:0 16px 32px -14px rgba(14,124,123,.35)}
${B} .kpi.btnlike:hover svg{transform:scale(1.12) rotate(-6deg)}${B} .kpi svg{transition:transform .25s var(--ease)}`
    },
    sands: {
      n: 'رمال مكة', d: 'رملي وزمردي وذهبي بأقواس ونقش هندسي — بروح المشاريع السعودية الحديثة', ico: 'duo', mo: 'slide', font: 'Reem Kufi', navDark: 1,
      v: '--navy:#0F5A4A;--blue:#0F5A4A;--sky:#C9A45C;--pale:#F1E7D0;--line:#E2C27E;--mid:#B07D2B;--soft:#D9BD84;--bg:#F8F3E8;--card:#FFFDF8;--ink:#2B2117;--muted:#5E4F3C;--faint:#6B5A45;--border:#E8DCC4;--r:16px;--r-sm:10px;--sh1:0 1px 2px rgba(107,90,69,.08),0 4px 12px -4px rgba(107,90,69,.12);--sh2:0 2px 0 #EADFC8,0 12px 26px -14px rgba(107,90,69,.3);--th-ring:rgba(201,164,92,.28)',
      bg: 'repeating-linear-gradient(45deg,rgba(176,125,43,.06) 0 1px,transparent 1px 26px),repeating-linear-gradient(-45deg,rgba(176,125,43,.06) 0 1px,transparent 1px 26px),#F8F3E8',
      top: 'repeating-linear-gradient(45deg,rgba(226,194,126,.09) 0 1px,transparent 1px 18px),repeating-linear-gradient(-45deg,rgba(226,194,126,.09) 0 1px,transparent 1px 18px),linear-gradient(180deg,#125E4E,#0C4337)', tl: 'linear-gradient(90deg,#B07D2B,#E2C27E,#B07D2B)',
      btn: 'linear-gradient(180deg,#137060,#0F5A4A)', bsh: '0 1px 0 rgba(255,255,255,.2) inset,0 3px 0 #0A3D32,0 8px 16px -8px rgba(15,90,74,.5)', bpress: 'translateY(2px)',
      nav: 'repeating-linear-gradient(45deg,rgba(226,194,126,.08) 0 1px,transparent 1px 20px),repeating-linear-gradient(-45deg,rgba(226,194,126,.08) 0 1px,transparent 1px 20px),#0F4A3E', ni: '#CFE3D9', nh: 'rgba(255,255,255,.08)', nhi: '#fff', non: 'rgba(214,173,96,.2)', noni: '#F3D9A4', nbar: '#E2C27E', ntop: '#0F5A4A',
      kd: 'linear-gradient(160deg,#137060,#0C4337)', tq: 'linear-gradient(135deg,#0C4337,#0F5A4A 60%,#8A6420)',
      sw: 'linear-gradient(135deg,#F8F3E8 0 50%,#0F5A4A 50% 75%,#B07D2B 75%)',
      x: B => `${B} .kpi:not(.navy){border-radius:56px 56px var(--r) var(--r)/30px 30px var(--r) var(--r);padding-top:20px}
${B} .kpi.btnlike:hover{transform:translateY(-3px);box-shadow:0 2px 0 #E2C27E,0 16px 30px -14px rgba(176,125,43,.4)}
${B} .tabs button.on{border-color:#C9A45C}${B} .nav a .cnt{color:#2B2117}
${B} .tq-ic .g{background:linear-gradient(145deg,#E2C27E,#B07D2B)}${B} .tq-ic:nth-child(3n+2) .g{background:linear-gradient(145deg,#2E9A80,#0F5A4A)}${B} .tq-ic:nth-child(3n) .g{background:linear-gradient(145deg,#D9886A,#A3482A)}`
    },
    prism: {
      n: 'شفق زجاجي', d: 'بطاقات زجاجية فوق تدرّج فيروزي وبنفسجي ناعم', ico: 'tile', mo: 'zoom',
      v: '--navy:#3730A3;--blue:#4338CA;--sky:#2DD4BF;--pale:#E8EAFE;--line:#A5B4FC;--mid:#6366F1;--soft:#99A3F5;--bg:#EEF3FF;--card:rgba(255,255,255,.74);--ink:#13203A;--muted:#3D4B66;--faint:#475571;--border:rgba(255,255,255,.88);--r:22px;--r-sm:14px;--sh1:0 4px 16px -6px rgba(30,41,90,.14);--sh2:0 10px 34px -14px rgba(30,41,90,.24);--th-ring:rgba(99,102,241,.25)',
      bg: 'radial-gradient(800px 520px at 92% 0,rgba(45,212,191,.42),transparent 62%),radial-gradient(760px 560px at 0 35%,rgba(129,140,248,.42),transparent 62%),radial-gradient(800px 560px at 55% 105%,rgba(56,189,248,.32),transparent 62%),#EEF3FF', bgfix: 1,
      top: 'linear-gradient(100deg,rgba(30,27,75,.93),rgba(55,48,163,.9))', tl: 'linear-gradient(90deg,#2DD4BF,#818CF8,#38BDF8)',
      btn: 'linear-gradient(135deg,#0EA5A4,#4338CA)', bsh: '0 8px 20px -6px rgba(67,56,202,.45),inset 0 1px 0 rgba(255,255,255,.25)', bpress: 'scale(.97)',
      nav: 'rgba(255,255,255,.55)', ni: 'var(--muted)', nh: 'rgba(255,255,255,.85)', nhi: '#3730A3', non: 'linear-gradient(135deg,#0EA5A4,#4338CA)', noni: '#fff', nbar: 'transparent', ntop: 'linear-gradient(135deg,#0EA5A4,#4338CA)',
      kd: 'linear-gradient(135deg,#0EA5A4,#4338CA)', tq: 'linear-gradient(120deg,#1E1B4B,#4338CA 55%,#0EA5A4)',
      sw: 'linear-gradient(135deg,#2DD4BF,#818CF8 55%,#38BDF8)',
      x: B => `${B} .card,${B} .kpi:not(.navy),${B}.ui-side .nav,${B} .bnav,${B} .modal{-webkit-backdrop-filter:blur(16px) saturate(1.3);backdrop-filter:blur(16px) saturate(1.3)}
${B} .top{-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
${B} .tbl th{background:rgba(255,255,255,.94)}${B} .modal{background:rgba(255,255,255,.9)}
${B} .kpi.btnlike:hover{transform:translateY(-4px);box-shadow:0 0 0 2px rgba(255,255,255,.95),0 18px 40px -14px rgba(67,56,202,.32)}
html ${B}[data-th][data-ico=tile] .nav a svg,html ${B}[data-th][data-ico=tile] .nav a.on svg{background:linear-gradient(135deg,#2DD4BF,#6366F1);color:#fff}
${B} .tq-ic .g{background:linear-gradient(135deg,#2DD4BF,#6366F1)}`
    },
    night: {
      n: 'ليل فيروزي', d: 'وضع ليلي أنيق: كحلي عميق وتوهج فيروزي ولمسة ذهبية', ico: 'line', mo: 'reveal', navDark: 1, darkDef: 1,
      v: '--navy:#0B5E5D;--blue:#0E7C7B;--sky:#14B8A6;--pale:#E0F4F1;--line:#9ED8D0;--mid:#3FB8AA;--soft:#7CCFC4;--bg:#EEF5F6;--card:#fff;--ink:#0F2E2E;--muted:#46605F;--faint:#587170;--border:#D5ECE9;--r:16px;--r-sm:12px;--th-ring:rgba(20,184,166,.25)',
      // ألوان «ما قبل القلب»: بعد قلب الصفحة ليلاً تصير: خلفية #07141C، بطاقات #0E2230، فيروزي متوهج #2DD4BF، ذهبي #E7C46B
      vn: '--navy:#001A14;--blue:#007560;--sky:#00543E;--pale:#B8D8E7;--line:#87B7C7;--mid:#007560;--soft:#2E7A6A;--bg:#E2EFF7;--card:#D0E4F2;--ink:#031110;--muted:#2E474C;--faint:#415C62;--border:#B1D0E0;--ok:#7A1F45;--oktx:#7A1F45;--okbg:#C9DDEE;--warnbg:#C7D6F2;--warn:#5C3900',
      bg: '#EEF5F6', top: 'linear-gradient(180deg,#0B1D29,#07141C)', tl: 'linear-gradient(90deg,#2DD4BF,#E7C46B,#2DD4BF)',
      btn: 'linear-gradient(180deg,#0F8584,#0B6B6A)', bsh: '0 6px 16px -6px rgba(14,124,123,.6)', bpress: 'scale(.97)',
      nav: '#0A1B26', ni: '#A9C2C7', nh: 'rgba(45,212,191,.08)', nhi: '#E6F4F3', non: 'rgba(45,212,191,.13)', noni: '#5EEAD4', nbar: '#2DD4BF', ntop: '#0E7C7B',
      kd: 'linear-gradient(160deg,#0E7C7B,#0B4F4E)', tq: 'linear-gradient(135deg,#0B1D29,#0E3B44 60%,#0E7C7B)',
      sw: 'radial-gradient(circle at 70% 30%,#2DD4BF 0 6px,transparent 7px),linear-gradient(135deg,#07141C,#0E2230)',
      x: B => `${B}.ui-side .nav a.on{box-shadow:inset -3px 0 0 #2DD4BF,0 0 18px rgba(45,212,191,.14)}
${B} .nav a svg{filter:drop-shadow(0 0 4px rgba(45,212,191,.35))}
${B} .kpi.btnlike:hover{transform:perspective(700px) rotateX(4deg) rotateY(-5deg) translateY(-3px);box-shadow:0 0 0 1px rgba(14,124,123,.5),0 18px 36px -14px rgba(14,124,123,.45)}`
    },
    swiss: {
      n: 'أبيض سويسري', d: 'بساطة شديدة وخطوط رفيعة بألوان هوية المدرسة — الأسرع والأوضح', ico: 'line', mo: 'fade', isw: 1.5,
      v: '--bg:#FAFBFC;--card:#fff;--pale:#F1F4F8;--border:#E3E8EF;--muted:#4E6079;--faint:#5B6B82;--r:10px;--r-sm:8px;--sh1:none;--sh2:none;--th-ring:rgba(11,92,173,.18)',
      bg: '#FAFBFC', top: 'var(--navy)', tl: 'var(--sky)', tlh: '2px',
      btn: 'var(--navy)', bsh: 'none', bpress: 'scale(.98)',
      nav: '#FAFBFC', ni: 'var(--muted)', nh: '#F1F4F8', nhi: 'var(--navy)', non: '#EAF0F7', noni: 'var(--navy)', nbar: 'var(--navy)', ntop: 'var(--navy)',
      kd: 'var(--navy)', tq: 'var(--navy)',
      sw: 'linear-gradient(135deg,#fff 0 70%,#0B5CAD 70%)',
      x: B => `${B} .card,${B} .kpi:not(.navy){border:1px solid var(--border)}${B} .kpi::after{display:none}${B} .tq::after{display:none}
${B} .btn:not(.ghost):not(.sky):not(.ok):not(.bad):hover{background:var(--blue)}${B} .btn.ghost,${B} .btn.bad,${B} .btn.sky{box-shadow:none}
${B} .kpi.btnlike:hover{transform:none;border-color:#B7C4D6;background:#FBFCFE;box-shadow:none}${B} .kpi .v{font-weight:700}`
    },
    clay: {
      n: 'طين ثلاثي الأبعاد', d: 'عناصر بارزة ناعمة كأنها منحوتة وأزرار تنضغط فعلًا', ico: 'tile', mo: 'spring',
      v: '--bg:#E8EDF4;--card:#EDF1F7;--pale:#DCE6F3;--border:#D6DEEA;--muted:#4F5D75;--faint:#56647C;--r:22px;--r-sm:14px;--sh1:5px 5px 12px rgba(163,177,198,.5),-5px -5px 12px rgba(255,255,255,.85);--sh2:8px 8px 18px rgba(163,177,198,.55),-8px -8px 18px rgba(255,255,255,.9);--th-ring:rgba(58,177,219,.25)',
      bg: '#E8EDF4', top: 'linear-gradient(180deg,#0B3A78,var(--navy))', tl: 'linear-gradient(90deg,var(--sky),var(--mid),var(--sky))',
      btn: 'linear-gradient(180deg,#0B3A78,var(--navy))', bsh: '0 1px 0 rgba(255,255,255,.18) inset,0 4px 0 #04193A,0 8px 16px -6px rgba(8,43,90,.5)', bpress: 'translateY(3px)',
      nav: '#E8EDF4', ni: 'var(--muted)', nh: '#EDF1F7', nhi: 'var(--navy)', non: '#EDF1F7', noni: 'var(--blue)', nbar: 'transparent', ntop: 'var(--navy)',
      kd: 'linear-gradient(160deg,#0B3A78,var(--navy))', tq: 'linear-gradient(135deg,#082B5A,#005499)',
      sw: 'linear-gradient(145deg,#F4F7FB,#C9D5E5)',
      x: B => `${B} .card,${B} .kpi:not(.navy){border-color:transparent}${B} .kpi::after{display:none}
${B}.ui-side .nav a.on{box-shadow:var(--sh1)}${B} .btn.ghost{background:var(--card);border-color:transparent;box-shadow:var(--sh1)}
${B} .in{background:#E8EDF4;border-color:transparent;box-shadow:inset 3px 3px 7px rgba(163,177,198,.55),inset -3px -3px 7px rgba(255,255,255,.9)}
${B} .kpi.btnlike:hover{transform:translateY(-3px)}${B} .kpi.btnlike:active{transform:translateY(1px);box-shadow:inset 5px 5px 10px rgba(163,177,198,.55),inset -5px -5px 10px rgba(255,255,255,.9)}
${B} .tbl th{background:var(--card)}${B} .tbl tr:hover td{background:#E4EAF2}`
    },
    bento: {
      n: 'بنتو حيوي', d: 'مربعات بألوان باستيل وأرقام كبيرة جريئة وأزرار بيضاوية', ico: 'bold', mo: 'pop',
      v: '--navy:#1D2433;--blue:#2B3A55;--sky:#7CC7B2;--pale:#EFEDE4;--line:#CFCBBB;--mid:#4A5468;--soft:#9AA3B5;--bg:#F6F5EF;--card:#fff;--ink:#1D2433;--muted:#4A5468;--faint:#566075;--border:#E7E3D6;--r:24px;--r-sm:14px;--sh1:none;--sh2:0 1px 0 #E7E3D6;--th-ring:rgba(29,36,51,.18)',
      bg: '#F6F5EF', top: '#1D2433', tl: 'linear-gradient(90deg,#9FE0CE,#B9DDF7,#FBC8AB,#CFC2F2)',
      btn: '#1D2433', bsh: '0 6px 14px -6px rgba(29,36,51,.45)', bpress: 'scale(.96)',
      nav: '#F6F5EF', ni: 'var(--muted)', nh: '#EAE8DE', nhi: '#1D2433', non: '#1D2433', noni: '#fff', nbar: 'transparent', ntop: '#1D2433',
      kd: '#1D2433', tq: 'linear-gradient(135deg,#1D2433,#2B3A55)',
      sw: 'conic-gradient(#D7F3EC 0 25%,#DCEEFB 0 50%,#FDE7D9 0 75%,#E9E3F8 0)',
      x: B => `${B} .btn,${B}.ui-side .nav a,${B} .nav a{border-radius:99px}${B} .kpi::after{display:none}
${B} .kpi:not(.navy){border:0}${B} .kpi:not(.navy):nth-child(4n+1){background:#D7F3EC}${B} .kpi:not(.navy):nth-child(4n+2){background:#DCEEFB}${B} .kpi:not(.navy):nth-child(4n+3){background:#FDE7D9}${B} .kpi:not(.navy):nth-child(4n+4){background:#E9E3F8}
${B} .kpi .v{font-size:34px}${B} .kpi.btnlike:hover{transform:rotate(-1.2deg) scale(1.03);box-shadow:0 14px 26px -16px rgba(29,36,51,.45)}
${B} .tabs button.on{border-color:#1D2433}${B} .tq-ic:nth-child(4n+1) .g{background:#9FE0CE}${B} .tq-ic:nth-child(4n+2) .g{background:#B9DDF7}${B} .tq-ic:nth-child(4n+3) .g{background:#FBC8AB}${B} .tq-ic:nth-child(4n) .g{background:#CFC2F2}${B} .tq-ic .g svg{color:#1D2433;filter:none}`
    },
    royal: {
      n: 'ملكي كحلي وذهبي', d: 'فخامة رسمية: كحلي عميق وخطوط ذهبية وخلفية عاجية', ico: 'duo', mo: 'grace', font: 'El Messiri', navDark: 1,
      v: '--navy:#0B2545;--blue:#123A6B;--sky:#C1A463;--pale:#F5EDD8;--line:#E2C77E;--mid:#B08D3C;--soft:#D8BE80;--bg:#FAF8F2;--card:#fff;--ink:#0B2545;--muted:#56607A;--faint:#5F6982;--border:#ECE5D2;--r:14px;--r-sm:10px;--sh1:0 1px 2px rgba(11,37,69,.05),0 4px 12px -4px rgba(11,37,69,.08);--sh2:0 1px 2px rgba(11,37,69,.05),0 12px 28px -14px rgba(11,37,69,.18);--th-ring:rgba(193,164,99,.3)',
      bg: 'radial-gradient(900px 420px at 100% -10%,rgba(193,164,99,.1),transparent 60%),#FAF8F2',
      top: 'linear-gradient(180deg,#0E2D54,#0B2545)', tl: 'linear-gradient(90deg,#B08D3C,#E6CF96,#B08D3C)',
      btn: 'linear-gradient(180deg,#123A6B,#0B2545)', bsh: 'inset 0 0 0 1px rgba(230,207,150,.45),0 6px 14px -6px rgba(11,37,69,.5)', bpress: 'scale(.97)',
      nav: '#0B2545', ni: '#C9D2E0', nh: 'rgba(255,255,255,.07)', nhi: '#fff', non: 'rgba(193,164,99,.18)', noni: '#E6CF96', nbar: '#C1A463', ntop: '#0B2545',
      kd: 'linear-gradient(160deg,#123A6B,#0B2545)', tq: 'linear-gradient(135deg,#0B2545,#123A6B 70%,#2A4E7E)',
      sw: 'linear-gradient(135deg,#FAF8F2 0 50%,#0B2545 50% 80%,#C1A463 80%)',
      x: B => `${B} .card{box-shadow:inset 0 3px 0 #D8BE80,var(--sh2)}${B} .btn:not(.ghost):not(.sky):not(.ok):not(.bad){color:#F5EFD9}
${B} .kpi:not(.navy)::before{content:"";position:absolute;top:0;right:0;left:0;height:3px;background:linear-gradient(90deg,#B08D3C,#E6CF96,#B08D3C);transform-origin:right;z-index:1}
${B} .kpi.navy .v{color:#E6CF96}${B} .kpi::after{border-color:#F5EDD8}
${B} .kpi.btnlike:hover{transform:translateY(-2px);box-shadow:0 14px 30px -14px rgba(11,37,69,.3)}
${B} .card>.head h2,${B} .card>h2{background:linear-gradient(transparent 82%,rgba(193,164,99,.35) 0) no-repeat;display:inline;padding-bottom:1px}
${B} .tq-ic .g{background:linear-gradient(145deg,#1B4677,#0B2545)}${B} .tq-ic .g svg{color:#E6CF96}${B} .tq-ring{background:conic-gradient(#E6CF96 calc(var(--p)*1%),rgba(255,255,255,.18) 0)}`
    }
  };

  // ---------- القواعد المشتركة لكل سمة (تُبنى من التعريف) ----------
  const NOTB = ':not(.ghost):not(.sky):not(.ok):not(.bad)';
  function themeCSS(k, t) {
    const B = `body[data-th=${k}]`;
    return `
${B}{${t.v};background:${t.bg}${t.bgfix ? ';background-attachment:fixed' : ''}}
${B} .top{background:${t.top}}${B} .top::after{background:${t.tl};height:${t.tlh || '3px'}}
${B} .btn${NOTB}{background:${t.btn};box-shadow:${t.bsh};transition:transform .15s var(--ease),box-shadow .2s var(--ease),filter .2s var(--ease)}
${B} .btn${NOTB}:hover{filter:brightness(1.08)}${B} .btn:active{transform:${t.bpress}}
${B} .btn.ghost{background:var(--card);color:var(--navy);border-color:var(--border);box-shadow:0 1px 2px rgba(0,0,0,.04)}
${B} .card{border-color:var(--border)}
${B} .kpi:not(.navy){background:var(--card);border:1px solid var(--border);box-shadow:var(--sh2)}${B} .kpi::after{border-color:var(--pale)}
${B} .kpi.navy{background:${t.kd}}
${B} .tbl th{background:var(--card);border-bottom-color:var(--pale)}${B} .tbl td{border-bottom-color:var(--border)}${B} .tbl tr:hover td{background:var(--pale)}
${B} .in{border-color:var(--border);border-radius:var(--r-sm)}${B} .in:focus{border-color:var(--sky);box-shadow:0 0 0 4px var(--th-ring)}
${B} .tabs button.on{color:var(--navy);border-color:var(--sky)}${B} .chip-filter button.on{background:var(--navy);border-color:var(--navy)}
${B} .nav a.on{background:${t.ntop};border-color:transparent;color:#fff;box-shadow:0 8px 18px -10px rgba(0,0,0,.45)}
@media (min-width:761px){${B}.ui-side .nav{background:${t.nav};border-color:${t.navDark ? 'transparent' : 'var(--border)'}}
${B}.ui-side .nav a{color:${t.ni}}${B}.ui-side .nav a:hover{background:${t.nh};color:${t.nhi}}
${B}.ui-side .nav a.on{background:${t.non};color:${t.noni};box-shadow:inset -3px 0 0 ${t.nbar}}
${t.navDark ? `${B}.ui-side .nav .sfoot{border-top-color:rgba(255,255,255,.14)}${B}.ui-side .nav .sfoot button{color:${t.ni}}${B}.ui-side .nav .sfoot button:hover{background:${t.nh};color:#fff}
${B} .nav .ng-h{color:${t.ni};background:transparent}${B} .nav .ng-h:hover{background:${t.nh};color:#fff}${B} .nav .ng-g.has-on>.ng-h{color:${t.noni}}${B} .nav .ng-b>.ng-in{border-inline-start-color:rgba(255,255,255,.14)}${B} .nav .ng-h>svg:first-child{color:${t.noni}}${B} .nav .ng-sub{color:${t.ni};opacity:.8}${B} .nav .ng-sep{background:rgba(255,255,255,.14)}` : ''}}
${B} .bnav{background:var(--card);border-top-color:var(--border)}${B} .bnav .on{color:var(--navy);background:var(--pale)}
${B} .modal,${B} .menu,${B} .sheet{background:var(--card)}${B} .modal{border-radius:calc(var(--r) + 4px)}
${B} .tq,${B} .hm-hero{background:${t.tq}}${B} .side-fab{background:${t.btn}}
${t.font ? `${B} .card h2,${B} .card h3,${B} .modal h3,${B} main h1,${B} .tq-wk h2{font-family:'${t.font}','GE SS Two','Tajawal',sans-serif;letter-spacing:0}` : ''}
${t.isw ? `${B}[data-ico]{--isw:${t.isw}}` : ''}
${t.x(B)}`;
  }

  // ---------- الحركة: دخول الصفحات والتبويبات (نافذة قصيرة بعد التنقل)، والنوافذ والقوائم ----------
  const MO = {
    up: ['thUp .45s cubic-bezier(.2,.7,.2,1)', 'thUp .28s cubic-bezier(.2,.7,.2,1)'],
    slide: ['thSlide .5s cubic-bezier(.2,.7,.2,1)', 'thSlide .3s cubic-bezier(.2,.7,.2,1)'],
    zoom: ['thZoom .55s cubic-bezier(.2,.7,.2,1)', 'thZoom .32s cubic-bezier(.2,.7,.2,1)'],
    reveal: ['thUp .4s cubic-bezier(.2,.7,.2,1)', 'thPop .3s cubic-bezier(.2,.7,.2,1)'],
    fade: ['thFade .16s ease-out', 'thFade .12s ease-out'],
    spring: ['thSpring .55s cubic-bezier(.34,1.56,.64,1)', 'thSpring .4s cubic-bezier(.34,1.56,.64,1)'],
    pop: ['thPopR .5s cubic-bezier(.34,1.56,.64,1)', 'thPop .35s cubic-bezier(.34,1.56,.64,1)'],
    grace: ['thFade .6s ease', 'thUp .35s ease']
  };
  const ANIM_SEL = 'main :is(.card,.kpi,.tq,.hm-hero,.hm-grp,.notice,.lesson,.res,.claim,.exrow,.tpl)';
  const motionCSS = Object.entries(DIRS).map(([k, t]) => `body[data-th=${k}]{--th-anim:${MO[t.mo][0]};--th-modal:${MO[t.mo][1]}}`).join('\n') + `
body[data-mo=calm]{--th-anim:thFade .22s ease-out;--th-modal:thFade .16s ease-out}
@media (prefers-reduced-motion:no-preference){
body.thx.th-in ${ANIM_SEL}{animation:var(--th-anim) both}
${[2, 3, 4, 5, 6].map(i => `body.thx.th-in ${ANIM_SEL}:nth-child(${i}){animation-delay:${(i - 1) * 45}ms}`).join('')}
body.thx[data-th=night].th-in:not([data-mo=calm]) main{animation:thReveal .7s cubic-bezier(.6,0,.2,1) both}
body.thx[data-th=royal].th-in:not([data-mo=calm]) main .kpi::before{animation:thLine .9s .25s ease both}
body.thx .ovl{animation:thFade .2s ease-out both}body.thx .ovl .modal{animation:var(--th-modal) both}
body.thx .menu{animation:thMenu .18s ease-out both;transform-origin:top left}
body.thx .sheet{animation:thSheet .32s cubic-bezier(.2,.8,.2,1) both}
body.thx #toasts>*{animation:thToast .3s cubic-bezier(.2,.8,.2,1) both}
body.thx details[open]>:not(summary){animation:thFade .25s ease-out both}
body.thx .tabs button{transition:color .2s var(--ease),border-color .25s var(--ease),background .2s var(--ease)}
body.thx .nav a,body.thx .bnav a,body.thx .bnav button{transition:background .2s var(--ease),color .2s var(--ease),box-shadow .2s var(--ease)}
body.thx .nav a:hover svg{transform:translateY(-1px) scale(1.08)}body.thx .nav a svg{transition:transform .25s cubic-bezier(.34,1.56,.64,1)}
body.thx .card,body.thx .kpi{transition:transform .25s var(--ease),box-shadow .25s var(--ease),border-color .2s var(--ease),background .2s var(--ease)}
body.thx .tbl tr td{transition:background .15s ease}
}
@keyframes thUp{from{opacity:0;transform:translateY(14px)}}@keyframes thSlide{from{opacity:0;transform:translateX(26px)}}
@keyframes thZoom{from{opacity:0;transform:scale(.95);filter:blur(6px)}}@keyframes thFade{from{opacity:0}}
@keyframes thSpring{from{opacity:0;transform:scale(.9)}}@keyframes thPop{from{opacity:0;transform:scale(.94)}}@keyframes thPopR{from{opacity:0;transform:scale(.86) rotate(-2deg)}}
@keyframes thReveal{from{clip-path:circle(0% at 100% 0)}to{clip-path:circle(150% at 100% 0)}}@keyframes thLine{from{transform:scaleX(0)}}
@keyframes thMenu{from{opacity:0;transform:translateY(-6px) scale(.97)}}@keyframes thSheet{from{transform:translateY(100%)}}@keyframes thToast{from{opacity:0;transform:translateY(12px) scale(.96)}}`;

  // ---------- الأيقونات: نمط موحّد لكل أيقونات المنصة الخطية (القائمة والأزرار والصفحات والجداول والنوافذ) ----------
  const ICO = 'svg[viewBox="0 0 24 24"][fill=none]';
  const iconCSS = `
body[data-ico]{--isw:1.75}body[data-ico=line]{--isw:1.6}body[data-ico=duo]{--isw:1.8}body[data-ico=bold]{--isw:2.4}body[data-ico=tile]{--isw:1.9}
body[data-ico] ${ICO}{stroke-width:var(--isw)}
body[data-ico=duo] ${ICO} :is(path,rect,circle,ellipse,polygon):not([fill]){fill:currentColor;fill-opacity:.16}
html body[data-ico][data-th]:not([data-ico=tile]) .nav a svg,html body[data-ico][data-th]:not([data-ico=tile]) .nav a.on svg{background:transparent;box-shadow:none;color:currentColor;padding:4px}
body[data-ico=tile] .bnav ${ICO}{stroke-width:2}`;

  // ---------- الزوايا ----------
  const radCSS = `body[data-rad=sharp]{--r:8px;--r-sm:6px}body[data-rad=mid]{--r:14px;--r-sm:10px}body[data-rad=round]{--r:22px;--r-sm:14px}
body[data-rad] .btn,body[data-rad] .in,body[data-rad] .nav a{border-radius:var(--r-sm)}body[data-rad] .modal{border-radius:calc(var(--r) + 4px)}`;

  // ---------- الوضع الليلي لأي سمة: قلب ألوان الصفحة مع إبقاء الصور والفيديو والشعار والشريط العلوي (والقائمة الداكنة) كما هي ----------
  const INV = 'invert(1) hue-rotate(180deg)';
  const navDarkSel = Object.keys(DIRS).filter(k => DIRS[k].navDark).concat(['cinema']).map(k => `html.th-night body.ui-side[data-th=${k}] .nav`); // داخل min-width:761px فقط
  const nightCSS = `
html.th-night{filter:${INV};background:#fff}
html.th-night body{--bg:#fff;--card:#ECF0F4;--pale:#E1E7EE;--border:#D3DBE5;--sh1:0 0 0 1px rgba(0,0,0,.07);--sh2:0 0 0 1px rgba(0,0,0,.08);background:#fff;background-attachment:scroll}
html.th-night body[data-th=night]{${DIRS.night.vn};--sh1:0 0 0 1px rgba(0,0,0,.06);--sh2:0 0 0 1px rgba(0,0,0,.08)}
html.th-night body[data-th=night] .tbl th,html.th-night body[data-th=night] .bnav,html.th-night body[data-th=night] .modal,html.th-night body[data-th=night] .menu,html.th-night body[data-th=night] .sheet,html.th-night body[data-th=night] .btn.ghost,html.th-night body[data-th=night] .kpi:not(.navy){background:var(--card)}
html.th-night body[data-th=night] .btn${NOTB}{background:#44B2B1;color:#000;box-shadow:0 0 0 1px rgba(0,0,0,.1)}
html.th-night .ovl{background:rgba(255,255,255,.5)}
html.th-night .top,html.th-night :is(img,video,canvas,iframe,picture,.no-inv):not(.top *){filter:${INV}}
@media (min-width:761px){${navDarkSel.join(',')}{filter:${INV}}${navDarkSel.map(s => s + ' :is(img,video,canvas,iframe,picture)').join(',')}{filter:none}}
html.th-night .kpi.navy,html.th-night .tq,html.th-night .hm-hero{filter:${INV}}html.th-night .kpi.navy :is(img,video,canvas),html.th-night .tq :is(img,video,canvas),html.th-night .hm-hero :is(img,video,canvas){filter:none}
@media print{html.th-night,html.th-night *{filter:none!important}}`;

  // ---------- معاينات مصغّرة في نافذة الاختيار ----------
  const P = (k, bg, top, c, b) => `#thPick .thp[data-p=${k}]{background:${bg}}#thPick .thp[data-p=${k}] .t{background:${top}}#thPick .thp[data-p=${k}] .c{${c}}#thPick .thp[data-p=${k}] .b{background:${b}}`;
  const pickCSS = [
    P('teal', '#F2FAF9', '#0B4F4E', 'border:1px solid #D5ECE9;border-radius:9px', '#0E7C7B'),
    P('sands', 'repeating-linear-gradient(45deg,rgba(176,125,43,.12) 0 1px,transparent 1px 8px),#F8F3E8', '#0F4A3E', 'background:#FFFDF8;border-radius:22px 22px 6px 6px/12px 12px 6px 6px;border:1px solid #E8DCC4', '#B07D2B'),
    P('prism', 'radial-gradient(50px 40px at 100% 0,rgba(45,212,191,.6),transparent),radial-gradient(50px 40px at 0 70%,rgba(129,140,248,.6),transparent),#EEF3FF', 'rgba(55,48,163,.9)', 'background:rgba(255,255,255,.65);border:1px solid #fff;border-radius:10px', 'linear-gradient(135deg,#0EA5A4,#4338CA)'),
    P('night', '#07141C', '#0A1B26', 'background:#0E2230;border:1px solid #1B3A4A;box-shadow:0 0 10px rgba(45,212,191,.25)', '#2DD4BF'),
    P('swiss', '#fff', 'var(--navy)', 'border:1px solid #E3E8EF;border-radius:4px', 'var(--navy)'),
    P('clay', '#E8EDF4', 'var(--navy)', 'background:#EDF1F7;box-shadow:4px 4px 8px rgba(163,177,198,.6),-3px -3px 6px #fff;border-radius:10px', 'var(--navy)'),
    P('bento', '#F6F5EF', '#1D2433', 'background:conic-gradient(#D7F3EC 0 50%,#FDE7D9 0);border-radius:12px', '#1D2433'),
    P('royal', '#FAF8F2', '#0B2545', 'background:#fff;box-shadow:inset 0 2px 0 #C1A463,0 3px 8px -3px rgba(11,37,69,.3)', '#0B2545')
  ].join('\n') + `
#thPick .thp{--navy:#082B5A;--blue:#005499;--sky:#3AB1DB}html.th-night #thPick .thp{filter:invert(1) hue-rotate(180deg)}
#thOpts{margin-top:4px;border:1px solid var(--border);border-radius:14px;padding:12px;background:var(--pale)}
#thOpts>b{display:block;margin-bottom:6px;color:var(--navy)}#thOpts .field{margin:8px 0 0}#thOpts .ui-opt button{min-height:40px}`;

  const css = document.createElement('style'); css.id = 'themesDirCss';
  css.textContent = Object.entries(DIRS).map(([k, t]) => themeCSS(k, t)).join('\n') + motionCSS + iconCSS + radCSS + nightCSS + pickCSS;
  document.head.appendChild(css);

  Object.entries(DIRS).forEach(([k, t]) => { A.THEMES[k] = { n: t.n, d: t.d, sw: t.sw }; });
  A.THEME_DIRS = DIRS;

  // ---------- خيارات السمة ----------
  const OK = 'dina_thopt';
  const DEF = { night: 'theme', ico: 'auto', rad: 'auto', mo: 'full' };
  const schoolOpt = () => (((S.school || {}).settings || {}).uithopt) || {};
  const getOpt = () => { let u = null; try { u = JSON.parse(localStorage.getItem(OK) || 'null'); } catch (_) { } return { ...DEF, ...schoolOpt(), ...(u || {}) }; };
  const putOpt = o => { try { localStorage.setItem(OK, JSON.stringify(o)); } catch (_) { } apply(); };
  const darkMQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  let fontLoaded = false;
  function loadFonts() {
    if (fontLoaded) return; fontLoaded = true;
    const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Reem+Kufi:wght@500;700&family=El+Messiri:wght@500;700&display=swap';
    document.head.appendChild(l);
  }
  const OLD_TILE = new Set(['depth', 'glass', 'pattern', 'neo', 'aurora', 'cinema']);
  function apply() {
    const b = document.body; if (!b) return;
    const th = b.dataset.th || '', t = DIRS[th], o = getOpt(), on = !!S.me;
    b.classList.toggle('thx', !!t && on);
    // الأيقونات: حسب السمة الجديدة، أو اختيار المستخدم لأي سمة (عدا الكلاسيكي إن لم يُختر)
    let ico = o.ico !== 'auto' ? o.ico : (t ? t.ico : '');
    if (ico === 'tile' && !t && !OLD_TILE.has(th)) ico = 'line';
    if (on && ico) b.dataset.ico = ico; else delete b.dataset.ico;
    if (on && o.rad !== 'auto') b.dataset.rad = o.rad; else delete b.dataset.rad;
    if (on && o.mo === 'calm') b.dataset.mo = 'calm'; else delete b.dataset.mo;
    const dark = on && (o.night === 'on' || (o.night === 'device' && darkMQ && darkMQ.matches) || (o.night === 'theme' && t && t.darkDef));
    document.documentElement.classList.toggle('th-night', !!dark);
    if (t && t.font) loadFonts();
  }
  if (darkMQ) { const f = () => apply(); darkMQ.addEventListener ? darkMQ.addEventListener('change', f) : darkMQ.addListener && darkMQ.addListener(f); }
  // تتبّع تغيّر السمة (ui-pro يضبط body[data-th] عند الدخول والتنقل وكل ثانية ونصف)
  const watchBody = () => { if (!document.body) return setTimeout(watchBody, 50); new MutationObserver(apply).observe(document.body, { attributes: true, attributeFilter: ['data-th'] }); apply(); };
  watchBody();
  setInterval(() => { if (!!S.me !== document.body.classList.contains('thx') && DIRS[document.body.dataset.th]) apply(); }, 2000);

  // نافذة الحركة القصيرة بعد التنقل أو فتح تبويب/قسم، حتى لا يتحرك المحتوى مع كل تحديث لحظي للبيانات
  let inT = 0;
  const enter = () => { const b = document.body; if (!b || !b.classList.contains('thx')) return; b.classList.remove('th-in'); void b.offsetWidth; b.classList.add('th-in'); clearTimeout(inT); inT = setTimeout(() => b.classList.remove('th-in'), 1500); };
  window.addEventListener('hashchange', enter);
  document.addEventListener('click', e => { const x = e.target.closest && e.target.closest('.tabs button,.seg .sg,.chip-filter button,[role=tab]'); if (x) setTimeout(enter, 0); }, true);
  setTimeout(enter, 300);
  A.themeEnter = enter;

  // ---------- واجهة «خيارات السمة» داخل «إعدادات المظهر» ----------
  const GROUPS = [
    ['night', 'الوضع الليلي', [['theme', 'حسب السمة'], ['device', 'يتبع الجهاز'], ['on', 'دائمًا'], ['off', 'أبدًا']]],
    ['ico', 'نمط الأيقونات', [['auto', 'حسب السمة'], ['line', 'خطية رفيعة'], ['duo', 'ثنائية اللون'], ['bold', 'عريضة'], ['tile', 'مربعات ملونة']]],
    ['rad', 'الزوايا', [['auto', 'حسب السمة'], ['sharp', 'حادة'], ['mid', 'متوسطة'], ['round', 'دائرية']]],
    ['mo', 'قوة الحركة', [['full', 'كاملة'], ['calm', 'هادئة']]]
  ];
  function optsPanel(pick) {
    if (!S.me || $('#thOpts')) return;
    const o = getOpt(), own = S.me.is_owner && !S.realMe;
    const d = document.createElement('div'); d.id = 'thOpts';
    d.innerHTML = `<b>خيارات السمة</b>${GROUPS.map(([k, l, opts]) => `<div class="field"><label>${l}</label><div class="ui-opt" data-tog="${k}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" class="${o[k] === v ? 'on' : ''}" aria-pressed="${o[k] === v}">${esc(t)}</button>`).join('')}</div></div>`).join('')}
      <p class="small muted" style="margin:8px 0 0">«بدون حركة» من خيار «الحركة» في الأسفل يوقف كل الحركات، وتتوقف أيضًا تلقائيًا إن فضّل جهازك تقليل الحركة.</p>
      ${own ? `<label class="small" style="display:flex;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" id="thOptDef"> اجعل هذه الخيارات افتراضية لكل المستخدمين</label>` : ''}`;
    pick.after(d);
    $$('[data-tog]', d).forEach(g => $$('button', g).forEach(btn => btn.onclick = async () => {
      const x = getOpt(); x[g.dataset.tog] = btn.dataset.v; putOpt(x);
      $$('button', g).forEach(y => { y.classList.toggle('on', y === btn); y.setAttribute('aria-pressed', y === btn); });
      const def = $('#thOptDef', d);
      if (def && def.checked && S.school) {
        const settings = { ...(S.school.settings || {}), uithopt: { night: x.night, ico: x.ico, rad: x.rad, mo: x.mo } };
        try { const r = await api.updateSchool(S.school.id, { settings }); S.school.settings = (r && r.settings) || settings; A.toast('أصبحت خيارات السمة افتراضية للمدرسة', 'ok'); } catch (e) { A.toast(e.message, 'err'); }
      }
    }));
  }
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType !== 1) continue; const p = n.id === 'thPick' ? n : (n.querySelector && n.querySelector('#thPick')); if (p) setTimeout(() => optsPanel(p), 0); } })
    .observe(document.documentElement, { childList: true, subtree: true });
})();
