# قاعدة البيانات (Supabase / Postgres)

المشروع `dwibkkrzykqgsgyrrggp`. كل الجداول في `public` وعليها RLS. الترحيلات في `sql/` بالترتيب (آخرها 092) وكلها مطبَّقة.
للتفاصيل الدقيقة لجدول: `select column_name, data_type from information_schema.columns where table_name='…'` أو ابحث في `sql/`.

## الهيكل التنظيمي
`schools` (settings JSON) ← `sections` (قسم: بنين/بنات؛ فيه bell, periods, days, standby…) ← `classes` (stage, grade_word, class_label — **بلا school_id**) ← `students`.
`staff` (user_id يربطه بـ auth، is_owner) · `memberships` (موظف × قسم: role, perms, classes…) · `module_grants` (staff_id, module) · `subjects` · `join_codes`.

## الجداول حسب المجال
| المجال | الجداول |
|---|---|
| الخطة الأسبوعية | `weeks`, `plan_entries`, `notes`, `extra_pages`, `language_issues`, `assignment_requests`, `entry_delegations`, `lesson_preps`, `resources`, `parent_posts`, `parent_links` |
| الجداول والتوقيت | `timetable_versions`, `timetable_slots`, `section_plans`, `display_schedules` (جداول استثنائية: meta.times/breaks، published، date_from/to), `live_entries`, `live_clicks`, `substitutions`, `duty_log`, `daily_boards`, `board_tokens`, `tool_states`, `tool_snapshots` |
| الحضور والسلوك | `attendance` (يومي), `period_attendance` (بالحصة), `behaviors` (السلوك والإحالات), `counsel_cases`, `counsel_actions`, `counsel_msgs`, `student_codes` |
| الاختبارات | `curriculum` (الدروس), `questions` (البنك: qtype, options JSON, answer, level, difficulty, shared, source), `spec_tables`, `quizzes` (kind: quiz/worksheet/homework/remedial، settings JSON، code), `quiz_attempts`, `paper_exams`, `paper_results`, `exam_committees`, `remedial_plans`, `noor_imports`, `noor_scores`, `record_books`, `games`, `game_sets`, `game_players`, `game_answers` |
| الإشراف والنماذج | `sup_templates`, `sup_records`, `sup_docs`, `form_tasks`, `staff_signatures` |
| الفصول الدراسية | `terms` (094) + `weeks.term_id` — RPC: `term_save`, `term_ensure_first`, `term_create_weeks`, `term_set_status` |
| الموارد البشرية | `staff_att` (096) — RPC: `hr_checkin`, `hr_mark`, `hr_auto_absent`, `hr_token`؛ `hr_admin()`؛ الإعدادات `schools.settings.hr` |
| نماذجي | `user_forms` (097) — قراءة: صاحبه أو المشارَك أو المالك؛ كتابة: صاحبه |
| السؤال اللحظي والعروض | `live_polls`, `live_votes`, `decks` (098) — RPC للطلاب بلا حساب: `poll_get`, `poll_vote` |
| البوصلة | `scale_runs`, `scale_resp` (099) — RPC للطلاب بلا حساب: `scale_get`, `scale_submit` |
| النظام | `notifications`, `notif_prefs` (093), `messages`, `audit_log`, `login_events`, `trash` (سلة المحذوفات عبر trigger `trash_capture`), `sync_cfg`, `sheet_queue` |

**Realtime** مفعّل على: assignment_requests, attendance, behaviors, counsel_msgs, daily_boards, display_schedules, duty_log, extra_pages, form_tasks, messages, notes, period_attendance, plan_entries, quiz_attempts, resources, sections, students, substitutions, sup_records, timetable_slots, weeks.

## دوال الصلاحيات (تُستخدم في سياسات RLS)
`me()` معرّف الموظف الحالي · `my_school()` · `in_school(school_id)` · `is_owner()` · `is_member(section)` · `has_perm(…)` · `has_module(text)` · `is_counselor()` / `counselor_ids()` · `deputy_ids()` · `form_admin()` · `noor_ok()` · `duty_manager()` · `can_manage_staff()` · `att_in_class/section/student()` · `assess_ok(school)` · `ehw_ok(school)` (إتاحة الواجب الإلكتروني) · `student_codes_manager()`.

