-- النطاق: عام
-- 158: (أ) المناوبة: رصد التأخر بوقته ثم «حضر الآن» بوقت الحضور الفعلي وإجمالي دقائق التأخر.
--      (ب) المساءلة: الرفع من المسؤول (مساءلة مقترحة/مخالفة/اقتراح) إلى المدير الأكاديمي، التحويل لمساعد، وسجل ردود (مدير المدرسة وغيره).
--      (ج) الفصل بين الأقسام (بنين/بنات): دالتا sec_all/sec_ok وتضييق القراءة على المساءلات والمناوبة والطلاب.
--      إضافي فقط: أعمدة ودوال جديدة، وإعادة تعريف دوال وسياسات قائمة، وتوسيع قيد الحالة — بلا أي تعديل للبيانات.

-- ===== (ج) الفصل بين الأقسام =====
-- جنس القسم من اسمه/اسمه المختصر: «بنات» = f وغيره m (قسما البنين الأهلي والعالمي عائلة واحدة)
create or replace function public.sec_gender(p_section uuid) returns text language sql stable security definer set search_path = public as $$
  select case when coalesce(s.name, '') || ' ' || coalesce(s.short_name, '') ~ 'بنات|طالبات|Girls|girls' then 'f' else 'm' end from public.sections s where s.id = p_section
$$;
-- يرى كل الأقسام: المالك ومن يمنحه في schools.settings.xsec (قائمة معرّفات)
create or replace function public.sec_all() returns boolean language sql stable security definer set search_path = public as $$
  select public.is_owner() or coalesce((select (s.settings -> 'xsec') ? (public.me())::text from public.schools s where s.id = public.my_school()), false)
$$;
-- مسموح له بالقسم: يرى الكل، أو عضو في القسم، أو عضو في قسم من نفس العائلة (بنين مع بنين، بنات مع بنات)
create or replace function public.sec_ok(p_section uuid) returns boolean language sql stable security definer set search_path = public as $$
  select p_section is null or public.sec_all() or exists (
    select 1 from public.memberships m join public.sections s on s.id = m.section_id
    where m.staff_id = public.me() and (m.section_id = p_section or public.sec_gender(s.id) = public.sec_gender(p_section)))
$$;
revoke all on function public.sec_gender(uuid), public.sec_all(), public.sec_ok(uuid) from public, anon;
grant execute on function public.sec_gender(uuid), public.sec_all(), public.sec_ok(uuid) to authenticated;

-- الطلاب: المرشد والإشراف يرون طلاب أقسامهم (وعائلتها) فقط، لا القسم الآخر
alter policy st_read on public.students using ((school_id = my_school()) AND (att_in_class(class_id)
  OR ((has_module('counselor'::text) OR has_module('supervision'::text)) AND sec_ok(section_id))
  OR (EXISTS (SELECT 1 FROM (plan_entries e JOIN weeks w ON ((w.id = e.week_id))) WHERE ((e.class_id = students.class_id) AND (e.teacher_id = me()) AND (NOT w.archived)) LIMIT 1))));

-- سجل المناوبة: أقسامه وعائلتها، أو ما يخصه هو
alter policy duty_read on public.duty_log using ((school_id = my_school()) AND (sec_ok(section_id) OR staff_id = me() OR sub_staff = me()));

-- ===== (أ) المناوبة: رصد التأخر ثم الحضور =====
alter table public.duty_log add column if not exists marked_at timestamptz;   -- وقت رصد التأخر
alter table public.duty_log add column if not exists arrived_at timestamptz;  -- وقت الحضور الفعلي بعد التأخر

