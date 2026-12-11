/* المكتبة التفاعلية — window.LibKit (مشتركة بين library.html وصفحة المنصة V.library)
   الكتب التفاعلية والمعمل الافتراضي تُعرض بإذن صاحبها (2026-12-07): تُفتح بروابطها من موقعها دون نسخ أو تعديل.
   الإعدادات (schools.settings.library):
     {show:{books,lab,enrich,install}, hidden:[مفاتيح], custom:[{id,t,u,d,ic,cat,stages:[]}], cats:[{k,n,ic}], note} */
(function () {
  if (window.LibKit) return;
  const IO = 'https://falkalil.github.io/', SRC = IO + 'Book/';
  // نسخة المنصة من الكتب (books/build.py). كتب الإنجليزي لا تُنسخ وتُفتح من مصدرها.
  const HOST = (window.APP_CONFIG || {}).db === 'core' ? 'https://books.madarisera.com/' : 'https://dina-books.madarisera.com/';
  const GR = ['الأول الابتدائي', 'الثاني الابتدائي', 'الثالث الابتدائي', 'الرابع الابتدائي', 'الخامس الابتدائي', 'السادس الابتدائي', 'الأول المتوسط', 'الثاني المتوسط', 'الثالث المتوسط', 'الأول الثانوي', 'الثاني الثانوي', 'الثالث الثانوي'];
  const STAGE_OF = g => g <= 6 ? 'p' : g <= 9 ? 'm' : 's';
  // المصدر الرسمي للكتب الرقمية لكل الصفوف (خدمة «مقرراتي» في منصة مدرستي — وزارة التعليم)
  const OFFICIAL = 'https://schools.madrasati.sa/';
  const SUBJ = [['science', 'العلوم', '#2E8B57'], ['math', 'الرياضيات', '#005499'], ['arabic', 'لغتي', '#8A63C9'], ['social', 'الدراسات الاجتماعية', '#B7791F'], ['islamic', 'الدراسات الإسلامية', '#0F7C6E'], ['english', 'اللغة الإنجليزية', '#C2486A'], ['other', 'مواد أخرى', '#5B6B82']];
  const SEM = { 1: 'الفصل الدراسي الأول', 2: 'الفصل الدراسي الثاني' };

  // ---------- فهرس الكتب (مطابق لروابط المصدر) ----------
  // يُفتح الكتاب مباشرة (لا داخل إطار: الإطار يعطّل التقليب بالإصبع)
  const rd = u => u;
  const books = [];
  const add = (s, g, sem, name, url, lab) => books.push({ s, g, sem, name, url, lab, k: s + g + (sem === 2 ? '-s2' : '') });
  for (let g = 1; g <= 6; g++) {
    add('science', g, 1, 'العلوم', IO + 'science5/' + (g === 5 ? '' : 'grade' + g + '/'), IO + `science5/lab/grade${g}/`);
    add('math', g, 1, 'الرياضيات', IO + 'math/' + (g === 6 ? '' : 'grade' + g + '/'));
    add('arabic', g, 1, g >= 4 ? 'لغتي الجميلة' : 'لغتي', IO + `arabic/grade${g}/`);
    const ek = g <= 3 ? 'english' + g : 'topgoal' + (g - 3), ed = g <= 3 ? 'grade' + g : 'topgoal' + (g - 3);
    add('english', g, 1, g <= 3 ? 'We Can! ' + g : 'Top Goal ' + (g - 3), IO + `english/${ed}/`);
    add('science', g, 2, 'العلوم', IO + `science-s2/grade${g}-s2/`, IO + `science-s2/lab/grade${g}/`);
    add('math', g, 2, 'الرياضيات', IO + `math-s2/grade${g}-s2/`);
    add('arabic', g, 2, g >= 4 ? 'لغتي الجميلة' : 'لغتي', IO + `arabic-s2/grade${g}-s2/`);
    add('english', g, 2, g <= 3 ? 'We Can! ' + g : 'Top Goal ' + (g - 3), IO + `english-s2/grade${g}-s2/`);
    add('islamic', g, 1, 'الدراسات الإسلامية', IO + `islamic/grade${g}/`);
    add('islamic', g, 2, 'الدراسات الإسلامية', IO + `islamic/grade${g}-s2/`);
    if (g >= 4) {
      add('social', g, 1, 'الدراسات الاجتماعية', IO + `social/grade${g}/`);
      add('social', g, 2, 'الدراسات الاجتماعية', IO + `social/grade${g}-s2/`);
    }
  }
  for (let g = 7; g <= 9; g++) {
    add('science', g, 1, 'العلوم', IO + `science-mid/grade${g}/`);
    add('math', g, 1, 'الرياضيات', IO + `math-mid/grade${g}/`);
    add('arabic', g, 1, 'لغتي الخالدة', IO + `arabic-mid/grade${g}/`);
    add('islamic', g, 1, 'الدراسات الإسلامية', IO + `islamic-mid/grade${g}/`);
    add('english', g, 1, 'Super Goal ' + (g - 6), IO + `english-mid/supergoal${g - 6}/`);
  }
  const SO = SUBJ.map(x => x[0]);
  books.sort((a, b) => a.sem - b.sem || a.g - b.g || SO.indexOf(a.s) - SO.indexOf(b.s));
  const LAB = { 1: { u: HOST + 'science5/lab/', n: 71 }, 2: { u: HOST + 'science-s2/lab/', n: 72 } };
  const local = u => u && u.startsWith(IO) ? HOST + u.slice(IO.length) : u;
  books.forEach(b => { if (b.s !== 'english') { b.url = local(b.url); b.lab = local(b.lab); } });

  // ---------- المواد الإثرائية والمصادر ----------
  const CATS = [['official', 'المنصات الرسمية', '🏛️'], ['quran', 'القرآن والدراسات الإسلامية', '📖'], ['arabic', 'اللغة العربية والقراءة', '✍️'], ['english', 'اللغة الإنجليزية', '🔤'], ['math', 'الرياضيات', '📐'],
    ['science', 'العلوم والفضاء', '🔬'], ['digital', 'المهارات الرقمية والبرمجة', '💻'], ['think', 'التفكير والموهبة والقدرات', '🧠'], ['culture', 'الثقافة والفنون والمعرفة', '🎨']];
  const E = 'p', M = 'm', S = 's'; // ابتدائي، متوسط، ثانوي
  const ALL = [E, M, S];
  const res = (id, cat, t, u, d, stages) => ({ id, cat, t, u, d, stages: stages || ALL });
  const RES = [
    res('madrasati', 'official', 'منصة مدرستي', 'https://schools.madrasati.sa/', 'المنصة الرسمية لوزارة التعليم: الحصص والواجبات والإثراءات.'),
    res('ien', 'official', 'بوابة عين الإثرائية', 'https://ien.edu.sa/', 'دروس مرئية وإثراءات رقمية للمناهج السعودية.'),
    res('ientv', 'official', 'قنوات عين التعليمية', 'https://ientv.edu.sa/', 'شروح ودروس مصورة حسب المرحلة.'),
    res('etec', 'official', 'هيئة تقويم التعليم والتدريب', 'https://etec.gov.sa/', 'الاختبارات الوطنية والقدرات والتحصيلي.', [M, S]),
    res('quranksu', 'quran', 'المصحف الإلكتروني — جامعة الملك سعود', 'https://quran.ksu.edu.sa/', 'تلاوة وتكرار للحفظ مع التفسير.'),
    res('quranpedia', 'quran', 'Quran.com', 'https://quran.com/ar', 'قراءة واستماع وبحث في الآيات.'),
    res('dorar', 'quran', 'الدرر السنية', 'https://dorar.net/', 'موسوعة حديثية للتحقق من الأحاديث.', [M, S]),
    res('riyadhdict', 'arabic', 'معجم الرياض', 'https://dictionary.ksaa.gov.sa/', 'معاني الكلمات ومرادفاتها من مجمع الملك سلمان.'),
    res('booktime', 'arabic', 'Booktime — قصص الأطفال', 'https://www.booktime.org/ar', 'قصص مصورة مجانية للقراءة الحرة.', [E]),
    res('safahat', 'arabic', 'صفحات — مكتبة الكتب', 'https://www.safahat.org/', 'كتب عربية مجانية في الأدب والمعرفة.', [M, S]),
    res('bckids', 'english', 'LearnEnglish Kids', 'https://learnenglishkids.britishcouncil.org/', 'قصص وألعاب وأغانٍ من المجلس الثقافي البريطاني.', [E]),
    res('bcteens', 'english', 'LearnEnglish Teens', 'https://learnenglishteens.britishcouncil.org/', 'استماع وقراءة وقواعد للمتوسط والثانوي.', [M, S]),
    res('starfall', 'english', 'Starfall', 'https://www.starfall.com/', 'أساسيات الحروف والأصوات والقراءة.', [E]),
    res('khan', 'math', 'أكاديمية خان بالعربية', 'https://ar.khanacademy.org/', 'شروح وتدريبات متدرجة مع تتبع التقدم.'),
    res('geogebra', 'math', 'GeoGebra', 'https://www.geogebra.org/', 'هندسة ورسوم بيانية وأدوات رياضية تفاعلية.', [M, S]),
    res('mathisfun', 'math', 'Math is Fun', 'https://www.mathsisfun.com/', 'شرح مبسط وألعاب رياضية (بالإنجليزية).', [E, M]),
    res('nrich', 'math', 'NRICH', 'https://nrich.maths.org/', 'مسائل إثرائية للتفكير الرياضي (جامعة كامبريدج).'),
    res('phet', 'science', 'محاكاة PhET', 'https://phet.colorado.edu/ar/', 'تجارب علمية تفاعلية في الفيزياء والكيمياء والرياضيات.'),
    res('natgeo', 'science', 'National Geographic Kids', 'https://kids.nationalgeographic.com/', 'الحيوانات والطبيعة والعالم (بالإنجليزية).', [E, M]),
    res('nasa', 'science', 'NASA Space Place', 'https://spaceplace.nasa.gov/', 'الفضاء والأرض بألعاب وشروح مبسطة.', [E, M]),
    res('stellarium', 'science', 'Stellarium — قبة سماوية', 'https://stellarium-web.org/', 'استكشف النجوم والكواكب من جهازك.'),
    res('scratch', 'digital', 'Scratch', 'https://scratch.mit.edu/', 'برمجة القصص والألعاب باللبنات.', [E, M]),
    res('codeorg', 'digital', 'Code.org', 'https://code.org/', 'مسارات برمجة متدرجة من الصفوف الأولى.'),
    res('makecode', 'digital', 'MakeCode micro:bit', 'https://makecode.microbit.org/', 'برمجة ومحاكاة الدوائر دون جهاز.', [E, M, S]),
    res('tinkercad', 'digital', 'Tinkercad', 'https://www.tinkercad.com/', 'تصميم ثلاثي الأبعاد ودوائر إلكترونية.', [M, S]),
    res('typing', 'digital', 'Typing.com', 'https://www.typing.com/', 'التدرب على الكتابة السريعة بلوحة المفاتيح.'),
    res('mawhiba', 'think', 'موهبة', 'https://www.mawhiba.org/', 'برامج ومسابقات رعاية الموهوبين.'),
    res('chesskid', 'think', 'ChessKid', 'https://www.chesskid.com/', 'الشطرنج للأطفال لتنمية التخطيط.', [E, M]),
    res('codecombat', 'think', 'Code Combat', 'https://codecombat.com/', 'حل المشكلات بالبرمجة داخل لعبة.', [M, S]),
    res('arts', 'culture', 'Google Arts & Culture', 'https://artsandculture.google.com/', 'جولات في المتاحف والتراث حول العالم.'),
    res('saudipedia', 'culture', 'سعوديبيديا', 'https://saudipedia.com/', 'موسوعة المملكة العربية السعودية.'),
  ];
  const STG = [[E, 'ابتدائي'], [M, 'متوسط'], [S, 'ثانوي']];

  const FEATURES = [['📖', 'يُقلَّب كالكتاب الورقي', 'بصفحاته الأصلية وفهرس للانتقال السريع.'], ['🎓', 'درس تفاعلي لكل درس', 'تهيئة وأهداف ومفاهيم وتقويم، مع وضع العرض للمعلم.'],
    ['🧊', 'مجسمات ثلاثية الأبعاد', 'في كتب العلوم، تُدار وتُكشف طبقاتها باللمس.'], ['🎮', 'ألعاب ومعمل الرياضيات', 'سباق الزمن والبالونات وقطع دينز والكسور والمسطرة.'],
    ['🏆', 'تمرّن كل يوم', 'تحدي اليوم وبطاقات المصطلحات.'], ['🖊️', 'تظليل وكتابة وتكبير', 'ويعمل الكتاب دون إنترنت بعد أول فتح.']];
  const GUIDE = [
    ['and', 'أندرويد', ['افتح الكتاب في متصفح Chrome.', 'اضغط قائمة المتصفح ⋮.', 'اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».', 'افتحه من أيقونته مرة مع الإنترنت، وبعدها يعمل دونه.'], 'التثبيت يكون من صفحة الكتاب نفسها: افتحها بزر «تثبيت» تحت الكتاب.'],
    ['ios', 'آيفون وآيباد', ['افتح الكتاب في متصفح Safari.', 'اضغط زر المشاركة.', 'اختر «إضافة إلى الشاشة الرئيسية» ثم «إضافة».', 'افتحه من أيقونته مرة مع الإنترنت، وبعدها يعمل دونه.'], 'إن فتحت الرابط من واتساب أو تليجرام فاختر «فتح في Safari» أولاً.'],
    ['pc', 'الحاسب والسبورة', ['افتح الكتاب في Chrome أو Edge.', 'اضغط «تثبيت» في شريط الكتاب أو شريط العنوان.', 'يظهر في قائمة «ابدأ» ويعمل دون إنترنت.', 'على السبورة استخدم «مسطّح» و«تكبير» و«وضع العرض».'], '']];

  // ---------- أدوات ----------
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const AR = n => String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const norm = s => String(s || '').toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  const safeUrl = u => /^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '';
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('lib_' + k)) ?? d; } catch (_) { return d; } }, set(k, v) { try { localStorage.setItem('lib_' + k, JSON.stringify(v)); } catch (_) { } } };

  function normalize(cfg) {
    const c = cfg && typeof cfg === 'object' ? cfg : {};
    return { show: Object.assign({ books: true, lab: true, enrich: true, install: true, official: true }, c.show || {}), hidden: Array.isArray(c.hidden) ? c.hidden : [], custom: Array.isArray(c.custom) ? c.custom : [], cats: Array.isArray(c.cats) ? c.cats : [], books: Array.isArray(c.books) ? c.books : [], note: c.note || '' };
  }
  const catsOf = cfg => CATS.concat(normalize(cfg).cats.map(c => [c.k, c.n, c.ic || '📚']));
  // كتب تضيفها المدرسة (لصف/فصل لا تتوفر نسخته التفاعلية بعد، أو كتاب خاص بها)
  const booksOf = cfg => normalize(cfg).books.filter(x => x && safeUrl(x.u) && x.g >= 1 && x.g <= GR.length).map(x => ({ s: SUBJ.some(j => j[0] === x.s) ? x.s : 'other', g: +x.g, sem: +x.sem === 2 ? 2 : 1, name: String(x.t || 'كتاب').slice(0, 80), url: safeUrl(x.u), k: 'u:' + x.id, own: true }));
  const resOf = cfg => RES.concat(normalize(cfg).custom.filter(x => x && safeUrl(x.u)).map(x => ({ id: x.id, cat: x.cat, t: x.t, u: safeUrl(x.u), d: x.d || '', ic: x.ic, stages: x.stages && x.stages.length ? x.stages : ALL, own: true })));

  const CSS = `
.lk{--n:#082B5A;--b:#005499;--sk:#3AB1DB;--ink:#10233f;--mut:#51627a;--line:#DCE7F3;color:var(--ink);line-height:1.7}
.lk *{box-sizing:border-box}
.lk button,.lk input,.lk select{font:inherit}
.lk :focus-visible{outline:3px solid var(--sk);outline-offset:2px}
.lk-hero{position:relative;overflow:hidden;border-radius:26px;background:linear-gradient(135deg,var(--n),var(--b) 62%,var(--sk));color:#fff;padding:26px 24px;box-shadow:0 24px 44px -26px rgba(8,43,90,.75)}
.lk-hero::before{content:"";position:absolute;inset-inline-end:-60px;top:-60px;width:230px;height:230px;border-radius:50%;border:34px solid rgba(255,255,255,.09)}
.lk-hero::after{content:"";position:absolute;inset-inline-start:22px;bottom:16px;width:76px;height:52px;background:radial-gradient(rgba(255,255,255,.4) 2.4px,transparent 3px) 0 0/19px 17px}
.lk-hero h2{margin:0;font-size:clamp(24px,5vw,36px);color:#fff;position:relative}
.lk-hero p{margin:6px 0 0;max-width:640px;color:#EAF4FC;position:relative}
.lk-stats{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;position:relative}
.lk-stats span{background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.24);border-radius:14px;padding:6px 14px;font-size:13px}
.lk-stats b{font-size:20px;display:block;line-height:1.3}
.lk-bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:16px 0}
.lk-search{flex:1;min-width:220px;border:2px solid var(--line);border-radius:14px;padding:10px 14px;min-height:46px;background:#fff;color:var(--ink)}
.lk-tabs,.lk-chips{display:flex;gap:8px;flex-wrap:wrap}
.lk-tabs button,.lk-chips button{border:2px solid var(--line);background:#fff;color:var(--mut);border-radius:999px;padding:6px 14px;min-height:42px;font-weight:700;cursor:pointer}
.lk-tabs button[aria-pressed="true"]{background:var(--n);border-color:var(--n);color:#fff}
.lk-chips button[aria-pressed="true"]{background:var(--b);border-color:var(--b);color:#fff}
.lk-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0}
.lk-row>.lk-lab{font-size:13px;font-weight:700;color:var(--mut);min-width:54px}
.lk h3.lk-h{margin:28px 0 12px;font-size:21px;color:var(--n);display:flex;align-items:center;gap:10px}
.lk h3.lk-h::after{content:"";flex:1;height:3px;border-radius:3px;background:linear-gradient(270deg,var(--sk),transparent)}
.lk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,214px),1fr));gap:16px}
.lk-card{position:relative;border:1px solid var(--line);border-radius:20px;background:linear-gradient(180deg,#fff,#F4F9FD);box-shadow:0 16px 30px -24px rgba(8,43,90,.8);padding:12px;display:flex;flex-direction:column;gap:8px;transition:transform .18s,box-shadow .18s}
.lk-card:hover{transform:translateY(-4px);box-shadow:0 26px 38px -24px rgba(8,43,90,.75)}
.lk-cover{display:block;aspect-ratio:3/4;border-radius:6px 14px 14px 6px;overflow:hidden;background:linear-gradient(160deg,var(--c),var(--n));position:relative;box-shadow:-7px 9px 18px -10px rgba(8,43,90,.8)}
.lk-cover img{width:100%;height:100%;object-fit:cover;display:block;position:relative;z-index:1}
.lk-cover i{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:10px;color:#fff;font-style:normal;font-weight:800;font-size:19px}
.lk-badge{position:absolute;top:20px;inset-inline-start:20px;z-index:2;background:var(--c);color:#fff;border-radius:999px;font-size:12px;font-weight:700;padding:2px 10px;pointer-events:none}
.lk-fav{position:absolute;top:16px;inset-inline-end:16px;z-index:2;width:42px;height:42px;border-radius:50%;border:0;background:rgba(255,255,255,.94);color:#8394aa;font-size:20px;cursor:pointer;box-shadow:0 4px 10px rgba(8,43,90,.25)}
.lk-fav[aria-pressed="true"]{color:#C98A12}
.lk-card h4{margin:0;font-size:16px;color:var(--n)}.lk-card h4 small{display:block;color:var(--mut);font-weight:500;font-size:12.5px}
.lk-act{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:auto}
.lk-act a,.lk-act button,.lk-btn{display:flex;align-items:center;justify-content:center;gap:6px;min-height:42px;border-radius:11px;border:1.5px solid var(--line);background:#fff;color:var(--b);font-weight:700;font-size:13px;text-decoration:none;cursor:pointer;padding:4px 10px}
.lk-act .main{grid-column:1/-1;background:linear-gradient(180deg,var(--b),var(--n));border-color:var(--n);color:#fff;font-size:14.5px}
.lk-act .lab{grid-column:1/-1;background:#EAF7EF;border-color:#BFE3CC;color:#1F6E45}
.lk-labbox{margin-top:20px;border-radius:22px;padding:20px;background:linear-gradient(120deg,#0E3B2C,#1F6E45 60%,#2E8B57);color:#fff;display:flex;gap:16px;flex-wrap:wrap;align-items:center;box-shadow:0 20px 36px -26px rgba(14,59,44,.9)}
.lk-labbox .g{flex:1;min-width:220px}.lk-labbox h3{margin:0;font-size:21px;color:#fff}.lk-labbox p{margin:4px 0 0;color:#E4F6EB}
.lk-labbox a{background:#fff;color:#14503A;border:0}
.lk-labbox a.alt{background:rgba(255,255,255,.16);color:#fff;border:1.5px solid rgba(255,255,255,.4)}
.lk-res{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:12px}
.lk-r{position:relative;display:flex;gap:12px;align-items:flex-start;border:1px solid var(--line);border-radius:16px;background:#fff;padding:14px;text-decoration:none;color:inherit;box-shadow:0 12px 24px -22px rgba(8,43,90,.8);transition:transform .18s,border-color .18s}
.lk-r:hover{transform:translateY(-3px);border-color:var(--sk)}
.lk-r .ic{flex:none;width:44px;height:44px;border-radius:13px;display:grid;place-items:center;font-size:22px;background:#EAF3FB}
.lk-r a{flex:1;min-width:0;text-decoration:none;color:inherit}.lk-r a::after{content:"";position:absolute;inset:0;border-radius:16px}
.lk-r button{position:relative;z-index:1;flex:none;width:42px;height:42px;border:0;background:none;color:#8394aa;font-size:20px;cursor:pointer}.lk-r button[aria-pressed="true"]{color:#C98A12}
.lk-r b{display:block;color:var(--n)}.lk-r small{display:block;color:var(--mut);line-height:1.6}
.lk-feat{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:12px}
.lk-feat div{border:1px solid var(--line);border-radius:16px;background:#fff;padding:14px}
.lk-feat span{font-size:26px}.lk-feat b{display:block;color:var(--n)}.lk-feat small{color:var(--mut)}
.lk-guide{border:1px solid var(--line);border-radius:20px;background:#fff;padding:16px;margin-top:14px}
.lk-guide ol{margin:12px 0 0;padding-inline-start:22px}.lk-guide li{margin-bottom:4px}
.lk-warn{background:#FFF6E0;border:1px solid #F2C66D;border-radius:12px;padding:10px 14px;margin:10px 0 0;color:#6B4A00;font-size:14px}
.lk-vids{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:14px;margin-top:14px}
.lk-vids figure{margin:0}.lk-vids video{width:100%;border-radius:16px;background:var(--n);aspect-ratio:16/9}.lk-vids figcaption{font-weight:700;color:var(--n);font-size:14px}
.lk-stg{margin:4px 0}.lk-stg .lk-lab{font-weight:600;font-size:12.5px}
.lk-off{margin-top:18px;border:1px solid var(--line);border-radius:20px;background:linear-gradient(180deg,#F7FBFE,#fff);padding:16px}
.lk-off h4{margin:0;color:var(--n);font-size:17px}.lk-off p{margin:4px 0 12px;color:var(--mut);font-size:14px}
.lk-offg{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,190px),1fr));gap:10px}
.lk-offg a{display:flex;flex-direction:column;gap:2px;border:1.5px solid var(--line);border-radius:14px;background:#fff;padding:12px;text-decoration:none;color:inherit;min-height:44px;transition:border-color .18s,transform .18s}
.lk-offg a:hover{border-color:var(--sk);transform:translateY(-2px)}.lk-offg b{color:var(--n)}.lk-offg small{color:var(--mut)}.lk-offg span{margin-top:6px;color:var(--b);font-weight:700;font-size:13px}
.lk-empty{border:2px dashed var(--line);border-radius:18px;padding:30px;text-align:center;color:var(--mut)}
.lk-more{margin:14px auto 0;min-width:200px}
@media(max-width:520px){.lk-hero::after{display:none}.lk-hero{padding:20px 16px}.lk-grid{grid-template-columns:1fr 1fr;gap:10px}.lk-card{padding:8px}.lk-act{grid-template-columns:1fr}.lk-badge{top:14px;inset-inline-start:14px;font-size:11px}.lk-fav{top:10px;inset-inline-end:10px;width:38px;height:38px}}
@media(prefers-reduced-motion:reduce){.lk *{transition:none!important}.lk-card:hover,.lk-r:hover,.lk-offg a:hover{transform:none}}`;

  function injectCss() { if (document.getElementById('lk-css')) return; const s = document.createElement('style'); s.id = 'lk-css'; s.textContent = CSS; document.head.appendChild(s); }

  // تنزيل ملف «دون إنترنت» كملف حقيقي (GitHub raw يرسل HTML كنص)
  /* mount(el, {cfg, title, subtitle, colors}) */
  function mount(el, opt) {
    injectCss(); opt = opt || {};
    const cfg = normalize(opt.cfg), hidden = new Set(cfg.hidden);
    const B = books.concat(booksOf(cfg)).filter(b => !hidden.has(b.k) && !hidden.has('s:' + b.s)).sort((a, b) => a.sem - b.sem || a.g - b.g || SO.indexOf(a.s) - SO.indexOf(b.s));
    const cats = catsOf(cfg).filter(c => !hidden.has('c:' + c[0]));
    const RS = resOf(cfg).filter(r => !hidden.has(r.id) && cats.some(c => c[0] === r.cat));
    const saved = store.get('st', {});
    const st = { sem: saved.sem === 2 ? 2 : 1, g: saved.g || 0, s: saved.s || 'all', cat: 'all', stage: saved.stage || 'all', q: '', fav: false, guide: 'and', all: false };
    let favs = new Set(store.get('fav', []));
    const keep = () => store.set('st', { sem: st.sem, g: st.g, s: st.s, stage: st.stage });
    // كل الصفوف تظهر (١–١٢): ما لم تتوفر نسخته التفاعلية يُفتح كتابه الرسمي من منصة مدرستي
    const grades = cfg.show.official ? GR.map((_, i) => i + 1) : [...new Set(B.map(b => b.g))].sort((a, b) => a - b);
    if (st.g && !grades.includes(st.g)) st.g = 0;
    let oldDev = false; try { new Function('var a;a||=1'); } catch (e) { oldDev = e instanceof SyntaxError; }
    const col = opt.colors || {};
    const showBooks = cfg.show.books && B.length;

    el.innerHTML = `<div class="lk" dir="rtl">
      <section class="lk-hero"><h2>${esc(opt.title || 'المكتبة التفاعلية')}</h2><p>${esc(opt.subtitle || 'كتب تُقلَّب كالورقية، ومعمل علوم افتراضي، ومواد إثرائية ومصادر موثوقة في مكان واحد.')}</p>
        <div class="lk-stats">${showBooks ? `<span><b>${AR(B.length)}</b>كتاباً تفاعلياً</span><span><b>${AR(grades.length)}</b>صفاً دراسياً</span>` : ''}${cfg.show.enrich ? `<span><b>${AR(RS.length)}</b>مصدراً إثرائياً</span><span><b>${AR(cats.length)}</b>مجالات</span>` : ''}</div></section>
      ${cfg.note ? `<p class="lk-warn">📌 ${esc(cfg.note)}</p>` : ''}
      <div class="lk-bar"><label class="sr-only" for="lkQ" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">ابحث في المكتبة</label><input id="lkQ" class="lk-search" type="search" placeholder="🔎 ابحث عن كتاب أو مادة أو مصدر…" autocomplete="off">
        <div class="lk-tabs"><button type="button" data-fav aria-pressed="false">★ مفضلتي</button></div></div>
      <div data-books></div><div data-lab></div><div data-enr></div><div data-ins></div>
    </div>`;
    const root = el.querySelector('.lk'), $ = s => root.querySelector(s);
    if (col.navy) root.style.setProperty('--n', col.navy); if (col.blue) root.style.setProperty('--b', col.blue); if (col.sky) root.style.setProperty('--sk', col.sky);
    const press = (k, v, cur, label) => `<button type="button" data-${k}="${esc(v)}" aria-pressed="${String(v) === String(cur)}">${esc(label)}</button>`;

    function card(b) {
      const sj = SUBJ.find(x => x[0] === b.s), nm = `${b.name} — ${GR[b.g - 1]}`;
      return `<article class="lk-card" style="--c:${sj[2]}"><span class="lk-badge">${esc(sj[1])}</span><button type="button" class="lk-fav" data-star="${b.k}" aria-pressed="${favs.has(b.k)}" aria-label="تفضيل ${esc(nm)}">★</button>
        <a class="lk-cover" href="${esc(rd(b.url, nm))}" target="_blank" rel="noopener" aria-label="فتح ${esc(nm)}"><i>${esc(b.name)}<br>${esc(GR[b.g - 1])}</i>${b.own ? '' : `<img loading="lazy" src="${b.s === 'english' ? SRC : HOST + '_lib/'}covers/${b.k}.jpg" alt="" onerror="this.remove()">`}</a>
        <h4>${esc(b.name)}<small>${esc(GR[b.g - 1])} · ${SEM[b.sem]}</small></h4>
        <div class="lk-act"><a class="main" href="${esc(rd(b.url, nm))}" target="_blank" rel="noopener">📖 فتح الكتاب</a>${b.own ? '' : `<button type="button" data-ios="${b.k}">📲 تثبيت</button>`}<button type="button" data-copy="${esc(new URL(rd(b.url, nm), location.href).href)}">🔗 نسخ</button>${b.lab ? `<a class="lab" href="${esc(rd(b.lab, 'المعمل الافتراضي — ' + GR[b.g - 1]))}" target="_blank" rel="noopener">🧪 المعمل الافتراضي</a>` : ''}</div></article>`;
    }
    function drawBooks() {
      const box = $('[data-books]'); if (!showBooks) { box.innerHTML = ''; return; }
      const q = norm(st.q);
      const list = B.filter(b => (st.fav ? favs.has(b.k) : b.sem === st.sem) && (st.fav || !st.g || b.g === st.g) && (st.s === 'all' || b.s === st.s) && (!q || norm(`${b.name} ${GR[b.g - 1]} ${SUBJ.find(x => x[0] === b.s)[1]}`).includes(q)));
      // صفوف هذا الفصل التي لا كتاب تفاعلياً لها بعد (تظهر بطاقة الكتاب الرسمي)
      const off = !cfg.show.official || st.fav || q || st.s !== 'all' ? [] : grades.filter(g => (!st.g || g === st.g) && !B.some(b => b.g === g && b.sem === st.sem));
      const LIM = 12, shown = st.all || st.g || q || st.fav ? list : list.slice(0, LIM);
      box.innerHTML = `<h3 class="lk-h">📚 الكتب التفاعلية</h3>${oldDev ? '<p class="lk-warn">نظام جهازك قديم، والكتب التفاعلية تحتاج iOS 14 أو أحدث.</p>' : ''}
        <div class="lk-row"><span class="lk-lab">الفصل</span><div class="lk-tabs">${press('sem', 1, st.sem, SEM[1])}${press('sem', 2, st.sem, SEM[2])}</div></div>
        <div class="lk-row"><span class="lk-lab">الصف</span><div class="lk-chips">${press('g', 0, st.g, 'كل الصفوف')}</div></div>
        ${STG.filter(x => grades.some(g => STAGE_OF(g) === x[0])).map(x => `<div class="lk-row lk-stg"><span class="lk-lab">${x[1]}</span><div class="lk-chips">${grades.filter(g => STAGE_OF(g) === x[0]).map(g => press('g', g, st.g, GR[g - 1].split(' ')[0])).join('')}</div></div>`).join('')}
        <div class="lk-row"><span class="lk-lab">المادة</span><div class="lk-chips">${press('s', 'all', st.s, 'الكل')}${SUBJ.filter(x => B.some(b => b.s === x[0])).map(x => press('s', x[0], st.s, x[1])).join('')}</div></div>
        ${shown.length ? `<div class="lk-grid">${shown.map(card).join('')}</div>` : off.length ? '' : `<div class="lk-empty">${st.fav ? 'لم تُضِف كتباً لمفضلتك بعد — اضغط ★ على الغلاف.' : 'لا توجد كتب مطابقة لهذا الاختيار حالياً.'}</div>`}
        ${shown.length < list.length ? `<button type="button" class="lk-btn lk-more" data-all>عرض كل الكتب (${AR(list.length)})</button>` : ''}
        ${off.length ? `<div class="lk-off"><h4>📘 ${shown.length ? 'صفوف يُفتح كتابها الرسمي' : 'الكتاب الرسمي لهذا الصف'} · ${SEM[st.sem]}</h4><p>النسخة الرقمية الرسمية من وزارة التعليم متاحة لكل طالب في منصة مدرستي (خدمة «مقرراتي»)، وتُضاف نسختها التفاعلية هنا فور توفرها.</p>
          <div class="lk-offg">${off.map(g => `<a href="${OFFICIAL}" target="_blank" rel="noopener" aria-label="الكتب الرسمية — ${esc(GR[g - 1])} — ${SEM[st.sem]} — منصة مدرستي"><b>${esc(GR[g - 1])}</b><small>${SEM[st.sem]} · كتب كل المواد</small><span>فتح في منصة مدرستي ←</span></a>`).join('')}</div></div>` : ''}`;
    }
    function drawLab() {
      const L = LAB[st.sem];
      $('[data-lab]').innerHTML = cfg.show.lab ? `<div class="lk-labbox"><div class="g"><h3>🧪 المعمل الافتراضي للعلوم</h3><p>${AR(L.n)} تجربة بمحاكاة ثلاثية الأبعاد من الصف الأول إلى السادس · ${SEM[st.sem]}</p></div><a class="lk-btn" href="${esc(rd(L.u, 'المعمل الافتراضي للعلوم'))}" target="_blank" rel="noopener">ادخل المعمل ←</a></div>` : '';
    }
    function drawEnr() {
      const box = $('[data-enr]'); if (!cfg.show.enrich) { box.innerHTML = ''; return; }
      const q = norm(st.q), list = RS.filter(r => (st.fav ? favs.has(r.id) : true) && (st.cat === 'all' || r.cat === st.cat) && (st.stage === 'all' || r.stages.includes(st.stage)) && (!q || norm(r.t + ' ' + r.d + ' ' + (cats.find(c => c[0] === r.cat) || [])[1]).includes(q)));
      box.innerHTML = `<h3 class="lk-h">✨ المواد الإثرائية والمصادر</h3>
        <div class="lk-row"><span class="lk-lab">المرحلة</span><div class="lk-chips">${press('stage', 'all', st.stage, 'الكل')}${STG.map(x => press('stage', x[0], st.stage, x[1])).join('')}</div></div>
        <div class="lk-row"><span class="lk-lab">المجال</span><div class="lk-chips">${press('cat', 'all', st.cat, 'الكل')}${cats.filter(c => RS.some(r => r.cat === c[0])).map(c => press('cat', c[0], st.cat, c[2] + ' ' + c[1])).join('')}</div></div>
        ${list.length ? `<div class="lk-res">${list.map(r => { const c = cats.find(x => x[0] === r.cat); return `<div class="lk-r"><span class="ic" aria-hidden="true">${esc(r.ic || c[2])}</span><a href="${esc(r.u)}" target="_blank" rel="noopener"><b>${esc(r.t)}</b><small>${esc(r.d)}</small></a><button type="button" data-star="${esc(r.id)}" aria-pressed="${favs.has(r.id)}" aria-label="تفضيل ${esc(r.t)}">★</button></div>`; }).join('')}</div>` : '<div class="lk-empty">لا توجد مصادر مطابقة.</div>'}`;
    }
    function drawIns() {
      const box = $('[data-ins]'); if (!cfg.show.install || !showBooks) { box.innerHTML = ''; return; }
      const G = GUIDE.find(x => x[0] === st.guide);
      if (!box.firstChild) box.innerHTML = `<h3 class="lk-h">🌟 مزايا الكتاب التفاعلي</h3><div class="lk-feat">${FEATURES.map(f => `<div><span aria-hidden="true">${f[0]}</span><b>${f[1]}</b><small>${f[2]}</small></div>`).join('')}</div>
        <div class="lk-vids"><figure><video controls preload="none" playsinline poster="${HOST}_lib/poster.jpg" src="${HOST}_lib/features.mp4" aria-label="فيديو مزايا الكتاب التفاعلي"></video><figcaption>جولة في مزايا الكتاب</figcaption></figure></div>
        <h3 class="lk-h">📲 طريقة التثبيت</h3><div data-gd></div>`;
      box.querySelector('[data-gd]').innerHTML = `<div class="lk-tabs">${GUIDE.map(x => press('guide', x[0], st.guide, x[1])).join('')}</div><div class="lk-guide"><b>${G[1]}</b><ol>${G[2].map(s => `<li>${s}</li>`).join('')}</ol>${G[3] ? `<p class="lk-warn">${G[3]}</p>` : ''}</div>`;
    }
    const all = () => { drawBooks(); drawLab(); drawEnr(); drawIns(); };
    all();

    $('#lkQ').addEventListener('input', e => { st.q = e.target.value.trim(); drawBooks(); drawEnr(); });
    const star = k => { favs.has(k) ? favs.delete(k) : favs.add(k); store.set('fav', [...favs]); drawBooks(); drawEnr(); const n = root.querySelector(`[data-star="${CSS_ESC(k)}"]`); if (n) n.focus(); };
    const CSS_ESC = s => String(s).replace(/["\\]/g, '\\$&');
    root.addEventListener('click', e => {
      const t = e.target.closest('[data-star],[data-ios],[data-copy],[data-fav],[data-sem],[data-g],[data-s],[data-cat],[data-stage],[data-guide],[data-all]'); if (!t) return;
      const d = t.dataset;
      if (d.star !== undefined) { e.preventDefault(); star(d.star); return; }
      if (d.copy) { const done = () => { t.textContent = '✓ نُسخ'; setTimeout(() => { t.textContent = '🔗 نسخ'; }, 1600); }; if (navigator.clipboard) navigator.clipboard.writeText(d.copy).then(done, () => window.prompt('انسخ الرابط', d.copy)); else window.prompt('انسخ الرابط', d.copy); return; }
      if (d.ios) { const b = B.find(x => x.k === d.ios); st.guide = /iphone|ipad|ipod/i.test(navigator.userAgent) ? 'ios' : 'and'; if (cfg.show.install) { drawIns(); $('[data-gd]').scrollIntoView({ behavior: 'smooth', block: 'center' }); const w = $('[data-gd] .lk-guide'); w.insertAdjacentHTML('beforeend', `<p><a class="lk-btn" href="${b.url}" target="_blank" rel="noopener">📖 افتح ${esc(b.name)} — ${esc(GR[b.g - 1])}</a></p>`); } else window.open(b.url, '_blank', 'noopener'); return; }
      if (d.fav !== undefined) { st.fav = !st.fav; t.setAttribute('aria-pressed', st.fav); drawBooks(); drawEnr(); return; }
      const re = (sel, fn) => { fn(); keep(); const f = root.querySelector(sel); if (f) f.focus({ preventScroll: true }); };
      if (d.sem) return re(`[data-sem="${d.sem}"]`, () => { st.sem = +d.sem; st.all = false; drawBooks(); drawLab(); });
      if (d.g !== undefined) return re(`[data-g="${d.g}"]`, () => { st.g = +d.g; drawBooks(); });
      if (d.s) return re(`[data-s="${d.s}"]`, () => { st.s = d.s; drawBooks(); });
      if (d.cat) return re(`[data-cat="${d.cat}"]`, () => { st.cat = d.cat; drawEnr(); });
      if (d.stage) return re(`[data-stage="${d.stage}"]`, () => { st.stage = d.stage; drawEnr(); });
      if (d.guide) return re(`[data-guide="${d.guide}"]`, () => { st.guide = d.guide; drawIns(); });
      if (d.all !== undefined) { st.all = true; drawBooks(); }
    });
  }

  window.LibKit = { mount, books, ownBooks: booksOf, official: OFFICIAL, grades: GR, subjects: SUBJ, cats: catsOf, resources: resOf, normalize, stages: STG, safeUrl };
})();
