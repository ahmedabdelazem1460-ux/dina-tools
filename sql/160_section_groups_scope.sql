-- النطاق: عام
-- 160: تجميع الأقسام بمرونة يحددها المالك بدل التقسيم الثابت بنين/بنات:
--      (أ) schools.settings.secgroups = [{id,name,sections:[uuid…]}]: الأقسام في مجموعة واحدة يرى منسوبوها بعضهم (مثل الأهلي بنين + العالمي بنين).
--          القسم الذي لا يدخل في أي مجموعة يبقى على السلوك السابق (بنين مع بنين، بنات مع بنات).
--      (ب) schools.settings.xscope = {staff_id: [section_id…]}: منح شخص بعينه أقساماً إضافية محددة (و xsec يبقى لـ«كل الأقسام»).
--      إعادة تعريف sec_ok وsec_staff فقط + دالة sec_same جديدة — بلا أي تعديل للبيانات.

create or replace function public.sec_same(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
  with g as (select coalesce(s.settings -> 'secgroups', '[]'::jsonb) gs from public.schools s where s.id = public.my_school())
  select case
    when a is null or b is null then false
    when a = b then true
    when exists (select 1 from g, jsonb_array_elements(case when jsonb_typeof(g.gs) = 'array' then g.gs else '[]'::jsonb end) x
                 where coalesce(x -> 'sections', '[]'::jsonb) ? a::text or coalesce(x -> 'sections', '[]'::jsonb) ? b::text)
      then exists (select 1 from g, jsonb_array_elements(case when jsonb_typeof(g.gs) = 'array' then g.gs else '[]'::jsonb end) x
                   where coalesce(x -> 'sections', '[]'::jsonb) ? a::text and coalesce(x -> 'sections', '[]'::jsonb) ? b::text)
    else public.sec_gender(a) = public.sec_gender(b) end
$$;
revoke all on function public.sec_same(uuid, uuid) from public, anon;
grant execute on function public.sec_same(uuid, uuid) to authenticated;

-- أقسام إضافية ممنوحة للشخص نفسه
create or replace function public.sec_extra(p_section uuid) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_typeof(s.settings -> 'xscope' -> (public.me())::text) = 'array' and (s.settings -> 'xscope' -> (public.me())::text) ? p_section::text
    from public.schools s where s.id = public.my_school()), false)
$$;
revoke all on function public.sec_extra(uuid) from public, anon;
grant execute on function public.sec_extra(uuid) to authenticated;

create or replace function public.sec_ok(p_section uuid) returns boolean language sql stable security definer set search_path = public as $$
  select p_section is null or public.sec_all() or public.sec_extra(p_section) or exists (
    select 1 from public.memberships m where m.staff_id = public.me() and public.sec_same(m.section_id, p_section))
$$;

create or replace function public.sec_staff() returns setof uuid language sql stable security definer set search_path = public as $$
  select st.id from public.staff st where st.school_id = public.my_school() and (
    public.sec_all() or st.is_owner or st.id = public.me()
    or exists (select 1 from public.memberships m where m.staff_id = st.id and public.sec_ok(m.section_id))
    or (not exists (select 1 from public.memberships m where m.staff_id = st.id)
        and (st.gender is null or st.gender in (select public.sec_gender(m.section_id) from public.memberships m where m.staff_id = public.me()))))
$$;
