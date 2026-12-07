-- النطاق: عام
-- 136: رصد التأخر وملاحظات الحارس من البوابة — جدول جديد ودالة جديدة (إضافي فقط).
-- يرصد: من يملك «عرض/نداء» (الحارس). يطّلع ويتابع: من يملك دور «reports» أو «approve» (ومنهم المالك والوكيل والموجه).
create table if not exists public.gate_reports (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid references public.students(id) on delete cascade,
  kind text not null check (kind in ('late','note')),
  category text, note text, minutes int, gate text,
  day date not null, at timestamptz not null default now(),
  guard_id uuid, by_staff uuid, by_name text, client_id text,
  status text not null default 'new' check (status in ('new','done','void')),
  action text, handled_by uuid, handled_name text, handled_at timestamptz);
create index if not exists gate_reports_day on public.gate_reports (school_id, day);
create unique index if not exists gate_reports_client on public.gate_reports (school_id, client_id) where client_id is not null;
alter table public.gate_reports enable row level security;
revoke all on public.gate_reports from anon, authenticated;

create or replace function public.gate_report(p_op text, p_args jsonb default '{}'::jsonb, p_token text default null, p_pin text default null) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare a jsonb := public.gate_actor(p_token, p_pin); sch uuid; c jsonb; rep jsonb; by_id uuid; gid_ uuid; who text; x jsonb; r public.gate_reports;
  sid uuid; cid uuid; sec uuid; nm text; cl text; k text; ids text[]; s record; out_ jsonb := '[]'::jsonb; at_ timestamptz; day_ date;
  d0 date := (now() at time zone 'Asia/Riyadh')::date; d1 date; d2 date; note_ text; follower boolean;
