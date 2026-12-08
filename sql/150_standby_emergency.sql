-- النطاق: عام
-- 150: الحصص الطارئة في تأمين الحصص — [{class_id|null, period, t|null (المعلم الخارج), why, note, by, at}]
alter table public.standby_days add column if not exists extra jsonb not null default '[]'::jsonb;
