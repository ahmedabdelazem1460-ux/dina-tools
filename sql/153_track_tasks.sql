-- النطاق: عام
-- 153: مركز المتابعة الذكية — المهام والتكاليف الرسمية (إسناد، أولوية، موعد، مرفقات، إقرار استلام بالتوقيع، إنجاز بالشواهد، اعتماد/إعادة، سجل زمني)
--      + «متابعة الموظفين» تحسب الخطة ليوم حصتها في أسبوعها لا لوقت إدخالها (المُدخلة مبكراً تُحسب لأسبوعها وتُعلَّم «مبكراً»)
--      إضافي فقط: جداول ودوال جديدة + إعادة تعريف staff_work، ولا يعدّل أي بيانات قائمة.

create table if not exists public.staff_tasks (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null, section_id uuid, no integer,
  kind text not null default 'task', title text not null default '', body text not null default '',
  priority text not null default 'normal', due_at timestamptz, week_id uuid,
  link jsonb not null default '{}'::jsonb, files jsonb not null default '[]'::jsonb, opts jsonb not null default '{}'::jsonb,
  status text not null default 'open', created_by uuid, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists staff_tasks_school on public.staff_tasks(school_id, created_at desc);

create table if not exists public.staff_task_people (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.staff_tasks(id) on delete cascade,
  school_id uuid not null, staff_id uuid not null,
  status text not null default 'new', progress integer not null default 0,
  seen_at timestamptz, ack_at timestamptz, ack_sig text, reply text not null default '', files jsonb not null default '[]'::jsonb,
  done_at timestamptz, late_reason text not null default '', reviewed_at timestamptz, reviewed_by uuid, review_note text not null default '', rating smallint,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (task_id, staff_id));
create index if not exists stp_staff on public.staff_task_people(staff_id);

create table if not exists public.staff_task_log (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.staff_tasks(id) on delete cascade,
  school_id uuid not null, staff_id uuid, by_staff uuid, action text not null, note text not null default '', at timestamptz not null default now());
create index if not exists stl_task on public.staff_task_log(task_id, at);

-- من يدير المهام: المالك، ومن مُنح «track»، ومن اختاره المالك في الإعدادات
create or replace function public.track_mgr() returns boolean language sql stable security definer set search_path = public as $$
  select public.is_owner() or public.has_module('track') or exists (select 1 from public.schools s where s.id = public.my_school()
    and coalesce(s.settings -> 'track' -> 'mgr', '[]'::jsonb) ? (public.me())::text)
$$;
revoke all on function public.track_mgr() from public, anon;
grant execute on function public.track_mgr() to authenticated;

create or replace function public.task_visible(p_task uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff_tasks t where t.id = p_task and t.school_id = public.my_school()
    and (public.is_owner() or t.created_by = public.me() or exists (select 1 from public.staff_task_people p where p.task_id = t.id and p.staff_id = public.me())))
$$;
create or replace function public.task_editor(p_task uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff_tasks t where t.id = p_task and t.school_id = public.my_school() and public.track_mgr() and (public.is_owner() or t.created_by = public.me()))
$$;
revoke all on function public.task_visible(uuid) from public, anon; grant execute on function public.task_visible(uuid) to authenticated;
revoke all on function public.task_editor(uuid) from public, anon; grant execute on function public.task_editor(uuid) to authenticated;

-- الرقم التسلسلي للتكليف داخل المدرسة
create or replace function public.trg_task_no() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.no is null then select coalesce(max(no), 0) + 1 into new.no from public.staff_tasks where school_id = new.school_id; end if;
  return new;
end $$;
create trigger staff_tasks_no before insert on public.staff_tasks for each row execute function public.trg_task_no();

alter table public.staff_tasks enable row level security;
alter table public.staff_task_people enable row level security;
alter table public.staff_task_log enable row level security;
-- القراءة بشروط مباشرة (لا بدالة) حتى يعمل الإدراج مع الإرجاع insert … returning
create policy st_read on public.staff_tasks for select using (school_id = public.my_school() and (public.is_owner() or created_by = public.me()
  or exists (select 1 from public.staff_task_people p where p.task_id = staff_tasks.id and p.staff_id = public.me())));
create policy st_ins on public.staff_tasks for insert with check (school_id = public.my_school() and public.track_mgr() and created_by = public.me());
create policy st_upd on public.staff_tasks for update using (public.task_editor(id)) with check (school_id = public.my_school());
create policy st_del on public.staff_tasks for delete using (public.task_editor(id));

create policy stp_read on public.staff_task_people for select using (school_id = public.my_school() and (staff_id = public.me() or public.task_editor(task_id) or public.is_owner()));
create policy stp_ins on public.staff_task_people for insert with check (school_id = public.my_school() and public.task_editor(task_id)
  and exists (select 1 from public.staff s where s.id = staff_id and s.school_id = public.my_school()));
create policy stp_upd on public.staff_task_people for update using (public.task_editor(task_id)) with check (school_id = public.my_school());
create policy stp_del on public.staff_task_people for delete using (public.task_editor(task_id));

create policy stl_read on public.staff_task_log for select using (public.task_editor(task_id) or (school_id = public.my_school() and staff_id = public.me()) or public.is_owner());
create policy stl_ins on public.staff_task_log for insert with check (school_id = public.my_school() and by_staff = public.me() and public.task_editor(task_id));

grant select, insert, update, delete on public.staff_tasks, public.staff_task_people, public.staff_task_log to authenticated;

-- إجراءات المُكلَّف على تكليفه فقط: اطلاع، إقرار استلام بالتوقيع، نسبة إنجاز، رد/شواهد، إنجاز (مع سبب التأخر)، استيضاح، طلب تمديد
create or replace function public.task_act(p_id uuid, p_action text, p_data jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.staff_task_people; t public.staff_tasks; v_note text := left(coalesce(p_data ->> 'note', ''), 4000); v_msg text;
begin
  select * into r from public.staff_task_people where id = p_id;
  if r.id is null or r.staff_id is distinct from public.me() then raise exception 'not allowed'; end if;
  select * into t from public.staff_tasks where id = r.task_id;
  if t.status <> 'open' and p_action not in ('seen') then raise exception 'task closed'; end if;
  if p_action = 'seen' then
    update public.staff_task_people set seen_at = coalesce(seen_at, now()), status = case when status = 'new' then 'seen' else status end, updated_at = now() where id = p_id;
    if r.seen_at is null then insert into public.staff_task_log(task_id, school_id, staff_id, by_staff, action) values (t.id, t.school_id, r.staff_id, r.staff_id, 'seen'); end if;
  elsif p_action = 'ack' then
    if coalesce(p_data ->> 'sig', '') = '' and coalesce((t.opts ->> 'sign')::boolean, false) then raise exception 'signature required'; end if;
    update public.staff_task_people set ack_at = now(), ack_sig = nullif(left(coalesce(p_data ->> 'sig', ''), 400000), ''), seen_at = coalesce(seen_at, now()),
      status = case when status in ('new', 'seen') then 'seen' else status end, updated_at = now() where id = p_id;
    insert into public.staff_task_log(task_id, school_id, staff_id, by_staff, action, note) values (t.id, t.school_id, r.staff_id, r.staff_id, 'ack', v_note); v_msg := 'أقرّ باستلام التكليف';
  elsif p_action = 'progress' then
    update public.staff_task_people set progress = greatest(0, least(100, coalesce((p_data ->> 'n')::int, progress))), status = case when status in ('new', 'seen', 'returned') then 'progress' else status end,
      seen_at = coalesce(seen_at, now()), updated_at = now() where id = p_id;
    insert into public.staff_task_log(task_id, school_id, staff_id, by_staff, action, note) values (t.id, t.school_id, r.staff_id, r.staff_id, 'progress', coalesce(p_data ->> 'n', '') || '%' || case when v_note <> '' then ' — ' || v_note else '' end);
  elsif p_action = 'done' then
    if coalesce((t.opts ->> 'evidence')::boolean, false) and jsonb_array_length(coalesce(p_data -> 'files', r.files, '[]'::jsonb)) = 0 and v_note = '' then raise exception 'evidence required'; end if;
    if t.due_at is not null and now() > t.due_at and coalesce(p_data ->> 'late', '') = '' then raise exception 'late reason required'; end if;
    update public.staff_task_people set status = case when coalesce((t.opts ->> 'approve')::boolean, true) then 'done' else 'approved' end, progress = 100, done_at = now(), reply = v_note,
      files = coalesce(p_data -> 'files', files), late_reason = left(coalesce(p_data ->> 'late', ''), 2000), seen_at = coalesce(seen_at, now()), updated_at = now() where id = p_id;
    insert into public.staff_task_log(task_id, school_id, staff_id, by_staff, action, note) values (t.id, t.school_id, r.staff_id, r.staff_id, 'done', v_note); v_msg := 'أنجز التكليف';
  elsif p_action in ('ask', 'extend') then
    if v_note = '' then raise exception 'note required'; end if;
    insert into public.staff_task_log(task_id, school_id, staff_id, by_staff, action, note) values (t.id, t.school_id, r.staff_id, r.staff_id, p_action, v_note);
    v_msg := case when p_action = 'ask' then 'استيضاح بشأن التكليف' else 'طلب تمديد موعد التكليف' end;
  else raise exception 'bad action'; end if;
  if v_msg is not null and t.created_by is not null and t.created_by <> r.staff_id then
    begin perform public.notif_push(t.school_id, t.created_by, 'system', v_msg || ': ' || t.title,
      coalesce((select full_name from public.staff where id = r.staff_id), '') || case when v_note <> '' then ' — ' || left(v_note, 200) else '' end, '#/track', r.staff_id);
    exception when others then null; end;
  end if;
  select * into r from public.staff_task_people where id = p_id;
  return to_jsonb(r);
end $$;
revoke all on function public.task_act(uuid, text, jsonb) from public, anon;
grant execute on function public.task_act(uuid, text, jsonb) to authenticated;

create or replace function public.staff_work(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_s uuid := public.my_school();
  t0 timestamptz := (p_from::timestamp at time zone 'Asia/Riyadh');
  t1 timestamptz := ((p_to + 1)::timestamp at time zone 'Asia/Riyadh');
begin
  if not public.is_owner() then raise exception 'no permission'; end if;
  if p_to < p_from or p_to - p_from > 400 then raise exception 'bad range'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('s', s, 'c', c, 'd', d, 'n', n, 'l', l) order by d, s, c) from (
    select s, c, (at at time zone 'Asia/Riyadh')::date d, count(*) n, (array_agg(l order by at desc))[1:6] l from (
      -- الخطة تُحسب ليوم الحصة نفسه في أسبوعها (لا لوقت الإدخال)، والمُدخلة قبل بداية أسبوعها تُعلَّم «مبكراً»
      select pe.teacher_id s, 'plan' c, ((w.start_date + pe.day)::timestamp + time '09:00') at time zone 'Asia/Riyadh' at,
          case when pe.submitted_at < (w.start_date::timestamp at time zone 'Asia/Riyadh') then '⏩ مبكراً · ' else '' end || coalesce(nullif(pe.topic, ''), 'حصة') l
        from public.plan_entries pe join public.weeks w on w.id = pe.week_id join public.sections se on se.id = w.section_id
        where se.school_id = v_s and pe.submitted_at is not null and w.start_date + pe.day >= p_from and w.start_date + pe.day <= p_to
      union all select pe.exec_by, 'exec', pe.exec_at, coalesce(nullif(pe.topic, ''), 'تنفيذ حصة')
        from public.plan_entries pe join public.weeks w on w.id = pe.week_id join public.sections se on se.id = w.section_id
        where se.school_id = v_s and pe.exec_at >= t0 and pe.exec_at < t1
      union all select created_by, 'prep', updated_at, coalesce(nullif(lesson, ''), 'تحضير') from public.lesson_preps where school_id = v_s and updated_at >= t0 and updated_at < t1
      union all select * from (select distinct on (coalesce(created_by, by_staff, teacher_id), class_id, day, period) coalesce(created_by, by_staff, teacher_id) s, 'patt' c, created_at at,
          coalesce((select name from public.classes where id = class_id), '') || ' · الحصة ' || (period + 1) l
        from public.period_attendance where school_id = v_s and created_at >= t0 and created_at < t1) pa
      union all select * from (select distinct on (coalesce(created_by, by_staff), class_id, day) coalesce(created_by, by_staff) s, 'att' c, created_at at,
          coalesce((select name from public.classes where id = class_id), '') l
        from public.attendance where school_id = v_s and created_at >= t0 and created_at < t1) da
      union all select by_staff, 'beh', created_at, case when kind = 'positive' then 'إيجابي' else 'سلوك' end || coalesce(' · ' || nullif(left(note, 50), ''), '') from public.behaviors where school_id = v_s and created_at >= t0 and created_at < t1
      union all select teacher_id, 'quiz', created_at, coalesce(nullif(title, ''), 'اختبار') from public.quizzes where school_id = v_s and created_at >= t0 and created_at < t1
      union all select created_by, 'qbank', created_at, left(coalesce(body, ''), 60) from public.questions where school_id = v_s and created_at >= t0 and created_at < t1
      union all select created_by, 'res', created_at, coalesce(title, '') from public.resources where school_id = v_s and created_at >= t0 and created_at < t1
      union all select assignee, 'form', submitted_at, coalesce(title, '') from public.form_tasks where school_id = v_s and visit is null and submitted_at >= t0 and submitted_at < t1
      union all select created_by, 'visit', created_at, coalesce(visit->>'teacher_name', title, '') from public.form_tasks where school_id = v_s and visit is not null and created_at >= t0 and created_at < t1
      union all select sub_teacher, 'cover', created_at, coalesce((select name from public.classes where id = class_id), '') || ' · الحصة ' || (period + 1) from public.substitutions where school_id = v_s and created_at >= t0 and created_at < t1
      union all select sender_id, 'msg', created_at, coalesce(nullif(subject, ''), left(coalesce(body, ''), 50)) from public.messages where school_id = v_s and created_at >= t0 and created_at < t1
      union all select by_staff, 'counsel', created_at, coalesce(kind, '') from public.counsel_actions where school_id = v_s and created_at >= t0 and created_at < t1
      union all select owner, 'deck', updated_at, coalesce(title, '') from public.decks where school_id = v_s and updated_at >= t0 and updated_at < t1
      union all select host, 'poll', created_at, left(coalesce(question, ''), 60) from public.live_polls where school_id = v_s and created_at >= t0 and created_at < t1
      union all select host, 'game', created_at, coalesce(title, '') from public.games where school_id = v_s and created_at >= t0 and created_at < t1
      union all select owner, 'uform', updated_at, coalesce(name, '') from public.user_forms where school_id = v_s and updated_at >= t0 and updated_at < t1
      union all select staff_id, 'login', at, coalesce(device, '') from public.login_events where school_id = v_s and at >= t0 and at < t1
      union all select staff_id, 'hr', (day::timestamp + time '09:00') at time zone 'Asia/Riyadh', status from public.staff_att where school_id = v_s and day >= p_from and day <= p_to
      union all select staff_id, 'duty', (day::timestamp + time '09:00') at time zone 'Asia/Riyadh', coalesce(status, '') from public.duty_log where school_id = v_s and day >= p_from and day <= p_to
      union all select from_staff, 'clar', created_at, 'رد على طلب توضيح' from public.clar_replies where school_id = v_s and created_at >= t0 and created_at < t1
      union all select created_by, 'preport', created_at, coalesce(title, '') from public.parent_reports where school_id = v_s and created_at >= t0 and created_at < t1
      union all select a.staff_id, 'task', a.done_at, coalesce(nullif(t.title, ''), 'مهمة') from public.staff_task_people a join public.staff_tasks t on t.id = a.task_id where a.school_id = v_s and a.done_at >= t0 and a.done_at < t1
    ) e where s is not null group by s, c, (at at time zone 'Asia/Riyadh')::date) g), '[]'::jsonb);
