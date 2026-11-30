-- 126: تتبع تواجد المشرفين والمناوبين (وقت التسجيل والتأخر والإشعارات والمسح الدوري) + نموذج المساءلة
-- النطاق: عام  (إضافي فقط: أعمدة وجداول ودوال جديدة، ولا يعدّل أي بيانات قائمة)

-- 1) سجل التواجد: وقت الاستحقاق ودقائق التأخر
alter table public.duty_log add column if not exists due_at timestamptz;
alter table public.duty_log add column if not exists late_min integer not null default 0;

-- 2) توقعات اليوم: كل تكليف له وقت استحقاق ونهاية (تُحسب في الواجهة من جدول التوقيت النشط وتُحفظ مرة واحدة)
create table if not exists public.duty_due (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null, section_id uuid not null, day date not null,
  slot text not null, place text not null default '', staff_id uuid not null,
  label text not null default '', cat text not null default 'sup',
  due_at timestamptz not null, end_at timestamptz not null,
  rem_at timestamptz, late_at timestamptz, miss_at timestamptz, ok_at timestamptz,
  created_at timestamptz not null default now(),
  unique (section_id, day, slot, place, staff_id));
create index if not exists duty_due_day on public.duty_due(day, section_id);
alter table public.duty_due enable row level security;
drop policy if exists dd_read on public.duty_due;
create policy dd_read on public.duty_due for select using (school_id = public.my_school() and (staff_id = public.me() or public.duty_manager(section_id)));
grant select on public.duty_due to authenticated;

-- مرسلو الإشعارات الإدارية: المالك + من اختارهم في sections.duty.track.notify
create or replace function public.duty_targets(p_section uuid) returns setof uuid language sql stable security definer set search_path = public as $$
  select st.id from public.sections s join public.staff st on st.school_id = s.school_id and st.active
  where s.id = p_section and (st.is_owner or st.id::text in (select jsonb_array_elements_text(coalesce(s.duty -> 'track' -> 'notify', '[]'::jsonb))))
$$;
revoke all on function public.duty_targets(uuid) from public, anon, authenticated;

create or replace function public.duty_hm(p timestamptz) returns text language sql immutable as $$
  select to_char(p at time zone 'Asia/Riyadh', 'HH24:MI')
$$;

-- مزامنة توقعات اليوم من الواجهة (أي موظف؛ لا تغيّر صفاً موجوداً)
create or replace function public.duty_due_sync(p_section uuid, p_day date, p_rows jsonb) returns integer language plpgsql security definer set search_path = public as $$
declare s record; r jsonb; n integer := 0; v_today date := (now() at time zone 'Asia/Riyadh')::date; d0 timestamptz;
begin
  select * into s from public.sections where id = p_section;
  if s.id is null or s.school_id <> public.my_school() or public.me() is null then raise exception 'section not found'; end if;
  if coalesce((s.duty -> 'track' ->> 'on')::boolean, false) is not true then return 0; end if;
  if p_day < v_today - 1 or p_day > v_today + 1 then return 0; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 600 then raise exception 'bad rows'; end if;
  d0 := (p_day::timestamp) at time zone 'Asia/Riyadh';
  for r in select * from jsonb_array_elements(p_rows) loop
    if (r ->> 'from')::int not between 0 and 1439 or (r ->> 'to')::int not between 1 and 1440 or (r ->> 'to')::int <= (r ->> 'from')::int then continue; end if;
    if not exists (select 1 from public.staff where id = (r ->> 'staff')::uuid and school_id = s.school_id) then continue; end if;
    insert into public.duty_due(school_id, section_id, day, slot, place, staff_id, label, cat, due_at, end_at)
    values (s.school_id, p_section, p_day, left(r ->> 'slot', 40), left(coalesce(r ->> 'place', ''), 20), (r ->> 'staff')::uuid, left(coalesce(r ->> 'label', ''), 160), left(coalesce(r ->> 'cat', 'sup'), 12),
      d0 + make_interval(mins => (r ->> 'from')::int), d0 + make_interval(mins => (r ->> 'to')::int))
    on conflict (section_id, day, slot, place, staff_id) do nothing;
    if found then n := n + 1; end if;
  end loop;
  return n;
