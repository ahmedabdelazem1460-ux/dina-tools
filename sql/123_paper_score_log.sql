-- النطاق: عام
-- سجل تغيّر درجات الاختبار الورقي + عمود الأسئلة الملغاة (ميزة examvoid).
-- مطبَّق فعلاً على القاعدتين (دينا والمنصة الأم) بنفس التعريف؛ هذا الملف توثيق إضافي idempotent لا يغيّر بيانات.
alter table public.paper_exams add column if not exists voids jsonb not null default '{}'::jsonb;

create table if not exists public.paper_score_log (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  exam_id uuid not null,
  skey text,
  student_name text,
  old_score numeric,
  new_score numeric,
  old_max numeric,
  new_max numeric,
  reason text not null default '',
  by_user uuid default auth.uid(),
  by_name text,
  created_at timestamptz not null default now()
);
create index if not exists paper_score_log_exam on public.paper_score_log (exam_id, created_at desc);
alter table public.paper_score_log enable row level security;
-- السجل يُضاف ويُقرأ فقط ولا يُعدَّل ولا يُحذف
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='paper_score_log' and policyname='psl_sel') then
    create policy psl_sel on public.paper_score_log for select using (in_school(school_id));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='paper_score_log' and policyname='psl_ins') then
    create policy psl_ins on public.paper_score_log for insert with check (in_school(school_id));
  end if;
end $$;
