-- النطاق: عام
-- المكتبة التفاعلية: تقرأ صفحة الطلاب (library.html) اسم المدرسة وإعدادات المكتبة فقط، بلا دخول.
create or replace function public.library_public(p_school uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', s.name, 'cfg', coalesce(s.settings->'library', '{}'::jsonb))
  from public.schools s where s.id = p_school
$$;
revoke all on function public.library_public(uuid) from public;
grant execute on function public.library_public(uuid) to anon, authenticated;
