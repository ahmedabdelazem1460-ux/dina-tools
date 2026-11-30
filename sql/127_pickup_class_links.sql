-- 127: النداء الذكي بالفصل — رابط خاص بكل فصل، إسناد مسؤولين لكل فصل، تنبيه المعلم أثناء الدرس، توثيق «شوهد» والتصعيد عند التأخر
-- النطاق: عام  (إضافي: دوال جديدة وتحديث دوال النداء بما يحفظ سلوكها الحالي؛ لا يعدّل أي بيانات)
-- الإعدادات في schools.settings.pickup: ctokens {class_id: token} و cls {on, teacher, esc1, esc2, esc_to[], assign{class_id:[staff]}, repeat, alert}
-- لا يعمل شيء منها إلا إذا فعّله المالك (cls.on = true).

create or replace function public.pickup_tok(p_token text) returns table(sch uuid, cls uuid) language sql stable security definer set search_path = public as $$
  select * from (
    select s.id as sch, null::uuid as cls from public.schools s
      where length(coalesce(s.settings->'pickup'->>'token', '')) >= 16 and s.settings->'pickup'->>'token' = p_token
    union all
    select s.id, e.key::uuid from public.schools s, jsonb_each_text(coalesce(s.settings->'pickup'->'ctokens', '{}'::jsonb)) e
      where length(coalesce(p_token, '')) >= 16 and e.value = p_token and coalesce((s.settings->'pickup'->'cls'->>'on')::boolean, false)
  ) x limit 1
$$;
revoke all on function public.pickup_tok(text) from public, anon, authenticated;

create or replace function public.pickup_screen(p_token text, p_class uuid default null, p_section uuid default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare sch uuid; lk uuid; c jsonb;
begin
  select t.sch, t.cls into sch, lk from public.pickup_tok(p_token) t;
  if sch is null then return jsonb_build_object('error', 'BAD_TOKEN'); end if;
  c := public.pickup_cfg(sch);
  if c->>'mode' = 'off' then return jsonb_build_object('error', 'OFF'); end if;
  if lk is not null then p_class := lk; p_section := null; end if;
  return jsonb_build_object('school', (select name from public.schools where id = sch), 'voice', c->'voice', 'now', now(), 'locked', lk is not null, 'cls', coalesce(c->'cls', '{}'::jsonb),
    'classes', coalesce((select jsonb_agg(jsonb_build_object('id', cl.id, 'name', cl.name, 'section', cl.section_id) order by cl.sort, cl.name) from public.classes cl join public.sections se on se.id = cl.section_id where se.school_id = sch and coalesce(cl.active, true) and (lk is null or cl.id = lk)), '[]'),
    'calls', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', s.full_name, 'class', cl.name, 'class_id', cl.id, 'status', p.status, 'person', p.person, 'at', coalesce(p.called_at, p.created_at), 'released_at', p.released_at, 'trail', p.trail) order by coalesce(p.called_at, p.created_at))
      from public.pickup_calls p join public.students s on s.id = p.student_id left join public.classes cl on cl.id = s.class_id
      where p.school_id = sch and p.day = (now() at time zone 'Asia/Riyadh')::date and (p.status in ('called','released') or (p.status in ('handed','done') and p.done_at > now() - interval '3 minutes'))
        and (p_class is null or s.class_id = p_class) and (p_section is null or cl.section_id = p_section)), '[]'));
end $$;

