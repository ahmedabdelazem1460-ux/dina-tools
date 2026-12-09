-- النطاق: عام
-- 157: المساءلات الفورية — إشعار فوري للمعلم عند إرسال المساءلة، ولمتابعي المساءلات (المدير الأكاديمي ومدير المدرسة)
--      عند الإرسال والإفادة والقرار، عبر مشغّل واحد على الجدول. المتابعون في schools.settings.acct.leads (قائمة معرّفات).
--      إضافي فقط: دوال ومشغّل جديدان وإعادة تعريف دوال قائمة، بلا أي تعديل للبيانات.

-- هل أنا من متابعي المساءلات؟
create or replace function public.acct_lead() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select (s.settings -> 'acct' -> 'leads') ? (public.me())::text from public.schools s where s.id = public.my_school()), false)
$$;
grant execute on function public.acct_lead() to authenticated;

create or replace function public.acct_manager() returns boolean language sql stable security definer set search_path = public as $$
  select public.is_owner() or public.has_module('supervision') or public.has_module('attendance') or public.acct_lead()
$$;
grant execute on function public.acct_manager() to authenticated;

-- المتابعون: المحددون في الإعدادات، وإلا مالك المدرسة
create or replace function public.acct_leads(p_school uuid) returns setof uuid language sql stable security definer set search_path = public as $$
  with l as (select jsonb_array_elements_text(coalesce(settings -> 'acct' -> 'leads', '[]'::jsonb)) id from public.schools where id = p_school)
  select s.id from public.staff s where s.school_id = p_school and s.active and (
    s.id::text in (select id from l) or (not exists (select 1 from l) and s.is_owner))
$$;
revoke all on function public.acct_leads(uuid) from public, anon, authenticated;

-- مشغّل الإشعارات (المصدر الوحيد لإشعارات المساءلة)
create or replace function public.acct_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare t text := coalesce(nullif(new.subject, ''), 'مساءلة'); nm text; actor uuid := public.me(); l uuid;
begin
  select full_name into nm from public.staff where id = new.staff_id; nm := coalesce(nm, 'معلم');
  if new.status = 'sent' and (tg_op = 'INSERT' or old.status = 'draft') then
    perform public.notif_push(new.school_id, new.staff_id, 'acct', 'نموذج مساءلة بانتظار إفادتك', t || ' — اكتب إفادتك ووقّع من صفحتك.', '#/my', actor);
    for l in select * from public.acct_leads(new.school_id) loop
      if l <> new.staff_id then perform public.notif_push(new.school_id, l, 'acct', 'مساءلة جديدة: ' || nm, t, '#/accountability', actor); end if;
    end loop;
  elsif tg_op = 'UPDATE' and new.status = 'answered' and (old.status is distinct from 'answered' or old.statement is distinct from new.statement) then
    for l in select distinct x from (select new.created_by x union select * from public.acct_leads(new.school_id)) q where x is not null loop
      if l <> new.staff_id then perform public.notif_push(new.school_id, l, 'acct', 'إفادة معلم على مساءلة: ' || nm, t, '#/accountability', actor); end if;
    end loop;
  elsif tg_op = 'UPDATE' and new.status = 'decided' and old.status is distinct from 'decided' then
    perform public.notif_push(new.school_id, new.staff_id, 'acct', 'صدر القرار في نموذج المساءلة', t, '#/my', actor);
    for l in select * from public.acct_leads(new.school_id) loop
      if l <> new.staff_id then perform public.notif_push(new.school_id, l, 'acct', 'اعتُمد قرار المساءلة: ' || nm, t, '#/accountability', actor); end if;
    end loop;
  end if;
  return new;
exception when others then return new;
end $$;
create or replace trigger acct_notify after insert or update of status, statement on public.accountability for each row execute function public.acct_notify();

-- الإرسال والإفادة بلا إشعار داخلي (المشغّل يتولاه — منعاً للتكرار)
create or replace function public.acct_send(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
declare a public.accountability;
begin
  if not public.acct_manager() then raise exception 'no permission'; end if;
  select * into a from public.accountability where id = p_id and school_id = public.my_school();
  if a.id is null then raise exception 'not found'; end if;
  update public.accountability set status = 'sent' where id = p_id and status = 'draft';
end $$;
grant execute on function public.acct_send(uuid) to authenticated;

create or replace function public.acct_answer(p_id uuid, p_statement text, p_sig text) returns void language plpgsql security definer set search_path = public as $$
declare a public.accountability;
begin
  select * into a from public.accountability where id = p_id and school_id = public.my_school() and staff_id = public.me();
  if a.id is null or a.status not in ('sent', 'answered') then raise exception 'not found'; end if;
  if btrim(coalesce(p_statement, '')) = '' then raise exception 'اكتب إفادتك'; end if;
  update public.accountability set statement = left(p_statement, 4000), statement_at = now(), signed = true,
    t_sig = coalesce(nullif(left(coalesce(p_sig, ''), 400000), ''), t_sig), status = 'answered' where id = p_id;
end $$;
revoke all on function public.acct_answer(uuid, text, text) from public, anon;
grant execute on function public.acct_answer(uuid, text, text) to authenticated;

create or replace function public.acct_answer(p_id uuid, p_statement text) returns void language sql security definer set search_path = public as $$
  select public.acct_answer(p_id, p_statement, null)
$$;
grant execute on function public.acct_answer(uuid, text) to authenticated;