end $$;
revoke all on function public.duty_due_sync(uuid, date, jsonb) from public, anon;
grant execute on function public.duty_due_sync(uuid, date, jsonb) to authenticated;

-- 3) تسجيل التواجد: وقت الخادم الدقيق + احتساب التأخر + إشعار المعلم والإدارة
create or replace function public.duty_check(p_section uuid, p_day date, p_slot text, p_place text, p_staff uuid, p_status text, p_sub uuid default null, p_note text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare s record; r public.duty_log; dd public.duty_due; v_late integer := 0; v_status text := coalesce(p_status, 'present'); v_grace integer; v_self boolean := (p_staff = public.me()); v_name text; t uuid;
begin
  select * into s from public.sections where id = p_section;
  if s.id is null or s.school_id <> public.my_school() then raise exception 'section not found'; end if;
  if not (v_self or public.duty_manager(p_section)) then raise exception 'no permission'; end if;
  if p_day > (now() at time zone 'Asia/Riyadh')::date then raise exception 'future day'; end if;
  if p_status = 'clear' then
    delete from public.duty_log where section_id = p_section and day = p_day and slot = p_slot and place = coalesce(p_place,'') and staff_id = p_staff;
    return null;
  end if;
  select * into dd from public.duty_due where section_id = p_section and day = p_day and slot = p_slot and place = coalesce(p_place,'') and staff_id = p_staff;
  v_grace := coalesce(nullif(s.duty -> 'track' ->> 'grace', '')::int, 5);
  if dd.id is not null and v_status in ('present', 'late') then
    v_late := greatest(0, floor(extract(epoch from (now() - dd.due_at)) / 60)::int);
    if v_self and v_late > v_grace then v_status := 'late'; elsif v_self then v_status := 'present'; end if;
    if not v_self then v_late := case when v_status = 'late' then v_late else 0 end; end if;
  end if;
  insert into public.duty_log(school_id, section_id, day, slot, place, staff_id, status, sub_staff, note, by_staff, at, due_at, late_min)
  values (s.school_id, p_section, p_day, p_slot, coalesce(p_place,''), p_staff, v_status, p_sub, coalesce(p_note,''), public.me(), now(), dd.due_at, v_late)
  on conflict (section_id, day, slot, place, staff_id) do update set status = excluded.status, sub_staff = excluded.sub_staff, note = excluded.note, by_staff = excluded.by_staff, at = now(), due_at = excluded.due_at, late_min = excluded.late_min
  returning * into r;
  -- إشعار التأخر
  begin
    if v_self and v_status = 'late' and coalesce((s.duty -> 'track' ->> 'on')::boolean, false) and coalesce(s.duty -> 'track' ->> 'notifyLate', 'true') <> 'false' then
      v_name := coalesce((select full_name from public.staff where id = p_staff), '');
      perform public.notif_push(s.school_id, p_staff, 'duty', 'تأخر في ' || coalesce(nullif(dd.label, ''), 'الإشراف'),
        'سُجّل تواجدك ' || public.duty_hm(now()) || ' والموعد ' || public.duty_hm(dd.due_at) || ' — تأخر ' || v_late || ' دقيقة.', '#/my', null);
      for t in select * from public.duty_targets(p_section) loop
        perform public.notif_push(s.school_id, t, 'duty', 'تأخر مشرف: ' || v_name, coalesce(nullif(dd.label, ''), 'إشراف') || ' — الموعد ' || public.duty_hm(dd.due_at) || ' وسجّل ' || public.duty_hm(now()) || ' (تأخر ' || v_late || ' د)', '#/duty', null);
      end loop;
    end if;
  exception when others then raise warning 'duty notif: %', sqlerrm; end;
  return to_jsonb(r);
end $$;
grant execute on function public.duty_check(uuid, date, text, text, uuid, text, uuid, text) to authenticated;

-- 4) المسح الدوري كل دقيقة: تذكير قبل الموعد، تنبيه تأخر، تنبيه عدم التسجيل
create or replace function public.duty_sweep() returns integer language plpgsql security definer set search_path = public as $$
declare d record; tr jsonb; v_grace integer; v_rem integer; n integer := 0; t uuid; v_name text; v_cov boolean;
begin
  for d in select du.*, s.duty -> 'track' as tr from public.duty_due du join public.sections s on s.id = du.section_id
    where du.day = (now() at time zone 'Asia/Riyadh')::date and coalesce((s.duty -> 'track' ->> 'on')::boolean, false) and du.miss_at is null and du.ok_at is null loop
    tr := d.tr; v_grace := coalesce(nullif(tr ->> 'grace', '')::int, 5); v_rem := coalesce(nullif(tr ->> 'remind', '')::int, 3);
    select exists (select 1 from public.duty_log l where l.section_id = d.section_id and l.day = d.day and l.slot = d.slot and l.place = d.place and l.staff_id = d.staff_id and l.status <> 'absent') into v_cov;
    if v_cov then update public.duty_due set ok_at = now() where id = d.id; continue; end if;
    v_name := coalesce((select full_name from public.staff where id = d.staff_id), '');
    begin
      if d.rem_at is null and v_rem > 0 and now() >= d.due_at - make_interval(mins => v_rem) and now() < d.due_at + make_interval(mins => v_grace) and coalesce(tr ->> 'notifyRemind', 'true') <> 'false' then
        perform public.notif_push(d.school_id, d.staff_id, 'duty', 'تذكير: ' || coalesce(nullif(d.label, ''), 'الإشراف'), 'موعدك ' || public.duty_hm(d.due_at) || ' — سجّل تواجدك من صفحتك عند وصولك.', '#/my', null);
        update public.duty_due set rem_at = now() where id = d.id; n := n + 1;
      end if;
      if d.late_at is null and now() >= d.due_at + make_interval(mins => v_grace) and now() < d.end_at then
        if coalesce(tr ->> 'notifyLate', 'true') <> 'false' then
          perform public.notif_push(d.school_id, d.staff_id, 'duty', 'لم يُسجَّل تواجدك: ' || coalesce(nullif(d.label, ''), 'الإشراف'), 'تجاوز الموعد ' || public.duty_hm(d.due_at) || ' ولم يُسجَّل تواجدك. سجّله الآن من صفحتك.', '#/my', null);
          for t in select * from public.duty_targets(d.section_id) loop
            perform public.notif_push(d.school_id, t, 'duty', 'لم يسجّل بعد: ' || v_name, coalesce(nullif(d.label, ''), 'إشراف') || ' — الموعد ' || public.duty_hm(d.due_at), '#/duty', null);
          end loop;
        end if;
        update public.duty_due set late_at = now() where id = d.id; n := n + 1;
      end if;
      if now() >= d.end_at then
        if coalesce(tr ->> 'notifyMiss', 'true') <> 'false' then
          perform public.notif_push(d.school_id, d.staff_id, 'duty', 'لم يُسجَّل التزامك: ' || coalesce(nullif(d.label, ''), 'الإشراف'), 'انتهى الوقت ' || public.duty_hm(d.end_at) || ' دون تسجيل تواجدك. قد تُرفع مساءلة بحسب قرار الإدارة.', '#/my', null);
          for t in select * from public.duty_targets(d.section_id) loop
            perform public.notif_push(d.school_id, t, 'duty', 'عدم التزام: ' || v_name, coalesce(nullif(d.label, ''), 'إشراف') || ' — لم يسجّل حتى ' || public.duty_hm(d.end_at) || '. يمكن إعداد نموذج مساءلة من «الإشراف والمناوبة ← العدالة والالتزام».', '#/duty', null);
          end loop;
        end if;
        update public.duty_due set miss_at = now() where id = d.id; n := n + 1;
      end if;
    exception when others then raise warning 'duty_sweep: %', sqlerrm; end;
  end loop;
  return n;
