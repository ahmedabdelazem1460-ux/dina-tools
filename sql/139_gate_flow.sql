-- النطاق: عام
-- 139: «خط سير النداء» (settings.pickup.flow): استثناءات الموافقة، منع التسليم قبل الخروج، ضبط الاستعجال، ومدة بقاء المكتمل على الشاشة.
-- كل القيم الافتراضية تُبقي السلوك الحالي. تعديل دالتين فقط — بلا تعديل بيانات.
do $mig$
declare d text := pg_get_functiondef('public.gate_api(text,jsonb,text,text)'::regprocedure); i int; o text[]; n text[];
begin
  if position('NEEDREL' in d) > 0 then return; end if;
  o := array[
    $o$elsif public.gate_can(a, 'approve', cid) or coalesce((c->>'direct')::boolean, false) then$o$,
    $o$'direct', coalesce((c->>'direct')::boolean, false),$o$,
    $o$if r.status <> 'called' then return jsonb_build_object('error', 'STATE'); end if;
      update public.pickup_calls set recalls = recalls + 1$o$,
    $o$if st = 'rejected' and coalesce(btrim(note_), '') = '' then$o$];
  n := array[
    $n$elsif public.gate_can(a, 'approve', cid) or (coalesce((c->>'direct')::boolean, false)
          and not jsonb_exists(coalesce(c->'flow'->'need_classes', '[]'::jsonb), coalesce(cid::text, ''))
          and not jsonb_exists(coalesce(c->'flow'->'need_reasons', '[]'::jsonb), split_part(r.reason, ' — ', 1))) then$n$,
    $n$'direct', coalesce((c->>'direct')::boolean, false), 'flow', coalesce(c->'flow', '{}'::jsonb), 'rel', coalesce((c->'stages'->>'release')::boolean, true),$n$,
    $n$if r.status <> 'called' then return jsonb_build_object('error', 'STATE'); end if;
      if not coalesce((c->'flow'->>'urge')::boolean, true) then return jsonb_build_object('error', 'NOURGE'); end if;
      if exists (select 1 from jsonb_array_elements(r.trail) t where t->>'st' = 'recall'
          and (t->>'at')::timestamptz > now() - make_interval(secs => coalesce(nullif(c->'flow'->>'urge_gap', '')::int, 0))) then return jsonb_build_object('error', 'WAIT'); end if;
      update public.pickup_calls set recalls = recalls + 1$n$,
    $n$if st = 'done' and r.status = 'called' and coalesce((c->'flow'->>'need_release')::boolean, false)
       and coalesce((c->'stages'->>'release')::boolean, true) then return jsonb_build_object('error', 'NEEDREL'); end if;
    if st = 'rejected' and coalesce(btrim(note_), '') = '' then$n$];
  for i in 1..4 loop
    if position(o[i] in d) = 0 then raise exception 'gate_api: نص غير متوقع (%)', i; end if;
    d := replace(d, o[i], n[i]);
  end loop;
  execute d;

  d := pg_get_functiondef('public.pickup_screen(text,uuid,uuid)'::regprocedure);
  if position('done_min' in d) > 0 then return; end if;
  o := array[$o$p.done_at > now() - interval '3 minutes'$o$, $o$'late', coalesce(nullif(c->>'late', '')::int, 5),$o$];
  n := array[$n$p.done_at > now() - make_interval(mins => coalesce(nullif(c->'flow'->>'done_min', '')::int, 3))$n$,
    $n$'flow', coalesce(c->'flow', '{}'::jsonb), 'rel', coalesce((c->'stages'->>'release')::boolean, true), 'late', coalesce(nullif(c->>'late', '')::int, 5),$n$];
  for i in 1..2 loop
    if position(o[i] in d) = 0 then raise exception 'pickup_screen: نص غير متوقع (%)', i; end if;
    d := replace(d, o[i], n[i]);
  end loop;
  execute d;
end $mig$;
