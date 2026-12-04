begin;
-- Source of truth lives outside editable auth metadata. Signup metadata is
-- accepted only as input on INSERT, never consulted for authorization.
create schema nabd_academic_private;
revoke all on schema nabd_academic_private from public,anon,authenticated;
grant usage on schema nabd_academic_private to anon,authenticated;

create table public.nabd_academic_majors (
 code text primary key,
 title_ar text not null,
 title_en text not null,
 position smallint not null unique
);
alter table public.nabd_academic_majors enable row level security;
revoke all on public.nabd_academic_majors from public,anon,authenticated;
grant select on public.nabd_academic_majors to anon,authenticated;
create policy academic_major_catalog on public.nabd_academic_majors for select to anon,authenticated using (true);
insert into public.nabd_academic_majors values
 ('medicine','الطب البشري','Human Medicine',1),
 ('dentistry','طب الأسنان','Dentistry',2),
 ('nursing','التمريض','Nursing',3),
 ('physiotherapy','العلاج الطبيعي','Physiotherapy',4),
 ('psychology','علم النفس والصحة النفسية','Psychology and Mental Health',5),
 ('veterinary','الطب البيطري','Veterinary Medicine',6),
 ('natural-sciences','العلوم الطبيعية','Natural Sciences',7);

create table public.nabd_student_academic_paths (
 student_id uuid primary key references public.profiles(id) on delete cascade,
 major_code text not null references public.nabd_academic_majors(code),
 academic_year smallint not null check (academic_year between 1 and 8),
 selected_at timestamptz not null default now()
);
alter table public.nabd_student_academic_paths enable row level security;
revoke all on public.nabd_student_academic_paths from public,anon,authenticated;
grant select on public.nabd_student_academic_paths to authenticated;
grant update (major_code,academic_year) on public.nabd_student_academic_paths to authenticated;
create policy academic_path_read on public.nabd_student_academic_paths for select to authenticated
 using (student_id=(select auth.uid()) or (select public.is_admin()));
create policy academic_path_admin_correction on public.nabd_student_academic_paths for update to authenticated
 using ((select public.is_admin())) with check ((select public.is_admin()));

create table public.nabd_course_academic_majors (
 course_id uuid not null references public.courses(id) on delete cascade,
 major_code text not null references public.nabd_academic_majors(code),
 primary key (course_id,major_code)
);
alter table public.nabd_course_academic_majors enable row level security;
revoke all on public.nabd_course_academic_majors from public,anon,authenticated;
grant select,insert,delete on public.nabd_course_academic_majors to authenticated;
create policy academic_offering_admin on public.nabd_course_academic_majors for all to authenticated
 using ((select public.is_admin())) with check ((select public.is_admin()));
create index nabd_course_academic_majors_major_idx on public.nabd_course_academic_majors(major_code,course_id);

insert into public.nabd_course_academic_majors (course_id, major_code)
select c.id,m.major from public.courses c join (values
 ('general-anatomy','medicine'),('medical-terminology','medicine'),('biochemistry','medicine'),('physiology','medicine'),('pathology','medicine'),
 ('general-anatomy','dentistry'),('medical-terminology','dentistry'),
 ('general-anatomy','nursing'),('medical-terminology','nursing'),('physiology','nursing'),
 ('general-anatomy','physiotherapy'),('physiology','physiotherapy'),
 ('biochemistry','natural-sciences')
) m(slug,major) on c.slug=m.slug;
-- Existing active courses' rows are deliberately public outlines, not private lectures.
-- Future rows are private by default until an admin marks the outline public.
alter table public.courses add column nabd_public_outline boolean not null default false;
update public.courses set nabd_public_outline=true
where slug in ('general-anatomy','medical-terminology','biochemistry','physiology','pathology');

create function nabd_academic_private.save_signup_path()
returns trigger language plpgsql security definer set search_path='' as $$
declare major text := new.raw_user_meta_data->>'nabd_major';
declare yr text := new.raw_user_meta_data->>'nabd_academic_year';
begin
 if yr ~ '^[1-8]$' and exists(select 1 from public.nabd_academic_majors where code=major)
    and exists(select 1 from public.profiles where id=new.id and role='student') then
   insert into public.nabd_student_academic_paths(student_id,major_code,academic_year)
   values(new.id,major,yr::smallint) on conflict(student_id) do nothing;
 end if;
 return new;
