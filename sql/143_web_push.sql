-- النطاق: عام
-- إشعارات الجوال والتطبيق مغلق (Web Push): اشتراكات الأجهزة، ومفاتيح الإرسال تولّدها دالة push بنفسها، ومشغّل بعد كل إشعار. إضافة فقط.
create table if not exists public.push_config (id int primary key default 1 check (id = 1), url text not null, public_key text not null, private_key text not null, secret text not null, created_at timestamptz not null default now());
alter table public.push_config enable row level security;
revoke all on public.push_config from anon, authenticated;

create table if not exists public.push_subs (endpoint text primary key, staff_id uuid not null references public.staff(id) on delete cascade, school_id uuid, p256dh text not null, auth text not null, ua text, updated_at timestamptz not null default now());
create index if not exists push_subs_staff on public.push_subs(staff_id);
alter table public.push_subs enable row level security;
revoke all on public.push_subs from anon, authenticated;

create or replace function public.push_key() returns text language sql stable security definer set search_path = public as $$ select public_key from public.push_config where id = 1 and public.me() is not null $$;

create or replace function public.push_sub(p_endpoint text, p_p256dh text, p_auth text, p_ua text default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare sid uuid := public.me();
begin
  if sid is null then return false; end if;
  -- خدمات الإشعار المعروفة فقط (حتى لا تُرسل الدالة إلى عنوان غريب)
  if length(coalesce(p_endpoint, '')) > 1000 or p_endpoint !~ '^https://([a-z0-9-]+\.)*(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)/' then return false; end if;
  insert into public.push_subs (endpoint, staff_id, school_id, p256dh, auth, ua) values (p_endpoint, sid, (select school_id from public.staff where id = sid), left(p_p256dh, 200), left(p_auth, 100), left(p_ua, 200))
  on conflict (endpoint) do update set staff_id = excluded.staff_id, school_id = excluded.school_id, p256dh = excluded.p256dh, auth = excluded.auth, ua = excluded.ua, updated_at = now();
  delete from public.push_subs where staff_id = sid and endpoint not in (select endpoint from public.push_subs where staff_id = sid order by updated_at desc limit 8);
  return true;
end $$;

create or replace function public.push_unsub(p_endpoint text) returns void language sql security definer set search_path = public as $$ delete from public.push_subs where endpoint = p_endpoint and staff_id = public.me() $$;

create or replace function public.push_on_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare c public.push_config;
begin
  begin
    if new.read_at is null and coalesce(new.show_at, now()) <= now() + interval '1 minute' and exists (select 1 from public.push_subs where staff_id = new.staff_id) then
      select * into c from public.push_config where id = 1;
      if c.id is not null then
        perform net.http_post(url := c.url || '/functions/v1/push', body := jsonb_build_object('id', new.id), headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', c.secret));
      end if;
    end if;
  exception when others then null; -- الإشعار داخل المنصة لا يتأثر أبداً
  end;
  return new;
end $$;

revoke all on function public.push_key(), public.push_sub(text, text, text, text), public.push_unsub(text), public.push_on_notify() from public, anon;
grant execute on function public.push_key(), public.push_sub(text, text, text, text), public.push_unsub(text) to authenticated;

create or replace trigger push_on_notify after insert on public.notifications for each row execute function public.push_on_notify();