## أهم الـ RPC
- **عامة بلا دخول (روابط):** `quiz_public`, `quiz_submit`, `remedial_public`, `paper_result_public`, `board_view(token)`, `parent_info/plan/live/quizzes/resources/posts_for`, `student_portal`, `library_public(school)` (اسم المدرسة وإعدادات المكتبة، 147), `join_info`, `join_with_code_v2`, `game_join/state/answer`.
- **الخطة:** `create_week`, `edit_week_cell`, `submit_my_week`, `review_entries`, `bulk_review`, `week_summary`, `week_quizzes`, `import_week_entries`, `request_perf_task`, `decide_assignment_request`, `decide_entry_change`, `calendar_apply`.
- **الجداول:** `approve_timetable`, `schedule_timetable_v2`, `unschedule_timetable`, `timetable_promote`, `apply_version_to_week`, `preview_schedule`, `edit_slot`, `slot_conflicts`, `relocate_entries`, `save_live_entry`, `save_duty`.
- **الحضور والإرشاد:** `save_period_attendance`, `period_owner`, `att_to_referral`, `counsel_ack`, `class_teachers`.
- **النماذج:** `form_save`, `form_sign`, `form_share`, `form_decide`, `form_teacher_note`, `form_return`, `form_endorse` (095: `perms`, `trail`, `endorsed_*`).
- **البنك:** `qbank_usage` (عدد استخدام كل سؤال، للمالك/الإشراف).
- **النظام:** `trash_list/restore/purge`, `log_login`, `set_staff_active`, `student_codes_gen/list/toggle`, `sheet_*` (مزامنة Google Sheets).

## الإعدادات المخزنة JSON
- `schools.settings`: `features` (إظهار البنود: all|granted|off)، `ehw` (mode: all|granted|follow|off، staff[]، themes[]، theme)، `tui` (تخصيص صفحة المعلم)، `remote`، `printStyle`، `perm_sets`، `cover_images`، `test`.
- `sections.bell`: انظر CLAUDE.md («فخاخ معروفة»).
- `quizzes.settings`: attempts, show, time, shuffle, labels, theme, close_at, open_at.
- `memberships.perms` / `module_grants`: صلاحيات لكل موظف.

## قواعد عند تعديل القاعدة
1. لا تحذف أعمدة أو سياسات؛ استخدم `add column if not exists`، `create or replace`، `alter policy`.
2. كل جدول جديد: `school_id` + RLS + (إن لزم) إضافته لـ `trash_capture` و realtime.
3. الدوال `security definer` مع `set search_path = public` و`revoke … from public, anon` ثم `grant execute … to authenticated` (إلا الروابط العامة).
4. جرّب بالأدوار داخل معاملة ثم `rollback` قبل الاعتماد.
5. **للتعدد (قادم):** `classes`, `plan_entries`, `notes`, `extra_pages`, `timetable_slots`, `quiz_attempts`, `paper_results`, `module_grants` وغيرها تعتمد على الجدول الأب للعزل — راجعها عند إضافة مدارس أخرى.


### إضافات 100 (البوصلة ٢ والموهوبون)
- `scale_runs.opts` JSON {lv: k|p|m|s, lang: ar|en|fr}. `scale_get` يعيد أيضاً `opts`, `stage`, `grade`, و`avg` (متوسط الفصل المجهول عند ٣ استجابات فأكثر).
- `gifted_files` (school_id, student_id, name, class_id, gate 1–5, level x|g|p|n, source teacher,parent,self,results, data JSON لكل نموذج، created_by): القراءة/التعديل للمالك و`has_module('gifted'|'counselor')` ومنشئ الترشيح؛ الحذف للمالك و`gifted`.
- `schools.settings.gifted` {w:{rating,mawh,torr,pi}, cut:{x,g,p}}، `schools.settings.uitheme`.
- 101: `scale_runs.shared uuid[]` (معلمون يقرؤون التطبيق ونتائجه)، `scale_resp.meta` JSON {school, grade, ph, lang} لطلاب الرابط الخارجي، RPC `scale_submit_ext(p_code,p_device,p_name,p_meta,p_answers,p_scores)` للعموم.

