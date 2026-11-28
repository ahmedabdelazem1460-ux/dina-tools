-- النطاق: عام
-- 121 — طلبات وشكاوى واستفسارات أولياء الأمور، تقييم ولي الأمر للمعلم (مجهول)، وإحصاءات المراسلة
-- إضافي فقط: لا يمس أي جدول أو بيانات قائمة. الجداول الجديدة: RLS مفعّلة بلا سياسات (الوصول عبر RPC فقط).

create table if not exists public.parent_requests (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  account_id uuid not null references public.parent_accounts(id) on delete cascade,
  student_id uuid references public.students(id) on delete set null,
  kind text not null default 'request' check (kind in ('request','complaint','inquiry','suggestion')),
  subject text not null check (length(subject) between 2 and 160),
  body text not null check (length(body) between 2 and 4000),
  status text not null default 'new' check (status in ('new','review','replied','closed')),
  assignee_id uuid references public.staff(id) on delete set null,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists parent_requests_school on public.parent_requests(school_id, status, created_at desc);
create index if not exists parent_requests_acc on public.parent_requests(account_id, created_at desc);
alter table public.parent_requests enable row level security;

create table if not exists public.parent_req_notes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.parent_requests(id) on delete cascade,
  school_id uuid not null references public.schools(id) on delete cascade,
  from_parent boolean not null,
  staff_id uuid references public.staff(id) on delete set null,
  body text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists parent_req_notes_req on public.parent_req_notes(request_id, created_at);
alter table public.parent_req_notes enable row level security;

-- تقييم المعلم: لا يُخزَّن ربطٌ ظاهر بين الإجابة وولي الأمر لغير القاعدة، ولا يقرأ أحد صفوفه؛ المتاح مجاميع فقط
create table if not exists public.parent_ratings (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  account_id uuid not null references public.parent_accounts(id) on delete cascade,
  teacher_id uuid not null references public.staff(id) on delete cascade,
  period text not null,
  score int not null check (score between 1 and 5),
  aspects jsonb not null default '{}',
  note text check (note is null or length(note) <= 600),
  created_at timestamptz not null default now(),
  unique (account_id, teacher_id, period)
);
create index if not exists parent_ratings_t on public.parent_ratings(school_id, teacher_id, period);
alter table public.parent_ratings enable row level security;
revoke all on public.parent_requests, public.parent_req_notes, public.parent_ratings from anon, authenticated;

-- الإعدادات الافتراضية للبوابة (تضيف مفاتيح فقط)
create or replace function public.fam_cfg(p_school uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('att', true, 'res', true, 'beh', 'none', 'msg', 'all', 'excuse', true, 'reports', true, 'auto', true,
    'noor', false, 'paper', true, 'practice', true, 'sharedQ', false, 'approve', true, 'selfLink', false,
    'reqs', true, 'rate', false, 'rateMin', 3)
    || coalesce((select settings->'portal' from public.schools where id = p_school), '{}'::jsonb)
$$;

create or replace function public.prating_period() returns text language sql stable set search_path = public as $$
  select to_char(now() at time zone 'Asia/Riyadh', 'YYYY') || case when extract(month from now() at time zone 'Asia/Riyadh') between 2 and 7 then '-2' else '-1' end
$$;

-- ============ ولي الأمر ============
create or replace function public.fam_req_new(p_token text, p_student uuid, p_kind text, p_subject text, p_body text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.parent_accounts := public.fam_acc(p_token); rid uuid; s record; nm text;
begin
  if a.id is null then return jsonb_build_object('error', 'AUTH'); end if;
  if not (public.fam_cfg(a.school_id)->>'reqs')::boolean then return jsonb_build_object('error', 'OFF'); end if;
  if p_student is not null and not public.fam_kid(a, p_student) then return jsonb_build_object('error', 'NOT_CHILD'); end if;
  if length(trim(coalesce(p_subject, ''))) < 2 or length(trim(coalesce(p_body, ''))) < 2 then return jsonb_build_object('error', 'EMPTY'); end if;
  if (select count(*) from public.parent_requests where account_id = a.id and status in ('new','review')) >= 8 then return jsonb_build_object('error', 'TOO_MANY'); end if;
  if (select count(*) from public.parent_requests where account_id = a.id and created_at > now() - interval '1 hour') >= 5 then return jsonb_build_object('error', 'RATE'); end if;
  insert into public.parent_requests(school_id, account_id, student_id, kind, subject, body)
    values (a.school_id, a.id, p_student, case when p_kind in ('request','complaint','inquiry','suggestion') then p_kind else 'request' end, left(trim(p_subject), 160), left(trim(p_body), 4000))
    returning id into rid;
  select full_name into nm from public.students where id = p_student;
  for s in select x.id from public.staff x where x.school_id = a.school_id and x.active and (x.is_owner or exists (select 1 from public.module_grants g where g.staff_id = x.id and g.module in ('counselor','deputy'))) loop
    perform public.notif_push(a.school_id, s.id, 'parent', case p_kind when 'complaint' then 'شكوى من ولي أمر' when 'inquiry' then 'استفسار من ولي أمر' when 'suggestion' then 'اقتراح من ولي أمر' else 'طلب من ولي أمر' end,
      left(trim(p_subject), 80) || case when nm is null then '' else ' — ' || nm end, '#/preq', null);
  end loop;
  return jsonb_build_object('id', rid);
end $$;

create or replace function public.fam_req_list(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a public.parent_accounts := public.fam_acc(p_token);
begin
  if a.id is null then return jsonb_build_object('error', 'AUTH'); end if;
  return jsonb_build_object('list', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'kind', r.kind, 'subject', r.subject, 'body', r.body, 'status', r.status,
      'student', (select full_name from public.students where id = r.student_id), 'at', r.created_at, 'upd', r.updated_at,
      'notes', coalesce((select jsonb_agg(jsonb_build_object('mine', n.from_parent, 'by', case when n.from_parent then null else (select full_name from public.staff where id = n.staff_id) end, 'body', n.body, 'at', n.created_at) order by n.created_at)
        from public.parent_req_notes n where n.request_id = r.id), '[]')) order by r.created_at desc)
    from public.parent_requests r where r.account_id = a.id), '[]'));
