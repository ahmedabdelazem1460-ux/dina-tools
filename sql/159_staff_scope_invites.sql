-- النطاق: عام
-- 159: (أ) sec_staff(): الموظفون الظاهرون للحساب حسب عائلة أقسامه (بنين/بنات) — لتصفية القوائم في الواجهة.
--      (ب) رابط دعوة خاص لموظف مضاف مسبقاً بلا حساب (join_codes.extra.invite) يُربط به هو تحديداً ويُوقف بعد الاستخدام.
--      (ج) join_existing: صاحب حساب قائم يفتح رابط قسم آخر فيُضاف للقسم دون إنشاء حساب جديد.
--      إضافي فقط: دوال جديدة وإعادة تعريف دوال قائمة، بلا تعديل بيانات.

create or replace function public.sec_staff() returns setof uuid language sql stable security definer set search_path = public as $$
  with mine as (select distinct public.sec_gender(m.section_id) g from public.memberships m where m.staff_id = public.me())
  select st.id from public.staff st where st.school_id = public.my_school() and (
    public.sec_all() or st.is_owner or st.id = public.me()
    or exists (select 1 from public.memberships m where m.staff_id = st.id and public.sec_gender(m.section_id) in (select g from mine))
    or (not exists (select 1 from public.memberships m where m.staff_id = st.id) and (st.gender is null or st.gender in (select g from mine))))
$$;
revoke all on function public.sec_staff() from public, anon;
grant execute on function public.sec_staff() to authenticated;

create or replace function public.join_info(p_code text) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('section', s.name, 'school', sc.name, 'role', j.role, 'title', j.title, 'label', j.label,
    'invite', (j.extra ? 'invite'), 'invite_name', (select st.full_name from public.staff st where st.id::text = j.extra ->> 'invite' and st.user_id is null),
    'invite_email', (select st.email from public.staff st where st.id::text = j.extra ->> 'invite' and st.user_id is null))
  from public.join_codes j join public.sections s on s.id = j.section_id join public.schools sc on sc.id = s.school_id
  where j.code = p_code and j.active
$$;

create or replace function public.join_with_code(p_code text, p_full_name text, p_email text, p_password text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare j public.join_codes; sch uuid; sid uuid; uid uuid; em text := lower(trim(p_email)); nm text := btrim(regexp_replace(p_full_name, '\s+', ' ', 'g')); inv uuid; ex jsonb;
begin
  select * into j from public.join_codes where code = p_code and active;
  if j.code is null then raise exception 'رابط الانضمام غير صالح أو أُوقف'; end if;
  ex := coalesce(j.extra, '{}'::jsonb);
  inv := nullif(ex ->> 'invite', '')::uuid;
  select school_id into sch from public.sections where id = j.section_id;
  if inv is not null then
    select id, full_name into sid, nm from public.staff where id = inv and school_id = sch and user_id is null and active;
    if sid is null then raise exception 'رابط الدعوة استُخدم من قبل أو أُوقف'; end if;
  end if;
  if length(nm) < 5 then raise exception 'اكتب الاسم الكامل'; end if;
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'البريد الإلكتروني غير صحيح'; end if;
  if length(coalesce(p_password,'')) < 8 then raise exception 'كلمة المرور يجب ألا تقل عن ٨ أحرف'; end if;
  if exists(select 1 from auth.users where lower(email) = em) then raise exception 'هذا البريد مسجّل مسبقاً — سجّل الدخول به'; end if;
  if sid is null then
    -- إن كان للمعلم ملف بلا حساب بنفس الاسم أو البريد نربطه به
    select id into sid from public.staff where school_id = sch and user_id is null and active and (lower(email) = em or regexp_replace(full_name, '^(أ\.|أ/|أ |Ms\.|Mr\.)\s*', '') = regexp_replace(nm, '^(أ\.|أ/|أ |Ms\.|Mr\.)\s*', '')) limit 1;
  end if;
  uid := gen_random_uuid();
  insert into auth.users(instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token)
  values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', em,
    crypt(p_password, gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', nm), now(), now(), '', '', '', '');
  insert into auth.identities(id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), uid::text, uid, jsonb_build_object('sub', uid::text, 'email', em, 'email_verified', true), 'email', now(), now(), now());
  perform set_config('dwp.allow_link', '1', true); perform set_config('dwp.allow_email', '1', true);
  if sid is null then
    insert into public.staff(school_id, user_id, full_name, email) values (sch, uid, nm, em) returning id into sid;
  else
    update public.staff set user_id = uid, email = em where id = sid;
  end if;
  insert into public.memberships(staff_id, section_id, role, can_review_plans, can_export)
    values (sid, j.section_id, j.role, j.role = 'supervisor', j.role = 'supervisor') on conflict (staff_id, section_id) do nothing;
  ex := ex - 'invite';
  if ex <> '{}'::jsonb then update public.memberships set extra = ex where staff_id = sid and section_id = j.section_id; end if;
  if nullif(btrim(coalesce(j.title, '')), '') is not null then update public.staff set title = j.title where id = sid; end if;
  update public.join_codes set uses = uses + 1, active = case when inv is not null then false else active end where code = p_code;
  insert into public.audit_log(staff_id, section_id, action, entity, entity_id, details) values (sid, j.section_id, 'join', 'staff', sid, jsonb_build_object('email', em, 'invite', inv is not null));
  return jsonb_build_object('ok', true);
end $$;

-- صاحب حساب قائم يضيف قسم الرابط إلى حسابه (من يعمل في قسمين أو سجّل من رابط قسم آخر)
create or replace function public.join_existing(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare j public.join_codes; sch uuid; ex jsonb;
begin
  if public.me() is null then raise exception 'سجّل الدخول أولاً'; end if;
  select * into j from public.join_codes where code = p_code and active;
  if j.code is null then raise exception 'رابط الانضمام غير صالح أو أُوقف'; end if;
  if j.extra ? 'invite' and (j.extra ->> 'invite') <> public.me()::text then raise exception 'هذا رابط دعوة خاص بموظف آخر'; end if;
  select school_id into sch from public.sections where id = j.section_id;
  if sch <> public.my_school() then raise exception 'الرابط لمدرسة أخرى'; end if;
  ex := coalesce(j.extra, '{}'::jsonb) - 'invite';
  insert into public.memberships(staff_id, section_id, role, can_review_plans, can_export, extra)
    values (public.me(), j.section_id, j.role, j.role = 'supervisor', j.role = 'supervisor', ex) on conflict (staff_id, section_id) do nothing;
  update public.join_codes set uses = uses + 1 where code = p_code;
  insert into public.audit_log(staff_id, section_id, action, entity, entity_id, details) values (public.me(), j.section_id, 'join', 'membership', public.me(), jsonb_build_object('existing', true));
  return jsonb_build_object('ok', true, 'section', j.section_id);
end $$;
revoke all on function public.join_existing(text) from public, anon;
grant execute on function public.join_existing(text) to authenticated;
