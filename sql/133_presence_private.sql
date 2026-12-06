-- النطاق: عام
-- 133: «المتواجدون الآن» و«آخر ظهور» وسجل الدخول: للمالك ومن يمنحه فقط (تُفرض في القاعدة).
-- إضافة فقط: جدولان جديدان + دوال + توسيع قراءة login_events لمن مُنح + إخفاء آخر دخول الطلاب/أولياء الأمور عن غير المخوّلين. لا تعديل بيانات.
create table if not exists public.staff_presence (
  staff_id uuid primary key references public.staff(id) on delete cascade,
  school_id uuid not null, last_seen timestamptz not null default now(), since timestamptz not null default now(),
  online boolean not null default true, view text, section_id uuid);
create index if not exists staff_presence_school on public.staff_presence(school_id);
create table if not exists public.presence_viewers (
  staff_id uuid primary key references public.staff(id) on delete cascade,
  school_id uuid not null, granted_at timestamptz not null default now());
alter table public.staff_presence enable row level security;
alter table public.presence_viewers enable row level security;
revoke all on public.staff_presence, public.presence_viewers from anon, authenticated;

create or replace function public.can_see_presence() returns boolean language sql stable security definer set search_path to 'public' as $$
  select public.is_owner() or exists (select 1 from public.presence_viewers v where v.staff_id = public.me() and v.school_id = public.my_school())
$$;

create or replace function public.presence_beat(p_view text default null, p_section uuid default null, p_off boolean default false)
returns void language plpgsql security definer set search_path to 'public' as $$
declare v_me uuid := public.me(); v_school uuid := public.my_school();
begin
  if v_me is null then return; end if;
  insert into public.staff_presence as p (staff_id, school_id, online, view, section_id)
  values (v_me, v_school, not coalesce(p_off, false), left(p_view, 40), p_section)
  on conflict (staff_id) do update set school_id = excluded.school_id,
    since = case when not p.online or p.last_seen < now() - interval '3 minutes' then now() else p.since end,
    last_seen = now(), online = excluded.online, view = excluded.view, section_id = excluded.section_id;
end $$;

create or replace function public.presence_list() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare v_school uuid := public.my_school();
begin
  if v_school is null or not public.can_see_presence() then raise exception 'no permission'; end if;
  return jsonb_build_object('now', now(), 'rows', coalesce((select jsonb_agg(jsonb_build_object(
      'id', s.id, 'last', greatest(p.last_seen, l.at), 'since', p.since,
      'online', coalesce(p.online and p.last_seen > now() - interval '3 minutes', false),
      'view', p.view, 'section', p.section_id))
    from public.staff s
    left join public.staff_presence p on p.staff_id = s.id
    left join lateral (select max(e.at) at from public.login_events e where e.staff_id = s.id) l on true
    where s.school_id = v_school and s.active and s.user_id is not null), '[]'::jsonb));
end $$;

create or replace function public.presence_viewers_get() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not public.is_owner() then raise exception 'no permission'; end if;
  return coalesce((select jsonb_agg(staff_id) from public.presence_viewers where school_id = public.my_school()), '[]'::jsonb);
end $$;

create or replace function public.presence_viewers_set(p_ids uuid[]) returns void language plpgsql security definer set search_path to 'public' as $$
declare v_school uuid := public.my_school();
begin
  if not public.is_owner() then raise exception 'no permission'; end if;
  delete from public.presence_viewers where school_id = v_school and not (staff_id = any(coalesce(p_ids, '{}')));
  insert into public.presence_viewers(staff_id, school_id)
    select s.id, v_school from public.staff s where s.school_id = v_school and s.id = any(coalesce(p_ids, '{}')) and not s.is_owner
    on conflict (staff_id) do nothing;
end $$;

revoke all on function public.can_see_presence(), public.presence_beat(text, uuid, boolean), public.presence_list(), public.presence_viewers_get(), public.presence_viewers_set(uuid[]) from public, anon;
grant execute on function public.can_see_presence(), public.presence_beat(text, uuid, boolean), public.presence_list(), public.presence_viewers_get(), public.presence_viewers_set(uuid[]) to authenticated;

alter policy le_owner_read on public.login_events using (public.can_see_presence() and school_id = public.my_school());

-- آخر دخول الطلاب وأولياء الأمور وعدد مرات الدخول: تُحجب عن غير المخوّلين (بقية الدالتين كما هي)
do $m$
declare d text;
begin
  d := pg_get_functiondef('public.student_codes_list(uuid)'::regprocedure);
  if d not like '%can_see_presence%' then
    d := replace(d, $a$'last', sc.last_login, 'logins', coalesce(sc.logins, 0)$a$, $b$'last', case when public.can_see_presence() then sc.last_login end, 'logins', case when public.can_see_presence() then coalesce(sc.logins, 0) end$b$);
    if d not like '%can_see_presence%' then raise exception 'student_codes_list: pattern not found'; end if;
    execute d;
  end if;
  d := pg_get_functiondef('public.parent_codes_list(uuid)'::regprocedure);
  if d not like '%can_see_presence%' then
    d := replace(d, $a$'last', pa.last_login, 'logins', coalesce(pa.logins, 0)$a$, $b$'last', case when public.can_see_presence() then pa.last_login end, 'logins', case when public.can_see_presence() then coalesce(pa.logins, 0) end$b$);
    if d not like '%can_see_presence%' then raise exception 'parent_codes_list: pattern not found'; end if;
    execute d;
  end if;
end $m$;