### 103–104 حسابات أولياء الأمور وبوابة ولي الأمر (family.html)
- `parent_codes` (code رمز تفعيل ١٠ خانات، school_id، phone = `norm_phone`، active، used_at) — `parent_codes_gen(p_section, p_phone)` (مع p_phone: رمز جديد يلغي كلمة المرور والجلسات)، `parent_codes_list(p_section)`، `parent_code_toggle`، المدير `parent_codes_manager()`.
- `parent_accounts` (bcrypt في pass، fails/locked_until) و`parent_sessions` (th = sha256 للرمز) — لا وصول مباشر لأي دور؛ فقط عبر الدوال.
- للعموم بالرمز: `fam_activate`, `fam_login`, `fam_logout`, `fam_password`, `fam_home`, `fam_child`, `fam_report`, `fam_practice`, `fam_excuse`, `fam_contacts`, `fam_thread`, `fam_send`. الحماية `portal_blocked` + `portal_fails`.
- `parent_msgs` (قراءة: `staff_id = me()` فقط)، `parent_excuses`, `parent_reports`, `parent_practice` (قراءة حسب `family_manager()`/المنشئ/المدرسة؛ الكتابة بالدوال): `pmsg_inbox/thread/send`, `excuse_list/file/decide`, `preport_send/decide/del`, `ppractice_save/decide/del`.
- `parent_items` (بنود أولياء الأمور: cat، att jsonb، status، views…) — RLS بـ`has_module('pitems')`، الحارس `pitems_guard`، الإعدادات `pitems_cfg(school)` = `settings.pitems`؛ العرض `parent_items_for(token, class, week)` و`fam_items(token, student, week)` و`pitem_seen(id)`. نافذة الأسابيع لأولياء الأمور: `portal_win/portal_week_ok/portal_default_week` (`settings.portal.plan`) — sql/110.
- `schools.settings.portal` بقيم افتراضية في `fam_cfg(school)`.

### 105 ربط الأبناء المرن و106 النداء الآلي
- `family_links` + `fam_kids(school, phone)` / `fam_phones(school)` — `family_link`, `family_change_phone`, `family_requests`, ولولي الأمر `fam_link_req`.
- `pickup_calls` (trail jsonb) + `pickup_cfg(school)` (= `schools.settings.pickup` بقيم افتراضية) + `pickup_staff()` + `pickup_allowed(account)` + `pickup_step` (داخلية: الحالة والتوثيق والإشعار).
- ولي الأمر: `fam_pickup_list/req/arrive/cancel/confirm`. الموظف: `pickup_list(from,to)`, `pickup_act(id, approve|reject|call|release|done|cancel, note)`, `pickup_new`. الشاشة: `pickup_screen(token, class, section)`, `pickup_screen_release(token, id)`.
- `behaviors.edits` (jsonb، يكتبه `behaviors_guard` فقط) و`behaviors.edit_reason` (مؤقت). صلاحية تعديل غير المالك: `bh_edit_cfg(school)` ← `schools.settings.bhedit` {rec, hours, cnsl, dep, reason} (sql/107).
- `clar_requests` / `clar_replies` (طلبات التوضيح، sql/107): القراءة للطرفين والمالك؛ الإرسال `clar_ok()` (مالك أو منحة `clarify`)؛ `clar_can(req)`؛ مشغّلات `clar_guard`, `clar_after_req`, `clar_after_reply`.

### 108 الزيارات الصفية
- `form_tasks.visit` jsonb (بيانات الزيارة؛ null للنماذج العادية) + فهرس جزئي. `visit_ok()` = مالك أو supervision أو visits. `ft_ins` يسمح لمنحة `visits` بإدراج زيارات فقط (`visit is not null and mode='sign' and created_by = me()`).
- الإعدادات `schools.settings.visits` {title, types[], defType, roles[], tpls[], defTpls[], tlabels{}, pace, head, autoPeriod, notifyOwner, att, maxAtt, presets[]}. المرفقات في `form_tasks.data._att`.
- ملفات أداة الإشراف داخل المنصة: `sup_docs` (school_id, key = col/id, col cfg|tpl|rec, data, meta) — RLS `sd_rw` للمالك وsupervision.

