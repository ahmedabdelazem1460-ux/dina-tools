-- النطاق: عام
-- 154: تعديل/حذف المهمة الأدائية من نافذة «مهمة أدائية أثناء الأسبوع»: p_task {delete:true} يحذفها
--      (المراجع/المالك مباشرة، والمعلم بطلب اعتماد payload {text:'', delete:true}). لا يعدّل أي بيانات قائمة.
create or replace function public.request_perf_task(p_id uuid, p_task jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare e record; sec uuid; priv boolean; t jsonb; keep jsonb; r jsonb; del boolean := coalesce((p_task->>'delete')::boolean, false);
begin
  select * into e from public.plan_entries where id = p_id;
  if e.id is null then raise exception 'الحصة غير موجودة'; end if;
  sec := public.section_of_week(e.week_id);
  priv := public.is_owner() or public.has_perm(sec, 'review');
  if not (e.teacher_id = public.me() or priv) then raise exception 'هذه الحصة ليست لك'; end if;
  if del then
    t := jsonb_build_object('type', '', 'text', '', 'due', '', 'delete', true);
  else
    t := jsonb_build_object('type', left(coalesce(p_task->>'type',''), 40), 'text', left(btrim(coalesce(p_task->>'text','')), 600), 'due', left(btrim(coalesce(p_task->>'due','')), 200));
    if coalesce(p_task->>'due_date', '') ~ '^\d{4}-\d{2}-\d{2}$' then t := t || jsonb_build_object('due_date', p_task->>'due_date'); end if;
    if (t->>'text') = '' then raise exception 'اكتب نص المهمة'; end if;
  end if;
  if priv then
    update public.plan_entries set perf_task = case when del then null else t end, updated_by = public.me(), updated_at = now() where id = p_id returning to_jsonb(plan_entries.*) into r;
  else
    perform set_config('dina.rpc','1',true);
    keep := (select coalesce(jsonb_agg(x), '[]'::jsonb) from jsonb_array_elements(e.change_requests) x where x->>'kind' <> 'perf');
    update public.plan_entries set change_requests = keep || jsonb_build_array(jsonb_build_object(
      'id', gen_random_uuid()::text, 'kind', 'perf', 'status', 'pending', 'payload', t, 'by', public.me(), 'at', now()))
      where id = p_id returning to_jsonb(plan_entries.*) into r;
  end if;
  return r;
end $$;
grant execute on function public.request_perf_task(uuid, jsonb) to authenticated;

-- اعتماد طلب الحذف يحذف المهمة فعلاً
create or replace function public.decide_entry_change(p_id uuid, p_req text, p_approve boolean, p_note text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare e record; sec uuid; q jsonb; rest jsonb; r jsonb;
begin
  select * into e from public.plan_entries where id = p_id;
  if e.id is null then raise exception 'الحصة غير موجودة'; end if;
  sec := public.section_of_week(e.week_id);
  if not (public.is_owner() or public.has_perm(sec, 'review')) then raise exception 'الاعتماد للمالك أو من يملك صلاحية المراجعة'; end if;
  select x into q from jsonb_array_elements(e.change_requests) x where x->>'id' = p_req limit 1;
  if q is null then raise exception 'الطلب غير موجود أو سبق البت فيه'; end if;
  perform set_config('dina.rpc','1',true);
  rest := (select coalesce(jsonb_agg(x), '[]'::jsonb) from jsonb_array_elements(e.change_requests) x where x->>'id' <> p_req);
  if p_approve then
    if q->>'kind' = 'perf' then
      update public.plan_entries set perf_task = case when coalesce((q->'payload'->>'delete')::boolean, false) then null else (q->'payload') || jsonb_build_object('approved_by', public.me(), 'approved_at', now()) end, change_requests = rest, updated_by = public.me(), updated_at = now() where id = p_id returning to_jsonb(plan_entries.*) into r;
    elsif q->>'kind' = 'exec' then
      update public.plan_entries set exec_status = q->'payload'->>'status', exec_note = coalesce(q->'payload'->>'note',''), exec_by = public.me(), exec_at = now(), change_requests = rest where id = p_id returning to_jsonb(plan_entries.*) into r;
    else raise exception 'نوع طلب غير معروف'; end if;
  else
    update public.plan_entries set change_requests = rest || jsonb_build_array(q || jsonb_build_object('status', 'rejected', 'note', left(btrim(coalesce(p_note,'')), 400), 'decided_by', public.me(), 'decided_at', now())) where id = p_id returning to_jsonb(plan_entries.*) into r;
  end if;
  return r;
end $$;