end $$;
revoke all on function public.staff_work(date, date) from public, anon;
grant execute on function public.staff_work(date, date) to authenticated;
-- ===== المهمة الأدائية مرة واحدة: تكرار نفس المهمة لنفس المادة والفصل في الأسبوع (في أكثر من حصة) يُعدّ مهمة واحدة =====
create or replace function public.perf_key(p_task jsonb) returns text language sql immutable as $$
  select lower(regexp_replace(btrim(coalesce(p_task->>'text', '')), '\s+', ' ', 'g'))
$$;

create or replace function public.perf_tasks_public(p_token text, p_class uuid default null, p_code text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare x record; tz date := (now() at time zone 'Asia/Riyadh')::date; on_ boolean; imgs boolean; keep int;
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
        select (array_agg(e.id order by e.day, e.period))[1] as id, array_agg(e.id order by e.day, e.period) as ids, sb.name as subject,
               (array_agg(e.perf_task->>'text' order by e.day, e.period))[1] as text, (array_agg(e.perf_task->>'type' order by e.day, e.period))[1] as type,
               (array_agg(e.perf_task->>'due' order by e.day, e.period))[1] as due,
               max(public.perf_deadline(e.perf_task, w.start_date)) as deadline, w.word as week, w.start_date as week_start,
               max(public.perf_deadline(e.perf_task, w.start_date)) < tz as expired, count(*) as lessons,
               (select count(*) from public.perf_submissions ps where ps.entry_id = any(array_agg(e.id)) and x.o_student is not null and ps.student_id = x.o_student) as mine
          from public.plan_entries e join public.weeks w on w.id = e.week_id join public.subjects sb on sb.id = e.subject_id
         where e.class_id = x.o_class and e.subject_id is not null and btrim(coalesce(e.perf_task->>'text', '')) <> ''
           and (w.status = 'published' or e.status = 'approved') and public.perf_deadline(e.perf_task, w.start_date) >= tz - 60
         group by w.id, w.word, w.start_date, e.subject_id, sb.name, public.perf_key(e.perf_task)) t), '[]'));