### 109 تأمين الحصص الاحترافي ومتابعة الموظفين
- `sb_ok(section, k)` (k: view|cover|roster|approve|print): مالك أو `has_perm(section,'timetable_edit')` أو منحة `sb_<k>` (view = أي منحة sb_، cover يشمل sb_approve). سياسة `subs_write` على `substitutions` صارت `sb_ok(section_id,'cover')`.
- `substitutions` + `sig_at`, `notified_at`, `prio` (empty|last|manual). مشغّل `sub_reset` (BEFORE UPDATE): تغيير `sub_teacher` يصفّر التوقيع والإشعار. `trg_sub_notif`: لا إشعار إن وُجد `standby_days` غير معتمد لليوم.
- `standby_days` (school_id, section_id, day UNIQUE(section_id,day), status draft|pending|approved, empty jsonb, note, prepared_*, approved_*, signs jsonb, trail jsonb, skip jsonb, extra jsonb = الحصص الطارئة [{class_id|null, period, t, why, note}] sql/150) — RLS: القراءة `sb_ok view`، الكتابة `sb_ok cover`؛ `sbd_guard` يمنع كتابة signs/approved_*/trail أو الحالة approved إلا داخل الدوال (`set_config('dina.sb','1',true)`).
- `owner_vault` (school_id, key, data jsonb) للمالك فقط — مفاتيح `sbsig:<sigId>` = {img}.
- RPC: `sb_approve(p_section, p_day, p_note)`، `sb_reopen(p_section, p_day)`، `sb_sign(p_id)` (NO_SIG / NOT_ALLOWED)، `sb_day(p_section, p_day)` → {day, sigs{subId: img}}، `sb_save_roster(p_section, p_roster, p_gen)`، `staff_work(p_from, p_to)` (مالك فقط، ≤٤٠٠ يوم) → [{s, c, d, n, l[]}].
- `sections.standby`: max, per, perDay, roster, gen, excl[], rules{tid:{mode,perDay,perWeek,days,periods,why}}, prio first|after|off, coverDay, form{title, tsig e|paper, note, showRoster, sigs[{id,title,name,mode blank|auto,staff?}]}.

- **اللجان (112):** `lijan_public(token)` و`lijan_find(token, q)` للعموم (anon) عبر `exam_committees.settings.share` {on, token ≥16, lookup}؛ `lijan_row` داخلية. لا تعيد أسماء الطلاب إلا لصاحب الرقم/الهوية، مع `portal_blocked`.
- **قاعدتان:** دينا `dwibkkrzykqgsgyrrggp` والمنصة الأم `jpdxzhpszcvzajmcjprm` (نفس الهيكل؛ 114–116 في الأم فقط). `config.js` يختار بـ`?db=core|dina`.
- **المدارس (113):** `platform_admins`، `is_platform_admin()`، `school_provision(p)`، `platform_schools()`، `platform_school_plan(school, plan)`؛ `staff_guard` يستثني GUC `dwp.provision`. `schools.settings.brand` (الهوية) و`settings.setup` {done, doneAt} و`settings.plan` (الاشتراك).

- **القاعات الدائمة (124):** `staff.room_url` (رابط Meet/Zoom ثابت للمعلم) يُكتب بـ RPC `set_room(p_staff, p_url)` (المعلم لنفسه أو المالك لأي معلم، https فقط). `schools.settings.rooms` = {on, mode: class|teacher|general, def, cls{classId:url}}. `parent_live` يملأ الروابط الفارغة فقط منها (رابط الجدول يتقدّم).


## مراجعات التصحيح الآلي (sql/130)
- `paper_results.reviewed_at` ختم اعتماد المراجعة. `paper_review_log` (RLS: الإدراج لأعضاء المدرسة، القراءة للمالك فقط): `exam_id, skey, student_name, class_id, items jsonb, n_items, action, by_name, created_at`. تُقرأ من «🔒 سجل المراجعات» للمالك فقط.

## المتواجدون وآخر ظهور (133)
- `staff_presence` و`presence_viewers`: لا وصول مباشر؛ عبر `presence_beat` (كل موظف لنفسه)، `can_see_presence`, `presence_list` (المالك ومن مُنح)، `presence_viewers_get/set` (المالك). `login_events` وآخر دخول الطلاب/أولياء الأمور تتبع `can_see_presence()`.

