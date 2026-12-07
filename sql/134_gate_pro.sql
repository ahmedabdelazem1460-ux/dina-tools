-- النطاق: عام
-- 134: بوابة الحارس الاحترافية — روابط شخصية برقم سري، أدوار بصلاحيات ونطاق فصول، استئذان باعتماد الإدارة،
--      مفوضون بالاستلام مع صور، إعادة النداء، العمل دون اتصال (client_id)، ويوم شاشة الفصل (التوقيت والحصص).
-- إضافة فقط: جداول وأعمدة جديدة ودوال؛ وتحديث دوال النداء بما يحفظ سلوكها. لا تعديل لأي بيانات.

create extension if not exists pgcrypto with schema extensions;

alter table public.pickup_calls add column if not exists kind text not null default 'leave';
alter table public.pickup_calls add column if not exists gate text;
alter table public.pickup_calls add column if not exists client_id text;
alter table public.pickup_calls add column if not exists recalls int not null default 0;
create unique index if not exists pickup_calls_client on public.pickup_calls (school_id, client_id) where client_id is not null;

create table if not exists public.pickup_guards (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null, token text not null unique, pin_hash text not null,
  gate text, perms jsonb not null default '["view","call","leave","handover"]',
  classes jsonb not null default '[]', active boolean not null default true,
  fails int not null default 0, locked_until timestamptz, last_seen timestamptz,
  created_at timestamptz not null default now());
alter table public.pickup_guards enable row level security;
revoke all on public.pickup_guards from anon, authenticated;

create table if not exists public.student_delegates (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  name text not null, relation text, phone text,
  photo text check (photo is null or length(photo) <= 90000),
  active boolean not null default true, created_by text, created_at timestamptz not null default now());
create index if not exists student_delegates_student on public.student_delegates (student_id) where active;
alter table public.student_delegates enable row level security;
revoke all on public.student_delegates from anon, authenticated;

-- هل النداء المدرسي يعمل؟ (لأولياء الأمور أو للبوابة)
create or replace function public.pickup_on(c jsonb) returns boolean language sql immutable as $$
  select coalesce(c->>'mode', 'off') <> 'off' or coalesce((c->>'gate_on')::boolean, false)
$$;

-- هل لهذا الموظف صلاحية من دور أسنده المالك؟ p_class فارغ = بأي نطاق
create or replace function public.pickup_role_has(c jsonb, p_staff uuid, p_perm text, p_class uuid default null) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from jsonb_array_elements(case when jsonb_typeof(c->'roles') = 'array' then c->'roles' else '[]'::jsonb end) r
    where jsonb_exists(coalesce(r->'staff', '[]'::jsonb), p_staff::text) and jsonb_exists(coalesce(r->'perms', '[]'::jsonb), p_perm)
      and (p_class is null or jsonb_array_length(coalesce(r->'classes', '[]'::jsonb)) = 0 or jsonb_exists(r->'classes', p_class::text)))
$$;

create or replace function public.pickup_role_staff(c jsonb, p_perm text, p_class uuid) returns text[]
language sql stable as $$
  select coalesce(array_agg(distinct s), '{}'::text[])
  from jsonb_array_elements(case when jsonb_typeof(c->'roles') = 'array' then c->'roles' else '[]'::jsonb end) r,
       jsonb_array_elements_text(coalesce(r->'staff', '[]'::jsonb)) s
  where jsonb_exists(coalesce(r->'perms', '[]'::jsonb), p_perm)
    and (p_class is null or jsonb_array_length(coalesce(r->'classes', '[]'::jsonb)) = 0 or jsonb_exists(r->'classes', p_class::text))
$$;

