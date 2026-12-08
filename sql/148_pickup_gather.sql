-- النطاق: عام
-- 148: «وضع التجمع» آخر اليوم — شاشات المجموعة تعرض نداءات كل فصولها (settings.pickup.gather.groups).
-- كل مجموعة: classes (فصولها)، screens (شاشات محددة، فارغ = شاشات فصولها)، on (اعتماد يدوي لتاريخ اليوم)،
-- auto + days + from + to (تشغيل بالوقت)، off (إيقاف التلقائي لهذا اليوم). بلا مجموعات = السلوك الحالي. بلا تعديل بيانات.
create or replace function public.pickup_gather(c jsonb, p_class uuid) returns jsonb
language sql stable set search_path = public as $$
  with t as (select to_char(n, 'YYYY-MM-DD') d, to_char(n, 'HH24:MI') hm, extract(dow from n)::int dw from (select now() at time zone 'Asia/Riyadh' n) q),
  g as (
    select e from t, jsonb_array_elements(case when jsonb_typeof(c->'gather'->'groups') = 'array' then c->'gather'->'groups' else '[]'::jsonb end) e
    where p_class is not null and jsonb_typeof(e->'classes') = 'array'
      and jsonb_exists(case when jsonb_typeof(e->'screens') = 'array' and e->'screens' <> '[]'::jsonb then e->'screens' else e->'classes' end, p_class::text)
      and (coalesce(e->>'on', '') = t.d
        or (coalesce((e->>'auto')::boolean, false) and coalesce(e->>'off', '') <> t.d and coalesce(e->>'from', '') <> ''
            and coalesce(e->'days', '[]'::jsonb) @> to_jsonb(t.dw)
            and t.hm >= e->>'from' and t.hm < coalesce(nullif(e->>'to', ''), '24:00'))))
  select case when exists (select 1 from g) then jsonb_build_object(
    'names', (select string_agg(coalesce(e->>'name', ''), '، ') from g),
    'classes', coalesce((select jsonb_agg(distinct x) from g, jsonb_array_elements_text(g.e->'classes') x), '[]'::jsonb)) end
$$;
revoke all on function public.pickup_gather(jsonb, uuid) from public, anon, authenticated;

do $mig$
declare d text; o text; n text;
begin
  d := pg_get_functiondef('public.pickup_screen(text,uuid,uuid)'::regprocedure);
  if position('pickup_gather' in d) = 0 then
    o := $o$(p_class is null or s.class_id = p_class) and (p_section$o$;
    n := $n$(p_class is null or s.class_id = p_class or jsonb_exists(public.pickup_gather(c, p_class)->'classes', s.class_id::text)) and (p_section$n$;
    if position(o in d) = 0 then raise exception 'pickup_screen: نص غير متوقع (calls)'; end if;
    d := replace(d, o, n);
    o := $o$'late', coalesce(nullif(c->>'late', '')::int, 5),$o$;
    n := $n$'gather', public.pickup_gather(c, p_class) - 'classes', 'late', coalesce(nullif(c->>'late', '')::int, 5),$n$;
    if position(o in d) = 0 then raise exception 'pickup_screen: نص غير متوقع (gather)'; end if;
    execute replace(d, o, n);
  end if;

  o := $o$(lk is null or s.class_id = lk)$o$;
  n := $n$(lk is null or s.class_id = lk or jsonb_exists(public.pickup_gather(public.pickup_cfg(sch), lk)->'classes', s.class_id::text))$n$;
  d := pg_get_functiondef('public.pickup_screen_ack(text,uuid)'::regprocedure);
  if position('pickup_gather' in d) = 0 then
    if position(o in d) = 0 then raise exception 'pickup_screen_ack: نص غير متوقع'; end if;
    execute replace(d, o, n);
  end if;

  d := pg_get_functiondef('public.pickup_screen_release(text,uuid)'::regprocedure);
  if position('pickup_gather' in d) = 0 then
    if position(o in d) = 0 or position($x$null, 'شاشة الفصل', null)$x$ in d) = 0 then raise exception 'pickup_screen_release: نص غير متوقع'; end if;
    d := replace(d, o, n);
    d := replace(d, $x$null, 'شاشة الفصل', null)$x$,
      $x$null, coalesce((select 'شاشة التجمع — ' || cl.name from public.classes cl, public.students s where cl.id = lk and s.id = r.student_id and s.class_id is distinct from lk), 'شاشة الفصل'), null)$x$);
    execute d;
  end if;
end $mig$;
