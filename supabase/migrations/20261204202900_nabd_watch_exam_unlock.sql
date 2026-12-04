-- The watching requirement can exist before a final assessment is authored.
alter table nabd_watch_private.rules alter column exam_id drop not null;

create function nabd_watch_private.unlocked(c uuid,u uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select u is not null and not exists(
  select 1 from nabd_watch_private.rules r
  cross join lateral unnest(r.required_ids) as required(v)
  where r.course_id=c and not exists(
    select 1 from nabd_watch_private.coverage w
    where w.course_id=c and w.student_id=u and w.video_id=required.v and w.finished))
$$;
revoke all on function nabd_watch_private.unlocked(uuid,uuid) from public,anon,authenticated;

create function public.nabd_watch_os_exam_visible(p_course uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and (
  coalesce(public.is_admin(),false)
  or exists(select 1 from public.nabd_os_faculty_assignments a
       where a.course_id=p_course and a.lecturer_id=auth.uid() and a.active)
  or (not exists(select 1 from nabd_watch_private.rules r where r.course_id=p_course)
      or (nabd_watch_private.allowed(p_course) and nabd_watch_private.unlocked(p_course,auth.uid()))))
$$;
revoke all on function public.nabd_watch_os_exam_visible(uuid) from public,anon,authenticated;
grant execute on function public.nabd_watch_os_exam_visible(uuid) to authenticated;
-- Existing question-read policy depends on visibility of the parent exam.
create policy nabd_watch_os_exam_read_guard on public.nabd_os_exams as restrictive
 for select to authenticated using (public.nabd_watch_os_exam_visible(course_id));

create or replace function public.nabd_os_submit_exam(p_exam_id uuid, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare c uuid;
begin
 select e.course_id into c from public.nabd_os_exams e
 where e.id=p_exam_id and nabd_academic_private.course_matches(e.course_id,true);
 if not found then raise exception 'EXAM_NOT_AVAILABLE'; end if;
 if exists(select 1 from nabd_watch_private.rules r where r.course_id=c) and
    (not nabd_watch_private.allowed(c) or not nabd_watch_private.unlocked(c,auth.uid())) then
  raise exception 'REQUIRED_VIDEOS_NOT_COMPLETED' using errcode='42501';
 end if;
 return nabd_academic_private.nabd_os_submit_exam(p_exam_id,p_answers);
end $$;

-- The Moodle listing, timed access, questions, submission RPC and existing
-- restrictive submission-insert policy all already call this shared predicate.
create or replace function nabd_academic_private.can_take_quality_exam(p_exam uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.nabd_quality_exams q where q.id=p_exam
  and ((q.course_id is null and q.nabd_academy_wide_exam)
   or (nabd_academic_private.course_matches(q.course_id,true) and
       (not exists(select 1 from nabd_watch_private.rules r where r.course_id=q.course_id)
        or (nabd_watch_private.allowed(q.course_id) and nabd_watch_private.unlocked(q.course_id,auth.uid()))))))
$$;

create or replace function public.nabd_watch_configure(p_course uuid,p_exam uuid,p_videos text[]) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not coalesce(public.is_admin(),false) then raise exception 'ADMIN_REQUIRED' using errcode='42501'; end if;
 if p_exam is null and p_videos is null then
  delete from nabd_watch_private.rules where course_id=p_course;return;
 end if;
 if (p_exam is not null and not exists(select 1 from public.nabd_os_exams x where x.id=p_exam and x.course_id=p_course and x.status='published'))
    or p_videos is null or cardinality(p_videos) not between 1 and 200
    or cardinality(p_videos)<>(select count(distinct v) from unnest(p_videos) v)
    or exists(select 1 from unnest(p_videos) v where not exists(select 1 from nabd_watch_private.media m where m.course_id=p_course and m.video_id=v)) then
  raise exception 'SELECT_REGISTERED_VIDEOS_AND_OPTIONAL_PUBLISHED_EXAM' using errcode='22023';
 end if;
 insert into nabd_watch_private.rules(course_id,exam_id,required_ids) values(p_course,p_exam,p_videos)
 on conflict(course_id) do update set exam_id=excluded.exam_id,required_ids=excluded.required_ids;
end $$;

create or replace function public.nabd_watch_course_status(p_course uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid(); rule nabd_watch_private.rules%rowtype; needed integer; done integer; passed boolean;
begin
 if not nabd_watch_private.allowed(p_course) then raise exception 'ENROLLMENT_REQUIRED' using errcode='42501'; end if;
 select * into rule from nabd_watch_private.rules where course_id=p_course;
 if not found then
  return jsonb_build_object('configured',false,'tracked',(select count(*) from nabd_watch_private.media m where m.course_id=p_course),
   'completed',(select count(*) from nabd_watch_private.coverage w where w.student_id=u and w.course_id=p_course and w.finished));
 end if;
 needed:=cardinality(rule.required_ids);
 select count(*) into done from nabd_watch_private.coverage w
  where w.student_id=u and w.course_id=p_course and w.finished and w.video_id=any(rule.required_ids);
 passed:=exists(select 1 from public.nabd_os_exam_attempts a where a.student_id=u and a.exam_id=rule.exam_id and a.passed);
 return jsonb_build_object('configured',true,'required',needed,'completed',done,'watch_ready',done=needed,
   'final_linked',rule.exam_id is not null,'passed',passed,'ready',done=needed and passed);
end $$;

-- This does not create or publish any exam. Preserve any previous director settings.
-- Initial requirements are the tracked Arabic individual videos, never playlists,
-- inaccessible embeds or the optional English duplicate path.
insert into nabd_watch_private.rules(course_id,exam_id,required_ids)
select c.id,null,array_agg(m.video_id order by m.video_id)
from (values
('medical-terminology','o3dUpdKI5UU'),
('medical-terminology','PJ8EKy0u_Vs'),
('medical-terminology','_l7vkP1CtEE'),
('medical-terminology','JQ4pYs6FytI'),
('medical-terminology','GUp5j_Mydas'),
('medical-terminology','uOgjZoKxGN0'),
('medical-terminology','0Ao4Mmcqo7k'),
('medical-terminology','OAMkOweZI1Q'),
('medical-terminology','J9iDjj5Mtv0'),
('medical-terminology','jjHjU058pSw'),
('general-anatomy','IXCZY0hJUP8'),
('general-anatomy','qyFmEsLQp-I'),
('general-anatomy','0WeIT3X-ZHc'),
('physiology','9lXeRZEdE-w'),
('physiology','cqk7d4Qzy0I'),
('physiology','coU38qzzDOU'),
('physiology','a3lo5uFYb7U'),
('physiology','BTzm2oWl4vU'),
('physiology','wsiA28Ar9kA'),
('physiology','ORaf4XdPF6I'),
('physiology','OyNW1nCD2uo'),
('physiology','6oktiNl4dbI'),
('physiology','gOJbBRTRTPM'),
('physiology','j5T3cTqkJm8'),
('physiology','lsA50mh2YRA'),
('physiology','Dgt4byM-3ao'),
('physiology','lH9w0Nuf5FI'),
('physiology','wwVa_njA3Go'),
('physiology','H8froyyhZQE'),
('physiology','ZNRC7ST-DoA'),
('physiology','n1a6gf2AH7I'),
('physiology','r8RvWYQM0No'),
('physiology','E7UvTYwj4co'),
('physiology','dbJl9n8924o'),
('physiology','KVkOH-VoPyg'),
('physiology','3T04cC6Q-FI'),
('physiology','pgcCYia3ONQ'),
('physiology','_vVJUQIXHWY'),
('biochemistry','-9qwpiB2CRg'),
('biochemistry','JG6bSjX5oqI'),
('biochemistry','P9mxGNeLpy0'),
('biochemistry','18dEmsZj0FI'),
('biochemistry','AGOSo-ATffo'),
('biochemistry','uc4qsuz7Wao'),
('biochemistry','YUOn9KI5xRU'),
('biochemistry','qxWW2gJDR64'),
('biochemistry','TqqEL7DUrC4'),
('biochemistry','wD8DARplLqY'),
('biochemistry','U-xCiWFfHfI'),
('biochemistry','LGrC_l_CBpw'),
('biochemistry','IpYFV2W-B94'),
('biochemistry','avmmytPIFTI'),
('biochemistry','QIxm5pWEX64'),
('biochemistry','YLieT8Oclns'),
('biochemistry','xsFTVsz4mM4'),
('biochemistry','5KOJQ-OxKw4'),
('biochemistry','NTTkSBHTm7k'),
('biochemistry','GtKG0Uam8ro'),
('biochemistry','6eINAz_diHU'),
('biochemistry','2-98FjSqiRE'),
('biochemistry','kkiKWgqSN2o'),
('biochemistry','HVS-liO5rgg'),
('biochemistry','B5ZOVfiuY1A'),
('biochemistry','uprxxTuT12Q'),
('biochemistry','e3jRVe3Xzs0'),
('biochemistry','6ow7n8pkMWo'),
('biochemistry','5_BbNycolEo'),
('biochemistry','b5q4lF3J33s'),
('biochemistry','QIaaJ23P2K4'),
('biochemistry','I_oJoxZUCHM'),
('biochemistry','azF8QoMlGG4'),
('biochemistry','L56fe6XXz70'),
('biochemistry','drqpk2Ijk1A'),
('biochemistry','hlAxztB0PrM'),
('biochemistry','ubvJ17HprI4'),
('biochemistry','RkHBJhxWx88'),
('biochemistry','QtVm6jgjlxc'),
('biochemistry','nVaw8seG5bA'),
('biochemistry','ZQEiot6oUhU'),
('biochemistry','wDCOqWCtBnA'),
('biochemistry','CN7e-VwkIkc'),
('biochemistry','umyj8cmdXNs'),
('biochemistry','ArK43FMBnWg'),
('biochemistry','2b2h9cynXfY'),
('biochemistry','v8aTpIIC1x8'),
('biochemistry','QuFyXSWgxiE'),
('biochemistry','xMJ8xpZkYig'),
('biochemistry','RFlrFrVQN8I'),
('biochemistry','ZANUAhS6b9E'),
('biochemistry','ODypCB4Lk_A'),
('biochemistry','6zE8Zf09uYk'),
('biochemistry','Ieny4479KRg'),
('biochemistry','UqNt_MI4Y8U'),
('biochemistry','O7TQm67yqIk'),
('biochemistry','6qfUyEUjLpg'),
('pathology','iJMD3iTRv0k'),
('pathology','-lu0QNjUgsg'),
('pathology','KcRTjuK88JI'),
('pathology','O9vDneksv6M'),
('pathology','dJOqp_hBEQ8'),
('pathology','ORkKk3cl0R8'),
('pathology','LAXA8U0NN8Y'),
('pathology','0wKeq1T5YI4')
) v(slug,video) join public.courses c on c.slug=v.slug
join nabd_watch_private.media m on m.course_id=c.id and m.video_id=v.video
group by c.id on conflict(course_id) do nothing;