-- من ينفّذ؟ رابط حارس + رقم سري، أو موظف داخل المنصة. perms: {الصلاحية: null(كل الفصول) | [فصول]}
create or replace function public.gate_actor(p_token text, p_pin text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare g public.pickup_guards; sch uuid; me uuid; c jsonb; nm text; perms jsonb := '{}'::jsonb; p text; r jsonb; sc jsonb;
  allp text[] := array['view','call','leave','approve','release','handover','stats','delegates'];
begin
  if coalesce(p_token, '') <> '' then
    select * into g from public.pickup_guards where token = p_token and active;
    if g.id is null then return jsonb_build_object('error', 'BAD_TOKEN'); end if;
    if g.locked_until is not null and g.locked_until > now() then return jsonb_build_object('error', 'LOCKED'); end if;
    if coalesce(p_pin, '') = '' or crypt(p_pin, g.pin_hash) <> g.pin_hash then
      update public.pickup_guards set fails = case when fails >= 7 then 0 else fails + 1 end,
        locked_until = case when fails >= 7 then now() + interval '10 minutes' else null end where id = g.id;
      return jsonb_build_object('error', 'PIN');
    end if;
    update public.pickup_guards set fails = 0, locked_until = null, last_seen = now() where id = g.id;
    sc := case when jsonb_array_length(g.classes) = 0 then 'null'::jsonb else g.classes end;
    for p in select jsonb_array_elements_text(g.perms) loop perms := perms || jsonb_build_object(p, sc); end loop;
    return jsonb_build_object('school', g.school_id, 'name', g.name, 'guard', g.id, 'gate', g.gate, 'perms', perms);
  end if;
  sch := public.my_school(); me := public.me();
  if sch is null or me is null then return jsonb_build_object('error', 'AUTH'); end if;
  c := public.pickup_cfg(sch);
  select full_name into nm from public.staff where id = me;
  if public.is_owner() or public.has_module('attendance') or public.has_module('deputy') or public.has_module('counselor') then
    foreach p in array allp loop perms := perms || jsonb_build_object(p, null); end loop;
  else
    if jsonb_exists(coalesce(c->'staff'->'approve', '[]'::jsonb), me::text) then
      foreach p in array array['view','approve','call','leave','release','handover'] loop perms := perms || jsonb_build_object(p, null); end loop;
    end if;
    if jsonb_exists(coalesce(c->'staff'->'gate', '[]'::jsonb), me::text) then
      foreach p in array array['view','call','leave','release','handover'] loop perms := perms || jsonb_build_object(p, null); end loop;
    end if;
    for r in select * from jsonb_array_elements(case when jsonb_typeof(c->'roles') = 'array' then c->'roles' else '[]'::jsonb end) loop
      continue when not jsonb_exists(coalesce(r->'staff', '[]'::jsonb), me::text);
      sc := case when jsonb_array_length(coalesce(r->'classes', '[]'::jsonb)) = 0 then 'null'::jsonb else r->'classes' end;
      for p in select jsonb_array_elements_text(coalesce(r->'perms', '[]'::jsonb)) loop
        if not perms ? p then perms := perms || jsonb_build_object(p, sc);
        elsif jsonb_typeof(perms->p) = 'array' then perms := jsonb_set(perms, array[p], case when jsonb_typeof(sc) = 'array' then (perms->p) || sc else 'null'::jsonb end);
        end if;
      end loop;
    end loop;
  end if;
  if perms = '{}'::jsonb then return jsonb_build_object('error', 'NOPERM'); end if;
  return jsonb_build_object('school', sch, 'staff', me, 'name', nm, 'owner', public.is_owner(), 'perms', perms);
end $$;

create or replace function public.gate_can(a jsonb, p_perm text, p_class uuid default null) returns boolean language sql immutable as $$
  select (a->'perms') ? p_perm and (p_class is null or jsonb_typeof(a->'perms'->p_perm) = 'null' or (a->'perms'->p_perm) ? (p_class::text))
$$;

create or replace function public.gate_api(p_op text, p_args jsonb default '{}'::jsonb, p_token text default null, p_pin text default null) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare a jsonb := public.gate_actor(p_token, p_pin); sch uuid; c jsonb; who text; by_id uuid; x jsonb; r public.pickup_calls;
  sid uuid; cid uuid; st text; d0 date := (now() at time zone 'Asia/Riyadh')::date; d1 date; d2 date; out_ jsonb := '[]'::jsonb;
  at_ timestamptz; offl boolean; act text; note_ text; gid uuid; own boolean;
begin
  if a ? 'error' then return a; end if;
  sch := (a->>'school')::uuid; c := public.pickup_cfg(sch); who := a->>'name'; by_id := nullif(a->>'staff', '')::uuid;
  own := coalesce((a->>'owner')::boolean, false);

  if p_op = 'boot' then
    return jsonb_build_object('me', a - 'school', 'school', (select name from public.schools where id = sch), 'now', now(), 'on', public.pickup_on(c),
      'gates', coalesce(c->'gates', '[]'::jsonb), 'reasons', coalesce(c->'reasons', '["موعد طبي","ظرف عائلي","وعكة صحية","سفر","أخرى"]'::jsonb),
      'late', coalesce(nullif(c->>'late', '')::int, 5), 'confirm', coalesce((c->>'confirm')::boolean, true), 'offline', coalesce((c->>'offline')::boolean, true),
      'sections', coalesce((select jsonb_agg(jsonb_build_object('id', se.id, 'name', se.name) order by se.sort, se.name) from public.sections se where se.school_id = sch), '[]'),
      'classes', coalesce((select jsonb_agg(jsonb_build_object('id', cl.id, 'name', cl.name, 'section', cl.section_id, 'stage', cl.stage) order by cl.sort, cl.name) from public.classes cl join public.sections se on se.id = cl.section_id where se.school_id = sch and coalesce(cl.active, true) and not coalesce(cl.is_test, false)), '[]'));
  end if;

  if p_op = 'roster' then
    if not (public.gate_can(a, 'call') or public.gate_can(a, 'leave') or public.gate_can(a, 'delegates')) then return jsonb_build_object('error', 'NOPERM'); end if;
    return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'n', s.full_name, 'c', s.class_id, 'f', case when length(coalesce(s.guardian_phone, '')) >= 9 then left(md5(sch::text || right(s.guardian_phone, 9)), 10) end,
        'i', nullif(right(coalesce(s.national_id, ''), 10), ''), 'no', s.student_no) order by s.full_name)
      from public.students s where s.school_id = sch and s.active), '[]');
  end if;

  if p_op = 'student' then
    select s.class_id into cid from public.students s where s.id = (p_args->>'id')::uuid and s.school_id = sch;
    if not found or not (public.gate_can(a, 'view', cid) or public.gate_can(a, 'delegates', cid)) then return jsonb_build_object('error', 'NOPERM'); end if;
    return (select jsonb_build_object('id', s.id, 'name', s.full_name, 'guardian', s.guardian_name,
        'phone', case when public.gate_can(a, 'handover', cid) or public.gate_can(a, 'approve', cid) then s.guardian_phone end,
        'delegates', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'name', d.name, 'relation', d.relation, 'phone', d.phone, 'photo', d.photo) order by d.created_at) from public.student_delegates d where d.student_id = s.id and d.active), '[]'))
      from public.students s where s.id = (p_args->>'id')::uuid);
  end if;

  if p_op in ('list', 'range') then
    if p_op = 'range' and not public.gate_can(a, 'stats') then return jsonb_build_object('error', 'NOPERM'); end if;
    if not public.gate_can(a, 'view') then return jsonb_build_object('error', 'NOPERM'); end if;
    d1 := case when p_op = 'range' then coalesce(nullif(p_args->>'from', '')::date, d0) else d0 end;
    d2 := case when p_op = 'range' then coalesce(nullif(p_args->>'to', '')::date, d0) else d0 end;
    if d2 - d1 > 400 then d1 := d2 - 400; end if;
    return jsonb_build_object('now', now(), 'rows', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'cid', p.client_id, 'student_id', s.id, 'student', s.full_name, 'class_id', cl.id, 'class', cl.name, 'section_id', cl.section_id,
        'day', p.day, 'kind', p.kind, 'gate', p.gate, 'status', p.status, 'reason', p.reason, 'person', p.person, 'trail', p.trail, 'at', p.created_at, 'recalls', p.recalls,
        'called_at', p.called_at, 'released_at', p.released_at, 'done_at', p.done_at, 'account', p.account_id is not null) order by p.created_at desc)
      from public.pickup_calls p join public.students s on s.id = p.student_id left join public.classes cl on cl.id = s.class_id
      where p.school_id = sch and p.day between d1 and d2 and public.gate_can(a, 'view', s.class_id)), '[]'));
  end if;

  if p_op in ('call', 'leave') then
    if not public.gate_can(a, p_op) then return jsonb_build_object('error', 'NOPERM'); end if;
    if not public.pickup_on(c) then return jsonb_build_object('error', 'OFF'); end if;
    offl := coalesce((p_args->>'offline')::boolean, false);
    at_ := least(now(), greatest(coalesce(nullif(p_args->>'at', '')::timestamptz, now()), (d0::timestamp at time zone 'Asia/Riyadh')));
    for x in select * from jsonb_array_elements(coalesce(p_args->'items', '[]'::jsonb)) limit 20 loop
      select s.id, s.class_id into sid, cid from public.students s where s.id = (x->>'student')::uuid and s.school_id = sch and s.active;
      continue when sid is null or not public.gate_can(a, p_op, cid);
      if x->>'cid' is not null and exists (select 1 from public.pickup_calls where school_id = sch and client_id = x->>'cid') then
        out_ := out_ || jsonb_build_array(jsonb_build_object('student', sid, 'res', 'dup')); continue; end if;
      select * into r from public.pickup_calls where school_id = sch and student_id = sid and day = d0 and status not in ('done', 'rejected', 'cancelled') order by created_at desc limit 1;
      if found then
        if p_op = 'call' and r.status in ('approved', 'coming') then
          update public.pickup_calls set gate = coalesce(left(p_args->>'gate', 60), gate), client_id = coalesce(client_id, x->>'cid') where id = r.id;
          perform public.pickup_step(r.id, 'called', by_id, who, null);
          out_ := out_ || jsonb_build_array(jsonb_build_object('student', sid, 'res', 'called', 'id', r.id));
        else out_ := out_ || jsonb_build_array(jsonb_build_object('student', sid, 'res', 'open', 'id', r.id, 'status', r.status)); end if;
        continue;
      end if;
      insert into public.pickup_calls(school_id, student_id, kind, gate, client_id, reason, person, status, created_by_staff)
        values (sch, sid, case when p_op = 'call' then 'dismiss' else 'leave' end, left(p_args->>'gate', 60), x->>'cid',
          left(coalesce(p_args->>'reason', case when p_op = 'call' then 'انصراف' else 'استئذان' end), 200), left(p_args->>'person', 120), 'requested', by_id) returning * into r;
      update public.pickup_calls set trail = jsonb_build_array(jsonb_build_object('st', 'requested', 'at', at_, 'by', by_id, 'name', who, 'note', case when offl then 'سُجّل دون اتصال' else 'سُجّل من البوابة' end)), created_at = at_ where id = r.id;
      if p_op = 'call' then
        r := public.pickup_step(r.id, 'called', by_id, who, null);
        if offl then update public.pickup_calls set called_at = at_ where id = r.id; end if;
      elsif public.gate_can(a, 'approve', cid) then
        r := public.pickup_step(r.id, 'approved', by_id, who, null);
        r := public.pickup_step(r.id, 'called', by_id, who, null);
      else
        perform public.pickup_notify(r.id, 'requested', by_id);
      end if;
      out_ := out_ || jsonb_build_array(jsonb_build_object('student', sid, 'res', r.status, 'id', r.id));
    end loop;
    return jsonb_build_object('ok', true, 'items', out_);
  end if;

  if p_op = 'act' then
    act := p_args->>'act'; note_ := left(p_args->>'note', 300);
    select p.* into r from public.pickup_calls p where p.school_id = sch and (p.id = nullif(p_args->>'id', '')::uuid or p.client_id = nullif(p_args->>'cid', '')) order by p.created_at desc limit 1;
    if r.id is null then return jsonb_build_object('error', 'NOTFOUND'); end if;
    select s.class_id into cid from public.students s where s.id = r.student_id;
    if not public.gate_can(a, case act when 'approve' then 'approve' when 'reject' then 'approve' when 'call' then 'call' when 'recall' then 'call' when 'release' then 'release' when 'done' then 'handover' when 'cancel' then 'leave' else '?' end, cid)
       and not (act = 'cancel' and (public.gate_can(a, 'call', cid) or public.gate_can(a, 'approve', cid))) then return jsonb_build_object('error', 'NOPERM'); end if;
    if r.status in ('done', 'rejected', 'cancelled') then return jsonb_build_object('error', 'CLOSED'); end if;
    offl := coalesce((p_args->>'offline')::boolean, false);
    at_ := least(now(), greatest(coalesce(nullif(p_args->>'at', '')::timestamptz, now()), r.created_at));
    if act = 'recall' then
      if r.status <> 'called' then return jsonb_build_object('error', 'STATE'); end if;
      update public.pickup_calls set recalls = recalls + 1, trail = trail || jsonb_build_array(jsonb_build_object('st', 'recall', 'at', now(), 'by', by_id, 'name', who, 'note', null)) where id = r.id;
      perform public.pickup_notify(r.id, 'called', by_id);
      return jsonb_build_object('ok', true, 'status', 'called');
    end if;
    st := case act when 'approve' then 'approved' when 'reject' then 'rejected' when 'call' then 'called' when 'release' then 'released' when 'done' then 'done' when 'cancel' then 'cancelled' end;
    if st is null then return jsonb_build_object('error', 'STATE'); end if;
    if (st in ('approved', 'rejected') and r.status <> 'requested') or (st = 'called' and r.status not in ('approved', 'coming'))
       or (st = 'released' and r.status <> 'called') or (st = 'done' and r.status not in ('called', 'released', 'handed')) then return jsonb_build_object('error', 'STATE'); end if;
    if st = 'rejected' and coalesce(btrim(note_), '') = '' then return jsonb_build_object('error', 'NOTE'); end if;
    if st = 'done' and nullif(btrim(coalesce(p_args->>'person', '')), '') is not null then update public.pickup_calls set person = left(p_args->>'person', 120) where id = r.id; end if;
    if st = 'done' and r.account_id is not null and r.status <> 'handed' and coalesce((c->>'confirm')::boolean, true) then st := 'handed'; end if;
    r := public.pickup_step(r.id, st, by_id, who, case when offl then coalesce(note_ || ' — ', '') || 'دون اتصال' else note_ end);
    if offl and st = 'done' then update public.pickup_calls set done_at = at_ where id = r.id; end if;
    -- استئذان من البوابة: الاعتماد يتحول تلقائياً إلى نداء
    if st = 'approved' and r.kind = 'leave' and r.account_id is null then r := public.pickup_step(r.id, 'called', by_id, who, 'نداء تلقائي بعد الاعتماد'); end if;
    return jsonb_build_object('ok', true, 'status', r.status);
  end if;

  -- المفوضون
  if p_op in ('delegate_save', 'delegate_del') then
    if p_op = 'delegate_save' then sid := (p_args->>'student')::uuid;
    else select student_id into sid from public.student_delegates where id = (p_args->>'id')::uuid and school_id = sch; end if;
    select s.class_id into cid from public.students s where s.id = sid and s.school_id = sch;
    if not found or not public.gate_can(a, 'delegates', cid) then return jsonb_build_object('error', 'NOPERM'); end if;
    if p_op = 'delegate_del' then update public.student_delegates set active = false where id = (p_args->>'id')::uuid; return jsonb_build_object('ok', true); end if;
    if length(btrim(coalesce(p_args->>'name', ''))) < 2 then return jsonb_build_object('error', 'NAME'); end if;
    if p_args->>'photo' is not null and (length(p_args->>'photo') > 90000 or p_args->>'photo' !~ '^data:image/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$') then return jsonb_build_object('error', 'PHOTO'); end if;
    for sid in select s.id from public.students s where s.school_id = sch and s.active and (s.id = (p_args->>'student')::uuid
        or s.id in (select (j)::uuid from jsonb_array_elements_text(coalesce(p_args->'also', '[]'::jsonb)) j)) loop
      insert into public.student_delegates(school_id, student_id, name, relation, phone, photo, created_by)
        values (sch, sid, left(btrim(p_args->>'name'), 120), left(p_args->>'relation', 40), left(p_args->>'phone', 20), p_args->>'photo', who);
    end loop;
    return jsonb_build_object('ok', true);
  end if;

  -- روابط الحراس (للمالك فقط)
  if p_op in ('guards', 'guard_save', 'guard_del') then
    if not own then return jsonb_build_object('error', 'NOPERM'); end if;
    if p_op = 'guards' then
      return coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'token', g.token, 'gate', g.gate, 'perms', g.perms, 'classes', g.classes, 'active', g.active, 'seen', g.last_seen) order by g.created_at)
        from public.pickup_guards g where g.school_id = sch), '[]'); end if;
    gid := nullif(p_args->>'id', '')::uuid;
    if p_op = 'guard_del' then delete from public.pickup_guards where id = gid and school_id = sch; return jsonb_build_object('ok', true); end if;
    if length(btrim(coalesce(p_args->>'name', ''))) < 2 then return jsonb_build_object('error', 'NAME'); end if;
    if (gid is null and coalesce(p_args->>'pin', '') !~ '^[0-9]{4,8}$') or (coalesce(p_args->>'pin', '') <> '' and p_args->>'pin' !~ '^[0-9]{4,8}$') then return jsonb_build_object('error', 'PINFORM'); end if;
    if gid is null then
      insert into public.pickup_guards(school_id, name, token, pin_hash, gate, perms, classes)
        values (sch, left(btrim(p_args->>'name'), 80), encode(gen_random_bytes(18), 'hex'), crypt(p_args->>'pin', gen_salt('bf')), nullif(left(p_args->>'gate', 60), ''),
          coalesce(p_args->'perms', '["view","call","leave","handover"]'::jsonb), coalesce(p_args->'classes', '[]'::jsonb)) returning id into gid;
    else
      update public.pickup_guards set name = left(btrim(p_args->>'name'), 80), gate = nullif(left(p_args->>'gate', 60), ''),
        perms = coalesce(p_args->'perms', perms), classes = coalesce(p_args->'classes', classes), active = coalesce((p_args->>'active')::boolean, active),
        pin_hash = case when coalesce(p_args->>'pin', '') <> '' then crypt(p_args->>'pin', gen_salt('bf')) else pin_hash end,
        token = case when coalesce((p_args->>'renew')::boolean, false) then encode(gen_random_bytes(18), 'hex') else token end,
        fails = 0, locked_until = null where id = gid and school_id = sch;
    end if;
    return jsonb_build_object('ok', true, 'id', gid);
  end if;

  return jsonb_build_object('error', 'OP');
