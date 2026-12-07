-- النطاق: عام
-- المالك يقرأ أقسام مدرسته مباشرة حتى لا يُرفض إنشاء قسم جديد (insert … returning). مطبَّق على القاعدتين.
alter policy sections_read on public.sections using ((public.is_owner() and school_id = public.my_school()) or public.is_member(id));
