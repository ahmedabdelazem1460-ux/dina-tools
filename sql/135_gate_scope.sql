-- النطاق: عام
-- 135: حارس محصور في قسم/فصول لا تصله إلا أسماء طلاب نطاقه وأقسامه وفصوله (تعديل gate_api فقط — بلا تعديل بيانات).
do $m$
declare d text := pg_get_functiondef('public.gate_api(text,jsonb,text,text)'::regprocedure);
  o1 text := 'from public.students s where s.school_id = sch and s.active), ''[]'');';
  n1 text := 'from public.students s where s.school_id = sch and s.active and (public.gate_can(a, ''call'', s.class_id) or public.gate_can(a, ''leave'', s.class_id) or public.gate_can(a, ''delegates'', s.class_id))), ''[]'');';
  o2 text := 'from public.sections se where se.school_id = sch), ''[]''),';
  n2 text := 'from public.sections se where se.school_id = sch and (exists (select 1 from jsonb_each(a->''perms'') e where jsonb_typeof(e.value) = ''null'') or exists (select 1 from public.classes cx, jsonb_object_keys(a->''perms'') k where cx.section_id = se.id and public.gate_can(a, k, cx.id)))), ''[]''),';
  o3 text := 'and not coalesce(cl.is_test, false)), ''[]''));';
  n3 text := 'and not coalesce(cl.is_test, false) and exists (select 1 from jsonb_object_keys(a->''perms'') k where public.gate_can(a, k, cl.id))), ''[]''));';
begin
  if position(n1 in d) > 0 then return; end if;
  if position(o1 in d) = 0 or position(o2 in d) = 0 or position(o3 in d) = 0 then raise exception 'gate_api: نص غير متوقع'; end if;
  execute replace(replace(replace(d, o1, n1), o2, n2), o3, n3);
end $m$;
