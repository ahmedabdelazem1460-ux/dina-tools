-- النطاق: عام
-- 131: الرابط العام لأولياء الأمور (parent_plan) يعرض المهمة الأدائية للحصص المعتمدة — دالة فقط (إضافة مفتاح perf)، لا تعديل بيانات

create or replace function public.parent_plan(p_token text, p_class uuid, p_week uuid default null)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
declare sch uuid; c record; w record; wid uuid; tz date := (now() at time zone 'Asia/Riyadh')::date;
begin
  select school_id into sch from public.parent_links where token = p_token and active;
  if sch is null then raise exception 'الرابط غير صالح أو متوقف'; end if;
  select cl.id, cl.name, cl.section_id, s.days, s.school_id into c from public.classes cl join public.sections s on s.id = cl.section_id where cl.id = p_class;
  if not found or c.school_id <> sch then raise exception 'الفصل غير موجود'; end if;
  if p_week is not null then select w0.id into wid from public.weeks w0 where w0.id = p_week and w0.section_id = c.section_id and public.portal_week_ok(w0, sch); end if;
  if wid is null then wid := public.portal_default_week(c.section_id); end if;
  select * into w from public.weeks where id = wid;
  return jsonb_build_object(
    'class', jsonb_build_object('id', c.id, 'name', c.name, 'days', c.days),
    'today', tz,
    'weeks', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'word', x.word, 'start', x.start_date) order by x.start_date)
       from (select distinct on (w1.start_date) w1.id, w1.word, w1.start_date from public.weeks w1 where w1.section_id = c.section_id and public.portal_week_ok(w1, sch) order by w1.start_date, w1.archived) x), '[]'),
    'week', case when wid is null then null else jsonb_build_object('id', w.id, 'word', w.word, 'start', w.start_date, 'holidays', w.holidays) end,
    'entries', coalesce((select jsonb_agg(jsonb_build_object('day', e.day, 'period', e.period, 'subject', sb.name, 'topic', e.topic, 'homework', e.homework, 'note', e.note, 'perf', case when btrim(coalesce(e.perf_task->>'text','')) <> '' then jsonb_build_object('type', e.perf_task->>'type', 'text', e.perf_task->>'text', 'due', e.perf_task->>'due') end) order by e.day, e.period)
       from public.plan_entries e join public.subjects sb on sb.id = e.subject_id
       where e.week_id = wid and e.class_id = c.id and e.status = 'approved'), '[]'),
    'notes', coalesce((select jsonb_agg(jsonb_build_object('day', n.day, 'placement', n.placement, 'title', n.title, 'body', n.body) order by n.day nulls last, n.created_at)
       from public.notes n where n.week_id = wid and (n.class_id = c.id or n.class_id is null)), '[]'));
end $function$;
