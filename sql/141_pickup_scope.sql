-- النطاق: عام
-- النداء: لكل موظف نطاق ظهور (فصول) وإشعارات يختارها المالك — settings.pickup.scope = {staff: {classes[], nclasses[]|null, events[], popup}}
-- من لا إعداد له يبقى سلوكه كما هو. لا يعدّل أي بيانات.

create or replace function public.pickup_scope_see(c jsonb, p_staff uuid, p_class uuid)
 returns boolean language sql immutable as $f$
  select case when jsonb_typeof(c->'scope'->(p_staff::text)->'classes') = 'array' and jsonb_array_length(c->'scope'->(p_staff::text)->'classes') > 0
    then coalesce((c->'scope'->(p_staff::text)->'classes') ? (p_class::text), false) else true end
$f$;

create or replace function public.pickup_wants(c jsonb, p_staff uuid, p_event text, p_class uuid)
 returns boolean language sql immutable as $f$
  select case when e is null then true else
      (case when jsonb_typeof(e->'events') = 'array' then (e->'events') ? p_event else true end)
      and (p_class is null or jsonb_typeof(k) is distinct from 'array' or jsonb_array_length(k) = 0 or k ? (p_class::text))
    end
  from (select c->'scope'->(p_staff::text) as e,
               case when jsonb_typeof(c->'scope'->(p_staff::text)->'nclasses') = 'array' then c->'scope'->(p_staff::text)->'nclasses'
                    else c->'scope'->(p_staff::text)->'classes' end as k) q
$f$;

-- من اختير له هذا الحدث صراحةً (يصله ولو لم يكن من مستلميه الأصليين)
create or replace function public.pickup_opted(c jsonb, p_event text)
 returns text[] language sql immutable as $f$
  select coalesce(array_agg(key), '{}'::text[])
  from jsonb_each(case when jsonb_typeof(c->'scope') = 'object' then c->'scope' else '{}'::jsonb end)
  where jsonb_typeof(value->'events') = 'array' and (value->'events') ? p_event
$f$;

create or replace function public.pickup_notify(p_id uuid, p_status text, p_by uuid)
 returns void language plpgsql security definer set search_path to 'public' as $f$
declare r public.pickup_calls; c jsonb; nm text; cl text; cid uuid; s record; ids text[]; t text; ev text;
begin
  select * into r from public.pickup_calls where id = p_id; if r.id is null then return; end if;
  c := public.pickup_cfg(r.school_id);
  select st.full_name, cl2.name, st.class_id into nm, cl, cid from public.students st left join public.classes cl2 on cl2.id = st.class_id where st.id = r.student_id;
  ids := case p_status
    when 'requested' then array(select jsonb_array_elements_text(c->'staff'->'approve')) || public.pickup_role_staff(c, 'approve', cid)
    when 'called' then array(select jsonb_array_elements_text(c->'staff'->'gate')) || array(select jsonb_array_elements_text(c->'staff'->'approve')) || public.pickup_role_staff(c, 'release', cid)
    when 'released' then array(select jsonb_array_elements_text(c->'staff'->'gate')) || public.pickup_role_staff(c, 'handover', cid)
    else '{}'::text[] end;
  if p_status in ('called', 'released') and coalesce((c->'cls'->>'on')::boolean, false) and cid is not null and jsonb_typeof(c->'cls'->'assign'->(cid::text)) = 'array' then
    ids := ids || array(select jsonb_array_elements_text(c->'cls'->'assign'->(cid::text)));
  end if;
  if p_status = 'requested' and cardinality(ids) = 0 then ids := array(select id::text from public.staff where school_id = r.school_id and is_owner and active); end if;
  ev := case p_status when 'handed' then 'done' when 'rejected' then 'cancelled' else p_status end;
  t := case p_status when 'requested' then 'طلب استئذان: ' when 'called' then '📣 نداء: ولي الأمر وصل — ' when 'released' then 'خرج من الفصل: '
         when 'handed' then '🤝 سُلّم: ' when 'done' then '🤝 تم التسليم: ' when 'cancelled' then '↺ أُلغي: ' when 'rejected' then '✖ رُفض: ' else null end;
  if t is null then return; end if;
  ids := ids || public.pickup_opted(c, ev);
  for s in select distinct x::uuid id from unnest(ids) x loop
    continue when not public.pickup_wants(c, s.id, ev, cid);
    begin
      perform public.notif_push(r.school_id, s.id, 'pickup', t || coalesce(nm, ''), coalesce(cl, '') || coalesce(' · ' || r.reason, '') || coalesce(' · المستلم: ' || r.person, '') || coalesce(' · ' || r.gate, ''), '#/pcall', p_by);
    exception when others then raise warning 'pickup_notify: %', sqlerrm; end;
  end loop;
