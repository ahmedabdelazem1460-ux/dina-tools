-- النطاق: عام
-- 151: تسريع فتح المنصة — قراءة الخطة الأسبوعية والجدول المعتمد.
-- سياستا القراءة كانتا تستدعيان is_member(section_of_…) لكل سطر (630 سطراً للأسبوع ≈ 200–330 مللي ثانية).
-- الآن تُحسب الأسابيع/النسخ المسموحة مرة واحدة لكل طلب. الشرط نفسه حرفياً (تحقّق لكل الحسابات: نفس النتيجة).
create or replace function public.pe_read_weeks() returns setof uuid
  language sql stable security definer set search_path to 'public'
as $f$ select w.id from public.weeks w where public.is_member(w.section_id) and (public.is_owner() or not coalesce(w.archived, false)) $f$;

create or replace function public.tts_read_versions() returns setof uuid
  language sql stable security definer set search_path to 'public'
as $f$ select v.id from public.timetable_versions v where public.is_member(v.section_id) $f$;

alter policy pe_read on public.plan_entries using (week_id in (select public.pe_read_weeks()));
alter policy tts_read on public.timetable_slots using (version_id in (select public.tts_read_versions()));
