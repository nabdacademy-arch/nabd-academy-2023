create table public.nabd_self_study_progress (
 student_id uuid not null references public.profiles(id) on delete cascade,
 course_id uuid not null references public.courses(id) on delete cascade,
 item_key text not null check (item_key ~ '^(unit:[a-z0-9-]{1,60}|video:[A-Za-z0-9_-]{11})$'),
 marked_at timestamptz not null default now(),
 primary key (student_id,course_id,item_key)
);
alter table public.nabd_self_study_progress enable row level security;
revoke all on public.nabd_self_study_progress from public,anon,authenticated;
grant select,insert,delete on public.nabd_self_study_progress to authenticated;
create policy self_study_read on public.nabd_self_study_progress for select to authenticated using (student_id=(select auth.uid()) and exists(select 1 from public.enrollments e where e.student_id=(select auth.uid()) and e.course_id=nabd_self_study_progress.course_id and lower(trim(e.status)) in ('active','approved','completed','complete')));
create policy self_study_mark on public.nabd_self_study_progress for insert to authenticated with check (student_id=(select auth.uid()) and exists(select 1 from public.enrollments e where e.student_id=(select auth.uid()) and e.course_id=nabd_self_study_progress.course_id and lower(trim(e.status)) in ('active','approved','completed','complete')));
create policy self_study_unmark on public.nabd_self_study_progress for delete to authenticated using (student_id=(select auth.uid()) and exists(select 1 from public.enrollments e where e.student_id=(select auth.uid()) and e.course_id=nabd_self_study_progress.course_id and lower(trim(e.status)) in ('active','approved','completed','complete')));
comment on table public.nabd_self_study_progress is 'Student self-reported supplementary study checklist only; never official grades, credit, attendance, viewing time or certification.';
