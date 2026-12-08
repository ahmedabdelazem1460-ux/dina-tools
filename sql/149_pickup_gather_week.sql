-- النطاق: عام
-- 149: التجمع آخر اليوم — جدول أسبوعي لكل مجموعة (week{يوم:{m:'time'|'bell', from, to, off}}):
-- 'time' وقت ثابت لذلك اليوم، 'bell' يبدأ عند نهاية آخر حصة بالجدول الزمني المعتمد لقسم الشاشة (± off دقيقة) —
-- تحسبه شاشة الفصل (DinaBell.dayPlan) وتطلب البدء بـ pickup_gather_go فيُسجَّل bon = تاريخ اليوم. المجموعات القديمة (days/from/to) تعمل كما هي. بلا تعديل بيانات.
create or replace function public.pickup_gather(c jsonb, p_class uuid) returns jsonb
language sql stable set search_path = public as $$
  with t as (select to_char(n, 'YYYY-MM-DD') d, to_char(n, 'HH24:MI') hm, extract(dow from n)::int dw from (select now() at time zone 'Asia/Riyadh' n) q),
  g as (
    select e from t, jsonb_array_elements(case when jsonb_typeof(c->'gather'->'groups') = 'array' then c->'gather'->'groups' else '[]'::jsonb end) e
    where p_class is not null and jsonb_typeof(e->'classes') = 'array'
      and jsonb_exists(case when jsonb_typeof(e->'screens') = 'array' and e->'screens' <> '[]'::jsonb then e->'screens' else e->'classes' end, p_class::text)
      and (coalesce(e->>'on', '') = t.d
        or (coalesce((e->>'auto')::boolean, false) and coalesce(e->>'off', '') <> t.d and (
          case when jsonb_typeof(e->'week') = 'object' then
            case e->'week'->(t.dw::text)->>'m'
              when 'time' then coalesce(e->'week'->(t.dw::text)->>'from', '') <> '' and t.hm >= e->'week'->(t.dw::text)->>'from' and t.hm < coalesce(nullif(e->'week'->(t.dw::text)->>'to', ''), '24:00')
              when 'bell' then coalesce(e->>'bon', '') = t.d and t.hm < coalesce(nullif(e->'week'->(t.dw::text)->>'to', ''), '24:00')
              else false end
          else coalesce(e->>'from', '') <> '' and coalesce(e->'days', '[]'::jsonb) @> to_jsonb(t.dw)
            and t.hm >= e->>'from' and t.hm < coalesce(nullif(e->>'to', ''), '24:00') end))))
  select case when exists (select 1 from g) then jsonb_build_object(
    'names', (select string_agg(coalesce(e->>'name', ''), '، ') from g),
    'classes', coalesce((select jsonb_agg(distinct x) from g, jsonb_array_elements_text(g.e->'classes') x), '[]'::jsonb)) end
$$;
revoke all on function public.pickup_gather(jsonb, uuid) from public, anon, authenticated;

-- مجموعات «حسب الجدول» التي تنتظر نهاية الحصص اليوم لشاشة هذا الفصل: [{id, off}]
create or replace function public.pickup_gather_due(c jsonb, p_class uuid) returns jsonb
language sql stable set search_path = public as $$
  with t as (select to_char(n, 'YYYY-MM-DD') d, to_char(n, 'HH24:MI') hm, extract(dow from n)::int dw from (select now() at time zone 'Asia/Riyadh' n) q)
  select coalesce(jsonb_agg(jsonb_build_object('id', e->>'id', 'off', coalesce(nullif(e->'week'->(t.dw::text)->>'off', '')::int, 0))), '[]'::jsonb)
  from t, jsonb_array_elements(case when jsonb_typeof(c->'gather'->'groups') = 'array' then c->'gather'->'groups' else '[]'::jsonb end) e
  where p_class is not null and jsonb_typeof(e->'classes') = 'array'
    and jsonb_exists(case when jsonb_typeof(e->'screens') = 'array' and e->'screens' <> '[]'::jsonb then e->'screens' else e->'classes' end, p_class::text)
    and coalesce((e->>'auto')::boolean, false) and jsonb_typeof(e->'week') = 'object' and e->'week'->(t.dw::text)->>'m' = 'bell'
    and coalesce(e->>'off', '') <> t.d and coalesce(e->>'on', '') <> t.d and coalesce(e->>'bon', '') <> t.d
    and t.hm < coalesce(nullif(e->'week'->(t.dw::text)->>'to', ''), '24:00')
$$;
revoke all on function public.pickup_gather_due(jsonb, uuid) from public, anon, authenticated;

-- شاشة فصل انتهت حصصها بالجدول المعتمد تبدأ تجمع مجموعتها (لا يُقبل إلا لمجموعة تنتظر ذلك اليوم)
create or replace function public.pickup_gather_go(p_token text, p_group text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare sch uuid; lk uuid; i int; d text := to_char(now() at time zone 'Asia/Riyadh', 'YYYY-MM-DD');
begin
  select t.sch, t.cls into sch, lk from public.pickup_tok(p_token) t;
  if sch is null or lk is null then return jsonb_build_object('error', 'BAD_TOKEN'); end if;
  if to_char(now() at time zone 'Asia/Riyadh', 'HH24:MI') < '07:00' then return jsonb_build_object('error', 'EARLY'); end if;
  if not exists (select 1 from jsonb_array_elements(public.pickup_gather_due(public.pickup_cfg(sch), lk)) x where x->>'id' = p_group) then
    return jsonb_build_object('ok', true, 'skip', true);
  end if;
  select o - 1 into i from public.schools s, jsonb_array_elements(s.settings->'pickup'->'gather'->'groups') with ordinality a(e, o) where s.id = sch and e->>'id' = p_group limit 1;
  if i is null then return jsonb_build_object('error', 'STATE'); end if;
  update public.schools set settings = jsonb_set(settings, array['pickup', 'gather', 'groups', i::text, 'bon'], to_jsonb(d)) where id = sch;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.pickup_gather_go(text, text) from public;
grant execute on function public.pickup_gather_go(text, text) to anon, authenticated;

do $mig$
declare d text; o text; n text;
begin
  d := pg_get_functiondef('public.pickup_screen(text,uuid,uuid)'::regprocedure);
  if position('pickup_gather_due' in d) = 0 then
    o := $o$'gather', public.pickup_gather(c, p_class) - 'classes',$o$;
    n := $n$'gather', public.pickup_gather(c, p_class) - 'classes', 'gdue', public.pickup_gather_due(c, p_class),$n$;
    if position(o in d) = 0 then raise exception 'pickup_screen: نص غير متوقع'; end if;
    execute replace(d, o, n);
  end if;
end $mig$;
