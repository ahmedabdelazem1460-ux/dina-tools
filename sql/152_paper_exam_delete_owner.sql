-- النطاق: عام
-- حذف الاختبارات الورقية للمالك وحده (سياسة مقيِّدة تُضاف فوق pe_rw — لا تغيّر القراءة ولا الإضافة ولا التعديل، ولا تمس أي بيانات)
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'paper_exams' and policyname = 'pe_del_owner') then
    create policy pe_del_owner on public.paper_exams as restrictive for delete using (public.is_owner());
  end if;
end $$;