end $$;
grant execute on function public.perf_tasks_public(text, uuid, text) to anon, authenticated;

-- perf_sub_overview بقيت كما هي؛ صفحة «تسليمات المهام الأدائية» تجمع المكرر في الواجهة (perf-submissions.js)

create or replace function public.perf_sub_entry(p_entry uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare e record; se uuid;
begin
  select pe.* into e from public.plan_entries pe where pe.id = p_entry;
  if e.id is null then raise exception 'المهمة غير موجودة'; end if;
  select cl.section_id into se from public.classes cl where cl.id = e.class_id;
  if not (public.is_owner() or e.teacher_id = public.me() or public.has_perm(se, 'review')) then raise exception 'no permission'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', ps.id, 'name', ps.student_name, 'info', ps.student_info, 'kind', ps.kind, 'content', ps.content, 'img', ps.img, 'late', ps.late, 'at', ps.created_at, 'listed', ps.student_id is not null) order by ps.created_at desc)
    from public.perf_submissions ps where ps.entry_id in (select x.id from public.plan_entries x where x.week_id = e.week_id and x.class_id = e.class_id
      and x.subject_id is not distinct from e.subject_id and public.perf_key(x.perf_task) = public.perf_key(e.perf_task))), '[]');
end $$;
revoke execute on function public.perf_sub_entry(uuid) from public, anon;
grant execute on function public.perf_sub_entry(uuid) to authenticated;
