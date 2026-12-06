-- النطاق: عام
-- 132: تسليمات المهام الأدائية من الطلاب (رابط الفصل برمز ولي الأمر أو رمز الطالب) — نصوص وروابط وصور مضغوطة صغيرة فقط، بلا ملفات كبيرة (لا أثر على الحدّ المجاني)
-- إضافة فقط: جدول جديد + دوال جديدة + إضافة مفتاح id لـ perf في parent_plan + حفظ due_date في request_perf_task. لا تعديل بيانات.
-- الإعدادات (schools.settings): perfSubmit (افتراضي true) · perfImages (افتراضي true) · perfKeepDays (افتراضي 120)

create table if not exists public.perf_submissions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  entry_id uuid not null references public.plan_entries(id) on delete cascade,
  class_id uuid not null,
  student_id uuid references public.students(id) on delete set null,
  student_name text not null,
  student_info text,
  kind text not null check (kind in ('link','text','image')),
  content text,
  img text,
  late boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists perf_sub_entry_idx on public.perf_submissions (entry_id, created_at desc);
create index if not exists perf_sub_school_idx on public.perf_submissions (school_id, created_at);
alter table public.perf_submissions enable row level security;
-- لا سياسات: الوصول عبر الدوال فقط

-- موعد انتهاء المهمة: due_date (إن حُدّد) وإلا نهاية أسبوع الخطة
create or replace function public.perf_deadline(p_task jsonb, p_start date)
returns date language sql immutable as $$
  select case when p_task->>'due_date' ~ '^\d{4}-\d{2}-\d{2}$' then (p_task->>'due_date')::date else p_start + 6 end
$$;

-- سياق الدخول: رمز ولي الأمر + الفصل، أو رمز الطالب، أو جلسة حساب ولي الأمر (p_code='F:<student>')
create or replace function public.perf_ctx(p_token text, p_class uuid, p_code text, out o_school uuid, out o_class uuid, out o_student uuid, out o_ok boolean)
language plpgsql stable security definer set search_path = public as $$
declare s record; c record; a public.parent_accounts; sid uuid;
begin
  o_ok := false;
  if coalesce(p_code, '') like 'F:%' then
    begin sid := substr(p_code, 3)::uuid; exception when others then return; end;
    a := public.fam_acc(p_token);
    if a.id is null or not public.fam_kid(a, sid) then return; end if;
    select st.id, st.school_id, st.class_id into s from public.students st where st.id = sid and st.active;
    if s.id is null then return; end if;
    o_school := s.school_id; o_class := s.class_id; o_student := s.id; o_ok := true; return;
  end if;
  if coalesce(p_code, '') <> '' then
    select st.id, st.school_id, st.class_id into s from public.student_codes sc join public.students st on st.id = sc.student_id where sc.code = p_code and sc.active and st.active;
    if s.id is null then return; end if;
    o_school := s.school_id; o_class := s.class_id; o_student := s.id; o_ok := true; return;
  end if;
  select school_id into o_school from public.parent_links where token = p_token and active;
  if o_school is null then return; end if;
  select cl.id, se.school_id into c from public.classes cl join public.sections se on se.id = cl.section_id where cl.id = p_class;
  if c.id is null or c.school_id <> o_school then return; end if;
  o_class := c.id; o_ok := true;
end $$;
revoke execute on function public.perf_ctx(text, uuid, text) from public, anon, authenticated;

