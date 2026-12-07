-- النطاق: عام
-- 138: خيار «النداء مباشرة بلا موافقة» (settings.pickup.direct — مطفأ افتراضياً): استئذان البوابة يُنادى فوراً. تعديل gate_api فقط، بلا تعديل بيانات.
do $mig$
declare d text := pg_get_functiondef('public.gate_api(text,jsonb,text,text)'::regprocedure);
  o1 text := $o$elsif public.gate_can(a, 'approve', cid) then
        r := public.pickup_step(r.id, 'approved', by_id, who, null);$o$;
  n1 text := $n$elsif public.gate_can(a, 'approve', cid) or coalesce((c->>'direct')::boolean, false) then
        r := public.pickup_step(r.id, 'approved', by_id, who, case when public.gate_can(a, 'approve', cid) then null else 'نداء مباشر بلا موافقة' end);$n$;
  o2 text := $o$'offline', coalesce((c->>'offline')::boolean, true),$o$;
  n2 text := $n$'offline', coalesce((c->>'offline')::boolean, true), 'direct', coalesce((c->>'direct')::boolean, false),$n$;
begin
  if position('''direct''' in d) > 0 then return; end if;
  if position(o1 in d) = 0 or position(o2 in d) = 0 then raise exception 'gate_api: نص غير متوقع'; end if;
  execute replace(replace(d, o1, n1), o2, n2);
end $mig$;