create or replace function public.pickup_screen_release(p_token text, p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare sch uuid; lk uuid; r public.pickup_calls;
begin
  select t.sch, t.cls into sch, lk from public.pickup_tok(p_token) t;
  if sch is null then return jsonb_build_object('error', 'BAD_TOKEN'); end if;
  select p.* into r from public.pickup_calls p join public.students s on s.id = p.student_id where p.id = p_id and p.school_id = sch and p.status = 'called' and (lk is null or s.class_id = lk);
  if r.id is null then return jsonb_build_object('error', 'STATE'); end if;
  r := public.pickup_step(r.id, 'released', null, 'شاشة الفصل', null);
  return jsonb_build_object('ok', true);
end $$;

-- توثيق «ظهر النداء على شاشة الفصل» (مرة واحدة لكل طلب)
create or replace function public.pickup_screen_ack(p_token text, p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare sch uuid; lk uuid; r public.pickup_calls;
begin
  select t.sch, t.cls into sch, lk from public.pickup_tok(p_token) t;
  if sch is null then return jsonb_build_object('error', 'BAD_TOKEN'); end if;
  select p.* into r from public.pickup_calls p join public.students s on s.id = p.student_id where p.id = p_id and p.school_id = sch and p.status = 'called' and (lk is null or s.class_id = lk);
  if r.id is null then return jsonb_build_object('error', 'STATE'); end if;
  if not exists (select 1 from jsonb_array_elements(r.trail) t where t->>'st' = 'seen') then
    update public.pickup_calls set trail = trail || jsonb_build_array(jsonb_build_object('st', 'seen', 'at', now(), 'by', null, 'name', 'شاشة الفصل', 'note', null)) where id = r.id;
  end if;
  return jsonb_build_object('ok', true);
end $$;
grant execute on function public.pickup_screen(text, uuid, uuid) to anon, authenticated;
grant execute on function public.pickup_screen_release(text, uuid) to anon, authenticated;
grant execute on function public.pickup_screen_ack(text, uuid) to anon, authenticated;

-- المسؤولون المُسنَدون للفصل يُبلَّغون بالنداء والخروج (مع الأدوار الحالية)
create or replace function public.pickup_step(p_id uuid, p_status text, p_by uuid, p_byname text, p_note text default null)
returns public.pickup_calls language plpgsql security definer set search_path = public as $$
declare r public.pickup_calls; c jsonb; nm text; cl text; cid uuid; s record; ids text[]; t text;
begin
  update public.pickup_calls set status = p_status,
    called_at = case when p_status = 'called' then coalesce(called_at, now()) else called_at end,
    released_at = case when p_status = 'released' then now() else released_at end,
    done_at = case when p_status in ('handed','done') then coalesce(done_at, now()) else done_at end,
    trail = trail || jsonb_build_array(jsonb_build_object('st', p_status, 'at', now(), 'by', p_by, 'name', p_byname, 'note', nullif(btrim(coalesce(p_note, '')), '')))
    where id = p_id returning * into r;
  c := public.pickup_cfg(r.school_id);
  select st.full_name, cl2.name, st.class_id into nm, cl, cid from public.students st left join public.classes cl2 on cl2.id = st.class_id where st.id = r.student_id;
  ids := case p_status
    when 'requested' then array(select jsonb_array_elements_text(c->'staff'->'approve'))
    when 'called' then array(select jsonb_array_elements_text(c->'staff'->'gate')) || array(select jsonb_array_elements_text(c->'staff'->'approve'))
    when 'released' then array(select jsonb_array_elements_text(c->'staff'->'gate'))
    else '{}'::text[] end;
  if p_status in ('called', 'released') and coalesce((c->'cls'->>'on')::boolean, false) and cid is not null and jsonb_typeof(c->'cls'->'assign'->(cid::text)) = 'array' then
    ids := ids || array(select jsonb_array_elements_text(c->'cls'->'assign'->(cid::text)));
  end if;
  if p_status = 'requested' and cardinality(ids) = 0 then ids := array(select id::text from public.staff where school_id = r.school_id and is_owner and active); end if;
  t := case p_status when 'requested' then 'طلب استئذان: ' when 'called' then '📣 نداء: ولي الأمر وصل — ' when 'released' then 'خرج من الفصل: ' else null end;
  if t is not null then
    for s in select distinct x::uuid id from unnest(ids) x loop
      perform public.notif_push(r.school_id, s.id, 'pickup', t || coalesce(nm, ''), coalesce(cl, '') || coalesce(' · ' || r.reason, '') || coalesce(' · المستلم: ' || r.person, ''), '#/pcall', p_by);
    end loop;
  end if;
  return r;
end $$;

-- نداءات اليوم النشطة التي تخص المعلم الحالي (معلم الفصل اليوم بالجدول المعتمد، أو مُسنَد إليه، أو من مسؤولي النداء)
create or replace function public.pickup_my_calls() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare sch uuid := public.my_school(); me uuid := public.me(); c jsonb; dw int := extract(dow from (now() at time zone 'Asia/Riyadh'))::int; isst boolean;
begin
  if sch is null or me is null then return '[]'::jsonb; end if;
  c := public.pickup_cfg(sch);
  if c->>'mode' = 'off' or coalesce((c->'cls'->>'on')::boolean, false) is not true or coalesce(c->'cls'->>'teacher', 'true') = 'false' then return '[]'::jsonb; end if;
  isst := public.pickup_staff();
  return coalesce((select jsonb_agg(x order by x->>'at') from (
    select jsonb_build_object('id', p.id, 'student', s.full_name, 'class', cl.name, 'class_id', cl.id, 'status', p.status, 'person', p.person, 'at', coalesce(p.called_at, p.created_at), 'trail', p.trail,
      'mine', case when jsonb_exists(coalesce(c->'cls'->'assign'->(cl.id::text), '[]'::jsonb), me::text) then 'assign' when isst then 'staff' else 'teach' end) x
    from public.pickup_calls p join public.students s on s.id = p.student_id left join public.classes cl on cl.id = s.class_id
    where p.school_id = sch and p.day = (now() at time zone 'Asia/Riyadh')::date and p.status in ('called', 'released')
      and (isst or jsonb_exists(coalesce(c->'cls'->'assign'->(cl.id::text), '[]'::jsonb), me::text)
        or exists (select 1 from public.timetable_slots ts join public.timetable_versions v on v.id = ts.version_id where v.status = 'approved' and ts.teacher_id = me and ts.class_id = s.class_id and ts.day = dw))
  ) q), '[]'::jsonb);
end $$;
grant execute on function public.pickup_my_calls() to authenticated;

-- إرسال الطالب من المعلم (أو المُسنَد/المسؤول) مباشرة من تنبيه المنصة
create or replace function public.pickup_cls_release(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare sch uuid := public.my_school(); me uuid := public.me(); c jsonb; r public.pickup_calls; cid uuid; dw int := extract(dow from (now() at time zone 'Asia/Riyadh'))::int; ok boolean;
begin
  if sch is null or me is null then raise exception 'no permission'; end if;
  c := public.pickup_cfg(sch);
  select p.* into r from public.pickup_calls p where p.id = p_id and p.school_id = sch and p.status = 'called';
  if r.id is null then return jsonb_build_object('error', 'STATE'); end if;
  select class_id into cid from public.students where id = r.student_id;
  ok := coalesce((c->'cls'->>'on')::boolean, false) and (public.pickup_staff() or jsonb_exists(coalesce(c->'cls'->'assign'->(cid::text), '[]'::jsonb), me::text)
     or exists (select 1 from public.timetable_slots ts join public.timetable_versions v on v.id = ts.version_id where v.status = 'approved' and ts.teacher_id = me and ts.class_id = cid and ts.day = dw));
  if not ok then raise exception 'no permission'; end if;
  perform public.pickup_step(r.id, 'released', me, coalesce((select full_name from public.staff where id = me), 'معلم'), 'من تنبيه المنصة');
  return jsonb_build_object('ok', true);
end $$;
grant execute on function public.pickup_cls_release(uuid) to authenticated;

-- التصعيد: تأخر خروج الطالب بعد النداء، أو تأخر التسليم بعد الخروج (يُوثَّق في المسار كمرحلة late)
create or replace function public.pickup_sweep() returns integer language plpgsql security definer set search_path = public as $$
declare r record; c jsonb; e1 int; e2 int; ids text[]; s record; nm text; cl text; cid uuid; n integer := 0; k text; mins int;
begin
  for r in select p.* from public.pickup_calls p where p.day = (now() at time zone 'Asia/Riyadh')::date and p.status in ('called', 'released') loop
    c := public.pickup_cfg(r.school_id);
    continue when coalesce((c->'cls'->>'on')::boolean, false) is not true or c->>'mode' = 'off';
    e1 := coalesce(nullif(c->'cls'->>'esc1', '')::int, 3); e2 := coalesce(nullif(c->'cls'->>'esc2', '')::int, 6);
    k := null;
    if r.status = 'called' and r.called_at is not null and r.called_at < now() - make_interval(mins => e1) then k := 'called'; mins := e1;
    elsif r.status = 'released' and r.released_at is not null and r.released_at < now() - make_interval(mins => e2) then k := 'released'; mins := e2; end if;
    continue when k is null or exists (select 1 from jsonb_array_elements(r.trail) t where t->>'st' = 'late' and t->>'k' = k);
    select st.full_name, cl2.name, st.class_id into nm, cl, cid from public.students st left join public.classes cl2 on cl2.id = st.class_id where st.id = r.student_id;
    ids := case when jsonb_typeof(c->'cls'->'esc_to') = 'array' and jsonb_array_length(c->'cls'->'esc_to') > 0 then array(select jsonb_array_elements_text(c->'cls'->'esc_to'))
      else array(select jsonb_array_elements_text(c->'staff'->'gate')) || array(select jsonb_array_elements_text(c->'staff'->'approve')) end;
    if k = 'called' and cid is not null and jsonb_typeof(c->'cls'->'assign'->(cid::text)) = 'array' then ids := ids || array(select jsonb_array_elements_text(c->'cls'->'assign'->(cid::text))); end if;
    ids := ids || array(select id::text from public.staff where school_id = r.school_id and is_owner and active);
    begin
      for s in select distinct x::uuid id from unnest(ids) x loop
        perform public.notif_push(r.school_id, s.id, 'pickup', case k when 'called' then '⏱ تأخر إرسال الطالب: ' else '⏱ تأخر تسليم الطالب: ' end || coalesce(nm, ''),
          coalesce(cl, '') || ' · ' || case k when 'called' then 'نُودي منذ أكثر من ' || mins || ' د ولم يخرج من الفصل' else 'خرج منذ أكثر من ' || mins || ' د ولم يُسلَّم' end, '#/pcall', null);
      end loop;
    exception when others then raise warning 'pickup_sweep: %', sqlerrm; end;
    update public.pickup_calls set trail = trail || jsonb_build_array(jsonb_build_object('st', 'late', 'k', k, 'at', now(), 'by', null, 'name', 'النظام', 'note', case k when 'called' then 'تأخر الخروج من الفصل' else 'تأخر التسليم' end)) where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.pickup_sweep() from public, anon, authenticated;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    begin perform cron.unschedule('pickup_sweep'); exception when others then null; end;
    perform cron.schedule('pickup_sweep', '* * * * *', 'select public.pickup_sweep()');
  end if;
exception when others then raise warning 'cron: %', sqlerrm; end $$;
