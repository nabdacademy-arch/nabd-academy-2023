create schema if not exists nabd_cert_private;
revoke all on schema nabd_cert_private from public, anon, authenticated;

create table if not exists nabd_cert_private.exceptional_certificates (
 id uuid primary key default gen_random_uuid(),
 certificate_id text not null unique check (certificate_id ~ '^NABD-[A-Z0-9-]{4,80}$'),
 student_id uuid null references public.profiles(id) on delete set null,
 public_name text not null check (char_length(btrim(public_name)) between 2 and 180),
 course_title text not null check (char_length(btrim(course_title)) between 2 and 220),
 hours integer not null check (hours between 1 and 10000),
 training_start_date date not null,
 training_end_date date not null,
 issue_date date not null,
 administrative_note text not null check (char_length(btrim(administrative_note)) between 5 and 1200),
 issued_by uuid not null references auth.users(id),
 issued_at timestamptz not null default now(),
 constraint exceptional_certificate_dates_check check (training_start_date <= training_end_date)
);
alter table nabd_cert_private.exceptional_certificates enable row level security;
revoke all on nabd_cert_private.exceptional_certificates from public, anon, authenticated;

create or replace function public.nabd_exceptional_certificate_create(p_record jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
 v_id uuid;
 v_cert text;
 v_student uuid;
 v_name text;
 v_course text;
 v_hours integer;
 v_start date;
 v_end date;
 v_issue date;
 v_note text;
begin
 if auth.uid() is distinct from 'ad3221e5-c309-4e50-868c-bad27839ef36'::uuid then
  raise exception 'DIRECTOR_ONLY' using errcode='42501';
 end if;
 v_cert := upper(btrim(p_record->>'certificate_id'));
 v_student := nullif(p_record->>'student_id','')::uuid;
 v_name := btrim(p_record->>'public_name');
 v_course := btrim(p_record->>'course_title');
 v_hours := (p_record->>'hours')::integer;
 v_start := (p_record->>'training_start_date')::date;
 v_end := (p_record->>'training_end_date')::date;
 v_issue := (p_record->>'issue_date')::date;
 v_note := btrim(p_record->>'administrative_note');
 if v_cert !~ '^NABD-[A-Z0-9-]{4,80}$' then raise exception 'INVALID_CERTIFICATE_ID'; end if;
 if v_name is null or char_length(v_name) not between 2 and 180 then raise exception 'INVALID_PUBLIC_NAME'; end if;
 if v_course is null or char_length(v_course) not between 2 and 220 then raise exception 'INVALID_COURSE_TITLE'; end if;
 if v_hours is null or v_hours not between 1 and 10000 then raise exception 'INVALID_HOURS'; end if;
 if v_start is null or v_end is null or v_issue is null or v_start > v_end then raise exception 'INVALID_CERTIFICATE_DATES'; end if;
 if v_note is null or char_length(v_note) not between 5 and 1200 then raise exception 'ADMINISTRATIVE_NOTE_REQUIRED'; end if;
 if v_student is not null and not exists(select 1 from public.profiles p where p.id=v_student and p.role='student') then
  raise exception 'STUDENT_NOT_FOUND';
 end if;
 insert into nabd_cert_private.exceptional_certificates
 (certificate_id,student_id,public_name,course_title,hours,training_start_date,training_end_date,issue_date,administrative_note,issued_by)
 values (v_cert,v_student,v_name,v_course,v_hours,v_start,v_end,v_issue,v_note,auth.uid())
 returning id into v_id;
 return jsonb_build_object('id',v_id,'certificate_id',v_cert,'issued_at',now(),'status','valid');
end $$;

create or replace function public.nabd_exceptional_certificate_list()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
 if auth.uid() is distinct from 'ad3221e5-c309-4e50-868c-bad27839ef36'::uuid then
  raise exception 'DIRECTOR_ONLY' using errcode='42501';
 end if;
 return coalesce((select jsonb_agg(jsonb_build_object(
  'id',e.id,'certificate_id',e.certificate_id,'student_id',e.student_id,
  'public_name',e.public_name,'course_title',e.course_title,'hours',e.hours,
  'training_start_date',e.training_start_date,'training_end_date',e.training_end_date,
  'issue_date',e.issue_date,'administrative_note',e.administrative_note,'issued_at',e.issued_at
 ) order by e.issued_at desc) from nabd_cert_private.exceptional_certificates e),'[]'::jsonb);
end $$;

revoke all on function public.nabd_exceptional_certificate_create(jsonb) from public, anon;
revoke all on function public.nabd_exceptional_certificate_list() from public, anon;
grant execute on function public.nabd_exceptional_certificate_create(jsonb) to authenticated;
grant execute on function public.nabd_exceptional_certificate_list() to authenticated;
