# منصة دينا — دليل العمل لـ Claude

منصة مدرسية عربية (RTL) لمدارس دينا العالمية بجدة، يملكها أ. أحمد عبد العظيم. الهدف القادم: تحويلها إلى منتج يُباع لمدارس أخرى (انظر «خارطة الطريق»).

**اقرأ هذا الملف فقط للبدء.** لا تقرأ ملفات الكود كلها: استخدم `docs/MAP.md` لتحديد الملف، ثم `Grep` داخل الملف المطلوب.

## القواعد الثابتة (شروط المالك)
- **أي ميزة جديدة لا تظهر لغير المالك إلا بتفعيله:** استخدم `A.tfeat('مفتاح')` في كل ما يظهر للمعلمين/الموظفين، وأضف المفتاح لقائمة `F` في `src/core/teacher-features.js` (تظهر في «تخصيص صفحة المعلم»). المفاتيح الحالية: notif، myforms، hr، terms، poll، wbtools، booklet، slides، compass، assistant، games2، models3d، gifted، home2، app، pcodes، pmsg، preq، pcall، ttviews، clarify، pcls، acct، visits، sbsign، pitems، lijan، s360، navgroups، rooms. (السمات والبحث الشامل متاحان للجميع بقرار المالك — لا مفتاح لهما)
- **لا تُعرض لغير المالك أي عبارة عن المالك وصلاحياته** («يحددها المالك»، «لحساب المالك»، «يمنحها المالك»…): الصفحة الخاصة بالمالك تُخفى من القائمة ومن يصلها برابط يُعاد للرئيسية بصمت (`root.innerHTML=''; location.hash='#/home'`). شبكة أمان: `src/core/owner-text.js` ينقّي `A.emptyBox`/`A.toast` لغير المالك، و`A.run` يمر عبر `APP.toast`.
- الرد بالعربية، بلغة بسيطة لغير المبرمج.
- **لا يتأثر أي إدخال للمعلمين ولا بيانات قاعدة البيانات.** أي تعديل بيانات (لا بنية) يحتاج قراراً صريحاً منه. جرّب صلاحيات القاعدة داخل معاملة ثم `rollback`.
- لا تُدخل كلمات مرور أبداً.
- هوية دينا: كحلي `#082B5A`، أزرق `#005499`، سماوي `#3AB1DB`، أخضر `#2E8B57` / `#BADF93`، خط GE SS Two (fonts/). RTL، وصولية (تباين، تركيز، لوحة مفاتيح، reduced-motion).
- اختبر على 375 / 768 / 1440 بلقطات حقيقية، وأبلغ بصدق عمّا لم يُختبر.
- النشر: المالك يوافق عادة على نشر كل ميزة مكتملة؛ إن لم يطلب صراحة فاسأله.
- **الفصل بين التطوير والمدرسة (من 2026-11-21):** كل عمل جديد يُودَع ويُدفع إلى الفرع `dev` فقط. الفرع `main` = منصة دينا الحية، ولا يُنقل إليه شيء إلا بأمر صريح من المالك، ويمكن نقل ميزة واحدة (`cherry-pick`). التفاصيل في `docs/RELEASE.md`.
- **المنصة الأم والمنصات التابعة (من 2026-11-21):** التعديل على المنصة الأم مسموح في أي محادثة (الفرع `dev` ← ينشر تلقائياً على Cloudflare، والقاعدة عبر موصل `Almenasa`). النقل إلى منصة تابعة (دينا) بأمر صريح فقط وبقائمة التحقق في `docs/RELEASE.md`: ميزات مخفية بـ`tfeat`، ترحيلات «عامة» إضافية فقط بلا تعديل بيانات تُجرَّب داخل معاملة، وترحيلات «المنصة الأم فقط» لا تُطبَّق على دينا أبداً. كل ترحيل جديد يبدأ بسطر `-- النطاق: عام|المنصة الأم فقط`.
- جلسة أخرى قد تدفع إلى نفس المستودع: نفّذ `git fetch` وأعد التأسيس (`rebase`) قبل الدفع، ولا تلمس عملها.