end $$;

-- إشعارات المرحلة (الأدوار القديمة + أدوار المالك + مسؤولو الفصل)
create or replace function public.pickup_notify(p_id uuid, p_status text, p_by uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r public.pickup_calls; c jsonb; nm text; cl text; cid uuid; s record; ids text[]; t text;
begin
  select * into r from public.pickup_calls where id = p_id; if r.id is null then return; end if;
  c := public.pickup_cfg(r.school_id);
  select st.full_name, cl2.name, st.class_id into nm, cl, cid from public.students st left join public.classes cl2 on cl2.id = st.class_id where st.id = r.student_id;
  ids := case p_status
    when 'requested' then array(select jsonb_array_elements_text(c->'staff'->'approve')) || public.pickup_role_staff(c, 'approve', cid)
    when 'called' then array(select jsonb_array_elements_text(c->'staff'->'gate')) || array(select jsonb_array_elements_text(c->'staff'->'approve')) || public.pickup_role_staff(c, 'release', cid)
    when 'released' then array(select jsonb_array_elements_text(c->'staff'->'gate')) || public.pickup_role_staff(c, 'handover', cid)
    else '{}'::text[] end;
  if p_status in ('called', 'released') and coalesce((c->'cls'->>'on')::boolean, false) and cid is not null and jsonb_typeof(c->'cls'->'assign'->(cid::text)) = 'array' then
    ids := ids || array(select jsonb_array_elements_text(c->'cls'->'assign'->(cid::text)));
  end if;
  if p_status = 'requested' and cardinality(ids) = 0 then ids := array(select id::text from public.staff where school_id = r.school_id and is_owner and active); end if;
  t := case p_status when 'requested' then 'طلب استئذان: ' when 'called' then '📣 نداء: ولي الأمر وصل — ' when 'released' then 'خرج من الفصل: ' else null end;
  if t is null then return; end if;
  for s in select distinct x::uuid id from unnest(ids) x loop
    begin
      perform public.notif_push(r.school_id, s.id, 'pickup', t || coalesce(nm, ''), coalesce(cl, '') || coalesce(' · ' || r.reason, '') || coalesce(' · المستلم: ' || r.person, '') || coalesce(' · ' || r.gate, ''), '#/pcall', p_by);
    exception when others then raise warning 'pickup_notify: %', sqlerrm; end;
  end loop;
end $$;

create or replace function public.pickup_step(p_id uuid, p_status text, p_by uuid, p_byname text, p_note text default null)
returns public.pickup_calls language plpgsql security definer set search_path = public as $$
declare r public.pickup_calls;
begin
  update public.pickup_calls set status = p_status,
    called_at = case when p_status = 'called' then coalesce(called_at, now()) else called_at end,
    released_at = case when p_status = 'released' then now() else released_at end,
    done_at = case when p_status in ('handed','done') then coalesce(done_at, now()) else done_at end,
    trail = trail || jsonb_build_array(jsonb_build_object('st', p_status, 'at', now(), 'by', p_by, 'name', p_byname, 'note', nullif(btrim(coalesce(p_note, '')), '')))
    where id = p_id returning * into r;
  perform public.pickup_notify(r.id, p_status, p_by);
  return r;
end $$;

-- رمز الشاشة: يعمل رابط الفصل عند تفعيل النداء الذكي أو نداء البوابة
create or replace function public.pickup_tok(p_token text) returns table(sch uuid, cls uuid) language sql stable security definer set search_path = public as $$
  select * from (
    select s.id as sch, null::uuid as cls from public.schools s
      where length(coalesce(s.settings->'pickup'->>'token', '')) >= 16 and s.settings->'pickup'->>'token' = p_token
    union all
    select s.id, e.key::uuid from public.schools s, jsonb_each_text(coalesce(s.settings->'pickup'->'ctokens', '{}'::jsonb)) e
      where length(coalesce(p_token, '')) >= 16 and e.value = p_token
        and (coalesce((s.settings->'pickup'->'cls'->>'on')::boolean, false) or coalesce((s.settings->'pickup'->>'gate_on')::boolean, false))
  ) x limit 1
$$;

create or replace function public.pickup_screen(p_token text, p_class uuid default null, p_section uuid default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare sch uuid; lk uuid; c jsonb;
begin
  select t.sch, t.cls into sch, lk from public.pickup_tok(p_token) t;
  if sch is null then return jsonb_build_object('error', 'BAD_TOKEN'); end if;
  c := public.pickup_cfg(sch);
  if lk is not null then p_class := lk; p_section := null; end if;
  return jsonb_build_object('school', (select name from public.schools where id = sch), 'voice', c->'voice', 'now', now(), 'locked', lk is not null, 'cls', coalesce(c->'cls', '{}'::jsonb), 'off', not public.pickup_on(c),
    'late', coalesce(nullif(c->>'late', '')::int, 5), 'sound', coalesce(c->>'sound', 'bells'),
    'classes', coalesce((select jsonb_agg(jsonb_build_object('id', cl.id, 'name', cl.name, 'section', cl.section_id) order by cl.sort, cl.name) from public.classes cl join public.sections se on se.id = cl.section_id where se.school_id = sch and coalesce(cl.active, true) and (lk is null or cl.id = lk)), '[]'),
    'calls', case when not public.pickup_on(c) then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', s.full_name, 'class', cl.name, 'class_id', cl.id, 'status', p.status, 'person', p.person, 'gate', p.gate, 'kind', p.kind, 'recalls', p.recalls, 'at', coalesce(p.called_at, p.created_at), 'released_at', p.released_at, 'trail', p.trail) order by coalesce(p.called_at, p.created_at))
      from public.pickup_calls p join public.students s on s.id = p.student_id left join public.classes cl on cl.id = s.class_id
      where p.school_id = sch and p.day = (now() at time zone 'Asia/Riyadh')::date and (p.status in ('called','released') or (p.status in ('handed','done') and p.done_at > now() - interval '3 minutes'))
        and (p_class is null or s.class_id = p_class) and (p_section is null or cl.section_id = p_section)), '[]') end);