-- المهام المتاحة للفصل (الجارية والمنتهية حديثاً) + كشف الطلاب
create or replace function public.perf_tasks_public(p_token text, p_class uuid default null, p_code text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare x record; tz date := (now() at time zone 'Asia/Riyadh')::date; st jsonb; on_ boolean; imgs boolean; keep int;
begin
  select * into x from public.perf_ctx(p_token, p_class, p_code);
  if not coalesce(x.o_ok, false) then raise exception 'الرابط غير صالح أو متوقف'; end if;
  select coalesce((settings->>'perfSubmit')::boolean, true), coalesce((settings->>'perfImages')::boolean, true), coalesce((settings->>'perfKeepDays')::int, 120)
    into on_, imgs, keep from public.schools where id = x.o_school;
  if not coalesce(on_, true) then return jsonb_build_object('enabled', false, 'tasks', '[]'::jsonb, 'students', '[]'::jsonb); end if;
  return jsonb_build_object(
    'enabled', true, 'images', coalesce(imgs, true), 'today', tz,
    'class', (select jsonb_build_object('id', cl.id, 'name', cl.name) from public.classes cl where cl.id = x.o_class),
    'student', case when x.o_student is null then null else (select jsonb_build_object('id', s.id, 'name', s.full_name) from public.students s where s.id = x.o_student) end,
    'students', case when x.o_student is not null then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.full_name) order by s.full_name) from public.students s where s.class_id = x.o_class and s.active), '[]') end,
    'tasks', coalesce((select jsonb_agg(t order by t.deadline desc, t.subject) from (
        select e.id, sb.name as subject, e.perf_task->>'text' as text, e.perf_task->>'type' as type, e.perf_task->>'due' as due,
               public.perf_deadline(e.perf_task, w.start_date) as deadline, w.word as week, w.start_date as week_start,
               public.perf_deadline(e.perf_task, w.start_date) < tz as expired,
               (select count(*) from public.perf_submissions ps where ps.entry_id = e.id and x.o_student is not null and ps.student_id = x.o_student) as mine
          from public.plan_entries e join public.weeks w on w.id = e.week_id join public.subjects sb on sb.id = e.subject_id
         where e.class_id = x.o_class and e.subject_id is not null and btrim(coalesce(e.perf_task->>'text', '')) <> ''
           and (w.status = 'published' or e.status = 'approved') and public.perf_deadline(e.perf_task, w.start_date) >= tz - 60) t), '[]'));
end $$;
grant execute on function public.perf_tasks_public(text, uuid, text) to anon, authenticated;