end
$$;
revoke all on function nabd_academic_private.save_signup_path() from public,anon,authenticated;
-- Alphabetical order is after on_auth_user_created (profile creation).
create trigger on_auth_user_created_z_academic_path after insert on auth.users
 for each row execute function nabd_academic_private.save_signup_path();

create function public.nabd_choose_student_academic_path(p_major text,p_year smallint)
returns table(major_code text,academic_year smallint)
language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid();
begin
 if uid is null or not exists(select 1 from public.profiles p where p.id=uid and p.role='student')
 then raise exception 'STUDENT_ONLY'; end if;
 if p_year is null or p_year not between 1 and 8 or not exists(select 1 from public.nabd_academic_majors m where m.code=p_major)
 then raise exception 'INVALID_ACADEMIC_PATH'; end if;
 insert into public.nabd_student_academic_paths(student_id,major_code,academic_year)
 values(uid,p_major,p_year) on conflict(student_id) do nothing;
 return query select p.major_code,p.academic_year from public.nabd_student_academic_paths p where p.student_id=uid;
end
$$;
revoke all on function public.nabd_choose_student_academic_path(text,smallint) from public,anon,authenticated;
grant execute on function public.nabd_choose_student_academic_path(text,smallint) to authenticated;

create function nabd_academic_private.course_matches(p_course uuid,p_legacy boolean)
returns boolean language sql stable security definer set search_path='' as $$
 select (select auth.uid()) is not null and (
 exists(select 1 from public.nabd_student_academic_paths p
        join public.nabd_course_academic_majors m on m.major_code=p.major_code
        where p.student_id=(select auth.uid()) and m.course_id=p_course)
 or (p_legacy and not exists(select 1 from public.nabd_student_academic_paths p where p.student_id=(select auth.uid()))
     and exists(select 1 from public.enrollments e where e.student_id=(select auth.uid()) and e.course_id=p_course))
 );
$$;
create function nabd_academic_private.can_read_course(p_course uuid,p_public boolean)
returns boolean language sql stable security definer set search_path='' as $$
 select (select public.is_admin())
 or ((select auth.uid()) is not null and (
     exists(select 1 from public.nabd_os_faculty_assignments f where f.active and f.lecturer_id=(select auth.uid()) and f.course_id=p_course)
     or exists(select 1 from public.nabd_teaching_assignments f where f.active and f.lecturer_id=(select auth.uid()) and f.course_id=p_course::text)
 ))
 or (case when exists(select 1 from public.nabd_student_academic_paths p where p.student_id=(select auth.uid()))
          then nabd_academic_private.course_matches(p_course,false)
          else p_public end)
$$;
revoke all on function nabd_academic_private.course_matches(uuid,boolean),nabd_academic_private.can_read_course(uuid,boolean) from public,anon,authenticated;
grant execute on function nabd_academic_private.can_read_course(uuid,boolean) to anon,authenticated;
grant execute on function nabd_academic_private.course_matches(uuid,boolean) to authenticated;
create policy academic_course_scope on public.courses as restrictive for select to anon,authenticated
 using (nabd_academic_private.can_read_course(id,nabd_public_outline));
create policy academic_enrollment_scope on public.enrollments as restrictive for select to authenticated
 using ((select public.is_admin()) or nabd_academic_private.course_matches(course_id,true));

create or replace function public.nabd_moodle_self_enroll(p_course_id uuid)
returns table(course_id uuid,enrollment_status text) language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid();
begin
 if uid is null or not exists(select 1 from public.profiles p where p.id=uid and p.role='student')
 then raise exception 'STUDENT_ONLY'; end if;
 if not nabd_academic_private.course_matches(p_course_id,false)
    or not exists(select 1 from public.courses c where c.id=p_course_id and c.status='active')
 then raise exception 'COURSE_NOT_OPEN'; end if;
 insert into public.enrollments(student_id,course_id,status,progress,enrolled_at)
 values(uid,p_course_id,'active',0,now())
 on conflict on constraint enrollments_student_id_course_id_key do nothing;
 return query select e.course_id,e.status from public.enrollments e where e.student_id=uid and e.course_id=p_course_id;
end
$$;
revoke all on function public.nabd_moodle_self_enroll(uuid) from public,anon,authenticated;
grant execute on function public.nabd_moodle_self_enroll(uuid) to authenticated;