end $$;

-- يوم شاشة الفصل: التوقيت المعتمد وحصص الفصل (قراءة فقط)
create or replace function public.screen_day(p_token text, p_class uuid default null) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare sch uuid; lk uuid; cl public.classes; sec public.sections; tz date := (now() at time zone 'Asia/Riyadh')::date; ver uuid;
begin
  select t.sch, t.cls into sch, lk from public.pickup_tok(p_token) t;
  if sch is null then return jsonb_build_object('error', 'BAD_TOKEN'); end if;
  select c.* into cl from public.classes c join public.sections se on se.id = c.section_id where c.id = coalesce(lk, p_class) and se.school_id = sch;
  if cl.id is null then return jsonb_build_object('error', 'NOCLASS'); end if;
  select * into sec from public.sections where id = cl.section_id;
  select v.id into ver from public.timetable_versions v where v.section_id = sec.id and v.status = 'approved' order by v.approved_at desc nulls last limit 1;
  return jsonb_build_object('day', tz, 'now', now(), 'class', jsonb_build_object('id', cl.id, 'name', cl.name), 'section', sec.name,
    'bell', sec.bell, 'periods', sec.periods, 'days', sec.days,
    'disp', coalesce((select jsonb_agg(jsonb_build_object('id', ds.id, 'label', ds.label, 'tag', ds.tag, 'date_from', ds.date_from, 'date_to', ds.date_to, 'published', ds.published, 'published_at', ds.published_at, 'meta', jsonb_build_object('times', ds.meta->'times', 'breaks', ds.meta->'breaks', 'days', ds.meta->'days', 'perDay', ds.meta->'perDay', 'periods', ds.meta->'periods')) order by ds.published_at desc nulls last)
       from public.display_schedules ds where ds.section_id = sec.id and ((ds.published and tz between ds.date_from and ds.date_to) or ds.id::text = coalesce(sec.bell->'pin'->>'id', ''))), '[]'::jsonb),
    'slots', coalesce((select jsonb_agg(jsonb_build_object('d', ts.day, 'p', ts.period, 's', su.name, 't', st.full_name) order by ts.day, ts.period)
       from public.timetable_slots ts left join public.subjects su on su.id = ts.subject_id left join public.staff st on st.id = ts.teacher_id where ts.version_id = ver and ts.class_id = cl.id), '[]'::jsonb),
    'cover', coalesce((select jsonb_agg(jsonb_build_object('p', s.period, 't', st.full_name)) from public.substitutions s left join public.staff st on st.id = s.sub_teacher where s.class_id = cl.id and s.day = tz and s.sub_teacher is not null), '[]'::jsonb));