## البنية
- **واجهة ثابتة بلا إطار عمل** (vanilla JS) على GitHub Pages: https://ahmedabdelazem1460-ux.github.io/dina-tools/ — الفرع `main` (الفرع المحلي قد يكون باسم آخر: ادفع بـ `git push origin HEAD:main`).
- **Supabase** المشروع `dwibkkrzykqgsgyrrggp` (Postgres + RLS + Realtime). الحماية الفعلية في القاعدة لا في الواجهة.
- المدرسة الحقيقية `30aab7dc-efca-42cc-a503-823fb26941c4` (قسما البنين والبنات). مدرسة تجريبية `b1f74e7e-79fc-489e-97fd-4ceb2d6ea6d9`.

### الملفات
| المسار | المحتوى |
|---|---|
| `index.html` | التطبيق الرئيسي: CSS كله + يحمّل `dist/platform.js` (حزمة واحدة) |
| `src/<مجال>/*.js` | **مصادر المنصة** (٦٢ وحدة): `core` الأساس، `plan` الخطط والتحضير، `schedule` الجداول والتوقيت، `attendance` الحضور والسلوك والإرشاد، `assess` الاختبارات والبنك، `supervision` النماذج |
| جذر: `api.js demo.js bellcore.js export.js live.js omr.js lang.js tpl_consts.js` | وحدات مشتركة تدخل الحزمة وتُحمَّل أيضاً منفردة من صفحات أخرى |
| جذر: `i18n*.js digits.js config.js` | تُحمَّل منفردة في كل الصفحات (`config.js` = مفاتيح Supabase) |
| `build/modules.json` | **ترتيب الوحدات ووصفها** (المصدر الوحيد للترتيب) |
| `build/build.py` | يبني `dist/platform.js` + `index.dev.html` + `docs/MAP.md` ويحدّث رقم الإصدار |
| `docs/MAP.md` | خريطة مولَّدة: كل وحدة، وظيفتها، صفحاتها `V.*`، ما تصدّره `A.*`، واسمها القديم (`appNN.js`) |
| `docs/DB.md` | الجداول، دوال الصلاحيات، الـ RPC، الإعدادات المخزنة JSON |
| `sql/NNN_*.sql` | ترحيلات القاعدة بالترتيب (آخرها 112). كل ما فيها مطبَّق على المشروع |
| صفحات مستقلة | `student.html` (اختبار/واجب الطالب برابط)، `family.html` (بوابة ولي الأمر بحساب وكلمة مرور)، `call.html` (شاشة النداء للفصل/البوابة برمز)، `board.html` (شاشة اللوحة اليومية)، `parents.html`، `me.html`، `play.html`، `whiteboard.html`، `tools/*.html` (النصاب، الجدول الآلي، سجلات، تحليل، نماذج الإشراف) |
| `vendor/` | مكتبات: supabase، xlsx، jszip، pdf.js، jspdf، html2canvas، qrcode، `tess/` (OCR عربي) |
| `assets/tpl/` | قالب Excel و Word لبنك الأسئلة (يُبنيان بـ `python3 build/tpl/mk_qtpl.py assets/tpl`) |

### نمط الكود
- كل وحدة IIFE تبدأ بـ `const A = window.APP, V = window.VIEWS`. الصفحة = `V.name = function(root)`، والقائمة `A.NAV` عناصرها `[key, label, visibleFn]`، والأيقونة `A.I[key]`.
- **التغليف (layering):** وحدة لاحقة قد تحفظ `const prev = V.x` ثم تعرّف `V.x` جديدة تستدعي السابقة. لذلك **الترتيب في modules.json مهم**، وعند البحث عن سلوك صفحة ابحث عن كل تعريفات `V.x` (عمود «الصفحات» في MAP).
- الحالة `A.S` (me, school, sections, sectionId, staff, classes, entries, weeks, weekId…). المالك `S.me.is_owner`.
- مساعدات: `A.modal(html,{cls:'wide'})`، `A.run(btn, asyncFn)`، `A.toast(msg,'ok'|'err')`، `await A.confirmBox(html,label,danger)` (لا تستخدم `confirm()`)، `A.printDoc(title,sub,html,landscape)` (استوديو التقارير)، `A.attDrill`، `A.normKey` (**يحذف «ال» التعريف** ويوحّد الهمزات — انتبه عند المطابقة)، `A.personName`، `A.subjName`، `A.gradeName`، `A.arDate`، `A.LS.get/set`، `A.hasModule(k)`، `A.featMode(k)`.
- البيانات: `api.list(t, filter, {order,desc,select})`، `api.ins(t,rows)`، `api.upd(t,id,patch)`، `api.ups(t,rows,onConflict)`، `api.del(t,id)`، `api.rpc(name,args)`، `api.subscribe(name,table,filter,cb)`، `api.updateSchool/updateSection`.
- وضع التجربة `?demo=1`: بيانات في الذاكرة (`demo.js`). `api.rpc` فيه يدعم أسماء محددة فقط ← الوحدة تحاكي الـ RPC عند الفشل. `subscribe` لا يفعل شيئاً.
- CSS المنصة في `index.html`؛ الوحدات الجديدة تحقن `<style id="...css">` خاصاً بها. تجنّب أسماء أصناف عامة (`.top` مثلاً مستخدم).

