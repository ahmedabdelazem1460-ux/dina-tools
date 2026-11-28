-- 122: تشديد أمني — سحب صلاحية التنفيذ من الزائر (anon/public) عن دوال الموظفين والإدارة
-- النطاق: عام
-- كل هذه الدوال تتطلب تسجيل الدخول داخلياً أصلاً (auth.uid()/my_school()/is_owner()…) فلا يتغير سلوك أي مستخدم؛
-- تبقى لمن سجّل الدخول (authenticated). لا تمس دوال أولياء الأمور والطلاب (fam_* وquiz_* …) ولا دوال الصلاحيات المستخدمة داخل سياسات RLS.
-- ملاحظة: الإذن الافتراضي يُمنح لـ PUBLIC فلا يكفي السحب من anon وحده.
do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prokind = 'f' and p.proname = any(array[
      'platform_error_set','platform_errors_list','platform_owner_link','platform_report_set','platform_reports_list','platform_school_plan','platform_school_set','platform_schools','platform_usage','platform_users',
      'school_provision','support_report','notice_send','notify_send','notify_retract','notify_sent','notif_set_prefs',
      'form_admin','form_decide','form_endorse','form_return','form_save','form_share','form_sign','form_teacher_note',
      'people_merge','people_dups','people_refs','trash_list','trash_purge','trash_restore',
      'term_create_weeks','term_ensure_first','term_save','term_set_status','student_codes_manager','parent_codes_manager',
      'hr_admin','hr_auto_absent','hr_mark','save_duty','duty_check','duty_manager','save_live_entry','save_live_extra',
      'edit_slot','edit_week_cell','decide_entry_change','counsel_ack','request_perf_task','game_host'])
  loop
    execute format('revoke execute on function %s from public, anon', r.sig);
    execute format('grant execute on function %s to authenticated', r.sig);
  end loop;
end $$;
