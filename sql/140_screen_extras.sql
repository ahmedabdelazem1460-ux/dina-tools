-- النطاق: عام
-- 140: شاشة الفصل — إعلان و«مفاجأة اليوم» (settings.pickup.ann / show)، واسم المعلم عند «أُرسل الطالب». إضافة فقط بلا تعديل بيانات.
do $mig$
declare d text := pg_get_functiondef('public.pickup_screen(text,uuid,uuid)'::regprocedure);
  o text := $o$'late', coalesce(nullif(c->>'late', '')::int, 5),$o$;
  n text := $n$'ann', case when coalesce(c->'ann'->>'text', '') <> '' and nullif(c->'ann'->>'until', '')::timestamptz > now()
        and (p_class is null or jsonb_array_length(coalesce(c->'ann'->'classes', '[]'::jsonb)) = 0 or jsonb_exists(c->'ann'->'classes', p_class::text)) then (c->'ann') - 'classes' end,
    'show', case when coalesce(c->'show'->>'id', '') <> '' and nullif(c->'show'->>'until', '')::timestamptz > now()
        and (p_class is null or jsonb_array_length(coalesce(c->'show'->'classes', '[]'::jsonb)) = 0 or jsonb_exists(c->'show'->'classes', p_class::text)) then (c->'show') - 'classes' - 'hist' end,
    'late', coalesce(nullif(c->>'late', '')::int, 5),$n$;
begin
  if position('''ann''' in d) > 0 then return; end if;
  if position(o in d) = 0 then raise exception 'pickup_screen: نص غير متوقع'; end if;
  execute replace(d, o, n);
end $mig$;

-- يوثّق اسم معلم الحصة (أو الاحتياطي) فقط إن كان من معلمي هذا الفصل
create or replace function public.pickup_screen_release_by(p_token text, p_id uuid, p_name text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare res jsonb; cid uuid; nm text := btrim(coalesce(p_name, ''));
begin
  res := public.pickup_screen_release(p_token, p_id);
  if not (res ? 'ok') or nm = '' then return res; end if;
  select s.class_id into cid from public.pickup_calls p join public.students s on s.id = p.student_id where p.id = p_id;
  if exists (select 1 from public.timetable_slots ts join public.staff st on st.id = ts.teacher_id where ts.class_id = cid and st.full_name = nm)
     or exists (select 1 from public.substitutions su join public.staff st on st.id = su.sub_teacher where su.class_id = cid and su.day = (now() at time zone 'Asia/Riyadh')::date and st.full_name = nm) then
    update public.pickup_calls set trail = jsonb_set(trail, array[(jsonb_array_length(trail) - 1)::text, 'name'], to_jsonb(nm || ' (شاشة الفصل)')) where id = p_id;
  end if;
  return res;
end $$;
revoke all on function public.pickup_screen_release_by(text, uuid, text) from public;
grant execute on function public.pickup_screen_release_by(text, uuid, text) to anon, authenticated;