## دورة العمل
```bash
# 1) عدّل المصادر في src/ (أو الملفات المشتركة في الجذر) على الفرع dev
# 2) ابنِ الحزمة (يحدّث الإصدار ?v= وindex.dev.html وdocs/MAP.md)
python3 build/build.py
# 3) اختبر محلياً
python3 -m http.server 8766   # ثم http://localhost:8766/index.html?demo=1
# 4) أودع وادفع إلى dev (المنصة الأم — تنشر تلقائياً على Cloudflare)
git fetch origin dev && git rebase origin/dev && git push origin HEAD:dev
```
### النقل إلى دينا — أداة واحدة (بأمر المالك فقط)
```bash
python3 build/release.py                  # ما ينتظر النقل + الترحيلات ونطاقها
python3 build/release.py send <sha|كلمة>  # ميزة محددة  (أو: sync لكل ما في dev)  [--test]
python3 build/release.py push             # بعد موافقة المالك: يدفع main للمستودعين ثم dev
```
الأداة تحل تعارضات الملفات المولَّدة وأرقام الإصدار وسجل العمل تلقائياً، وتعيد البناء، وتفرز الترحيلات (العامة تُطبَّق على دينا بعد تجربتها داخل معاملة، و«المنصة الأم فقط» لا تُطبَّق)، وتدمج main في dev. لا تدفع شيئاً بلا `push`. التفاصيل في `docs/RELEASE.md`.

- **لا تعدّل `dist/platform.js` يدوياً** ولا تنسَ البناء قبل الإيداع (`python3 build/build.py --check` يتحقق).
- وحدة جديدة: أنشئها في `src/<مجال>/` وأضفها في `build/modules.json` بمكانها الصحيح.
- تعديل القاعدة: `apply_migration` عبر موصل Supabase + احفظ نفس النص في `sql/NNN_name.sql`. استخدم `create or replace` و`alter policy` (لا حذف). أي جدول جديد: RLS + `school_id`.
- الاختبار: Playwright (مثبّت مع Chromium). دخول التجربة: المالك `[data-demo="a.abdelazim@dinaschool.com"]`. تبديل الهوية في الاختبار: `APP.S.me = {...}`. أخطاء خطوط Google (ERR_TUNNEL) غير مؤثرة. الاختبارات في `tests/` (انظر `tests/README.md`): شغّل `t70.js` و`t173.js` بعد أي تعديل، واكتب اختباراً قصيراً لكل ميزة جديدة والتقط لقطات.
- اختبار الأدوار في القاعدة: داخل `begin; … rollback;` مع `set_config('request.jwt.claims','{"sub":"<auth uid>","role":"authenticated"}',true); set local role authenticated;`.

## فخاخ معروفة
- `String.replace` في node/python مع نص يحوي `$$` يحوّلها إلى `$` ← استخدم split/join أو دالة بديلة.
- جدول `classes` بلا `school_id` (يؤخذ من `sections`).
- `sections.bell` (JSON) فيه: `schedules[]` (start, dur, np, pass, breaks[{after,dur,label,classes[]}], perDur, perDay, days)، `def`، `acts[{sid,from,to}]`، `holidays[]`، `pin{kind:'sched'|'disp',id,from,to}`. **كل حساب للتوقيت يمر عبر `DinaBell.dayPlan`** (bellcore.js) — الأولوية: اعتماد يدوي ← إجازة ← استثنائي منشور ← مفعّل لفترة ← أساسي.
- `schools.settings` (JSON): `features{assess,records,resources,analysis,attendance,supervision}` = all|granted|off، `ehw{mode,staff[],themes[],theme}`، `tui`، `remote`، `printStyle`، `perm_sets`، `cover_images`.
- الواجب الإلكتروني برابط: الإتاحة `A.canHw()` وتُفرض في القاعدة بـ `ehw_ok(school)` على `quizzes` (kind=homework).
- لا يمكن التحقق من الموقع الحي من الحاوية السحابية (النطاق محجوب عن الـ shell) — تحقق محلياً.

