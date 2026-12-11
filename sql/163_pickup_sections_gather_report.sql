-- النطاق: عام
-- 163: النداء الآلي — (أ) ظهور النداء بحسب الأقسام: نداء قسم لا يصل إلا لمنسوبي القسم أو ما يُجمَّع معه
--      (settings.secgroups، والافتراضي: البنين معاً «الأهلي + العالمي» والبنات وحدهن). الإعداد settings.pickup.secvis = {mode:'sec'|'all', ex:[staff…]}.
--      (ب) التجمع: لكل مجموعة مكان (place) ومسؤولون (staff) بصلاحيات (sperms) تعمل أثناء التجمع فقط، ويصلهم إشعار نداءات فصولها.
--      (ج) تقرير نهاية اليوم gate_day_report: الحضور والغياب والاستئذان ومن خرج ومع من ومن أي بوابة ومن لم يُرصد.
--      (د) شاشة الفصل: تمييز الفصول (settings.clsmeta) وأماكن التجمع.
--      دوال جديدة وإعادة تعريف دوال فقط — بلا أي تعديل للبيانات.

-- هل القسمان في مجموعة واحدة؟ (نفس sec_same لكن بإعدادات مدرسة محددة لا بالمستخدم الحالي)
create or replace function public.pickup_sec_same(gs jsonb, a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when a is null or b is null then false
    when a = b then true
    when exists (select 1 from jsonb_array_elements(case when jsonb_typeof(gs) = 'array' then gs else '[]'::jsonb end) x
                 where coalesce(x -> 'sections', '[]'::jsonb) ? a::text or coalesce(x -> 'sections', '[]'::jsonb) ? b::text)
      then exists (select 1 from jsonb_array_elements(case when jsonb_typeof(gs) = 'array' then gs else '[]'::jsonb end) x
                   where coalesce(x -> 'sections', '[]'::jsonb) ? a::text and coalesce(x -> 'sections', '[]'::jsonb) ? b::text)
    else public.sec_gender(a) = public.sec_gender(b) end
$$;
revoke all on function public.pickup_sec_same(jsonb, uuid, uuid) from public, anon, authenticated;

-- هل يرى الموظف نداءات طلاب هذا الفصل؟
create or replace function public.pickup_secsee(p_school uuid, p_staff uuid, p_class uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare st jsonb; cs uuid; own boolean; gen text;
begin
  if p_staff is null or p_class is null then return true; end if;
  select coalesce(settings, '{}'::jsonb) into st from public.schools where id = p_school;
  if st is null or coalesce(st -> 'pickup' -> 'secvis' ->> 'mode', 'sec') = 'all' then return true; end if;
  select is_owner, case when lower(coalesce(gender, '')) in ('f', 'female', 'أنثى', 'انثى', 'معلمة') then 'f'
                        when lower(coalesce(gender, '')) in ('m', 'male', 'ذكر', 'معلم') then 'm' end
    into own, gen from public.staff where id = p_staff;
  if own is null or own then return true; end if;
  if coalesce(st -> 'pickup' -> 'secvis' -> 'ex', '[]'::jsonb) ? p_staff::text or coalesce(st -> 'xsec', '[]'::jsonb) ? p_staff::text then return true; end if;
  select section_id into cs from public.classes where id = p_class;
  if cs is null then return true; end if;
  if jsonb_typeof(st -> 'xscope' -> (p_staff::text)) = 'array' and (st -> 'xscope' -> (p_staff::text)) ? cs::text then return true; end if;
  if not exists (select 1 from public.memberships m where m.staff_id = p_staff) then
    return gen is null or gen = public.sec_gender(cs);
  end if;
  return exists (select 1 from public.memberships m where m.staff_id = p_staff and public.pickup_sec_same(st -> 'secgroups', m.section_id, cs));
end $$;
revoke all on function public.pickup_secsee(uuid, uuid, uuid) from public, anon, authenticated;

-- مجموعات التجمع العاملة الآن (نفس شروط pickup_gather)
create or replace function public.pickup_gather_live(c jsonb) returns setof jsonb
language sql stable set search_path = public as $$
  with t as (select to_char(n, 'YYYY-MM-DD') d, to_char(n, 'HH24:MI') hm, extract(dow from n)::int dw from (select now() at time zone 'Asia/Riyadh' n) q)
  select e from t, jsonb_array_elements(case when jsonb_typeof(c->'gather'->'groups') = 'array' then c->'gather'->'groups' else '[]'::jsonb end) e
  where jsonb_typeof(e->'classes') = 'array'
    and (coalesce(e->>'on', '') = t.d
      or (coalesce((e->>'auto')::boolean, false) and coalesce(e->>'off', '') <> t.d and (
        case when jsonb_typeof(e->'week') = 'object' then
          case e->'week'->(t.dw::text)->>'m'
            when 'time' then coalesce(e->'week'->(t.dw::text)->>'from', '') <> '' and t.hm >= e->'week'->(t.dw::text)->>'from' and t.hm < coalesce(nullif(e->'week'->(t.dw::text)->>'to', ''), '24:00')
            when 'bell' then coalesce(e->>'bon', '') = t.d and t.hm < coalesce(nullif(e->'week'->(t.dw::text)->>'to', ''), '24:00')
            else false end
        else coalesce(e->>'from', '') <> '' and coalesce(e->'days', '[]'::jsonb) @> to_jsonb(t.dw)
          and t.hm >= e->>'from' and t.hm < coalesce(nullif(e->>'to', ''), '24:00') end)))
$$;
revoke all on function public.pickup_gather_live(jsonb) from public, anon, authenticated;

create or replace function public.pickup_gather(c jsonb, p_class uuid) returns jsonb
language sql stable set search_path = public as $$
  with g as (
    select e from public.pickup_gather_live(c) e
    where p_class is not null
      and jsonb_exists(case when jsonb_typeof(e->'screens') = 'array' and e->'screens' <> '[]'::jsonb then e->'screens' else e->'classes' end, p_class::text))
  select case when exists (select 1 from g) then jsonb_build_object(
    'names', (select string_agg(coalesce(e->>'name', ''), '، ') from g),
    'places', (select string_agg(nullif(btrim(coalesce(e->>'place', '')), ''), '، ') from g),
    'classes', coalesce((select jsonb_agg(distinct x) from g, jsonb_array_elements_text(g.e->'classes') x), '[]'::jsonb)) end
$$;
revoke all on function public.pickup_gather(jsonb, uuid) from public, anon, authenticated;

-- مسؤولو مكان التجمع لفصل الطالب أثناء التجمع
create or replace function public.pickup_gather_staff(c jsonb, p_class uuid) returns text[]
language sql stable set search_path = public as $$
  select coalesce(array_agg(distinct x), '{}'::text[])
  from public.pickup_gather_live(c) e, jsonb_array_elements_text(case when jsonb_typeof(e->'staff') = 'array' then e->'staff' else '[]'::jsonb end) x
  where p_class is not null and jsonb_exists(e->'classes', p_class::text)
$$;
revoke all on function public.pickup_gather_staff(jsonb, uuid) from public, anon, authenticated;

-- تقرير نهاية اليوم للبوابة (المالك، ومن له صلاحية «الإحصاءات» في نطاق فصوله)
create or replace function public.gate_day_report(p_day date default null, p_section uuid default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a jsonb := public.gate_actor(null, null); sch uuid; d date := coalesce(p_day, (now() at time zone 'Asia/Riyadh')::date); own boolean; res jsonb;
begin
  if a ? 'error' then return a; end if;
  own := coalesce((a->>'owner')::boolean, false); sch := (a->>'school')::uuid;
  if not own and not ((a->'perms') ? 'stats') then return jsonb_build_object('error', 'NOPERM'); end if;
  if d > (now() at time zone 'Asia/Riyadh')::date or d < (now() at time zone 'Asia/Riyadh')::date - 400 then return jsonb_build_object('error', 'DAY'); end if;
  with cls as (
      select cl.id, cl.name, cl.section_id, cl.stage, cl.sort from public.classes cl join public.sections se on se.id = cl.section_id
      where se.school_id = sch and coalesce(cl.active, true) and not coalesce(cl.is_test, false)
        and (p_section is null or cl.section_id = p_section) and (own or public.gate_can(a, 'stats', cl.id))),
    stu as (select s.id, s.full_name, s.class_id from public.students s join cls on cls.id = s.class_id where coalesce(s.active, true))
  select jsonb_build_object('day', d, 'now', now(), 'owner', own,
    'sections', (select coalesce(jsonb_agg(jsonb_build_object('id', se.id, 'name', se.name, 'short', se.short_name) order by se.sort, se.name), '[]'::jsonb)
                 from public.sections se where se.school_id = sch and exists (select 1 from cls where cls.section_id = se.id)),
    'classes', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'section', section_id, 'stage', stage) order by sort, name), '[]'::jsonb) from cls),
    'students', (select coalesce(jsonb_agg(jsonb_build_array(id, full_name, class_id) order by full_name), '[]'::jsonb) from stu),
    'att', (select coalesce(jsonb_object_agg(t.student_id, jsonb_build_array(t.status, t.minutes)), '{}'::jsonb)
            from public.attendance t join stu on stu.id = t.student_id where t.school_id = sch and t.day = d),
    'calls', (select coalesce(jsonb_agg(jsonb_build_object('s', p.student_id, 'k', p.kind, 'st', p.status, 'p', p.person, 'g', p.gate, 'r', p.reason,
                'at', p.created_at, 'ca', p.called_at, 'ra', p.released_at, 'da', p.done_at) order by p.created_at), '[]'::jsonb)
              from public.pickup_calls p join stu on stu.id = p.student_id where p.school_id = sch and p.day = d),
    'late', (select coalesce(jsonb_agg(jsonb_build_object('s', g.student_id, 'm', g.minutes, 'g', g.gate, 'at', g.at)), '[]'::jsonb)
             from public.gate_reports g join stu on stu.id = g.student_id where g.school_id = sch and g.day = d and g.kind = 'late' and g.status <> 'void'))
  into res;
  return res;