end $$;

create or replace function public.fam_req_add(p_token text, p_req uuid, p_body text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.parent_accounts := public.fam_acc(p_token); r public.parent_requests;
begin
  if a.id is null then return jsonb_build_object('error', 'AUTH'); end if;
  select * into r from public.parent_requests where id = p_req and account_id = a.id;
  if r.id is null then return jsonb_build_object('error', 'NOT_FOUND'); end if;
  if r.status = 'closed' then return jsonb_build_object('error', 'CLOSED'); end if;
  if length(trim(coalesce(p_body, ''))) < 1 then return jsonb_build_object('error', 'EMPTY'); end if;
  insert into public.parent_req_notes(request_id, school_id, from_parent, body) values (r.id, r.school_id, true, left(trim(p_body), 4000));
  update public.parent_requests set status = 'review', updated_at = now() where id = r.id;
  if r.assignee_id is not null then perform public.notif_push(r.school_id, r.assignee_id, 'parent', 'ردّ من ولي أمر', left(r.subject, 80), '#/preq', null); end if;
  return jsonb_build_object('ok', true);
end $$;

-- المعلمون الذين يمكن تقييمهم لابن معيّن (معلموه فقط) وما قُيّم هذه الفترة
create or replace function public.fam_rate_targets(p_token text, p_student uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a public.parent_accounts := public.fam_acc(p_token); per text := public.prating_period();
begin
  if a.id is null then return jsonb_build_object('error', 'AUTH'); end if;
  if not public.fam_kid(a, p_student) then return jsonb_build_object('error', 'NOT_CHILD'); end if;
  if not (public.fam_cfg(a.school_id)->>'rate')::boolean then return jsonb_build_object('error', 'OFF'); end if;
  return jsonb_build_object('period', per, 'list', coalesce((select jsonb_agg(jsonb_build_object('id', c.staff_id, 'name', x.full_name, 'subjects', c.subjects,
      'done', exists (select 1 from public.parent_ratings r where r.account_id = a.id and r.teacher_id = c.staff_id and r.period = per)) order by x.full_name)
    from public.fam_contacts_ids(a.school_id, p_student, 'teachers') c join public.staff x on x.id = c.staff_id), '[]'));
end $$;

create or replace function public.fam_rate_send(p_token text, p_student uuid, p_teacher uuid, p_score int, p_aspects jsonb, p_note text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.parent_accounts := public.fam_acc(p_token); per text := public.prating_period(); asp jsonb := '{}'; k text;
begin
  if a.id is null then return jsonb_build_object('error', 'AUTH'); end if;
  if not public.fam_kid(a, p_student) then return jsonb_build_object('error', 'NOT_CHILD'); end if;
  if not (public.fam_cfg(a.school_id)->>'rate')::boolean then return jsonb_build_object('error', 'OFF'); end if;
  if p_score is null or p_score < 1 or p_score > 5 then return jsonb_build_object('error', 'BAD_SCORE'); end if;
  if not exists (select 1 from public.fam_contacts_ids(a.school_id, p_student, 'teachers') c where c.staff_id = p_teacher) then return jsonb_build_object('error', 'NOT_TEACHER'); end if;
  foreach k in array array['communication','explanation','care','respect'] loop
    if p_aspects ? k and (p_aspects->>k) ~ '^[1-5]$' then asp := asp || jsonb_build_object(k, (p_aspects->>k)::int); end if;
  end loop;
  insert into public.parent_ratings(school_id, account_id, teacher_id, period, score, aspects, note)
    values (a.school_id, a.id, p_teacher, per, p_score, asp, nullif(left(trim(coalesce(p_note, '')), 600), ''))
    on conflict (account_id, teacher_id, period) do update set score = excluded.score, aspects = excluded.aspects, note = excluded.note, created_at = now();
  return jsonb_build_object('ok', true);
end $$;

-- ============ الموظفون ============
create or replace function public.preq_list(p_status text default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare sch uuid := public.my_school();
begin
  if not (public.is_owner() or public.has_module('counselor') or public.has_module('deputy')) then raise exception 'غير مصرّح'; end if;
  return jsonb_build_object(
    'counts', (select coalesce(jsonb_object_agg(status, n), '{}') from (select status, count(*) n from public.parent_requests where school_id = sch group by status) q),
    'list', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'kind', r.kind, 'subject', r.subject, 'body', r.body, 'status', r.status, 'at', r.created_at, 'upd', r.updated_at,
        'student', (select full_name from public.students where id = r.student_id),
        'class', (select c.name from public.students s2 join public.classes c on c.id = s2.class_id where s2.id = r.student_id),
        'assignee', r.assignee_id, 'assigneeName', (select full_name from public.staff where id = r.assignee_id),
        'notes', coalesce((select jsonb_agg(jsonb_build_object('mine', not n.from_parent, 'by', (select full_name from public.staff where id = n.staff_id), 'body', n.body, 'at', n.created_at) order by n.created_at)
          from public.parent_req_notes n where n.request_id = r.id), '[]')) order by (r.status = 'closed'), r.updated_at desc)
      from (select * from public.parent_requests where school_id = sch and (p_status is null or status = p_status) order by updated_at desc limit 300) r), '[]'));