-- تسليم مهمة (بلا حساب): الاسم من الكشف أو مكتوب، مع حدود حجم وعدد
create or replace function public.perf_submit(p_token text, p_class uuid, p_code text, p_entry uuid, p_student uuid, p_name text, p_info text, p_kind text, p_content text, p_img text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare x record; e record; w record; nm text; tz date := (now() at time zone 'Asia/Riyadh')::date; on_ boolean; imgs boolean; sid uuid; late_ boolean; cnt int;
begin
  select * into x from public.perf_ctx(p_token, p_class, p_code);
  if not coalesce(x.o_ok, false) then raise exception 'الرابط غير صالح أو متوقف'; end if;
  select coalesce((settings->>'perfSubmit')::boolean, true), coalesce((settings->>'perfImages')::boolean, true) into on_, imgs from public.schools where id = x.o_school;
  if not coalesce(on_, true) then raise exception 'استلام المهام الأدائية متوقف حالياً'; end if;
  select pe.* into e from public.plan_entries pe where pe.id = p_entry and pe.class_id = x.o_class;
  if e.id is null or btrim(coalesce(e.perf_task->>'text', '')) = '' then raise exception 'المهمة غير موجودة'; end if;
  select * into w from public.weeks where id = e.week_id;
  if not (w.status = 'published' or e.status = 'approved') then raise exception 'المهمة غير منشورة بعد'; end if;
  if p_kind not in ('link','text','image') then raise exception 'نوع غير صالح'; end if;
  -- الطالب: من رمز الدخول، أو من الكشف (يجب أن يكون في الفصل)، أو اسم مكتوب
  sid := x.o_student;
  if sid is null and p_student is not null then
    if not exists (select 1 from public.students s where s.id = p_student and s.class_id = x.o_class and s.active) then raise exception 'الطالب ليس في هذا الفصل'; end if;
    sid := p_student;
  end if;
  nm := btrim(coalesce(p_name, ''));
  if sid is not null then select full_name into nm from public.students where id = sid; end if;
  if nm = '' or length(nm) > 80 then raise exception 'اكتب اسم الطالب'; end if;
  if length(coalesce(p_info, '')) > 200 then raise exception 'البيانات أطول من المسموح'; end if;
  if p_kind = 'link' then
    if coalesce(p_content, '') !~* '^https?://' or length(p_content) > 600 then raise exception 'أدخل رابطاً صحيحاً يبدأ بـ https://'; end if;
  elsif p_kind = 'text' then
    if btrim(coalesce(p_content, '')) = '' or length(p_content) > 1500 then raise exception 'النص فارغ أو أطول من ١٥٠٠ حرف'; end if;
  else
    if not coalesce(imgs, true) then raise exception 'رفع الصور متوقف'; end if;
    if coalesce(p_img, '') !~ '^data:image/(jpeg|png|webp);base64,' or length(p_img) > 280000 then raise exception 'الصورة غير صالحة أو كبيرة (الحد ٢٠٠ كيلوبايت تقريباً)'; end if;
  end if;
  -- حدود: ٣ تسليمات لكل طالب في المهمة، و٤٠٠ للمهمة كلها
  select count(*) into cnt from public.perf_submissions where entry_id = e.id and ((sid is not null and student_id = sid) or (sid is null and student_name = nm));
  if cnt >= 3 then raise exception 'وصلتَ للحد الأقصى من التسليمات لهذه المهمة (٣)'; end if;
  if (select count(*) from public.perf_submissions where entry_id = e.id) >= 400 then raise exception 'اكتمل العدد المسموح لهذه المهمة'; end if;
  late_ := public.perf_deadline(e.perf_task, w.start_date) < tz;
  insert into public.perf_submissions (school_id, entry_id, class_id, student_id, student_name, student_info, kind, content, img, late)
    values (x.o_school, e.id, x.o_class, sid, nm, nullif(btrim(coalesce(p_info, '')), ''), p_kind, case when p_kind = 'image' then null else btrim(p_content) end, case when p_kind = 'image' then p_img end, late_);
  return jsonb_build_object('ok', true, 'late', late_);
end $$;
grant execute on function public.perf_submit(text, uuid, text, uuid, uuid, text, text, text, text, text) to anon, authenticated;

-- ===== جهة الموظفين =====
-- المهام وعدد التسليمات: المالك/المراجع يرون الكل، والمعلم مهامه فقط. يحذف التسليمات الأقدم من مدة الاحتفاظ.
create or replace function public.perf_sub_overview(p_days int default 70)
returns jsonb language plpgsql security definer set search_path = public as $$
declare sch uuid := public.my_school(); tz date := (now() at time zone 'Asia/Riyadh')::date; keep int;
begin
  if sch is null then raise exception 'no permission'; end if;
  select coalesce((settings->>'perfKeepDays')::int, 120) into keep from public.schools where id = sch;
  delete from public.perf_submissions where school_id = sch and created_at < now() - make_interval(days => greatest(coalesce(keep, 120), 14));
  return coalesce((select jsonb_agg(t order by t.deadline desc, t.class, t.subject) from (
    select e.id, cl.name as class, sb.name as subject, e.perf_task->>'text' as text, e.perf_task->>'type' as type, e.perf_task->>'due' as due,
           public.perf_deadline(e.perf_task, w.start_date) as deadline, public.perf_deadline(e.perf_task, w.start_date) < tz as expired,
           w.word as week, e.teacher_id, (select s.full_name from public.staff s where s.id = e.teacher_id) as teacher,
           (select count(*) from public.perf_submissions ps where ps.entry_id = e.id) as n,
           (select max(ps.created_at) from public.perf_submissions ps where ps.entry_id = e.id) as last_at
      from public.plan_entries e join public.weeks w on w.id = e.week_id join public.classes cl on cl.id = e.class_id join public.sections se on se.id = cl.section_id
      join public.subjects sb on sb.id = e.subject_id
     where se.school_id = sch and btrim(coalesce(e.perf_task->>'text', '')) <> '' and w.start_date >= tz - greatest(p_days, 7)
       and (public.is_owner() or e.teacher_id = public.me() or public.has_perm(se.id, 'review'))) t), '[]');
end $$;
revoke execute on function public.perf_sub_overview(int) from public, anon;
grant execute on function public.perf_sub_overview(int) to authenticated;

create or replace function public.perf_sub_entry(p_entry uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare e record; se uuid;
begin
  select pe.* into e from public.plan_entries pe where pe.id = p_entry;
  if e.id is null then raise exception 'المهمة غير موجودة'; end if;
  select cl.section_id into se from public.classes cl where cl.id = e.class_id;
  if not (public.is_owner() or e.teacher_id = public.me() or public.has_perm(se, 'review')) then raise exception 'no permission'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', ps.id, 'name', ps.student_name, 'info', ps.student_info, 'kind', ps.kind, 'content', ps.content, 'img', ps.img, 'late', ps.late, 'at', ps.created_at, 'listed', ps.student_id is not null) order by ps.created_at desc)
    from public.perf_submissions ps where ps.entry_id = p_entry), '[]');
end $$;
revoke execute on function public.perf_sub_entry(uuid) from public, anon;
grant execute on function public.perf_sub_entry(uuid) to authenticated;

