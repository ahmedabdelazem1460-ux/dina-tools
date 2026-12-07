-- النطاق: عام
-- إشعارات الجوال لحارس الرابط (بلا حساب): يشترك جهازه برابطه ورمزه، ويصله النداء والخروج من الفصل والرفض والإلغاء ضمن صلاحياته وفصوله. إضافة فقط.
alter table public.push_subs alter column staff_id drop not null;
alter table public.push_subs add column if not exists guard_id uuid references public.pickup_guards(id) on delete cascade;
alter table public.push_subs add column if not exists gtok text;
create index if not exists push_subs_guard on public.push_subs(guard_id) where guard_id is not null;

create or replace function public.gate_push(p_op text, p_token text, p_pin text, p_args jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a jsonb; gid uuid; ep text := p_args->>'endpoint';
begin
  if coalesce(p_token, '') = '' then return jsonb_build_object('error', 'AUTH'); end if;
  a := public.gate_actor(p_token, p_pin);
  if a ? 'error' then return a; end if;
  gid := (a->>'guard')::uuid;
  if gid is null then return jsonb_build_object('error', 'AUTH'); end if;
  if p_op = 'key' then return jsonb_build_object('key', (select public_key from public.push_config where id = 1)); end if;
  if p_op = 'unsub' then delete from public.push_subs where endpoint = ep and guard_id = gid; return jsonb_build_object('ok', true); end if;
  if p_op = 'sub' then
    if length(coalesce(ep, '')) > 1000 or coalesce(ep, '') !~ '^https://([a-z0-9-]+\.)*(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)/' then return jsonb_build_object('error', 'ENDPOINT'); end if;
    insert into public.push_subs (endpoint, staff_id, guard_id, gtok, school_id, p256dh, auth, ua)
      values (ep, null, gid, md5(p_token), (a->>'school')::uuid, left(p_args->>'p256dh', 200), left(p_args->>'auth', 100), left(p_args->>'ua', 200))
    on conflict (endpoint) do update set staff_id = null, guard_id = excluded.guard_id, gtok = excluded.gtok, school_id = excluded.school_id, p256dh = excluded.p256dh, auth = excluded.auth, ua = excluded.ua, updated_at = now();
    delete from public.push_subs where guard_id = gid and endpoint not in (select endpoint from public.push_subs where guard_id = gid order by updated_at desc limit 4);
    return jsonb_build_object('ok', true);
  end if;
  return jsonb_build_object('error', 'OP');
end $$;
revoke all on function public.gate_push(text, text, text, jsonb) from public;
grant execute on function public.gate_push(text, text, text, jsonb) to anon, authenticated;

-- إن انتقل الجهاز من رابط الحارس إلى حساب موظف يعود الاشتراك للموظف وحده
create or replace function public.push_sub(p_endpoint text, p_p256dh text, p_auth text, p_ua text default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare sid uuid := public.me();
begin
  if sid is null then return false; end if;
  if length(coalesce(p_endpoint, '')) > 1000 or p_endpoint !~ '^https://([a-z0-9-]+\.)*(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)/' then return false; end if;
  insert into public.push_subs (endpoint, staff_id, school_id, p256dh, auth, ua) values (p_endpoint, sid, (select school_id from public.staff where id = sid), left(p_p256dh, 200), left(p_auth, 100), left(p_ua, 200))
  on conflict (endpoint) do update set staff_id = excluded.staff_id, guard_id = null, gtok = null, school_id = excluded.school_id, p256dh = excluded.p256dh, auth = excluded.auth, ua = excluded.ua, updated_at = now();
  delete from public.push_subs where staff_id = sid and endpoint not in (select endpoint from public.push_subs where staff_id = sid order by updated_at desc limit 8);
  return true;
end $$;

create or replace function public.gate_push_on_step() returns trigger language plpgsql security definer set search_path = public as $$
declare c public.push_config; last jsonb; ev text; need text[]; t text; nm text; cl text; cid uuid; eps jsonb;
begin
  begin
    if not exists (select 1 from public.push_subs where guard_id is not null and school_id = new.school_id) then return new; end if;
    last := new.trail->-1; ev := last->>'st';
    -- ما سُجّل دون اتصال ووصل متأخراً لا يُنبَّه به
    if ev is null or coalesce((last->>'at')::timestamptz, now()) < now() - interval '10 minutes' then return new; end if;
    t := case ev when 'requested' then 'طلب استئذان: ' when 'called' then '📣 نداء: ' when 'released' then '🚶 خرج من الفصل: ' when 'rejected' then '✖ رُفض: ' when 'cancelled' then '↺ أُلغي: ' end;
    need := case ev when 'requested' then array['approve'] when 'called' then array['view', 'handover'] when 'released' then array['handover'] when 'rejected' then array['leave', 'call'] when 'cancelled' then array['view'] end;
    if t is null then return new; end if;
    select st.full_name, k.name, st.class_id into nm, cl, cid from public.students st left join public.classes k on k.id = st.class_id where st.id = new.student_id;
    select jsonb_agg(p.endpoint) into eps from public.push_subs p join public.pickup_guards g on g.id = p.guard_id
      where g.school_id = new.school_id and g.active and p.gtok = md5(g.token) and g.perms ?| need
        and (jsonb_array_length(g.classes) = 0 or g.classes ? coalesce(cid::text, ''))
        -- لا يُنبَّه الحارس بما فعله هو
        and not (last->>'by' is null and last->>'name' = g.name);
    if eps is null then return new; end if;
    select * into c from public.push_config where id = 1;
    if c.id is not null then
      perform net.http_post(url := c.url || '/functions/v1/push', headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', c.secret),
        body := jsonb_build_object('op', 'guard', 'endpoints', eps, 'id', new.id::text || '-' || ev, 'title', t || coalesce(nm, ''),
          'body', coalesce(cl, '') || coalesce(' · ' || new.reason, '') || coalesce(' · المستلم: ' || new.person, '') || coalesce(' · ' || new.gate, '')));
    end if;
  exception when others then null; -- النداء نفسه لا يتأثر أبداً
  end;
  return new;
end $$;
revoke all on function public.gate_push_on_step() from public, anon, authenticated;
create or replace trigger gate_push_on_step after update on public.pickup_calls for each row when (old.trail is distinct from new.trail) execute function public.gate_push_on_step();