end $$;
revoke all on function public.duty_sweep() from public, anon, authenticated;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    begin perform cron.unschedule('duty_sweep'); exception when others then null; end;
    perform cron.schedule('duty_sweep', '* * * * *', 'select public.duty_sweep()');
  end if;
exception when others then raise warning 'cron: %', sqlerrm; end $$;

-- 5) نموذج المساءلة
create or replace function public.acct_manager() returns boolean language sql stable security definer set search_path = public as $$
  select public.is_owner() or public.has_module('supervision') or public.has_module('attendance')
$$;
grant execute on function public.acct_manager() to authenticated;

create table if not exists public.accountability (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  section_id uuid references public.sections(id) on delete set null,
  staff_id uuid not null references public.staff(id) on delete cascade,
  subject text not null default '', items jsonb not null default '[]'::jsonb, source jsonb not null default '{}'::jsonb,
  t_nid text not null default '', t_spec text not null default '', stage text not null default '',
  reporter_name text not null default '', reporter_role text not null default '',
  incident_date date,
  status text not null default 'draft' check (status in ('draft', 'sent', 'answered', 'decided')),
  statement text not null default '', statement_at timestamptz, signed boolean not null default false,
  action jsonb not null default '{"kinds":[],"other":""}'::jsonb, principal_opinion text not null default '',
  decided_at timestamptz, decided_by uuid references public.staff(id) on delete set null,
  created_by uuid references public.staff(id) on delete set null default public.me(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists acct_staff on public.accountability(staff_id, created_at desc);
create index if not exists acct_school on public.accountability(school_id, created_at desc);
alter table public.accountability enable row level security;
drop policy if exists ac_read on public.accountability;
drop policy if exists ac_ins on public.accountability;
drop policy if exists ac_upd on public.accountability;
drop policy if exists ac_del on public.accountability;
create policy ac_read on public.accountability for select using (school_id = public.my_school() and (public.acct_manager() or (staff_id = public.me() and status <> 'draft')));
create policy ac_ins on public.accountability for insert with check (school_id = public.my_school() and public.acct_manager());
create policy ac_upd on public.accountability for update using (school_id = public.my_school() and public.acct_manager()) with check (school_id = public.my_school() and public.acct_manager());
create policy ac_del on public.accountability for delete using (school_id = public.my_school() and public.acct_manager());
grant select, insert, update, delete on public.accountability to authenticated;
create or replace function public.acct_touch() returns trigger language plpgsql as $$ begin new.updated_at := now(); return new; end $$;
drop trigger if exists acct_touch on public.accountability;
create trigger acct_touch before update on public.accountability for each row execute function public.acct_touch();

-- إرسال النموذج للمعلم (إشعار)
create or replace function public.acct_send(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
declare a public.accountability;
begin
  if not public.acct_manager() then raise exception 'no permission'; end if;
  select * into a from public.accountability where id = p_id and school_id = public.my_school();
  if a.id is null then raise exception 'not found'; end if;
  update public.accountability set status = case when status in ('draft') then 'sent' else status end where id = p_id;
  perform public.notif_push(a.school_id, a.staff_id, 'acct', 'نموذج مساءلة بانتظار إفادتك', coalesce(nullif(a.subject, ''), 'مساءلة') || ' — يرجى كتابة إفادتك والتوقيع من صفحتك.', '#/my', public.me());
end $$;
grant execute on function public.acct_send(uuid) to authenticated;

-- إفادة المعلم وتوقيعه
create or replace function public.acct_answer(p_id uuid, p_statement text) returns void language plpgsql security definer set search_path = public as $$
declare a public.accountability; t uuid;
begin
  select * into a from public.accountability where id = p_id and school_id = public.my_school() and staff_id = public.me();
  if a.id is null or a.status not in ('sent', 'answered') then raise exception 'not found'; end if;
  update public.accountability set statement = left(coalesce(p_statement, ''), 4000), statement_at = now(), signed = true, status = 'answered' where id = p_id;
  begin
    perform public.notif_push(a.school_id, a.created_by, 'acct', 'إفادة معلم على نموذج مساءلة', (select full_name from public.staff where id = a.staff_id) || ' — ' || coalesce(nullif(a.subject, ''), 'مساءلة'), '#/accountability', null);
  exception when others then null; end;
end $$;
grant execute on function public.acct_answer(uuid, text) to authenticated;
revoke all on function public.acct_send(uuid), public.acct_answer(uuid, text) from anon;