-- Unclassified exams do not become academy-wide by accident.
-- Historic grades are independent of exam availability and remain untouched.
alter table public.nabd_quality_exams add column nabd_academy_wide_exam boolean not null default false;
alter table public.nabd_quality_exams add constraint nabd_exam_single_academic_scope
 check (not nabd_academy_wide_exam or course_id is null);
create function nabd_academic_private.can_take_quality_exam(p_exam uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.nabd_quality_exams q where q.id=p_exam
   and ((q.course_id is null and q.nabd_academy_wide_exam)
        or nabd_academic_private.course_matches(q.course_id,true)))
$$;
revoke all on function nabd_academic_private.can_take_quality_exam(uuid) from public,anon,authenticated;

alter function public.nabd_quality_active_exams() set schema nabd_academic_private;
alter function public.nabd_quality_student_questions(uuid) set schema nabd_academic_private;
alter function public.nabd_quality_submit_exam(uuid,jsonb) set schema nabd_academic_private;
alter function public.nabd_quality_exam_is_open(uuid) set schema nabd_academic_private;
alter function public.nabd_os_submit_exam(uuid,jsonb) set schema nabd_academic_private;
revoke all on function nabd_academic_private.nabd_quality_active_exams(),nabd_academic_private.nabd_quality_student_questions(uuid),
 nabd_academic_private.nabd_quality_submit_exam(uuid,jsonb),nabd_academic_private.nabd_quality_exam_is_open(uuid),
 nabd_academic_private.nabd_os_submit_exam(uuid,jsonb) from public,anon,authenticated;

create function public.nabd_quality_active_exams()
returns table(id uuid,title text,opens_at timestamptz,closes_at timestamptz,duration_minutes integer,question_count integer,course_title text)
language sql stable security definer set search_path='' as $$
 select x.* from nabd_academic_private.nabd_quality_active_exams() x
 where nabd_academic_private.can_take_quality_exam(x.id)
$$;
create function public.nabd_quality_student_questions(p_exam uuid)
returns jsonb language sql stable security definer set search_path='' as $$
 select case when nabd_academic_private.can_take_quality_exam(p_exam)
 then nabd_academic_private.nabd_quality_student_questions(p_exam) end
$$;
create function public.nabd_quality_submit_exam(p_exam uuid,p_answers jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not nabd_academic_private.can_take_quality_exam(p_exam) then raise exception 'EXAM_NOT_AVAILABLE'; end if;
 return nabd_academic_private.nabd_quality_submit_exam(p_exam,p_answers);
end
$$;
create function public.nabd_quality_exam_is_open(p_exam uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select nabd_academic_private.can_take_quality_exam(p_exam) and nabd_academic_private.nabd_quality_exam_is_open(p_exam)
$$;
-- Existing RLS policies bind to the original function OID on ALTER SCHEMA.
-- This restrictive insert policy adds the specialty check even for direct inserts.
create policy academic_quality_submission_scope on public.nabd_quality_submissions as restrictive for insert to authenticated
 with check (public.nabd_quality_exam_is_open(exam_id));
-- The old time gate is still referenced via its original OID by one permissive policy.
grant execute on function nabd_academic_private.nabd_quality_exam_is_open(uuid) to authenticated;

create function public.nabd_os_submit_exam(p_exam_id uuid,p_answers jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.nabd_os_exams e where e.id=p_exam_id and nabd_academic_private.course_matches(e.course_id,true))
 then raise exception 'EXAM_NOT_AVAILABLE'; end if;
 return nabd_academic_private.nabd_os_submit_exam(p_exam_id,p_answers);
end
$$;
revoke all on function public.nabd_quality_active_exams(),public.nabd_quality_student_questions(uuid),
 public.nabd_quality_submit_exam(uuid,jsonb),public.nabd_quality_exam_is_open(uuid),public.nabd_os_submit_exam(uuid,jsonb)
 from public,anon,authenticated;
grant execute on function public.nabd_quality_active_exams(),public.nabd_quality_student_questions(uuid),
 public.nabd_quality_submit_exam(uuid,jsonb),public.nabd_quality_exam_is_open(uuid),public.nabd_os_submit_exam(uuid,jsonb) to authenticated;
commit;
