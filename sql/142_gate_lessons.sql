-- النطاق: عام
-- اسم معلم الحصة المستأذن منها: بيانات توقيت القسم وحصص الفصول ليوم محدد (الحساب في الواجهة بـ DinaBell.dayPlan). إضافة فقط.
create or replace function public.gate_lessons(a jsonb, p_school uuid, p_day date) returns jsonb
language sql stable security definer set search_path = public as $f$
  with cl as (
    select c.id, c.section_id from public.classes c join public.sections se on se.id = c.section_id
    where se.school_id = p_school and coalesce(c.active, true) and public.gate_can(a, 'view', c.id)),
  sec as (select se.* from public.sections se where se.id in (select section_id from cl))
  select jsonb_build_object('day', p_day,
    'sections', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'bell', s.bell, 'periods', s.periods, 'days', s.days,
        'disp', coalesce((select jsonb_agg(jsonb_build_object('id', ds.id, 'label', ds.label, 'tag', ds.tag, 'date_from', ds.date_from, 'date_to', ds.date_to, 'published', ds.published, 'published_at', ds.published_at,
              'meta', jsonb_build_object('times', ds.meta->'times', 'breaks', ds.meta->'breaks', 'days', ds.meta->'days', 'perDay', ds.meta->'perDay', 'periods', ds.meta->'periods')) order by ds.published_at desc nulls last)
            from public.display_schedules ds where ds.section_id = s.id and ((ds.published and p_day between ds.date_from and ds.date_to) or ds.id::text = coalesce(s.bell->'pin'->>'id', ''))), '[]'::jsonb))) from sec s), '[]'::jsonb),
    'classes', coalesce((select jsonb_object_agg(c.id, jsonb_build_object('section', c.section_id, 'slots', coalesce((
        select jsonb_object_agg(p.n, jsonb_build_object('s', su.name, 't', coalesce(sbt.full_name, st.full_name), 'cover', sbt.id is not null))
        from generate_series(0, 11) p(n)
        left join lateral public.period_owner(c.id, p_day, p.n) o on true
        left join lateral (select x.sub_teacher from public.substitutions x where x.class_id = c.id and x.day = p_day and x.period = p.n and x.sub_teacher is not null limit 1) sb on true
        left join public.subjects su on su.id = o.subject_id
        left join public.staff st on st.id = o.teacher_id
        left join public.staff sbt on sbt.id = sb.sub_teacher
        where o.teacher_id is not null or o.subject_id is not null or sb.sub_teacher is not null), '{}'::jsonb))) from cl c), '{}'::jsonb))
$f$;
revoke all on function public.gate_lessons(jsonb, uuid, date) from public, anon, authenticated;

do $do$
declare d text := pg_get_functiondef('public.gate_api(text,jsonb,text,text)'::regprocedure); o text := $o$if p_op = 'boot' then$o$;
begin
  if position('gate_lessons' in d) > 0 then return; end if;
  if position(o in d) = 0 then raise exception 'gate_api: نص غير متوقع'; end if;
  execute replace(d, o, $n$if p_op = 'lessons' then
    if not public.gate_can(a, 'view') then return jsonb_build_object('error', 'NOPERM'); end if;
    return public.gate_lessons(a, sch, coalesce(nullif(p_args->>'day', '')::date, d0));
  end if;

  $n$ || o);
end $do$;