## الحالة الآن (حدّث هذه الأسطر فقط — السجل الكامل في `docs/CHANGELOG.md`)
- **آخر تحديث:** 2026-12-05 — التصحيح الآلي: أبعاد وأعمدة وفواصل الأسئلة مرنة + إعدادات طباعة + تقرير تحليل البنود (ثبات وتمييز)؛ سابقاً: 2026-12-04 — إصلاح انهيار «طباعة الأوراق» مع الأسئلة المقالية + علامات الزوايا السوداء تُطبع دائماً؛ سابقاً: 2026-12-02 — مهارة استيراد جداول الاختبارات والموسوعة من مصادر متعددة + مكتبة الأيقونات + طباعة الموسوعة؛ **بيانات دينا الخاصة (جداول/روابط) في `dina-data.js` على `main` فقط — لا تُودَع في `dev` ولا تُدمج فيه**؛ سابقاً: 2026-11-30 — الإشراف والمناوبة: محرك مرن بجدول بالتواريخ وأسماء خارجية وبدلاء وتحكم بالظهور (`tfeat.duty`)؛ سابقاً: استوديو الجداول: حذف تبويب «إكمال الفصل الثاني»، العرض بحسب الفصل المختار، و«استيراد من فصل آخر» `A.termImport` (بلا تداخل بين الفصول؛ tests/t270.js). قبلها 2026-11-29 — القاعات الدائمة للتعليم عن بعد (src/schedule/rooms.js، sql/124، مفتاح rooms).
- **المنصتان:** الكود واحد. `dev` = المنصة الأم مدارسيرا (madarisera.com، Cloudflare، قاعدة core `jpdxzhpszcvzajmcjprm`). `main` = منصة دينا (GitHub Pages من `dina-tools`، قاعدة `dwibkkrzykqgsgyrrggp`). `config.js` يختار القاعدة من النطاق، و`brand.js` لا يغيّر شيئاً على دينا.
- **ينتظر النقل إلى دينا:** بنية المنتج متعدد المدارس ولوحة مالك المنصة والقائمة المنظّمة والرئيسية بالأقسام (شغّل `python3 build/release.py` للقائمة الدقيقة). ما نُقل حديثاً: s360، التصحيح الآلي، محرك القيود.
- **متبقٍ عند المالك:** SMTP مخصص لمدارسيرا (Resend)، `sql/120` على core لم يُطبَّق، Web Push، نشر المتاجر.
- **سجل العمل:** بعد كل عمل أضف سطراً موجزاً في أعلى `docs/CHANGELOG.md` وحدّث هذا القسم إن تغيّرت الحالة. لا تضف تفاصيل طويلة هنا.

## خارطة الطريق (لم تُنفَّذ — بالترتيب المتفق عليه)
1. ✅ توحيد البنية والحزمة ودليل المشروع.
2. **منتج متعدد المدارس:** شاشة تسجيل/تجهيز مدرسة، هوية لكل مدرسة (شعار/ألوان/اسم بدل ثوابت دينا في الكود والقوالب)، عام دراسي وفصول دراسية مع ترحيل (معلمون، طلاب، فصول، جداول، بنك) وأرشفة.
3. **معالج إعداد ذكي:** استيراد من ملفات نور (PDF/Excel) للطلاب والمعلمين والفصول والجداول مع مراجعة قبل الاعتماد.
4. استضافة خاصة ونطاق، مستودع خاص، اشتراكات.
- تنظيف مؤجل: دمج طبقات التغليف المتكررة لنفس الصفحة (`V.dash`، `V.reports`، `V.my`، `V.weeks`…) في تعريف واحد لكل صفحة؛ نقل CSS من `index.html` إلى ملفات؛ تصغير الحزمة.
- قرارات معلّقة عند المالك: الجدول الأساسي لكل قسم (حالياً «التعليم عن بعد»)، نشر الجداول الاستثنائية، إتاحة الواجب الإلكتروني للمعلمين (بند الاختبارات «لمن أمنحه» ولم يُمنح لأحد).