end $$;

-- تنبيه المعلم داخل المنصة: يشمل أصحاب الأدوار ونداء البوابة
create or replace function public.pickup_my_calls() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare sch uuid := public.my_school(); me uuid := public.me(); c jsonb; dw int := extract(dow from (now() at time zone 'Asia/Riyadh'))::int; isst boolean;
begin
  if sch is null or me is null then return '[]'::jsonb; end if;
  c := public.pickup_cfg(sch);
  if not public.pickup_on(c) or coalesce((c->'cls'->>'on')::boolean, false) is not true or coalesce(c->'cls'->>'teacher', 'true') = 'false' then return '[]'::jsonb; end if;
  isst := public.pickup_staff();
  return coalesce((select jsonb_agg(x order by x->>'at') from (
    select jsonb_build_object('id', p.id, 'student', s.full_name, 'class', cl.name, 'class_id', cl.id, 'status', p.status, 'person', p.person, 'gate', p.gate, 'recalls', p.recalls, 'at', coalesce(p.called_at, p.created_at), 'trail', p.trail,
      'mine', case when jsonb_exists(coalesce(c->'cls'->'assign'->(cl.id::text), '[]'::jsonb), me::text) or public.pickup_role_has(c, me, 'release', cl.id) then 'assign' when isst then 'staff' else 'teach' end) x
    from public.pickup_calls p join public.students s on s.id = p.student_id left join public.classes cl on cl.id = s.class_id
    where p.school_id = sch and p.day = (now() at time zone 'Asia/Riyadh')::date and p.status in ('called', 'released')
      and (isst or jsonb_exists(coalesce(c->'cls'->'assign'->(cl.id::text), '[]'::jsonb), me::text) or public.pickup_role_has(c, me, 'release', cl.id)
        or exists (select 1 from public.timetable_slots ts join public.timetable_versions v on v.id = ts.version_id where v.status = 'approved' and ts.teacher_id = me and ts.class_id = s.class_id and ts.day = dw))
  ) q), '[]'::jsonb);