begin
  if a ? 'error' then return a; end if;
  sch := (a->>'school')::uuid; c := public.pickup_cfg(sch); rep := coalesce(c->'rep', '{}'::jsonb);
  by_id := nullif(a->>'staff', '')::uuid; gid_ := nullif(a->>'guard', '')::uuid; who := a->>'name';
  follower := (a->'perms') ? 'reports' or (a->'perms') ? 'approve';

  if p_op = 'cfg' then
    return jsonb_build_object('on', coalesce((rep->>'on')::boolean, true), 'follow', follower,
      'add', (a->'perms') ? 'view' or (a->'perms') ? 'call',
      'cats', case when jsonb_typeof(rep->'cats') = 'array' and jsonb_array_length(rep->'cats') > 0 then rep->'cats' else '["الزي المدرسي","سلوك","ولي أمر","أمن وسلامة","النقل","أخرى"]'::jsonb end);
  end if;

  if p_op = 'add' then
    if not coalesce((rep->>'on')::boolean, true) then return jsonb_build_object('error', 'OFF'); end if;
    if not ((a->'perms') ? 'view' or (a->'perms') ? 'call') then return jsonb_build_object('error', 'NOPERM'); end if;
    k := case when p_args->>'kind' = 'late' then 'late' else 'note' end;
    note_ := nullif(btrim(left(coalesce(p_args->>'note', ''), 600)), '');
    at_ := least(now(), greatest(coalesce(nullif(p_args->>'at', '')::timestamptz, now()), now() - interval '2 days'));
    day_ := (at_ at time zone 'Asia/Riyadh')::date;
    for x in select * from jsonb_array_elements(coalesce(p_args->'items', '[]'::jsonb)) limit 40 loop
      sid := nullif(x->>'student', '')::uuid; cid := null; sec := null; nm := null; cl := null;
      if sid is not null then
        select st.class_id, coalesce(cc.section_id, st.section_id), st.full_name, cc.name into cid, sec, nm, cl
          from public.students st left join public.classes cc on cc.id = st.class_id where st.id = sid and st.school_id = sch and st.active;
        continue when nm is null or not (public.gate_can(a, 'view', cid) or public.gate_can(a, 'call', cid));
      elsif k = 'late' or note_ is null then continue;
      end if;
      if x->>'cid' is not null and exists (select 1 from public.gate_reports where school_id = sch and client_id = x->>'cid') then
        out_ := out_ || jsonb_build_array(jsonb_build_object('student', sid, 'res', 'dup')); continue; end if;
      if k = 'late' and exists (select 1 from public.gate_reports where school_id = sch and student_id = sid and kind = 'late' and day = day_ and status <> 'void') then
        out_ := out_ || jsonb_build_array(jsonb_build_object('student', sid, 'res', 'already')); continue; end if;
      insert into public.gate_reports(school_id, student_id, kind, category, note, minutes, gate, day, at, guard_id, by_staff, by_name, client_id)
        values (sch, sid, k, left(p_args->>'category', 60), note_, case when k = 'late' then least(greatest(nullif(p_args->>'minutes', '')::int, 0), 600) end,
          left(p_args->>'gate', 60), day_, at_, gid_, by_id, who, x->>'cid') returning * into r;
      out_ := out_ || jsonb_build_array(jsonb_build_object('student', sid, 'res', 'ok', 'id', r.id));
      -- إشعار المتابعين: أصحاب الأدوار + الوكيل والموجه في قسم الطالب، وإلا المالك
      ids := public.pickup_role_staff(c, 'reports', cid) || public.pickup_role_staff(c, 'approve', cid)
        || array(select mg.staff_id::text from public.module_grants mg join public.staff f on f.id = mg.staff_id
              where f.school_id = sch and f.active and mg.module in ('deputy', 'counselor')
                and (sec is null or not exists (select 1 from public.memberships m where m.staff_id = f.id) or exists (select 1 from public.memberships m where m.staff_id = f.id and m.section_id = sec)))
        || array(select id::text from public.staff where school_id = sch and is_owner and active);
      for s in select distinct z::uuid id from unnest(ids) z loop
        begin
          perform public.notif_push(sch, s.id, 'pickup', case when k = 'late' then '⏰ تأخر: ' else '📝 ملاحظة من البوابة: ' end || coalesce(nm, coalesce(r.category, 'عامة')),
            concat_ws(' · ', cl, r.category, case when r.minutes > 0 then r.minutes || ' دقيقة' end, note_, r.gate, who), '#/pcall', by_id);
        exception when others then raise warning 'gate_report notify: %', sqlerrm; end;
      end loop;
    end loop;
    return jsonb_build_object('ok', true, 'items', out_);
  end if;

  if p_op = 'list' then
    d2 := coalesce(nullif(p_args->>'to', '')::date, d0); d1 := coalesce(nullif(p_args->>'from', '')::date, d2);
    if d2 - d1 > 120 then d1 := d2 - 120; end if;
    return jsonb_build_object('now', now(), 'follow', follower, 'rows', coalesce((
      select jsonb_agg(jsonb_build_object('id', g.id, 'cid', g.client_id, 'kind', g.kind, 'category', g.category, 'note', g.note, 'minutes', g.minutes, 'gate', g.gate, 'day', g.day, 'at', g.at,
          'by', g.by_name, 'status', g.status, 'action', g.action, 'handled', g.handled_name, 'handled_at', g.handled_at, 'student_id', g.student_id, 'student', st.full_name, 'class', cc.name,
          'mine', (gid_ is not null and g.guard_id = gid_) or (by_id is not null and g.by_staff = by_id)) order by g.at desc)
      from public.gate_reports g left join public.students st on st.id = g.student_id left join public.classes cc on cc.id = st.class_id
      where g.school_id = sch and g.day between d1 and d2 and g.status <> 'void'
        and ((gid_ is not null and g.guard_id = gid_) or (by_id is not null and g.by_staff = by_id)
          or (follower and (public.gate_can(a, 'reports', st.class_id) or public.gate_can(a, 'approve', st.class_id))))), '[]'));
  end if;

  select g.* into r from public.gate_reports g where g.school_id = sch and g.id = nullif(p_args->>'id', '')::uuid and g.status <> 'void';
  if r.id is null then return jsonb_build_object('error', 'NOTFOUND'); end if;
  select st.class_id into cid from public.students st where st.id = r.student_id;
  if p_op = 'done' then
    if not (follower and (public.gate_can(a, 'reports', cid) or public.gate_can(a, 'approve', cid))) then return jsonb_build_object('error', 'NOPERM'); end if;
    update public.gate_reports set status = 'done', action = nullif(btrim(left(coalesce(p_args->>'action', ''), 300)), ''), handled_by = by_id, handled_name = who, handled_at = now() where id = r.id;
    return jsonb_build_object('ok', true);
  end if;
  if p_op = 'del' then
    -- تصحيح خطأ (يُخفى ولا يُمحى): صاحب الرصد قبل متابعته وفي يومه، أو المالك
    if not (coalesce((a->>'owner')::boolean, false) or (r.status = 'new' and r.day = d0 and ((gid_ is not null and r.guard_id = gid_) or (by_id is not null and r.by_staff = by_id))))
      then return jsonb_build_object('error', 'NOPERM'); end if;
    update public.gate_reports set status = 'void', handled_by = by_id, handled_name = who, handled_at = now() where id = r.id;
    return jsonb_build_object('ok', true);
  end if;
  return jsonb_build_object('error', 'NOTFOUND');
end $$;
revoke all on function public.gate_report(text, jsonb, text, text) from public;
grant execute on function public.gate_report(text, jsonb, text, text) to anon, authenticated;
