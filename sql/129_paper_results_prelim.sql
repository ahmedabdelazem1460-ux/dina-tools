-- النطاق: عام
-- التصحيح الأولي: نتيجة محفوظة لكنها غير معتمدة (تُستبعد من التحليل والتقارير حتى تُعتمد)
alter table public.paper_results add column if not exists prelim boolean not null default false;