create or replace function public.duty_check(p_section uuid, p_day date, p_slot text, p_place text, p_staff uuid, p_status text, p_sub uuid default null, p_note text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare s record; r public.duty_log; ex public.duty_log; dd public.duty_due; v_late integer := 0; v_status text := coalesce(p_status, 'present'); v_grace integer; v_self boolean := (p_staff = public.me()); v_name text; t uuid; v_base timestamptz;
begin
  select * into s from public.sections where id = p_section;
  if s.id is null or s.school_id <> public.my_school() then raise exception 'section not found'; end if;
  if not (v_self or public.duty_manager(p_section)) then raise exception 'no permission'; end if;
  if p_day > (now() at time zone 'Asia/Riyadh')::date then raise exception 'future day'; end if;
  if p_status = 'clear' then
    delete from public.duty_log where section_id = p_section and day = p_day and slot = p_slot and place = coalesce(p_place,'') and staff_id = p_staff;
    return null;
  end if;
  select * into dd from public.duty_due where section_id = p_section and day = p_day and slot = p_slot and place = coalesce(p_place,'') and staff_id = p_staff;
  select * into ex from public.duty_log where section_id = p_section and day = p_day and slot = p_slot and place = coalesce(p_place,'') and staff_id = p_staff;
  v_grace := coalesce(nullif(s.duty -> 'track' ->> 'grace', '')::int, 5);
  -- «حضر الآن» بعد رصد التأخر: يُسجَّل وقت الحضور ويُحسب إجمالي التأخر من الموعد (أو من وقت الرصد إن لم يوجد موعد)
  if v_status = 'arrived' then
    if ex.id is null then raise exception 'no late mark'; end if;
    v_base := coalesce(dd.due_at, ex.due_at, ex.marked_at, ex.at);
    v_late := greatest(0, floor(extract(epoch from (now() - v_base)) / 60)::int);
    update public.duty_log set status = 'late', arrived_at = now(), late_min = v_late, by_staff = public.me(), at = now(),
      note = case when coalesce(p_note, '') <> '' then p_note else note end
      where id = ex.id returning * into r;
    begin
      if coalesce((s.duty -> 'track' ->> 'on')::boolean, false) and coalesce(s.duty -> 'track' ->> 'notifyLate', 'true') <> 'false' and not v_self then
        perform public.notif_push(s.school_id, p_staff, 'duty', 'سُجّل حضورك بعد التأخر', coalesce(nullif(dd.label, ''), 'الإشراف والمناوبة') || ' — حضرت ' || public.duty_hm(now()) || ' وإجمالي التأخر ' || v_late || ' دقيقة.', '#/my', public.me());
      end if;
    exception when others then raise warning 'duty notif: %', sqlerrm; end;
    return to_jsonb(r);
  end if;
  if dd.id is not null and v_status in ('present', 'late') then
    v_late := greatest(0, floor(extract(epoch from (now() - dd.due_at)) / 60)::int);
    if v_self and v_late > v_grace then v_status := 'late'; elsif v_self then v_status := 'present'; end if;
    if not v_self then v_late := case when v_status = 'late' then v_late else 0 end; end if;
  end if;
  insert into public.duty_log(school_id, section_id, day, slot, place, staff_id, status, sub_staff, note, by_staff, at, due_at, late_min, marked_at, arrived_at)
  values (s.school_id, p_section, p_day, p_slot, coalesce(p_place,''), p_staff, v_status, p_sub, coalesce(p_note,''), public.me(), now(), dd.due_at, v_late,
    case when v_status = 'late' and not v_self then now() end, case when v_status = 'late' and v_self then now() end)
  on conflict (section_id, day, slot, place, staff_id) do update set status = excluded.status, sub_staff = excluded.sub_staff, note = excluded.note, by_staff = excluded.by_staff, at = now(), due_at = excluded.due_at, late_min = excluded.late_min,
    marked_at = excluded.marked_at, arrived_at = excluded.arrived_at
  returning * into r;
  begin
    if v_status = 'late' and coalesce((s.duty -> 'track' ->> 'on')::boolean, false) and coalesce(s.duty -> 'track' ->> 'notifyLate', 'true') <> 'false' then
      v_name := coalesce((select full_name from public.staff where id = p_staff), '');
      if v_self then
        perform public.notif_push(s.school_id, p_staff, 'duty', 'تأخر في ' || coalesce(nullif(dd.label, ''), 'الإشراف'),
          'سُجّل تواجدك ' || public.duty_hm(now()) || ' والموعد ' || public.duty_hm(dd.due_at) || ' — تأخر ' || v_late || ' دقيقة.', '#/my', null);
        for t in select * from public.duty_targets(p_section) loop
          perform public.notif_push(s.school_id, t, 'duty', 'تأخر مشرف: ' || v_name, coalesce(nullif(dd.label, ''), 'إشراف') || ' — الموعد ' || public.duty_hm(dd.due_at) || ' وسجّل ' || public.duty_hm(now()) || ' (تأخر ' || v_late || ' د)', '#/duty', null);
        end loop;
      else
        perform public.notif_push(s.school_id, p_staff, 'duty', 'رُصد تأخرك: ' || coalesce(nullif(dd.label, ''), 'الإشراف والمناوبة'),
          'رُصد التأخر ' || public.duty_hm(now()) || coalesce(' والموعد ' || public.duty_hm(dd.due_at), '') || '. توجّه لموقعك الآن.', '#/my', public.me());
      end if;
    end if;
  exception when others then raise warning 'duty notif: %', sqlerrm; end;
  return to_jsonb(r);
end $$;
revoke all on function public.duty_check(uuid, date, text, text, uuid, text, uuid, text) from public, anon;
grant execute on function public.duty_check(uuid, date, text, text, uuid, text, uuid, text) to authenticated;

-- ===== (ب) المساءلة: الرفع والتحويل والردود =====
alter table public.accountability drop constraint if exists accountability_status_check;
alter table public.accountability add constraint accountability_status_check check (status = any (array['raised', 'draft', 'sent', 'answered', 'decided', 'dismissed']));
alter table public.accountability add column if not exists kind text not null default 'acct';        -- acct مساءلة | violation مخالفة | proposal اقتراح
alter table public.accountability add column if not exists assignee uuid references public.staff(id) on delete set null;  -- المحوَّلة إليه (مساعد المدير الأكاديمي)
alter table public.accountability add column if not exists notes jsonb not null default '[]'::jsonb;  -- سجل الردود [{by,name,role,text,at,kind}]
alter table public.accountability add column if not exists raise_note text not null default '';

-- رافعو المساءلات: مدير المناوبة في القسم أو متابعو المساءلات أو من يحددهم المالك في settings.acct.raisers
create or replace function public.acct_raiser(p_section uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public.acct_manager() or (p_section is not null and public.duty_manager(p_section))
    or coalesce((select (s.settings -> 'acct' -> 'raisers') ? (public.me())::text from public.schools s where s.id = public.my_school()), false)
$$;
grant execute on function public.acct_raiser(uuid) to authenticated;

-- من يتابع المساءلة: المالك والمتابعون (كل الأقسام)، ومن يملك الصلاحية ضمن أقسامه
create or replace function public.acct_view(p_section uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public.is_owner() or public.acct_lead() or (public.acct_manager() and public.sec_ok(p_section))
$$;
grant execute on function public.acct_view(uuid) to authenticated;

alter policy ac_read on public.accountability using ((school_id = my_school()) AND (acct_view(section_id) OR assignee = me() OR created_by = me()
  OR ((staff_id = me()) AND (status <> ALL (ARRAY['draft'::text, 'raised'::text, 'dismissed'::text])))));
alter policy ac_upd on public.accountability using ((school_id = my_school()) AND (acct_view(section_id) OR assignee = me())) with check ((school_id = my_school()) AND (acct_view(section_id) OR assignee = me()));
alter policy ac_del on public.accountability using ((school_id = my_school()) AND acct_view(section_id));

-- رفع مساءلة/مخالفة/اقتراح إلى المدير الأكاديمي (لا تظهر للمعلم حتى يعتمدها المسؤول ويرسلها)
create or replace function public.acct_raise(p_staff uuid, p_section uuid, p_kind text, p_items jsonb, p_note text, p_source jsonb default '{}'::jsonb, p_date date default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare s record; v_id uuid; me_name text; v_kind text := case when p_kind in ('acct', 'violation', 'proposal') then p_kind else 'acct' end;
begin
  if public.me() is null then raise exception 'no permission'; end if;
  select * into s from public.sections where id = p_section and school_id = public.my_school();
  if p_section is not null and s.id is null then raise exception 'section not found'; end if;
  if not public.acct_raiser(p_section) then raise exception 'no permission'; end if;
  if not exists (select 1 from public.staff where id = p_staff and school_id = public.my_school()) then raise exception 'staff not found'; end if;
  if jsonb_typeof(coalesce(p_items, '[]'::jsonb)) <> 'array' then raise exception 'bad items'; end if;
  select full_name into me_name from public.staff where id = public.me();
  insert into public.accountability(school_id, section_id, staff_id, subject, items, source, incident_date, status, kind, raise_note, reporter_name, reporter_role, created_by)
  values (public.my_school(), p_section, p_staff, left(coalesce(p_items ->> 0, 'مساءلة'), 300), coalesce(p_items, '[]'::jsonb), coalesce(p_source, '{}'::jsonb),
    coalesce(p_date, (now() at time zone 'Asia/Riyadh')::date), 'raised', v_kind, left(coalesce(p_note, ''), 2000), coalesce(me_name, ''), '', public.me())
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.acct_raise(uuid, uuid, text, jsonb, text, jsonb, date) from public, anon;
grant execute on function public.acct_raise(uuid, uuid, text, jsonb, text, jsonb, date) to authenticated;

-- رد / تعليق على المساءلة (المدير الأكاديمي، مدير المدرسة، المحوَّلة إليه، الرافع) — يُشعر بقية الأطراف
create or replace function public.acct_note(p_id uuid, p_text text, p_kind text default 'note') returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.accountability; nm text; t text := btrim(coalesce(p_text, '')); l uuid; n jsonb;
begin
  select * into a from public.accountability where id = p_id and school_id = public.my_school();
  if a.id is null then raise exception 'not found'; end if;
  if not (public.acct_view(a.section_id) or a.assignee = public.me() or a.created_by = public.me()) then raise exception 'no permission'; end if;
  if t = '' then raise exception 'اكتب الرد'; end if;
  select full_name into nm from public.staff where id = public.me();
  n := jsonb_build_object('by', public.me(), 'name', coalesce(nm, ''), 'text', left(t, 3000), 'at', now(), 'kind', left(coalesce(p_kind, 'note'), 20));
  update public.accountability set notes = coalesce(notes, '[]'::jsonb) || jsonb_build_array(n) where id = p_id;
  begin
    for l in select distinct x from (select a.created_by x union select a.assignee union select * from public.acct_leads(a.school_id)) q where x is not null and x <> public.me() and x <> a.staff_id loop
      perform public.notif_push(a.school_id, l, 'acct', 'رد على مساءلة: ' || coalesce((select full_name from public.staff where id = a.staff_id), ''), coalesce(nm, '') || ': ' || left(t, 140), '#/accountability', public.me());
    end loop;
  exception when others then null; end;
  return n;
end $$;
revoke all on function public.acct_note(uuid, text, text) from public, anon;
grant execute on function public.acct_note(uuid, text, text) to authenticated;

-- تحويل المساءلة لمساعد (أو إلغاء التحويل بـ null) مع ملاحظة
create or replace function public.acct_forward(p_id uuid, p_to uuid, p_note text default '') returns void language plpgsql security definer set search_path = public as $$
declare a public.accountability; nm text; tn text;
begin
  select * into a from public.accountability where id = p_id and school_id = public.my_school();
  if a.id is null then raise exception 'not found'; end if;
  if not public.acct_view(a.section_id) then raise exception 'no permission'; end if;
  if p_to is not null and not exists (select 1 from public.staff where id = p_to and school_id = a.school_id and active) then raise exception 'staff not found'; end if;
  select full_name into nm from public.staff where id = public.me();
  select full_name into tn from public.staff where id = p_to;
  update public.accountability set assignee = p_to,
    notes = coalesce(notes, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('by', public.me(), 'name', coalesce(nm, ''), 'kind', 'forward', 'at', now(),
      'text', case when p_to is null then 'أُلغي التحويل' else 'حُوّلت إلى ' || coalesce(tn, '') end || case when btrim(coalesce(p_note, '')) <> '' then ' — ' || left(p_note, 1000) else '' end))
    where id = p_id;
  if p_to is not null and p_to <> public.me() then
    begin
      perform public.notif_push(a.school_id, p_to, 'acct', 'حُوّلت إليك مساءلة', coalesce((select full_name from public.staff where id = a.staff_id), '') || ' — ' || coalesce(nullif(a.subject, ''), 'مساءلة') || case when btrim(coalesce(p_note, '')) <> '' then ' · ' || left(p_note, 120) else '' end, '#/accountability', public.me());
    exception when others then null; end;
  end if;
end $$;
revoke all on function public.acct_forward(uuid, uuid, text) from public, anon;
grant execute on function public.acct_forward(uuid, uuid, text) to authenticated;

-- الإرسال للمعلم يعمل أيضاً للمساءلة المرفوعة بعد اعتمادها
create or replace function public.acct_send(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
declare a public.accountability;
begin
  select * into a from public.accountability where id = p_id and school_id = public.my_school();
  if a.id is null then raise exception 'not found'; end if;
  if not (public.acct_view(a.section_id) or a.assignee = public.me()) then raise exception 'no permission'; end if;
  update public.accountability set status = 'sent' where id = p_id and status in ('draft', 'raised');
end $$;
grant execute on function public.acct_send(uuid) to authenticated;

-- المشغّل: إشعار المتابعين عند الرفع (والبقية كما في 157)
create or replace function public.acct_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare t text := coalesce(nullif(new.subject, ''), 'مساءلة'); nm text; actor uuid := public.me(); l uuid;
  kn text := case new.kind when 'violation' then 'مخالفة مرفوعة' when 'proposal' then 'اقتراح مساءلة' else 'مساءلة مرفوعة' end;
begin
  select full_name into nm from public.staff where id = new.staff_id; nm := coalesce(nm, 'معلم');
  if new.status = 'raised' and tg_op = 'INSERT' then
    for l in select * from public.acct_leads(new.school_id) loop
      if l <> new.staff_id and l is distinct from actor then perform public.notif_push(new.school_id, l, 'acct', kn || ': ' || nm, t || coalesce(' — من ' || nullif(new.reporter_name, ''), ''), '#/accountability', actor); end if;
    end loop;
  elsif new.status = 'sent' and (tg_op = 'INSERT' or old.status in ('draft', 'raised')) then
    perform public.notif_push(new.school_id, new.staff_id, 'acct', 'نموذج مساءلة بانتظار إفادتك', t || ' — اكتب إفادتك ووقّع من صفحتك.', '#/my', actor);
    for l in select distinct x from (select * from public.acct_leads(new.school_id) union select new.assignee) q(x) where x is not null loop
      if l <> new.staff_id and l is distinct from actor then perform public.notif_push(new.school_id, l, 'acct', 'مساءلة جديدة: ' || nm, t, '#/accountability', actor); end if;
    end loop;
  elsif tg_op = 'UPDATE' and new.status = 'answered' and (old.status is distinct from 'answered' or old.statement is distinct from new.statement) then
    for l in select distinct x from (select new.created_by x union select new.assignee union select * from public.acct_leads(new.school_id)) q where x is not null loop
      if l <> new.staff_id then perform public.notif_push(new.school_id, l, 'acct', 'إفادة معلم على مساءلة: ' || nm, t, '#/accountability', actor); end if;
    end loop;
  elsif tg_op = 'UPDATE' and new.status = 'decided' and old.status is distinct from 'decided' then
    perform public.notif_push(new.school_id, new.staff_id, 'acct', 'صدر القرار في نموذج المساءلة', t, '#/my', actor);
    for l in select distinct x from (select * from public.acct_leads(new.school_id) union select new.assignee union select new.created_by) q(x) where x is not null loop
      if l <> new.staff_id and l is distinct from actor then perform public.notif_push(new.school_id, l, 'acct', 'اعتُمد قرار المساءلة: ' || nm, t, '#/accountability', actor); end if;
    end loop;
  end if;
  return new;
exception when others then return new;
end $$;
create or replace trigger acct_notify after insert or update of status, statement on public.accountability for each row execute function public.acct_notify();
