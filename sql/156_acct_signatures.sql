-- النطاق: عام
-- 156: نموذج المساءلة الرسمي: توقيع المعلم (صورة)، توصية/رد المدير الأكاديمي بتوقيعه، والقرار النهائي لمدير المدرسة بتوقيعه.
--      المعلم لا يكتب إلا إفادته وتوقيعه (عبر الدالة فقط). إضافي: أعمدة ودالة جديدة، لا يعدّل بيانات.
alter table public.accountability add column if not exists t_sig text;
alter table public.accountability add column if not exists academic jsonb not null default '{}'::jsonb;
alter table public.accountability add column if not exists principal jsonb not null default '{}'::jsonb;

create or replace function public.acct_answer(p_id uuid, p_statement text, p_sig text) returns void language plpgsql security definer set search_path = public as $$
declare a public.accountability;
begin
  select * into a from public.accountability where id = p_id and school_id = public.my_school() and staff_id = public.me();
  if a.id is null or a.status not in ('sent', 'answered') then raise exception 'not found'; end if;
  if btrim(coalesce(p_statement, '')) = '' then raise exception 'اكتب إفادتك'; end if;
  update public.accountability set statement = left(p_statement, 4000), statement_at = now(), signed = true,
    t_sig = coalesce(nullif(left(coalesce(p_sig, ''), 400000), ''), t_sig), status = 'answered' where id = p_id;
  begin
    perform public.notif_push(a.school_id, a.created_by, 'acct', 'إفادة معلم على نموذج مساءلة', (select full_name from public.staff where id = a.staff_id) || ' — ' || coalesce(nullif(a.subject, ''), 'مساءلة'), '#/accountability', public.me());
  exception when others then null; end;
end $$;
revoke all on function public.acct_answer(uuid, text, text) from public, anon;
grant execute on function public.acct_answer(uuid, text, text) to authenticated;
