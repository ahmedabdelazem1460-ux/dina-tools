# خريطة وحدات المنصة

> ملف مولَّد آلياً بـ `python3 build/build.py` — لا تعدّله يدوياً. عدّل الوصف في `build/modules.json`.
>
> الترتيب = ترتيب التحميل. وحدة لاحقة قد **تغلّف** صفحة عرّفتها وحدة سابقة (نفس اسم `V.x`)، فالأخيرة هي النافذة.

| # | الملف | الاسم القديم | ك.ب | الوظيفة | الصفحات V.* | يصدّر A.* (أبرزها) |
|---|---|---|---|---|---|---|
| 1 | `tpl_consts.js` | — | 8 | ثوابت قوالب التصدير (TPL) | — | — |
| 2 | `export.js` | — | 42 | قوالب تصدير الخطة الأسبوعية PDF/Word بهوية المدرسة | — | — |
| 3 | `api.js` | — | 18 | طبقة البيانات Supabase: list/ins/upd/ups/del/rpc/subscribe | — | — |
| 4 | `demo.js` | — | 48 | وضع التجربة ?demo=1: نفس واجهة api في الذاكرة | — | — |
| 5 | `bellcore.js` | — | 19 | نواة التوقيت الموحّدة DinaBell (المنصة + board.html) | — | — |
| 6 | `clstag.js` | — | 7 | تمييز الفصول المشترك DinaClsTag (المنصة + call.html + gate.html): لون البنين/البنات، اختصار ذكي، اقتراح تصحيح الاسم | — | — |
| 7 | `src/core/core.js` | app.js | 113 | الأساس: الحالة S، الدخول، التنقل NAV/route، «خطتي» V.my، لوحة المتابعة V.dash، المساعدات A.* | — | — |
| 8 | `src/core/order.js` | — | 2 | ترتيب منطقي موحّد للمراحل والصفوف والفصول والمواد: A.cmpCls / A.cmpSubj / A.cmpEntrySG (عرض فقط) | — | clsRank cmpCls cmpEntrySG cmpSubj gradeOrd stageIdx subjRank |
| 9 | `src/core/pickers.js` | — | 18 | منتقيات الإدخال: A.classBuilder (صفوف وفصول) وA.listEditor (قوائم) بدل «سطر لكل بند» | — | classBuilder listEditor |
| 10 | `src/core/sections-scope.js` | — | 2 | الفصل بين الأقسام: A.xsecOK، تصفية الموظفين حسب عائلة القسم (sec_staff، sql/158–159)، والأسماء من S.staffAll | — | personName xsecOK |
| 11 | `src/core/section-groups.js` | — | 16 | تجميع الأقسام والصلاحيات (#/secgroups، sql/160): مجموعات أقسام يحددها المالك (settings.secgroups) ونطاق رؤية لكل موظف (xsec كل الأقسام / xscope أقسام محددة)، A.secScopeHTML/Read للنافذة | secgroups | secSame secScopeHTML secScopeOf secScopeRead secScopeWire xsecOK |
| 12 | `src/core/class-tags.js` | — | 2 | تمييز الفصول في المنصة: A.clsChip/clsGender/clsShort/clsSuggest/clsMetaSave (settings.clsmeta) | — | clsAuto clsChip clsGender clsMeta clsMetaSave clsShort clsSuggest |
| 13 | `src/core/save-status.js` | — | 6 | مؤشر الحفظ الموحّد: «جارٍ الحفظ…» ثم «✓ تم الحفظ — الصفحة» أو «تعذّر الحفظ» لكل حفظ يبدأه المستخدم | — | saveStatus |
| 14 | `src/core/dirty-guard.js` | — | 7 | الحفظ الواضح: شريط «تغييرات لم تُحفظ» بزر حفظ الآن لكل صندوق فيه زر حفظ، وتأكيد قبل المغادرة | — | __dirtyGuard dirtyClear |
| 15 | `src/plan/export-timetable-weeks-admin.js` | app2.js | 130 | التصدير، الجدول الدراسي، الأسابيع، الإدارة | admin export timetable weeks | _ttLoadRefresh _ttReqRefresh slotDialog verName verWhen |
| 16 | `src/core/tools-dev.js` | app3.js | 18 | أداتا النصاب والجدول الآلي داخل المنصة + لوحة المطوّر | builder dev nisab | — |
| 17 | `src/plan/extra-pages-join.js` | app4.js | 23 | الصفحات الإضافية في الخطة + روابط انضمام المعلمين | — | — |
| 18 | `lang.js` | — | 25 | التدقيق اللغوي للخطة | — | — |
| 19 | `src/core/messages-sync.js` | app5.js | 27 | الرسائل الداخلية، الإسناد، التصفح كموظف، المزامنة اللحظية | — | EX _exRe assignDialog compose exPill inbox viewAs |
| 20 | `src/core/reports-archive-staff.js` | app6.js | 55 | التقارير، الأرشيف، استيراد الموظفين، هوية كل قسم | archive reports | printDoc |
| 21 | `src/plan/sheets-sync.js` | app7.js | 21 | مزامنة Google Sheets | classes dash dev weeks | _dashReq parentUrl pullFromSheet syncLabel |
| 22 | `src/core/sidebar-appearance.js` | app8.js | 23 | القائمة الجانبية، المظهر، من يعمل الآن | — | canPresence uiSettings |
| 23 | `src/core/notifications.js` | — | 47 | الإشعارات: الجرس، إذن الجهاز، التنبيهات العامة والمجدولة، التفضيلات وتحكم المالك، مركز الإشعارات V.notify، التثبيت كتطبيق | notify | NOTIF_KINDS appDialog ding notice noticeMsgBox notifIssue notifMarkRead notifPanel pushSync soundReady tfeat |
| 24 | `src/plan/parent-posts.js` | app9.js | 16 | إعلانات أولياء الأمور | posts | POST_KINDS shrinkPosts |
| 25 | `pitems.js` | — | 40 | عرض بنود أولياء الأمور DinaItems (مشترك مع parents.html و family.html): فئات، أسئلة تفاعلية بإظهار الإجابة، ملفات وصور وفيديو وروابط واختبارات، طباعة/PDF | — | — |
| 26 | `src/plan/parent-items.js` | — | 49 | بنود أولياء الأمور V.pitems (مراجعات، أسئلة من البنك، ملفات، صور، روابط، فيديو، اختبارات، مصادر، نصوص) بمحرر ومعاينة حية واعتماد وطباعة وExcel، الإعدادات والفئات ونافذة الأسابيع لأولياء الأمور (للمالك)، ومعاينة صفحة «خطط أبنائي» V.pview — مفتاح pitems ومنحة pitems (sql/110) | pitems pview | — |
| 27 | `src/plan/emoji-lib.js` | — | 6 | مكتبة الأيقونات (إيموجي) المشتركة A.EMOJI وA.emojiPick: تصنيفات وبحث وآخر المستخدمة لأي استخدام لاحق | — | EMOJI emojiPick |
| 28 | `src/plan/encyclopedia.js` | — | 36 | موسوعة دينا التعليمية V.enc: بنوك أسئلة ومراجعات (روابط Drive) لكل صف ومادة تُخزَّن بنوداً في parent_items (cat=enc) وتظهر لأولياء الأمور — مفتاح/منحة pitems | enc | dinaData encAddSet encSets importSetModal |
| 29 | `src/core/ingest.js` | — | 14 | قارئ الملفات A.ingest: PDF/صور/Excel → بيانات منظّمة (هندسة جدول + OCR عربي محلي + قارئ أرقام هندية مدرَّب) مع سجل محلّلات A.ingest.register للاستيراد الآلي بمراجعة | — | ingest |
| 30 | `src/plan/exam-tables.js` | — | 43 | جداول اختبارات الفترة الثانية V.xsch: جدول مميّز لكل صف يُخزَّن بنداً في parent_items (cat=xs، البيانات في opts.xs) ويظهر لأولياء الأمور — مفتاح/منحة pitems | xsch | xsAddSet xsData xsSets |
| 31 | `src/core/resources-analysis-roles.js` | app10.js | 30 | المصادر (قديم)، تحليل النتائج، المسميات والصلاحيات V.roles وإظهار البنود features | analysis resources roles | fetchResources hasModule pickResource |
| 32 | `src/attendance/attendance-behavior-supervision.js` | app11.js | 62 | الحضور والغياب والسلوك V.attendance + الإشراف التربوي V.supervision | attendance myreports stumgmt supervision | _attRefresh attWho |
| 33 | `src/assess/assess.js` | app12.js | 107 | الاختبارات V.assess: المنهج، بنك الأسئلة، المواصفات، التكليفات الإلكترونية، النتائج — يصدّر A._assess | assess | _assess _liveRes assessMode canAssess canPaperAll |
| 34 | `src/core/drive-folders.js` | app13.js | 5 | مجلدات Google Drive لكل معلم | roles | driveDialog |
| 35 | `src/assess/records.js` | app14.js | 10 | سجل المتابعة (سجلات برو) داخل المنصة | records | — |
| 36 | `src/schedule/tt-engine.js` | — | 34 | محرك الجداول الموحّد DinaTT: قيود إلزامية وتفضيلية بمستوى ووزن، مشتركة ومتوازية، سعة القاعات، توليد جزئي، بدائل التعديل وأثره | — | — |
| 37 | `src/schedule/distribution.js` | app15.js | 111 | توزيع الحصص والجدول المرن V.plan | plan | _lastGen _planCap _planReload _planSave _planState _planTab canPlan planSlotSwap planTermName planTermOf planTermsOn planViewTerm |
| 38 | `omr.js` | — | 73 | محرك ورقة التظليل والقراءة الآلية | — | — |
| 39 | `src/assess/paper-exams.js` | app16.js | 387 | الاختبارات الورقية والتصحيح الآلي واللجان V.paper | paper | _ocrProg peScore |
| 40 | `lijan3d.js` | — | 25 | محرك كروكي اللجان ثلاثي الأبعاد DinaLijan (مشترك مع lijan.html): خريطة المباني والأدوار، اللجنة من الداخل بالباب والسبورة والمقاعد، والمخطط العلوي للتحرير | — | — |
| 41 | `src/assess/exam-plan-pro.js` | — | 43 | جدول الاختبارات النهائية (مادة من مواد المدرسة، منتقي صفوف، استثناء التقويم التكويني، ربط باختبار ورقي)، توزيع الملاحظين العادل مع استبعاد معلم المادة والاحتياط، كشوف الاستلام والتسليم وجدول لكل مرحلة ومجمّع — يخدم V.lijan بلا ترحيل | — | — |
| 42 | `src/assess/committees-pro.js` | — | 125 | اللجان والمقاعد V.lijan: توزيعات متعددة مسودة/معتمد، كشاف الأعداد لكل لجنة من كل صف/فصل بمؤشرات المتبقي، طرق التوزيع والترقيم والتثبيت، كروكي ثلاثي الأبعاد بالباب والصورة، جدول الاختبارات، ١٠ تقارير وExcel، ورابط أولياء الأمور lijan.html — مفتاح lijan ومنحة lijan (sql/112) | lijan | lijanCan lijanOpen |
| 43 | `src/core/activity.js` | app17.js | 10 | النشاط والدخول (للمالك) | activity reports | — |
| 44 | `src/core/home.js` | app18.js | 17 | الصفحة الرئيسية V.home | home | HOME_ACT HOME_GROUPS HOME_ICO |
| 45 | `src/schedule/studio.js` | app19.js | 13 | استوديو الجداول والأنصبة V.studio (حاوية تبويبات) | studio | — |
| 46 | `src/schedule/saved-versions.js` | app20.js | 11 | النسخ المحفوظة والحفظ السحابي للنصاب والتوزيع | nisab plan | addSnapshot readNisabAny snapshots |
| 47 | `src/schedule/term-bridge.js` | — | 77 | ربط أدوات الجداول: نقل النصاب إلى توزيع الفصل المعروض بمعالج (مطابقة الفصول والمواد)، اقتراح المعلمين من إسناد فصل سابق، استيراد معلمي المنصة للأداة الكلاسيكية، طباعة التوزيع والجداول A4 طولي/عرضي، و«استيراد من فصل آخر» (A.termImport: حصص/معلمون/قيود بالاختيار بلا تداخل بين الفصول) | builder nisab plan | _tbApplyImport _tbStageSuggest _tbSuggest builderImport nisabTransfer planPrint planSuggest termImport |
| 48 | `src/schedule/bell.js` | app21.js | 82 | اليوم الدراسي والجدول الزمني V.bell + A.bell + التحكم في الجدول المعتمد pin + فحص التوقيت | bell | bell ptime |
| 49 | `src/schedule/import-timetable.js` | app22.js | 20 | استيراد الجداول الجاهزة (Excel/CSV/PDF من aSc) | — | ttImport ttMatch ttParsePdf |
| 50 | `src/schedule/approve-timetable.js` | app23.js | 10 | اعتماد الجدول مع معاينة الأثر | — | ttApprove |
| 51 | `src/schedule/timetable-designer.js` | app24.js | 51 | مصمم الجداول للطباعة V.timetable | timetable | ttDesign |
| 52 | `src/plan/timetable-mismatch.js` | app25.js | 8 | تنبيه «حصص مكتوبة تخالف الجدول» | dash | conflictsDialog |
| 53 | `src/plan/unified-entry.js` | app26.js | 19 | الإدخال الموحّد لعدة فصول | my | unifiedEditor |
| 54 | `live.js` | — | 44 | عرض الجدول الاستثنائي التفاعلي (مشترك مع صفحات العرض) | — | — |
| 55 | `src/schedule/display-schedule.js` | app27.js | 67 | الجدول الاستثنائي للعرض display_schedules V.live | live my | _live _liveDetach _liveEntries _liveImport _livePlanMap _syncLiveTimes bindLive liveTable |
| 56 | `src/schedule/remote-day.js` | app28.js | 61 | تحويل يوم/أسبوع للتعلم عن بعد | — | _liveFit _liveHue liveConvert liveEditTab liveRearrange liveRepTab liveVisTab |
| 57 | `src/assess/import-questions.js` | app29.js | 61 | «المطلوب مني» في خطتي + استيراد الأسئلة A.importQ (Excel/Word/PDF/صور OCR) | my | _fileLines _imageLines _imageQs _loadPdf _ocrDone _ocrProg _parseQ _readQFiles _smartType importQ |
| 58 | `src/attendance/period-attendance.js` | app30.js | 28 | حضور الحصص (معلم الحصة) | — | _paLive attEntryOf attLive attMissOn attPassed attPeriods attTimes curBreaks curPeriod myPeriodAtt takePeriod |
| 59 | `src/plan/calendar.js` | app31.js | 12 | التقويم الدراسي المرن داخل الأسابيع | weeks | _calInfer _calPlan |
| 60 | `src/core/trash.js` | app32.js | 6 | سلة المحذوفات V.trash | trash | confirmBox |
| 61 | `src/schedule/standby.js` | app33.js | 87 | حصص الانتظار وتأمين الحصص V.standby | standby | sbCan |
| 62 | `src/schedule/daily-board.js` | app34.js | 28 | اللوحة اليومية V.board + رابط الشاشة board.html | board | — |
| 63 | `src/plan/prep.js` | app35.js | 33 | تحضير الدروس V.prep | prep | prepEditor prepGen |
| 64 | `src/assess/smart-bank.js` | app36.js | 28 | بنك الأسئلة الذكي: بلوم، كشف التكرار، توليد من نص | — | bankSmart bloomOf dupOf genFromText qGenText smartQuiz |
| 65 | `src/schedule/duty.js` | app37.js | 141 | جداول الإشراف والمناوبة V.duty | duty | dutyAutoBoard dutyDay dutyName dutyNowBox dutySyncDue myDuty |
| 66 | `src/schedule/teacher-now.js` | — | 21 | أين المعلم الآن V.tnow والحصص الخالية (A.tnow) + أيقونتان في اللوحة اليومية (مفتاح tnow) | board tnow | tnow |
| 67 | `src/schedule/accountability.js` |  | 45 | نموذج المساءلة V.accountability وبطاقة المعلم | accountability | acctAnswer acctLead acctMine acctNew acctPopup acctPrint acctRaise acctRaiser myAcct nfHooks |
| 68 | `src/plan/prep-from-timetable.js` | app38.js | 27 | التحضير من الجدول | prep | myPrepBoard quickPrep |
| 69 | `src/plan/perf-submissions.js` | — | 12 | تسليمات المهام الأدائية من الطلاب V.perfsub (sql/132، perfsub.js في parents.html وme.html) | perfsub | — |
| 70 | `src/plan/resources-store.js` | app39.js | 39 | المصادر: مخزن المدرسة V.resources | resources | lessonResources pickResource resVisible syncPrepRes |
| 71 | `libkit.js` | — | 35 | المكتبة التفاعلية LibKit: الكتب والمعمل والمواد الإثرائية (المنصة + library.html) | — | — |
| 72 | `src/plan/library.js` | — | 13 | صفحة المكتبة التفاعلية V.library: رابط الطلاب وإدارة المكتبة (مفتاح library، sql/147) | library | — |
| 73 | `src/schedule/sketch-editor.js` | app40.js | 9 | محرر الكروكي لمواقع المدرسة | — | sketchEditor |
| 74 | `src/attendance/student-codes.js` | app41.js | 10 | حسابات الطلاب برمز دخول (me.html) | stucodes | — |
| 75 | `src/attendance/family-accounts.js` | — | 40 | حسابات أولياء الأمور برمز عائلة + التصدير الشامل + ما يراه ولي الأمر (sql/103) | stucodes | — |
| 76 | `src/attendance/family-staff.js` | — | 35 | أولياء الأمور لجهة المدرسة V.pmsg: رسائل خاصة، تقارير واعتمادها، تدريب من البنك، أعذار (sql/104، family.html) | pmsg | __famDemo sendToParents |
| 77 | `src/attendance/parent-requests.js` | — | 15 | طلبات وشكاوى أولياء الأمور وتقييمهم للمعلمين وإحصاءات المراسلة V.preq (sql/121، family.html) | preq | — |
| 78 | `gatekit.js` | — | 90 | لوحة البوابة المشتركة (المنصة وgate.html): بحث منبثق، QR، مؤقت وتأخر، استئذان، مفوضون، إحصاءات تفاعلية، دون اتصال — sql/134 | — | — |
| 79 | `src/attendance/pickup.js` | — | 145 | النداء الآلي للاستئذان V.pcall: لوحة حية بالمراحل، السجل وExcel، الإعدادات (التفعيل لحسابات مختارة، موقع المدرسة من رابط خرائط جوجل، النطاق، الأدوار، شاشة call.html) — sql/106 | pcall | __clsAll __pickDemo gateCall gatherAllowed parseLatLng |
| 80 | `src/attendance/pickup-alert.js` |  | 13 | تنبيه النداء المميز داخل المنصة للمعلم والمُسنَدين (sql/127) | — | pickupAlertPoll |
| 81 | `src/assess/games.js` | app42.js | 21 | الألعاب التعليمية V.games (play.html) | games | — |
| 82 | `src/assess/whiteboard-labs.js` | app43.js | 15 | السبورة التفاعلية والمعامل الافتراضية | labs wboard | — |
| 83 | `src/core/teacher-ui.js` | app44.js | 17 | تخصيص صفحة المعلم (للمالك) V.tui | tui | TUI_BASIC tuiApply tuiWrapNav |
| 84 | `src/core/test-teacher.js` | app45.js | 10 | المعلم التجريبي (للمالك) | testt | isTestMode isTestStaff |
| 85 | `src/schedule/remote-template.js` | app46.js | 23 | قالب التعليم عن بعد | live | remoteOptimize remoteQuick remoteSettings |
| 86 | `src/plan/homework-cell.js` | app47.js | 27 | خانة الواجب المخصصة في الخطة | reports | HW_QTYPES HW_TYPES hwBind hwBox repPrep |
| 87 | `src/plan/homework-follow.js` | app48.js | 19 | متابعة الواجبات V.hwf | hwf | — |
| 88 | `src/plan/approval-requests.js` | app49.js | 40 | طلبات الاعتماد والمهام الأدائية | dash reports | chgRow exExtras langHint langOf repAce |
| 89 | `src/attendance/monitor-attendance.js` | app50.js | 54 | رصد الحضور لمراقب الدور | — | attAlerts attPicker attRecord attReports |
| 90 | `src/attendance/live-attendance-board.js` | app51.js | 14 | لوحة الحضور اللحظية | — | _attFabBound _attFabEl attDash attMerge |
| 91 | `src/core/ui-helpers.js` | app52.js | 14 | أدوات عرض مشتركة (تواريخ عربية…) | — | arDate arDateShort attChart attDrill |
| 92 | `src/attendance/students-db.js` | app53.js | 5 | قاعدة الطلاب الموحّدة A.studentsAll | analysis | studentsAll studentsPayload syncStudentsNow |
| 93 | `src/core/owner-controls.js` | app54.js | 4 | تحكم المالك في الشاشات اللحظية | tui | liveOK |
| 94 | `src/core/kpi-drill.js` | app55.js | 3 | الأرقام التفاعلية A.attDrill | — | — |
| 95 | `src/assess/noor-analysis.js` | app56.js | 68 | تحليل درجات نظام نور V.noor (استيراد ملفات نور) | noor | _noor |
| 96 | `src/supervision/forms.js` | app57.js | 71 | النماذج والاستمارات بالتوقيع الإلكتروني V.forms (مع tools/supervision.html) | forms | _forms formsLoadLib formsSigModal formsSlots formsTeacherSlot formsWithSig |
| 97 | `src/supervision/delegated-sigs.js` | — | 15 | التواقيع المفوّضة للمالك A.dsig: توقيع مدير المدرسة (وغيره) نيابةً من حسابه في النماذج — اختيار عند التوقيع، زر داخل النموذج، توقيع جماعي، مكتبة في owner_vault | — | dsig |
| 98 | `src/assess/ehomework.js` | app58.js | 4 | الواجب الإلكتروني برابط: أزرار ونافذة المشاركة QR | assess hwf | — |
| 99 | `src/core/report-studio.js` | app59.js | 35 | استوديو التقارير A.printDoc بهوية المدرسة | — | printDoc printDocDirect printStyle |
| 100 | `src/attendance/counseling.js` | app60.js | 94 | الإرشاد الطلابي: الإحالات والحالات والوكيل V.refer/V.counsel/V.deputy | counsel deputy refer | _counsel refData refDrill refLive refStats |
| 101 | `src/attendance/behavior-admin.js` | — | 62 | متابعة السلوك للمالك V.bhadmin: غير المُحالة وإحالتها (فردي/جماعي)، تعديل السلوك المرصود بالخطأ بسجل تعديلات وصلاحيات يحددها المالك (behaviors_guard + settings.bhedit)، فتح أي حالة، وطلبات التوضيح لأي موظف V.clarify بمفتاح clarify (sql/107) | bhadmin clarify | _bhadmin |
| 102 | `src/attendance/students-browser.js` | app61.js | 18 | إدارة الطلاب: قوائم وإحصاءات تفاعلية A.stuBrowser | — | stuBrowser |
| 103 | `src/attendance/students-import.js` | — | 22 | استيراد الطلاب إلى القسم المختار فقط بمعاينة تفاعلية A.stuImport | — | stuBestClass stuImport stuPdfTable |
| 104 | `src/attendance/student-transfer.js` | — | 5 | نقل الطلاب بين الفصول والأقسام A.stuTransfer (للمالك) | — | stuTransfer |
| 105 | `src/attendance/year-rollover.js` | — | 12 | العام الدراسي الجديد: ترفيع طلاب القسم بمعاينة وتراجع A.yearRollover (للمالك) | — | yearRollover yearRolloverUndo yrSuggestTarget |
| 106 | `src/assess/school-bank.js` | app62.js | 32 | بنك أسئلة المدرسة V.qbank + إتاحة الواجب الإلكتروني + واجهات الطالب + تصدير Excel | qbank | QTHEMES canAssess canAssessFull canEhw canHw ehwCfg ehwOnly qExport themePick |
| 107 | `src/assess/bank-booklet.js` | — | 27 | كراسة التدريب PDF من بنك الأسئلة A.bankBooklet: غلاف بهوية المدرسة، ثلاثة أنماط (تدريب/اختبار تجريبي/مراجعة بالحل)، تقسيم آلي لصفحات A4، مفتاح الإجابة وورقة إجابة، QR، طباعة/حفظ PDF وتنزيل مباشر | — | bankBooklet |
| 108 | `src/plan/terms.js` | — | 24 | الفصول الدراسية: مؤشر الفصل في الشريط وقائمة المستخدم، تبويب الإدارة لإضافة الفصل الثاني وتجهيزه وتفعيله (sql/094) | admin | termCur termFilter termOf termPickHtml termSwitch |
| 109 | `src/attendance/hr.js` | — | 33 | الموارد البشرية V.hr: حضور الموظفين بالموقع ورمز QR المتغير والرصد اليدوي، السجل والتصدير، المساءلات، الإعدادات، وربط الغياب بتأمين الحصص وعدم احتساب واجب الغائب (sql/096) | home hr | dropAbsent |
| 110 | `src/supervision/myforms.js` | — | 30 | نماذجي V.myforms: نماذج المستخدم من الصفر أو نص أو ملف (تحويل ذكي A.textToTpl) بهوية المدرسة، تعبئة وحفظ وترتيب ومجلدات ومشاركة (sql/097) | myforms | textToTpl |
| 111 | `src/supervision/visits.js` | — | 106 | الزيارات الصفية V.visits: اختيار الفصل ← الحصة الجارية من الجدول الزمني وبياناتها من الخطة الأسبوعية والتحضير (قابلة للتعديل)، نوع الزيارة، نموذج أو أكثر مدمجة مع تخصيص العناصر وبند السير في المنهج، استمارة form_tasks (mode=sign, visit) يوقّعها المعلم، التقارير والتغطية، التكامل مع أداة الإشراف، الإعدادات ورموز QR للفصول (sql/108) — مفتاح visits | visits | _visits visitBanner |
| 112 | `src/core/teacher-features.js` | — | 30 | التحكم في الميزات الجديدة داخل حسابات المعلمين (للمالك) — schools.settings.tfeat ويقرؤه A.tfeat | tui | TFEAT |
| 113 | `src/schedule/rooms.js` | — | 20 | القاعات الدائمة للتعليم عن بعد V.myroom + A.roomFor/A.setRoom: رابط Meet/Zoom ثابت لكل معلم (staff.room_url) ولكل فصل وعام (schools.settings.rooms) يملأ روابط الحصص الفارغة، بخطوات مبسطة للمعلم | myroom tui | I liveTable roomFor roomInfo setRoom |
| 114 | `src/schedule/remote-live.js` | — | 17 | متابعة روابط التعليم عن بعد: حصص اليوم كأيقونات تتوسع بروابط الدخول (A.rlBox) في المتابعة اللحظية وعرض الجداول، وتقرير لحظي بمن أكمل إدخال روابطه ومن لم يكمل ليوم/أسبوع/فترة (A.rlReport) | ttviews | rlBox rlLoad rlReport rlResolve |
| 115 | `src/assess/live-poll.js` | — | 23 | السؤال اللحظي V.poll + A.livePoll (مثل ClassPoint): رمز/QR للطلاب على poll.html، نتائج لحظية، إدراج النتائج في السبورة (sql/098) | poll | livePoll livePollStart |
| 116 | `src/assess/slides.js` | — | 34 | العروض التقديمية V.slides: من بنك الأسئلة أو نص/ملف، ست هويات مشتقة من دينا، محرر، عرض بملء الشاشة مع السؤال اللحظي، تصدير PowerPoint (vendor/pptxgen) وPDF (sql/098 decks) | slides | presentDeck slideHTML textToSlides |
| 117 | `scales.js` | — | 65 | تعريف مقاييس البوصلة DinaScales (مشترك مع scale.html) | — | — |
| 118 | `src/attendance/compass.js` | — | 57 | البوصلة ٢ V.compass: ٩ مقاييس بثلاث لغات وأربعة مستويات (scales.js) برابط scale.html، تقارير احترافية للفصل والطالب (رادار، مقارنة، توصيات)، PDF/صورة/Excel وواتساب لولي الأمر، ومؤشرات الأداء للمالك (sql/099–100). يصدّر A.elToPdf/elToPng/waOpen | compass | compassPoster elToPdf elToPng waOpen |
| 119 | `src/attendance/gifted.js` | — | 65 | رعاية الموهوبين V.gifted: الدليل المرجعي، البوابات الخمس، ١٤ نموذجاً وخطة، قرار اللجنة بالأوزان والتصنيف، المؤشرات — gifted_files (sql/100)، A.giftedNominate | gifted | giftedNominate |
| 120 | `src/plan/lesson-read.js` | — | 8 | قارئ نص الدرس: كشف لغة الصفحة وتنظيف الصور وOCR (A.readLesson) | — | _lessonText readLesson |
| 121 | `src/plan/lesson-engine.js` | — | 29 | محرك تجهيز الدرس عربي/إنجليزي حسب الصف (A.lessonAssist) | — | lessonAssist lessonMeta |
| 122 | `src/plan/assistant.js` | — | 23 | مساعد المعلم V.assistant (مجاني داخل المتصفح): أهداف بلوم، ملخص، سير الحصة، استراتيجيات، أسئلة (A.genFromText)، واجب، تمايز، طباعة، تحويل لعرض/سؤال لحظي | assistant | — |
| 123 | `src/assess/models3d.js` | — | 20 | المجسمات التفاعلية A.models3d داخل المعامل: مجسمات هندسية بمحرك Canvas، نموذج الذرة، المجموعة الشمسية | labs | models3d |
| 124 | `src/schedule/tt-views.js` | — | 145 | عرض الجداول والإسنادات V.ttviews: الحصص الجارية الآن، جدول الفصل/المعلم/اليوم/الأسبوع، إسنادات الفصول، الكشاف العام (بالمعلم/بالمادة/مصفوفة)، التحكم في الظهور، الطباعة الاحترافية بأربعة أنماط مع التوقيعات وختم الاعتماد، Excel — مفتاح ttviews لغير المالك | ttviews | ttViews |
| 125 | `src/schedule/tt-quality.js` | — | 21 | جودة الجدول ومقارنة النسخ V.ttquality (تبويب الاستوديو، للمالك): القيود الإلزامية (تعارض المعلم، بلا معلم، فراغات الفصل) وتسعة قيود تفضيلية بأوزان قابلة للتعديل، مؤشر من ١٠٠، تقرير المعلمين، مقارنة نسختين، طباعة وExcel — قراءة فقط | ttquality | ttQuality |
| 126 | `src/core/owner-text.js` | — | 1 | إخفاء عبارات المالك عن غيره: تنقية A.emptyBox و A.toast لغير المالك (A.ownerClean) | — | emptyBox ownerClean toast |
| 127 | `src/core/search.js` | — | 20 | البحث الشامل لكل الحسابات (Ctrl+K) ضمن الصلاحيات | — | globalSearch |
| 128 | `src/core/staff-work.js` | — | 20 | متابعة الموظفين وأعمالهم V.staffwork (للمالك) | staffwork | — |
| 129 | `src/core/track.js` | — | 117 | مركز المتابعة الذكية V.track (مفتاح track، sql/153): مؤشر الالتزام الأسبوعي محسوب حسب الأسبوع المطلوب لا وقت الإدخال (المبكر يُحسب له)، المهام الأدائية مرة لكل فصل ومادة، تقارير مرنة وExcel، الرادار الذكي، المهام والتكاليف الرسمية (أولوية، موعد، مرفقات، إقرار بالتوقيع، شواهد، اعتماد/إعادة، توضيح ومساءلة، خطاب تكليف)، وجهة المعلم A.myTasks وV.mytasks | mytasks track | myDrafts myTaskLoad myTaskOpen myTasks trackCompute |
| 130 | `src/core/priority-alerts.js` | — | 9 | الأولوية القصوى: نافذة عند الفتح وشريط ملوّن للمساءلات والتكليفات الموجهة إليّ والمرفوعة للمراجعة | — | nfHooks priorityPopup priorityRefresh |
| 131 | `src/core/people-merge.js` | — | 15 | دمج الحسابات المكررة وحذف الموظفين/الطلاب بأمان (للمالك) A.peopleDups A.peopleRemove — sql/111b | — | peopleDups peopleRemove |
| 132 | `src/core/school-setup.js` | — | 48 | المنتج متعدد المدارس: تطبيق هوية المدرسة DinaBrand بعد الدخول، «تجهيز المدرسة والهوية» V.setup للمالك (الهوية والشعارات والألوان والموقّعون، الأقسام، مولّد الفصول، استيراد المعلمين والطلاب من Excel/نور، الانطلاق)، و«المدارس والاشتراكات» V.schools لمدير المنصة (تجهيز مدرسة جديدة برابط تفعيل لمديرها) — sql/113 | setup | _scRoot isPlatformAdmin schoolsList schoolsRefresh |
| 133 | `src/core/platform-console.js` | — | 41 | لوحة مالك المنصة V.schools (تغليف بتبويبات: نظرة عامة وتنبيهات، المدارس + الحالة والميزات ورابط تفعيل جديد، المستخدمون وآخر دخول، المشكلات: أخطاء تلقائية وبلاغات، تقارير الاستخدام)، تسجيل الأخطاء تلقائياً log_error، «الدعم الفني» V.support بمفتاح support، فرض إيقاف المدرسة وإخفاء أقسامها — sql/114 (للمنصة الأم فقط) | schools support | PC_TABS PC_VIEWS _scRoot pcDrill schoolCardActs |
| 134 | `src/core/platform-links.js` | — | 25 | امتداد لوحة مالك المنصة: «البيانات الوهمية» لكل مدرسة (platform_demo_seed/clear — sql/118) وتبويب «المنصات التابعة» للاطلاع على منصة مستقلة مثل دينا بقاعدتها (دخول بحساب المالك فيها، عدّ فقط، قراءة فقط)، وزر «العرض التجريبي» ?demo=1 | — | demoDlg schoolCardActs |
| 135 | `src/attendance/student360.js` | — | 32 | ملف الطالب الشامل ٣٦٠: A.student360(id) نافذة وصفحة V.s360 تجمع البيانات وولي الأمر والحضور اليومي وبالحصة والاختبارات الورقية والإلكترونية ونور والسلوك والإحالات والحالات والأعذار والتقارير والاستئذان والمقاييس والموهبة، خط زمني موحّد ومؤشر «يحتاج متابعة» وطباعة — قراءة فقط، مفتاح s360، وأي عنصر data-s360 يفتحه | s360 | s360OK student360 |
| 136 | `src/core/nav-groups.js` | — | 32 | القائمة الجانبية المنظَّمة: أقسام قابلة للطي (اليوم الدراسي، التخطيط والتدريس، الواجبات والتقييم، شؤون الطلاب، التواصل، الجداول والأنصبة، الإشراف والجودة، لوحة المنصة) فوق رسم core دون تغيير أي رابط، و«إدارة النظام» V.sysadmin بطاقات تجمع الإدارة والصلاحيات وتخصيص صفحة المعلم والتجهيز والنشاط والأرشيف والمحذوفات والدعم والمطوّر مع شريط تنقّل داخلها، ومحرر ترتيب القائمة للمالك settings.nav {labels,order,hidden,move,mode}، وانتقالات الصفحات والأقسام، وتقسيم «المزيد» في الجوال | sysadmin | NAV_GI NAV_HUB navEditor navFreq navGroups navHubOn navOn |
| 137 | `src/core/ui-refine.js` | — | 1 | تحسينات واجهة عامة خفيفة (CSS فقط): أرقام متساوية العرض، إيقاع العناوين، تغذية راجعة للأزرار، تمييز صف الجدول، احترام تقليل الحركة | — | — |
| 138 | `src/plan/my-week.js` | — | 6 | «جدولي هذا الأسبوع» بعرض مميز في صفحة المعلم: اليوم والحصة الجارية والتالية ولون لكل مادة (مفتاح myweek) | my | — |
| 139 | `src/plan/my-layout.js` | — | 5 | صفحة المعلم مرتّبة: رأس واضح وشريط أقسام ثابت يُبنى من الصفحة ويُظهر القسم الحالي (مفتاح mylayout) | my | — |
| 140 | `src/core/ui-pro.js` | — | 27 | الواجهة الاحترافية: السمات (كلاسيكي/عمق ثلاثي الأبعاد/زجاجي/زخارف دينا) وأيقونات القائمة التفاعلية، لوحة المعلم home2 (الأسبوع أعلى الصفحة + أيقونات)، أيقونات الإشعارات ونوع new، «ما الجديد»، A.announceNew عند تفعيل ميزة — يجب أن تبقى آخر وحدة (تغلّف V.my) | — | THEMES announceNew applyTheme |
| 141 | `src/core/themes-pro.js` | — | 19 | السمات الاحترافية ٢: هادئ احترافي، ثلاثي الأبعاد ناعم، شفق، ورقي دافئ، تباين عالٍ، سينمائي + إمالة البطاقات + معاينة مصغّرة لكل سمة (CSS فقط، تضيف إلى A.THEMES بعد ui-pro) | — | — |
| 142 | `src/core/themes-dir.js` | — | 33 | السمات الاحترافية ٣ «اتجاهات التصميم»: فيروزي هادئ، رمال مكة، شفق زجاجي، ليل فيروزي، أبيض سويسري، طين ثلاثي الأبعاد، بنتو حيوي، ملكي كحلي وذهبي — كل سمة بألوانها وأيقوناتها وحركاتها، و«خيارات السمة» في المظهر: الوضع الليلي لأي سمة، نمط الأيقونات، الزوايا، قوة الحركة (A.THEME_DIRS، A.themeEnter) | — | THEME_DIRS themeEnter |
| 143 | `src/core/org-pro.js` | — | 13 | التنظيم الاحترافي ٢: الرئيسية بوصول سريع (تثبيت بالنجمة + الأكثر استخداماً) وعرض بطاقات/مختصر وطيّ الأقسام، وشريحة السياق (القسم · الأسبوع) في ترويسة الجوال والجهاز اللوحي — تغلّف V.home بعد رسمها | home | — |
