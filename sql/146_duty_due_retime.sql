-- النطاق: عام
-- عند تغيير التوقيت في اليوم نفسه (توقيت يوم خاص مثلاً) تُحدَّث أوقات استحقاق الإشراف والمناوبة
-- لمن لم يُسجَّل تواجده أو تأخره بعد. التحديث لمسؤول المناوبة فقط (حتى لا يغيّر المعلم موعده بنفسه).
create or replace function public.duty_due_sync(p_section uuid, p_day date, p_rows jsonb) returns integer language plpgsql security definer set search_path = public as $$
declare s record; r jsonb; n integer := 0; v_today date := (now() at time zone 'Asia/Riyadh')::date; d0 timestamptz; v_mgr boolean;
begin
  select * into s from public.sections where id = p_section;
  if s.id is null or s.school_id <> public.my_school() or public.me() is null then raise exception 'section not found'; end if;
  if coalesce((s.duty -> 'track' ->> 'on')::boolean, false) is not true then return 0; end if;
  if p_day < v_today - 1 or p_day > v_today + 1 then return 0; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 600 then raise exception 'bad rows'; end if;
  d0 := (p_day::timestamp) at time zone 'Asia/Riyadh';
  v_mgr := coalesce(public.duty_manager(p_section), false);
  for r in select * from jsonb_array_elements(p_rows) loop
    if (r ->> 'from')::int not between 0 and 1439 or (r ->> 'to')::int not between 1 and 1440 or (r ->> 'to')::int <= (r ->> 'from')::int then continue; end if;
    if not exists (select 1 from public.staff where id = (r ->> 'staff')::uuid and school_id = s.school_id) then continue; end if;
    insert into public.duty_due as du (school_id, section_id, day, slot, place, staff_id, label, cat, due_at, end_at)
    values (s.school_id, p_section, p_day, left(r ->> 'slot', 40), left(coalesce(r ->> 'place', ''), 20), (r ->> 'staff')::uuid, left(coalesce(r ->> 'label', ''), 160), left(coalesce(r ->> 'cat', 'sup'), 12),
      d0 + make_interval(mins => (r ->> 'from')::int), d0 + make_interval(mins => (r ->> 'to')::int))
    on conflict (section_id, day, slot, place, staff_id) do update
      set due_at = excluded.due_at, end_at = excluded.end_at, label = excluded.label,
          rem_at = case when du.due_at is distinct from excluded.due_at then null else du.rem_at end
      where v_mgr and p_day >= v_today and du.ok_at is null and du.late_at is null and du.miss_at is null
        and (du.due_at, du.end_at) is distinct from (excluded.due_at, excluded.end_at);
    if found then n := n + 1; end if;
  end loop;
  return n;
end $$;
revoke all on function public.duty_due_sync(uuid, date, jsonb) from public, anon;
grant execute on function public.duty_due_sync(uuid, date, jsonb) to authenticated;