end $f$;

do $do$
declare d text; n text;
begin
  -- نطاق الظهور: يقصر كل الصلاحيات على فصول الشخص
  d := pg_get_functiondef('public.gate_actor(text,text)'::regprocedure);
  if position('scope_see' in d) = 0 then
    n := replace(d, $a$  if perms = '{}'::jsonb then return jsonb_build_object('error', 'NOPERM'); end if;$a$,
$b$  -- scope_see: نطاق ظهور خاص بالشخص
  if not public.is_owner() and jsonb_typeof(c->'scope'->(me::text)->'classes') = 'array' and jsonb_array_length(c->'scope'->(me::text)->'classes') > 0 then
    for p in select jsonb_object_keys(perms) loop
      perms := jsonb_set(perms, array[p], case when jsonb_typeof(perms->p) = 'array'
        then coalesce((select jsonb_agg(distinct x) from jsonb_array_elements_text(perms->p) x where (c->'scope'->(me::text)->'classes') ? x), '[]'::jsonb)
        else c->'scope'->(me::text)->'classes' end);
    end loop;
  end if;
  if perms = '{}'::jsonb then return jsonb_build_object('error', 'NOPERM'); end if;$b$);
    if n = d then raise exception 'gate_actor: لم يُعثر على المقطع'; end if;
    execute n;
  end if;

  d := pg_get_functiondef('public.pickup_sweep()'::regprocedure);
  if position('pickup_wants' in d) = 0 then
    n := replace(d, $a$for s in select distinct x::uuid id from unnest(ids) x loop$a$,
      $b$for s in select distinct x::uuid id from unnest(ids || public.pickup_opted(c, 'late')) x where public.pickup_wants(c, x::uuid, 'late', cid) loop$b$);
    if n = d then raise exception 'pickup_sweep: لم يُعثر على المقطع'; end if;
    execute n;
  end if;

  d := pg_get_functiondef('public.gate_report(text,jsonb,text,text)'::regprocedure);
  if position('pickup_wants' in d) = 0 then
    n := replace(d, $a$for s in select distinct z::uuid id from unnest(ids) z loop$a$,
      $b$for s in select distinct z::uuid id from unnest(ids || public.pickup_opted(c, 'report')) z where public.pickup_wants(c, z::uuid, 'report', cid) loop$b$);
    if n = d then raise exception 'gate_report: لم يُعثر على المقطع'; end if;
    execute n;
  end if;

  d := pg_get_functiondef('public.pickup_my_calls()'::regprocedure);
  if position('pickup_wants' in d) = 0 then
    n := replace(d, $a$and p.status in ('called', 'released')
      and (isst or $a$, $b$and p.status in ('called', 'released')
      and public.pickup_wants(c, me, 'called', s.class_id) and coalesce((c->'scope'->(me::text)->>'popup')::boolean, true)
      and (isst or me::text = any(public.pickup_opted(c, 'called')) or $b$);
    if n = d then raise exception 'pickup_my_calls: لم يُعثر على المقطع'; end if;
    execute n;
  end if;

  d := pg_get_functiondef('public.pickup_list(date,date)'::regprocedure);
  if position('pickup_scope_see' in d) = 0 then
    n := replace(d, $a$where p.school_id = public.my_school() and p.day between$a$,
      $b$where p.school_id = public.my_school() and (public.is_owner() or public.pickup_scope_see(public.pickup_cfg(p.school_id), public.me(), s.class_id)) and p.day between$b$);
    if n = d then raise exception 'pickup_list: لم يُعثر على المقطع'; end if;
    execute n;
  end if;
end $do$;