## بوابة المدرسة (134)
- `pickup_calls` (+ kind, gate, client_id, recalls)، `pickup_guards` (رابط ورمز لكل حارس)، `student_delegates` (المفوّضون وصورهم): لا وصول مباشر.
- كل عمليات اللوحة عبر `gate_api(p_op,p_args,p_token,p_pin)`؛ الصلاحيات: view, call, leave, approve, release, handover, stats, delegates من `settings.pickup.roles[]`.
- `screen_day(token,class)` توقيت وحصص شاشة الفصل (قراءة فقط). `settings.pickup`: gate_on, gates[], roles[], late, sound, offline.
- (135) الحارس المحصور بفصول لا يستلم من `gate_api` إلا طلاب وأقسام وفصول نطاقه.
- (136) `gate_reports` (تأخر/ملاحظة من البوابة): لا وصول مباشر؛ عبر `gate_report(p_op,p_args,p_token,p_pin)`: cfg, add, list, done, del. المتابِع: صلاحية reports أو approve. `settings.pickup.rep`: on, cats[].
- (137) `student_delegates.until` تفويض مؤقت؛ `gate_api student` يعيد recent (آخر ٣ مستلمين)؛ `settings.pickup.people`: quick[], rels[], save (من يسلّم يحفظ), phone_req.

### 153 مركز المتابعة الذكية
- `staff_tasks` (no تسلسلي، kind task|assign|kpi، priority normal|high|urgent، due_at، week_id، link{class_id,subject_id,url,label}، files[]، opts{sign,evidence,approve,asMsg}، status open|closed|cancelled) · `staff_task_people` (status new|seen|progress|done|approved|returned، progress، ack_at/ack_sig، reply، files، done_at، late_reason، review_note) · `staff_task_log`.
- `track_mgr()` (المالك/`has_module('track')`/`schools.settings.track.mgr`)، `task_editor(task)`، RPC `task_act(p_id, seen|ack|progress|done|ask|extend, p_data)` للمُكلَّف فقط. `perf_key(jsonb)` لتوحيد نص المهمة الأدائية. `schools.settings.track` {w, earlyH, graceH, bonus, perfPer none|cs|teacher, perfN, actN, bands[3], mgr[], selfView, letterTitle, letterSig}.

### 158–159 المناوبة والمساءلة وفصل الأقسام
- `duty_log.marked_at` (وقت رصد التأخر) و`arrived_at` (وقت الحضور بعده)؛ `duty_check(..., p_status='arrived')` يحسب `late_min` من الموعد.
- `accountability`: الحالات `raised|draft|sent|answered|decided|dismissed`، `kind` acct|violation|proposal، `assignee`، `notes` jsonb، `raise_note`. RPC: `acct_raise`, `acct_forward`, `acct_note`؛ `acct_raiser(section)`، `acct_view(section)` (المالك والمتابعون كل الأقسام، والبقية بـ`sec_ok`). `settings.acct.raisers` قائمة رافعين إضافيين.
- الفصل بين الأقسام: `sec_gender(section)` (بنات=f، غيره=m)، `sec_all()` (المالك أو `schools.settings.xsec`)، `sec_ok(section)`، `sec_staff()` (الموظفون الظاهرون). مطبقة على `st_read` و`duty_read` و`ac_*`.
- `join_codes.extra.invite = staff_id`: رابط دعوة خاص يُربط بالموظف تحديداً ويتوقف بعد الاستخدام؛ `join_info` يعيد `invite_name/invite_email`؛ `join_existing(code)` يضيف قسم الرابط لحساب قائم.

- **sql/160** (عام، مطبَّق على القاعدتين): `sec_same(a,b)` (مجموعات `schools.settings.secgroups` ثم بنين/بنات)، `sec_extra(section)` (`settings.xscope[me]`)، وإعادة تعريف `sec_ok` و`sec_staff`.
- **sql/161** (عام، مطبَّق على القاعدتين): `pickup_gather_toggle(p_group, p_start)` — بدء/إنهاء تجمع لمجموعة لمن في `settings.pickup.gather.groups[].who` أو المالك.
