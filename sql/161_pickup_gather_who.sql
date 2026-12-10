-- النطاق: عام
-- 161: «التجميع الآن» لمن يمنحه المالك: كل مجموعة تجمع في schools.settings.pickup.gather.groups[] لها قائمة who (معرّفات موظفين)
--      يستطيع أصحابها بدء التجمع وإنهاءه لتلك المجموعة وحدها من لوحة البوابة، دون صلاحية تعديل باقي الإعدادات.
--      دالة جديدة فقط — بلا أي تعديل للبيانات.

create or replace function public.pickup_gather_toggle(p_group text, p_start boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare sch uuid := public.my_school(); st jsonb; gs jsonb; g jsonb; idx int := -1; i int; d text := to_char((now() at time zone 'Asia/Riyadh')::date, 'YYYY-MM-DD');
begin
  if public.me() is null or sch is null then raise exception 'no permission'; end if;
  select coalesce(settings, '{}'::jsonb) into st from public.schools where id = sch for update;
  gs := coalesce(st -> 'pickup' -> 'gather' -> 'groups', '[]'::jsonb);
  if jsonb_typeof(gs) <> 'array' then raise exception 'group not found'; end if;
  for i in 0 .. jsonb_array_length(gs) - 1 loop
    if gs -> i ->> 'id' = p_group then idx := i; g := gs -> i; exit; end if;
  end loop;
  if idx < 0 then raise exception 'group not found'; end if;
  if not (public.is_owner() or coalesce(jsonb_typeof(g -> 'who') = 'array' and (g -> 'who') ? (public.me())::text, false)) then raise exception 'no permission'; end if;
  if p_start then
    if jsonb_array_length(coalesce(g -> 'classes', '[]'::jsonb)) = 0 then raise exception 'no classes'; end if;
    g := g || jsonb_build_object('on', d, 'off', '');
  else
    g := g || jsonb_build_object('on', '', 'off', d);
  end if;
  g := g || jsonb_build_object('by', (public.me())::text, 'at', now());
  st := jsonb_set(st, array['pickup', 'gather', 'groups', idx::text], g, false);
  update public.schools set settings = st where id = sch;
  begin
    insert into public.audit_log(staff_id, action, entity, details) values (public.me(), case when p_start then 'gather_on' else 'gather_off' end, 'pickup', jsonb_build_object('group', p_group, 'name', g ->> 'name'));
  exception when others then null; end;
  return st -> 'pickup';
end $$;
revoke all on function public.pickup_gather_toggle(text, boolean) from public, anon;
grant execute on function public.pickup_gather_toggle(text, boolean) to authenticated;
