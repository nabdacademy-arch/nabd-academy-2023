create role anon; create role authenticated;
create schema auth;
grant usage on schema auth to authenticated,anon;
create function auth.uid() returns uuid language sql stable as 'select nullif(current_setting(''request.jwt.claim.sub'',true),'''')::uuid';
create table auth.users (id uuid primary key,raw_user_meta_data jsonb,email text);
create table public.profiles(id uuid primary key,role text not null);
create function public.is_admin() returns boolean language sql stable security definer set search_path='' as 'select exists(select 1 from public.profiles p where p.id=auth.uid() and p.role=''admin'')';
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path='' as 'begin insert into public.profiles values(new.id,''student''); return new; end';
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.courses(id uuid primary key,slug text,status text);
create table public.enrollments(student_id uuid,course_id uuid,status text,progress numeric,enrolled_at timestamptz,
 constraint enrollments_student_id_course_id_key unique(student_id,course_id));
create table public.nabd_os_faculty_assignments(lecturer_id uuid,course_id uuid,active boolean);
create table public.nabd_teaching_assignments(lecturer_id uuid,course_id text,active boolean);
create table public.nabd_quality_exams(id uuid primary key,course_id uuid,title text);
create table public.nabd_quality_submissions(id uuid,exam_id uuid,student_id uuid);
create table public.nabd_os_exams(id uuid primary key,course_id uuid);
create table public.nabd_os_course_modules(course_id uuid,title text);
create table public.nabd_teaching_records(course_id text,title text);
create schema storage;
grant usage on schema storage to authenticated;
create table storage.objects(bucket_id text,name text,course_id uuid);

alter table public.courses enable row level security;
alter table public.enrollments enable row level security;
alter table public.nabd_quality_submissions enable row level security;
alter table public.nabd_os_course_modules enable row level security;
alter table public.nabd_teaching_records enable row level security;
alter table storage.objects enable row level security;
grant select on public.courses to anon,authenticated;
grant select on public.enrollments, public.nabd_os_course_modules, public.nabd_teaching_records, storage.objects to authenticated;
grant insert on public.nabd_quality_submissions to authenticated;
create policy courses_old on public.courses for select using(status='active' or public.is_admin());
create policy enrollment_old on public.enrollments for select using(student_id=auth.uid() or public.is_admin());
create policy modules_old on public.nabd_os_course_modules for select using(exists(select 1 from public.enrollments e where e.course_id=nabd_os_course_modules.course_id and e.student_id=auth.uid() and e.status='active'));
create policy teaching_old on public.nabd_teaching_records for select using(exists(select 1 from public.enrollments e where e.course_id::text=nabd_teaching_records.course_id and e.student_id=auth.uid() and e.status='active'));
create policy attachments_old on storage.objects for select using(exists(select 1 from public.enrollments e where e.course_id=objects.course_id and e.student_id=auth.uid() and e.status='active'));

create function public.nabd_quality_active_exams()
returns table(id uuid,title text,opens_at timestamptz,closes_at timestamptz,duration_minutes integer,question_count integer,course_title text)
language sql security definer as 'select q.id,q.title,now(),now(),30,10,q.title from public.nabd_quality_exams q';
create function public.nabd_quality_student_questions(p_exam uuid)
returns jsonb language sql as 'select jsonb_build_object(''exam_id'',p_exam)';
create function public.nabd_quality_submit_exam(p_exam uuid,p_answers jsonb)
returns jsonb language sql as 'select jsonb_build_object(''ok'',true)';
create function public.nabd_quality_exam_is_open(p_exam uuid)
returns boolean language sql as 'select p_exam is not null';
create policy old_exam_insert on public.nabd_quality_submissions for insert
 with check (student_id=auth.uid() and public.nabd_quality_exam_is_open(exam_id));
create function public.nabd_os_submit_exam(p_exam_id uuid,p_answers jsonb)
returns jsonb language sql as 'select jsonb_build_object(''ok'',true)';
create function public.nabd_moodle_self_enroll(p_course_id uuid)
returns table(course_id uuid,enrollment_status text) language sql as 'select p_course_id,''old''::text';
