-- النطاق: عام
-- مراجعات التصحيح الآلي: ختم الاعتماد على النتيجة + سجل سري للمراجعات (يقرؤه المالك وحده). إضافة فقط بلا تعديل بيانات.
alter table public.paper_results add column if not exists reviewed_at timestamptz;

create table if not exists public.paper_review_log (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  exam_id uuid not null,
  skey text,
  student_name text,
  class_id uuid,
  items jsonb not null default '[]'::jsonb,
  n_items integer not null default 0,
  action text not null default 'approved',
  by_user uuid default auth.uid(),
  by_name text,
  created_at timestamptz not null default now()
);
create index if not exists paper_review_log_exam on public.paper_review_log (exam_id, created_at desc);
alter table public.paper_review_log enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='paper_review_log' and policyname='prl_ins') then
    create policy prl_ins on public.paper_review_log for insert with check (public.in_school(school_id));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='paper_review_log' and policyname='prl_sel') then
    create policy prl_sel on public.paper_review_log for select using (public.in_school(school_id) and public.is_owner());
  end if;
end $$;
