-- النطاق: عام
-- 155: «متابعة الموظفين»: الحصة المكتملة تُحسب ولو بقيت مسودة لم يُضغط إرسالها (إدخال من الجدول/الاستيراد). لا يعدّل بيانات.
create or replace function public.staff_work(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_s uuid := public.my_school();
  t0 timestamptz := (p_from::timestamp at time zone 'Asia/Riyadh');
  t1 timestamptz := ((p_to + 1)::timestamp at time zone 'Asia/Riyadh');
begin
  if not public.is_owner() then raise exception 'no permission'; end if;
  if p_to < p_from or p_to - p_from > 400 then raise exception 'bad range'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('s', s, 'c', c, 'd', d, 'n', n, 'l', l) order by d, s, c) from (
    select s, c, (at at time zone 'Asia/Riyadh')::date d, count(*) n, (array_agg(l order by at desc))[1:6] l from (
      -- الخطة تُحسب ليوم الحصة نفسه في أسبوعها (لا لوقت الإدخال)، والمُدخلة قبل بداية أسبوعها تُعلَّم «مبكراً»
      select pe.teacher_id s, 'plan' c, ((w.start_date + pe.day)::timestamp + time '09:00') at time zone 'Asia/Riyadh' at,
          case when coalesce(pe.submitted_at, pe.updated_at) < (w.start_date::timestamp at time zone 'Asia/Riyadh') then '⏩ مبكراً · ' else '' end || coalesce(nullif(pe.topic, ''), 'حصة') l
        from public.plan_entries pe join public.weeks w on w.id = pe.week_id join public.sections se on se.id = w.section_id
        where se.school_id = v_s and (pe.submitted_at is not null or btrim(coalesce(pe.topic, '')) <> '' or btrim(coalesce(pe.homework, '')) <> '') and w.start_date + pe.day >= p_from and w.start_date + pe.day <= p_to
      union all select pe.exec_by, 'exec', pe.exec_at, coalesce(nullif(pe.topic, ''), 'تنفيذ حصة')
        from public.plan_entries pe join public.weeks w on w.id = pe.week_id join public.sections se on se.id = w.section_id
        where se.school_id = v_s and pe.exec_at >= t0 and pe.exec_at < t1
      union all select created_by, 'prep', updated_at, coalesce(nullif(lesson, ''), 'تحضير') from public.lesson_preps where school_id = v_s and updated_at >= t0 and updated_at < t1
      union all select * from (select distinct on (coalesce(created_by, by_staff, teacher_id), class_id, day, period) coalesce(created_by, by_staff, teacher_id) s, 'patt' c, created_at at,
          coalesce((select name from public.classes where id = class_id), '') || ' · الحصة ' || (period + 1) l
        from public.period_attendance where school_id = v_s and created_at >= t0 and created_at < t1) pa
      union all select * from (select distinct on (coalesce(created_by, by_staff), class_id, day) coalesce(created_by, by_staff) s, 'att' c, created_at at,
          coalesce((select name from public.classes where id = class_id), '') l
        from public.attendance where school_id = v_s and created_at >= t0 and created_at < t1) da
      union all select by_staff, 'beh', created_at, case when kind = 'positive' then 'إيجابي' else 'سلوك' end || coalesce(' · ' || nullif(left(note, 50), ''), '') from public.behaviors where school_id = v_s and created_at >= t0 and created_at < t1
      union all select teacher_id, 'quiz', created_at, coalesce(nullif(title, ''), 'اختبار') from public.quizzes where school_id = v_s and created_at >= t0 and created_at < t1
      union all select created_by, 'qbank', created_at, left(coalesce(body, ''), 60) from public.questions where school_id = v_s and created_at >= t0 and created_at < t1
      union all select created_by, 'res', created_at, coalesce(title, '') from public.resources where school_id = v_s and created_at >= t0 and created_at < t1
      union all select assignee, 'form', submitted_at, coalesce(title, '') from public.form_tasks where school_id = v_s and visit is null and submitted_at >= t0 and submitted_at < t1
      union all select created_by, 'visit', created_at, coalesce(visit->>'teacher_name', title, '') from public.form_tasks where school_id = v_s and visit is not null and created_at >= t0 and created_at < t1
      union all select sub_teacher, 'cover', created_at, coalesce((select name from public.classes where id = class_id), '') || ' · الحصة ' || (period + 1) from public.substitutions where school_id = v_s and created_at >= t0 and created_at < t1
      union all select sender_id, 'msg', created_at, coalesce(nullif(subject, ''), left(coalesce(body, ''), 50)) from public.messages where school_id = v_s and created_at >= t0 and created_at < t1
      union all select by_staff, 'counsel', created_at, coalesce(kind, '') from public.counsel_actions where school_id = v_s and created_at >= t0 and created_at < t1
      union all select owner, 'deck', updated_at, coalesce(title, '') from public.decks where school_id = v_s and updated_at >= t0 and updated_at < t1
      union all select host, 'poll', created_at, left(coalesce(question, ''), 60) from public.live_polls where school_id = v_s and created_at >= t0 and created_at < t1
      union all select host, 'game', created_at, coalesce(title, '') from public.games where school_id = v_s and created_at >= t0 and created_at < t1
      union all select owner, 'uform', updated_at, coalesce(name, '') from public.user_forms where school_id = v_s and updated_at >= t0 and updated_at < t1
      union all select staff_id, 'login', at, coalesce(device, '') from public.login_events where school_id = v_s and at >= t0 and at < t1
      union all select staff_id, 'hr', (day::timestamp + time '09:00') at time zone 'Asia/Riyadh', status from public.staff_att where school_id = v_s and day >= p_from and day <= p_to
      union all select staff_id, 'duty', (day::timestamp + time '09:00') at time zone 'Asia/Riyadh', coalesce(status, '') from public.duty_log where school_id = v_s and day >= p_from and day <= p_to
      union all select from_staff, 'clar', created_at, 'رد على طلب توضيح' from public.clar_replies where school_id = v_s and created_at >= t0 and created_at < t1
      union all select created_by, 'preport', created_at, coalesce(title, '') from public.parent_reports where school_id = v_s and created_at >= t0 and created_at < t1
      union all select a.staff_id, 'task', a.done_at, coalesce(nullif(t.title, ''), 'مهمة') from public.staff_task_people a join public.staff_tasks t on t.id = a.task_id where a.school_id = v_s and a.done_at >= t0 and a.done_at < t1
    ) e where s is not null group by s, c, (at at time zone 'Asia/Riyadh')::date) g), '[]'::jsonb);
end $$;
revoke all on function public.staff_work(date, date) from public, anon;
grant execute on function public.staff_work(date, date) to authenticated;