create or replace function public.perf_sub_delete(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare e record; se uuid;
begin
  select pe.* into e from public.perf_submissions ps join public.plan_entries pe on pe.id = ps.entry_id where ps.id = p_id;
  if e.id is null then return jsonb_build_object('ok', true); end if;
  select cl.section_id into se from public.classes cl where cl.id = e.class_id;
  if not (public.is_owner() or e.teacher_id = public.me() or public.has_perm(se, 'review')) then raise exception 'no permission'; end if;
  delete from public.perf_submissions where id = p_id;
  return jsonb_build_object('ok', true);
end $$;
revoke execute on function public.perf_sub_delete(uuid) from public, anon;
grant execute on function public.perf_sub_delete(uuid) to authenticated;

-- ===== تعديلان على دالتين قائمتين (إضافة فقط) =====
-- 1) request_perf_task: يحفظ due_date (موعد التسليم كتاريخ) إن أُرسل
create or replace function public.request_perf_task(p_id uuid, p_task jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare e record; sec uuid; priv boolean; t jsonb; keep jsonb; r jsonb;
begin
  select * into e from public.plan_entries where id = p_id;
  if e.id is null then raise exception 'الحصة غير موجودة'; end if;
  sec := public.section_of_week(e.week_id);
  priv := public.is_owner() or public.has_perm(sec, 'review');
  if not (e.teacher_id = public.me() or priv) then raise exception 'هذه الحصة ليست لك'; end if;
  t := jsonb_build_object('type', left(coalesce(p_task->>'type',''), 40), 'text', left(btrim(coalesce(p_task->>'text','')), 600), 'due', left(btrim(coalesce(p_task->>'due','')), 200));
  if coalesce(p_task->>'due_date', '') ~ '^\d{4}-\d{2}-\d{2}$' then t := t || jsonb_build_object('due_date', p_task->>'due_date'); end if;
  if (t->>'text') = '' then raise exception 'اكتب نص المهمة'; end if;
  if priv then
    update public.plan_entries set perf_task = t, updated_by = public.me(), updated_at = now() where id = p_id returning to_jsonb(plan_entries.*) into r;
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

-- 2) parent_plan: يضيف id للمهمة داخل perf (لربط الضغط عليها بنموذج التسليم)
create or replace function public.parent_plan(p_token text, p_class uuid, p_week uuid default null)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
declare sch uuid; c record; w record; wid uuid; tz date := (now() at time zone 'Asia/Riyadh')::date;
begin
  select school_id into sch from public.parent_links where token = p_token and active;
  if sch is null then raise exception 'الرابط غير صالح أو متوقف'; end if;
  select cl.id, cl.name, cl.section_id, s.days, s.school_id into c from public.classes cl join public.sections s on s.id = cl.section_id where cl.id = p_class;
  if not found or c.school_id <> sch then raise exception 'الفصل غير موجود'; end if;
  if p_week is not null then select w0.id into wid from public.weeks w0 where w0.id = p_week and w0.section_id = c.section_id and public.portal_week_ok(w0, sch); end if;
  if wid is null then wid := public.portal_default_week(c.section_id); end if;
  select * into w from public.weeks where id = wid;
  return jsonb_build_object(
    'class', jsonb_build_object('id', c.id, 'name', c.name, 'days', c.days),
    'today', tz,
    'weeks', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'word', x.word, 'start', x.start_date) order by x.start_date)
       from (select distinct on (w1.start_date) w1.id, w1.word, w1.start_date from public.weeks w1 where w1.section_id = c.section_id and public.portal_week_ok(w1, sch) order by w1.start_date, w1.archived) x), '[]'),
    'week', case when wid is null then null else jsonb_build_object('id', w.id, 'word', w.word, 'start', w.start_date, 'holidays', w.holidays) end,
    'entries', coalesce((select jsonb_agg(jsonb_build_object('day', e.day, 'period', e.period, 'subject', sb.name, 'topic', e.topic, 'homework', e.homework, 'note', e.note, 'perf', case when btrim(coalesce(e.perf_task->>'text','')) <> '' then jsonb_build_object('id', e.id, 'type', e.perf_task->>'type', 'text', e.perf_task->>'text', 'due', e.perf_task->>'due') end) order by e.day, e.period)
       from public.plan_entries e join public.subjects sb on sb.id = e.subject_id
       where e.week_id = wid and e.class_id = c.id and e.status = 'approved'), '[]'),
    'notes', coalesce((select jsonb_agg(jsonb_build_object('day', n.day, 'placement', n.placement, 'title', n.title, 'body', n.body) order by n.day nulls last, n.created_at)
       from public.notes n where n.week_id = wid and (n.class_id = c.id or n.class_id is null)), '[]'));
end $function$;