end $$;

create or replace function public.pickup_cls_release(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare sch uuid := public.my_school(); me uuid := public.me(); c jsonb; r public.pickup_calls; cid uuid; dw int := extract(dow from (now() at time zone 'Asia/Riyadh'))::int; ok boolean;
begin
  if sch is null or me is null then raise exception 'no permission'; end if;
  c := public.pickup_cfg(sch);
  select p.* into r from public.pickup_calls p where p.id = p_id and p.school_id = sch and p.status = 'called';
  if r.id is null then return jsonb_build_object('error', 'STATE'); end if;
  select class_id into cid from public.students where id = r.student_id;
  ok := coalesce((c->'cls'->>'on')::boolean, false) and (public.pickup_staff() or public.pickup_role_has(c, me, 'release', cid) or jsonb_exists(coalesce(c->'cls'->'assign'->(cid::text), '[]'::jsonb), me::text)
     or exists (select 1 from public.timetable_slots ts join public.timetable_versions v on v.id = ts.version_id where v.status = 'approved' and ts.teacher_id = me and ts.class_id = cid and ts.day = dw));
  if not ok then raise exception 'no permission'; end if;
  perform public.pickup_step(r.id, 'released', me, coalesce((select full_name from public.staff where id = me), 'معلم'), 'من تنبيه المنصة');
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.pickup_on(jsonb) from public, anon;
revoke all on function public.pickup_role_has(jsonb, uuid, text, uuid) from public, anon, authenticated;
revoke all on function public.pickup_role_staff(jsonb, text, uuid) from public, anon, authenticated;
revoke all on function public.gate_actor(text, text) from public, anon, authenticated;
revoke all on function public.gate_can(jsonb, text, uuid) from public, anon, authenticated;
revoke all on function public.pickup_notify(uuid, text, uuid) from public, anon, authenticated;
revoke all on function public.pickup_step(uuid, text, uuid, text, text) from public, anon, authenticated;
revoke all on function public.pickup_tok(text) from public, anon, authenticated;
revoke all on function public.gate_api(text, jsonb, text, text) from public;
grant execute on function public.gate_api(text, jsonb, text, text) to anon, authenticated;
revoke all on function public.screen_day(text, uuid) from public;
grant execute on function public.screen_day(text, uuid) to anon, authenticated;
grant execute on function public.pickup_screen(text, uuid, uuid) to anon, authenticated;
grant execute on function public.pickup_my_calls() to authenticated;
grant execute on function public.pickup_cls_release(uuid) to authenticated;