end $$;

create or replace function public.preq_reply(p_req uuid, p_body text, p_status text default 'replied') returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.parent_requests; st text := case when p_status in ('review','replied','closed') then p_status else 'replied' end;
begin
  if not (public.is_owner() or public.has_module('counselor') or public.has_module('deputy')) then raise exception 'غير مصرّح'; end if;
  select * into r from public.parent_requests where id = p_req and school_id = public.my_school();
  if r.id is null then raise exception 'غير موجود'; end if;
  if length(trim(coalesce(p_body, ''))) > 0 then
    insert into public.parent_req_notes(request_id, school_id, from_parent, staff_id, body) values (r.id, r.school_id, false, public.me(), left(trim(p_body), 4000));
  end if;
  update public.parent_requests set status = st, assignee_id = coalesce(assignee_id, public.me()), updated_at = now(), closed_at = case when st = 'closed' then now() else null end where id = r.id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.preq_assign(p_req uuid, p_staff uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not (public.is_owner() or public.has_module('counselor') or public.has_module('deputy')) then raise exception 'غير مصرّح'; end if;
  if p_staff is not null and not exists (select 1 from public.staff where id = p_staff and school_id = public.my_school() and active) then raise exception 'الموظف غير موجود'; end if;
  update public.parent_requests set assignee_id = p_staff, status = case when status = 'new' then 'review' else status end, updated_at = now() where id = p_req and school_id = public.my_school();
  if p_staff is not null then perform public.notif_push(public.my_school(), p_staff, 'parent', 'طلب ولي أمر أُسند إليك', 'افتح «طلبات أولياء الأمور»', '#/preq', public.me()); end if;
  return jsonb_build_object('ok', true);
end $$;

-- مجاميع التقييم: المالك والإدارة يرون الجميع، والمعلم يرى نفسه؛ لا تظهر إلا إذا بلغ عدد المقيّمين الحد الأدنى
create or replace function public.prating_summary(p_period text default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare sch uuid := public.my_school(); per text := coalesce(p_period, public.prating_period()); mn int := coalesce((public.fam_cfg(public.my_school())->>'rateMin')::int, 3); admin boolean := (public.is_owner() or public.has_module('deputy'));
begin
  return jsonb_build_object('period', per, 'min', mn, 'admin', admin,
    'periods', coalesce((select jsonb_agg(distinct period order by period desc) from public.parent_ratings where school_id = sch), '[]'),
    'list', coalesce((select jsonb_agg(row_to_json(q)::jsonb order by q.name) from (
      select r.teacher_id, x.full_name as name, count(*)::int as n,
        case when count(*) >= mn then round(avg(r.score)::numeric, 2) end as avg,
        case when count(*) >= mn then (select jsonb_object_agg(k, v) from (select k, round(avg((r2.aspects->>k)::numeric), 2) v from public.parent_ratings r2, unnest(array['communication','explanation','care','respect']) k
           where r2.teacher_id = r.teacher_id and r2.period = per and r2.aspects ? k group by k) z) end as aspects,
        case when count(*) >= mn then (select coalesce(jsonb_agg(n2.note order by random()), '[]') from (select note from public.parent_ratings where teacher_id = r.teacher_id and period = per and note is not null limit 20) n2) end as notes
      from public.parent_ratings r join public.staff x on x.id = r.teacher_id
      where r.school_id = sch and r.period = per and (admin or r.teacher_id = public.me()) group by r.teacher_id, x.full_name) q), '[]'));
end $$;

-- إحصاءات المراسلة (لمدير البوابة): حسب الموظف واليوم
create or replace function public.pmsg_stats(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare sch uuid := public.my_school(); f timestamptz := (coalesce(p_from, current_date - 30))::timestamp at time zone 'Asia/Riyadh'; t timestamptz := ((coalesce(p_to, current_date)) + 1)::timestamp at time zone 'Asia/Riyadh';
begin
  if not public.family_manager() then raise exception 'غير مصرّح'; end if;
  return jsonb_build_object(
    'total', (select jsonb_build_object('parent', count(*) filter (where from_parent), 'staff', count(*) filter (where not from_parent), 'threads', count(distinct (account_id, staff_id)), 'parents', count(distinct account_id))
      from public.parent_msgs where school_id = sch and created_at >= f and created_at < t),
    'byDay', coalesce((select jsonb_agg(jsonb_build_object('d', d, 'parent', pc, 'staff', sc) order by d) from (
      select (created_at at time zone 'Asia/Riyadh')::date d, count(*) filter (where from_parent) pc, count(*) filter (where not from_parent) sc
      from public.parent_msgs where school_id = sch and created_at >= f and created_at < t group by 1) z), '[]'),
    'byStaff', coalesce((select jsonb_agg(row_to_json(q)::jsonb order by q.received desc) from (
      select m.staff_id, x.full_name as name,
        count(*) filter (where m.from_parent)::int as received,
        count(*) filter (where not m.from_parent)::int as sent,
        count(*) filter (where m.from_parent and m.read_at is null)::int as unread,
        (select count(*)::int from (select distinct on (a2.account_id) a2.account_id, a2.from_parent, a2.created_at from public.parent_msgs a2
            where a2.staff_id = m.staff_id and a2.school_id = sch order by a2.account_id, a2.created_at desc) l where l.from_parent and l.created_at < now() - interval '48 hours') as stale,
        (select round(avg(extract(epoch from (rp.created_at - pm.created_at)) / 60))::int from public.parent_msgs pm
            join lateral (select min(created_at) created_at from public.parent_msgs b where b.account_id = pm.account_id and b.staff_id = pm.staff_id and not b.from_parent and b.created_at > pm.created_at) rp on rp.created_at is not null
            where pm.staff_id = m.staff_id and pm.from_parent and pm.school_id = sch and pm.created_at >= f and pm.created_at < t) as avg_reply_min
      from public.parent_msgs m join public.staff x on x.id = m.staff_id
      where m.school_id = sch and m.created_at >= f and m.created_at < t group by m.staff_id, x.full_name) q), '[]'));
end $$;

do $$ declare f text; begin
  foreach f in array array['fam_req_new(text,uuid,text,text,text)','fam_req_list(text)','fam_req_add(text,uuid,text)','fam_rate_targets(text,uuid)','fam_rate_send(text,uuid,uuid,int,jsonb,text)'] loop
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
  foreach f in array array['preq_list(text)','preq_reply(uuid,text,text)','preq_assign(uuid,uuid)','prating_summary(text)','pmsg_stats(date,date)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  revoke all on function public.prating_period() from public, anon;
  grant execute on function public.prating_period() to authenticated, anon;
end $$;
select 'ok';
