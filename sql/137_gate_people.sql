-- النطاق: عام
-- 137: «شخص آخر» يستلم: تفويض مؤقت بتاريخ، وآخر المستلمين، وإعدادات settings.pickup.people (إضافي فقط).
alter table public.student_delegates add column if not exists until date;
do $m$
declare d text := pg_get_functiondef('public.gate_api(text,jsonb,text,text)'::regprocedure); i int;
  o text[] := array[
    '''gates'', coalesce(c->''gates'', ''[]''::jsonb),',
    '''relation'', d.relation, ''phone'', d.phone, ''photo'', d.photo) order by d.created_at) from public.student_delegates d where d.student_id = s.id and d.active), ''[]''))',
    'if not found or not public.gate_can(a, ''delegates'', cid) then',
    'insert into public.student_delegates(school_id, student_id, name, relation, phone, photo, created_by)',
    'left(p_args->>''phone'', 20), p_args->>''photo'', who);'];
  n text[] := array[
    '''people'', coalesce(c->''people'', ''{}''::jsonb), ''gates'', coalesce(c->''gates'', ''[]''::jsonb),',
    '''relation'', d.relation, ''phone'', d.phone, ''photo'', d.photo, ''until'', d.until) order by d.created_at) from public.student_delegates d where d.student_id = s.id and d.active and (d.until is null or d.until >= d0)), ''[]''), ''recent'', coalesce((select jsonb_agg(q.person order by q.last desc) from (select p.person, max(p.created_at) last from public.pickup_calls p where p.student_id = s.id and p.status = ''done'' and nullif(btrim(p.person), '''') is not null group by p.person order by 2 desc limit 3) q), ''[]''))',
    'if not found or not (public.gate_can(a, ''delegates'', cid) or (p_op = ''delegate_save'' and coalesce((c->''people''->>''save'')::boolean, false) and (public.gate_can(a, ''handover'', cid) or public.gate_can(a, ''leave'', cid)))) then',
    'insert into public.student_delegates(school_id, student_id, name, relation, phone, photo, created_by, until)',
    'left(p_args->>''phone'', 20), p_args->>''photo'', who, nullif(p_args->>''until'', '''')::date);'];
begin
  if position(n[4] in d) > 0 then return; end if;
  for i in 1 .. array_length(o, 1) loop
    if position(o[i] in d) = 0 then raise exception 'gate_api: نص غير متوقع (%)', i; end if;
    d := replace(d, o[i], n[i]);
  end loop;
  execute d;
end $m$;
