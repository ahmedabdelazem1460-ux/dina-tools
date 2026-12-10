-- النطاق: عام
-- تقوية الحماية (2026-12-10): تضييق صلاحية تنفيذ الدوال ذات الصلاحيات الموسّعة (security definer)
-- • دوال المشغّلات (triggers): لا يستدعيها أحد مباشرة؛ تعمل عند الحدث فقط.
-- • دوال الموظفين: تُسحب من الزائر غير المسجّل (anon) وتبقى للحسابات المسجّلة.
-- • notify_owners: داخلية فقط (كان يمكن لأي زائر إرسال تنبيهات للمالك).
-- • قائمة ملفات «plan-assets» للمسجّلين فقط (الروابط العامة للصور تبقى تعمل).
-- لا يغيّر أي بيانات. الدوال المستخدمة داخل سياسات RLS أو في الصفحات العامة (روابط أولياء الأمور، الطالب، الشاشات، البوابة، الألعاب، المزامنة مع Sheets) لم تُمس.
do $$
declare f record;
  staff_only text[] := array['acct_answer','acct_lead','acct_raiser','acct_send','bh_edit_cfg','bulk_review','calendar_apply',
    'class_teachers','deputy_ids','hr_cfg','hr_token','log_live_click_staff','people_delete','period_owner','pickup_cls_release',
    'pickup_my_calls','preview_schedule','save_period_attendance','sb_approve_roster','sb_approvers','schedule_timetable_v2',
    'slot_conflict_apply','slot_conflict_reset','slot_conflicts','student_code_toggle','student_codes_gen','student_codes_list',
    'sup_acknowledge','timetable_promote','week_quizzes'];
begin
  for f in select p.oid::regprocedure sig, p.proname, (p.prorettype = 'trigger'::regtype) trg
           from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.prosecdef loop
    if f.trg then
      execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
      execute format('grant execute on function %s to service_role', f.sig);
    elsif f.proname = 'notify_owners' then
      execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
      execute format('grant execute on function %s to service_role', f.sig);
    elsif f.proname = any(staff_only) then
      execute format('revoke execute on function %s from public, anon', f.sig);
      execute format('grant execute on function %s to authenticated, service_role', f.sig);
    end if;
  end loop;
end $$;

do $$ begin
  if exists (select 1 from pg_policy where polname = 'plan assets read' and polrelid = 'storage.objects'::regclass) then
    alter policy "plan assets read" on storage.objects to authenticated;
  end if;
end $$;