end $$;
revoke all on function public.gate_day_report(date, uuid) from public, anon;
grant execute on function public.gate_day_report(date, uuid) to authenticated;

do $mig$
declare d text; n text;
begin
  -- الإشعارات: مسؤولو مكان التجمع + لا يصل نداء قسم لغير منسوبيه
  d := pg_get_functiondef('public.pickup_notify(uuid,text,uuid)'::regprocedure);
  if position('pickup_secsee' in d) = 0 then
    n := replace(d, $a$  ids := ids || public.pickup_opted(c, ev);$a$,
      $b$  ids := ids || public.pickup_opted(c, ev) || case when p_status in ('requested', 'called', 'released') then public.pickup_gather_staff(c, cid) else '{}'::text[] end;$b$);
    n := replace(n, $a$    continue when not public.pickup_wants(c, s.id, ev, cid);$a$,
      $b$    continue when not public.pickup_wants(c, s.id, ev, cid) or not public.pickup_secsee(r.school_id, s.id, cid);$b$);
    if n = d or position('pickup_gather_staff' in n) = 0 or position('pickup_secsee' in n) = 0 then raise exception 'pickup_notify: نص غير متوقع'; end if;
    execute n;
  end if;

  -- النافذة المنبثقة للنداء داخل المنصة
  d := pg_get_functiondef('public.pickup_my_calls()'::regprocedure);
  if position('pickup_secsee' in d) = 0 then
    n := replace(d, $a$and public.pickup_wants(c, me, 'called', s.class_id)$a$, $b$and public.pickup_wants(c, me, 'called', s.class_id) and public.pickup_secsee(sch, me, s.class_id)$b$);
    n := replace(n, $a$(isst or me::text = any(public.pickup_opted(c, 'called'))$a$, $b$(isst or me::text = any(public.pickup_opted(c, 'called')) or me::text = any(public.pickup_gather_staff(c, s.class_id))$b$);
    if n = d or position('pickup_gather_staff' in n) = 0 then raise exception 'pickup_my_calls: نص غير متوقع'; end if;
    execute n;
  end if;

  -- لوحة البوابة: صلاحيات مسؤولي مكان التجمع أثناءه + حصر الموظف في فصول أقسامه
  d := pg_get_functiondef('public.gate_actor(text,text)'::regprocedure);
  if position('pickup_secsee' in d) = 0 then
    n := replace(d, $a$declare g public.pickup_guards;$a$, $b$declare vis jsonb; nall int; g public.pickup_guards;$b$);
    n := replace(n, $a$  -- scope_see: نطاق ظهور خاص بالشخص$a$,
$b$  -- مسؤولو مكان التجمع: صلاحيات فصول مجموعتهم ما دام التجمع قائماً
  if not public.is_owner() then
    for r in select e from public.pickup_gather_live(c) e where coalesce(e->'staff', '[]'::jsonb) ? me::text loop
      sc := coalesce(r->'classes', '[]'::jsonb);
      for p in select jsonb_array_elements_text(case when jsonb_typeof(r->'sperms') = 'array' then r->'sperms' else '["view","release","handover"]'::jsonb end) loop
        if not perms ? p then perms := perms || jsonb_build_object(p, sc);
        elsif jsonb_typeof(perms->p) = 'array' then perms := jsonb_set(perms, array[p], (perms->p) || sc);
        end if;
      end loop;
    end loop;
  end if;
  -- scope_see: نطاق ظهور خاص بالشخص$b$);
    n := replace(n, $a$  if perms = '{}'::jsonb then return jsonb_build_object('error', 'NOPERM'); end if;$a$,
$b$  -- secvis: لا يرى الموظف نداءات طلاب أقسام لا ينتمي إليها (إلا بإعداد المالك)
  if not public.is_owner() and coalesce(c->'secvis'->>'mode', 'sec') <> 'all' and perms <> '{}'::jsonb then
    select coalesce(jsonb_agg(cl.id::text) filter (where public.pickup_secsee(sch, me, cl.id)), '[]'::jsonb), count(*)
      into vis, nall from public.classes cl join public.sections se on se.id = cl.section_id where se.school_id = sch;
    if jsonb_array_length(vis) < nall then
      for p in select jsonb_object_keys(perms) loop
        perms := jsonb_set(perms, array[p], case when jsonb_typeof(perms->p) = 'array'
          then coalesce((select jsonb_agg(distinct x) from jsonb_array_elements_text(perms->p) x where vis ? x), '[]'::jsonb) else vis end);
      end loop;
    end if;
  end if;
  if perms = '{}'::jsonb then return jsonb_build_object('error', 'NOPERM'); end if;$b$);
    if position('pickup_secsee' in n) = 0 or position('pickup_gather_live' in n) = 0 or position('vis jsonb' in n) = 0 then raise exception 'gate_actor: نص غير متوقع'; end if;
    execute n;
  end if;

  -- شاشة الفصل: تمييز الفصول
  d := pg_get_functiondef('public.pickup_screen(text,uuid,uuid)'::regprocedure);
  if position('cmeta' in d) = 0 then
    n := replace(d, $a$'sound', coalesce(c->>'sound', 'bells'),$a$, $b$'sound', coalesce(c->>'sound', 'bells'), 'cmeta', coalesce((select s2.settings->'clsmeta' from public.schools s2 where s2.id = sch), '{}'::jsonb),$b$);
    if n = d then raise exception 'pickup_screen: نص غير متوقع'; end if;
    execute n;
  end if;
end $mig$;

-- (هـ) شاشة الفصل: جنس قسم كل فصل ونداء (للون البنين/البنات حين لا يذكره اسم الفصل)
do $mig2$
declare d text; n text;
begin
  d := pg_get_functiondef('public.pickup_screen(text,uuid,uuid)'::regprocedure);
  if position('''sg''' in d) = 0 then
    n := replace(d, $a$'section', cl.section_id)$a$, $b$'section', cl.section_id, 'sg', public.sec_gender(cl.section_id))$b$);
    n := replace(n, $a$'class_id', cl.id, 'status', p.status$a$, $b$'class_id', cl.id, 'sg', public.sec_gender(cl.section_id), 'status', p.status$b$);
    if n = d or position('''sg''' in n) = 0 then raise exception 'pickup_screen sg: نص غير متوقع'; end if;
    execute n;
  end if;
end $mig2$;
