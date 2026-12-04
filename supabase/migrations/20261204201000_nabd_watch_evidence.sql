-- Separate evidence from the learner's editable study checklist.
-- Events are browser telemetry; they cannot prove attention or identity.
create schema nabd_watch_private;
revoke all on schema nabd_watch_private from public,anon,authenticated;

create table nabd_watch_private.media (
 course_id uuid not null references public.courses(id) on delete cascade,
 video_id text not null check(video_id ~ '^[A-Za-z0-9_-]{11}$'),
 title text not null,
 duration_ms integer not null check(duration_ms between 1000 and 28800000),
 primary key(course_id,video_id)
);
create table nabd_watch_private.coverage (
 student_id uuid not null references public.profiles(id) on delete cascade,
 course_id uuid not null,
 video_id text not null,
 ranges int4multirange not null default '{}',
 finished boolean not null default false,
 primary key(student_id,course_id,video_id),
 foreign key(course_id,video_id) references nabd_watch_private.media(course_id,video_id) on delete cascade
);
create table nabd_watch_private.sessions (
 student_id uuid primary key references public.profiles(id) on delete cascade,
 course_id uuid not null,
 video_id text not null,
 nonce uuid not null,
 position_ms integer,
 last_seen timestamptz not null,
 foreign key(course_id,video_id) references nabd_watch_private.media(course_id,video_id) on delete cascade
);
create table nabd_watch_private.rules (
 course_id uuid primary key references public.courses(id) on delete cascade,
 exam_id uuid not null references public.nabd_os_exams(id) on delete restrict,
 required_ids text[] not null check(cardinality(required_ids) between 1 and 200)
);
revoke all on all tables in schema nabd_watch_private from public,anon,authenticated;
alter table nabd_watch_private.media enable row level security;
alter table nabd_watch_private.coverage enable row level security;
alter table nabd_watch_private.sessions enable row level security;
alter table nabd_watch_private.rules enable row level security;

create function nabd_watch_private.allowed(c uuid) returns boolean
 language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and nabd_academic_private.course_matches(c,true)
  and exists(select 1 from public.enrollments e
    where e.student_id=auth.uid() and e.course_id=c and lower(trim(e.status)) in ('active','approved','completed','complete'))
$$;

create function nabd_watch_private.snapshot(u uuid,c uuid,v text) returns jsonb
 language sql stable set search_path='' as $$
 select jsonb_build_object('available',true,'duration_ms',m.duration_ms,
  'watched_ms',coalesce((select sum(upper(x)-lower(x)) from unnest(w.ranges) x),0),
  'resume_ms',coalesce((select case when lower(x)=0 then upper(x) else 0 end
    from unnest(w.ranges) x order by lower(x) limit 1),0),
  'completed',coalesce(w.finished,false))
 from nabd_watch_private.media m left join nabd_watch_private.coverage w
  on w.student_id=u and w.course_id=m.course_id and w.video_id=m.video_id
 where m.course_id=c and m.video_id=v
$$;
create function public.nabd_watch_status(p_course uuid,p_video text) returns jsonb
 language plpgsql stable security definer set search_path='' as $$
begin
 if not nabd_watch_private.allowed(p_course) then raise exception 'ENROLLMENT_REQUIRED' using errcode='42501'; end if;
 return coalesce(nabd_watch_private.snapshot(auth.uid(),p_course,p_video),jsonb_build_object('available',false));
end $$;
create function public.nabd_watch_start(p_course uuid,p_video text) returns jsonb
 language plpgsql security definer set search_path='' as $$
declare n uuid:=gen_random_uuid(); u uuid:=auth.uid();
begin
 if not nabd_watch_private.allowed(p_course) then raise exception 'ENROLLMENT_REQUIRED' using errcode='42501'; end if;
 if not exists(select 1 from nabd_watch_private.media m where m.course_id=p_course and m.video_id=p_video) then
  return jsonb_build_object('available',false);
 end if;
 insert into nabd_watch_private.sessions(student_id,course_id,video_id,nonce,position_ms,last_seen)
 values(u,p_course,p_video,n,null,clock_timestamp())
 on conflict(student_id) do update set course_id=excluded.course_id,video_id=excluded.video_id,
 nonce=excluded.nonce,position_ms=null,last_seen=excluded.last_seen;
 return nabd_watch_private.snapshot(u,p_course,p_video)||jsonb_build_object('nonce',n);
end $$;
create function public.nabd_watch_tick(p_course uuid,p_video text,p_nonce uuid,p_position_ms integer,
 p_credit boolean,p_ended boolean default false) returns jsonb
 language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); s nabd_watch_private.sessions%rowtype;
 now_at timestamptz:=clock_timestamp(); max_ms integer; next_ms integer; delta integer;
 elapsed_ms integer; r int4multirange; all_ms bigint; head_ms integer; tail_ms integer;
begin
 if not nabd_watch_private.allowed(p_course) then raise exception 'ENROLLMENT_REQUIRED' using errcode='42501'; end if;
 select * into s from nabd_watch_private.sessions where student_id=u for update;
 if not found or s.nonce is distinct from p_nonce or s.course_id is distinct from p_course or s.video_id is distinct from p_video then
  return jsonb_build_object('stale',true);
 end if;
 select m.duration_ms into strict max_ms from nabd_watch_private.media m where m.course_id=p_course and m.video_id=p_video;
 if p_position_ms is null or p_position_ms<0 or p_position_ms>max_ms+2000 then return jsonb_build_object('invalid_position',true); end if;
 next_ms:=least(max_ms,p_position_ms);
 elapsed_ms:=greatest(0,least(30001,round(extract(epoch from now_at-s.last_seen)*1000)));
 delta:=next_ms-coalesce(s.position_ms,next_ms);
 if coalesce(p_credit,false) and s.position_ms is not null and elapsed_ms between 200 and 29999
   and delta>0 and delta<=2*elapsed_ms+350 then
  insert into nabd_watch_private.coverage(student_id,course_id,video_id,ranges)
   values(u,p_course,p_video,int4multirange(int4range(s.position_ms,next_ms,'[)')))
   on conflict(student_id,course_id,video_id) do update
    set ranges=nabd_watch_private.coverage.ranges+excluded.ranges
   returning ranges into r;
 end if;
 if coalesce(p_ended,false) and next_ms>=max_ms-1500 then
   if r is null then select w.ranges into r from nabd_watch_private.coverage w where w.student_id=u and w.course_id=p_course and w.video_id=p_video; end if;
   select coalesce(sum(upper(x)-lower(x)),0),min(lower(x)),max(upper(x))
   into all_ms,head_ms,tail_ms from unnest(r) x;
   -- Encoder/time quantization tolerance, not a percentage rule. Require the start,
   -- end, and at most 1.5 seconds total uncovered across the entire video.
   if head_ms<=350 and tail_ms>=max_ms-1500 and all_ms>=max_ms-1500 then
    update nabd_watch_private.coverage set finished=true
    where student_id=u and course_id=p_course and video_id=p_video;
   end if;
 end if;
 update nabd_watch_private.sessions set position_ms=next_ms,last_seen=now_at where student_id=u;
 return nabd_watch_private.snapshot(u,p_course,p_video);
end $$;
create function public.nabd_watch_course_status(p_course uuid) returns jsonb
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
 return jsonb_build_object('configured',true,'required',needed,'completed',done,'passed',passed,'ready',done=needed and passed);
end $$;
create function public.nabd_watch_request_review(p_course uuid) returns jsonb
 language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); snap jsonb; request_id uuid;
begin
 snap:=public.nabd_watch_course_status(p_course);
 if (snap->>'ready')::boolean is not true then raise exception 'WATCH_AND_ASSESSMENT_REQUIRED' using errcode='42501'; end if;
 insert into public.nabd_os_certificate_requests(course_id,student_id)
 values(p_course,u) on conflict(course_id,student_id) do nothing returning id into request_id;
 if request_id is null then select id into request_id from public.nabd_os_certificate_requests where course_id=p_course and student_id=u; end if;
 return jsonb_build_object('request_id',request_id,'issued',false);
end $$;
create function public.nabd_watch_configure(p_course uuid,p_exam uuid,p_videos text[]) returns void
 language plpgsql security definer set search_path='' as $$
begin
 if not coalesce(public.is_admin(),false) then raise exception 'ADMIN_REQUIRED' using errcode='42501'; end if;
 if p_exam is null and p_videos is null then
  delete from nabd_watch_private.rules where course_id=p_course;return;
 end if;
 if not exists(select 1 from public.nabd_os_exams x where x.id=p_exam and x.course_id=p_course and x.status='published')
   or p_videos is null or cardinality(p_videos) not between 1 and 200
   or cardinality(p_videos)<>(select count(distinct v) from unnest(p_videos) v)
   or exists(select 1 from unnest(p_videos) v where not exists(select 1 from nabd_watch_private.media m where m.course_id=p_course and m.video_id=v)) then
  raise exception 'SELECT_PUBLISHED_EXAM_AND_REGISTERED_VIDEOS' using errcode='22023';
 end if;
 insert into nabd_watch_private.rules(course_id,exam_id,required_ids) values(p_course,p_exam,p_videos)
 on conflict(course_id) do update set exam_id=excluded.exam_id,required_ids=excluded.required_ids;
end $$;
create function public.nabd_watch_plan(p_course uuid) returns jsonb
 language plpgsql stable security definer set search_path='' as $$
declare rule nabd_watch_private.rules%rowtype;
begin
 if not coalesce(public.is_admin(),false) then raise exception 'ADMIN_REQUIRED' using errcode='42501'; end if;
 select * into rule from nabd_watch_private.rules where course_id=p_course;
 return jsonb_build_object('exam_id',rule.exam_id,'required_ids',coalesce(rule.required_ids,array[]::text[]),
  'media',coalesce((select jsonb_agg(jsonb_build_object('id',m.video_id,'title',m.title) order by m.title,m.video_id)
   from nabd_watch_private.media m where m.course_id=p_course),'[]'::jsonb));
end $$;
revoke all on function public.nabd_watch_plan(uuid) from public,anon,authenticated;
grant execute on function public.nabd_watch_plan(uuid) to authenticated;

-- Only courses explicitly configured by the director are subject to the new watch gate.
create function nabd_watch_private.guard_request() returns trigger
 language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is not null and not coalesce(public.is_admin(),false)
    and exists(select 1 from nabd_watch_private.rules where course_id=new.course_id) then
  if new.student_id is distinct from auth.uid()
     or (public.nabd_watch_course_status(new.course_id)->>'ready')::boolean is not true then
    raise exception 'WATCH_AND_ASSESSMENT_REQUIRED' using errcode='42501';
  end if;
 end if;
 return new;
end $$;
create trigger nabd_watch_guard_request before insert on public.nabd_os_certificate_requests
 for each row execute function nabd_watch_private.guard_request();
-- Protect issuance itself, including the existing director-issued certificate action.
-- A rule affects new course certificates only; no previous certificate is touched.
create function nabd_watch_private.guard_issue() returns trigger
 language plpgsql security definer set search_path='' as $$
declare rule nabd_watch_private.rules%rowtype;
begin
 select * into rule from nabd_watch_private.rules r where r.course_id=new.course_id;
 if found and (
  not exists(select 1 from public.enrollments e where e.student_id=new.student_id and e.course_id=new.course_id and lower(trim(e.status)) in ('active','approved','completed','complete'))
  or exists(select 1 from unnest(rule.required_ids) v where not exists(select 1 from nabd_watch_private.coverage w where w.student_id=new.student_id and w.course_id=new.course_id and w.video_id=v and w.finished))
  or not exists(select 1 from public.nabd_os_exam_attempts a where a.student_id=new.student_id and a.exam_id=rule.exam_id and a.passed)
  or not exists(select 1 from public.nabd_os_certificate_requests q where q.student_id=new.student_id and q.course_id=new.course_id and q.status='eligible' and q.reviewer_id is not null)
 ) then
  raise exception 'CERTIFICATE_WATCH_ASSESSMENT_AND_REVIEW_REQUIRED' using errcode='42501';
 end if;
 return new;
end $$;
create trigger nabd_watch_guard_issuance before insert on public.certificates
 for each row execute function nabd_watch_private.guard_issue();
revoke all on all functions in schema nabd_watch_private from public,anon,authenticated;
revoke all on function public.nabd_watch_status(uuid,text),public.nabd_watch_start(uuid,text),
 public.nabd_watch_tick(uuid,text,uuid,integer,boolean,boolean),public.nabd_watch_course_status(uuid),
 public.nabd_watch_request_review(uuid),public.nabd_watch_configure(uuid,uuid,text[]) from public,anon,authenticated;
grant execute on function public.nabd_watch_status(uuid,text),public.nabd_watch_start(uuid,text),
 public.nabd_watch_tick(uuid,text,uuid,integer,boolean,boolean),public.nabd_watch_course_status(uuid),
 public.nabd_watch_request_review(uuid),public.nabd_watch_configure(uuid,uuid,text[]) to authenticated;

insert into nabd_watch_private.media(course_id,video_id,title,duration_ms)
select c.id,v.video,v.title,v.duration_ms from (values
('medical-terminology','o3dUpdKI5UU','مقدمة لأهم المصطلحات الطبية',1237000),
('medical-terminology','PJ8EKy0u_Vs','مقدمة وبنية المصطلحات · 1/2',1578000),
('medical-terminology','_l7vkP1CtEE','بنية المصطلحات · 2/2',1194000),
('medical-terminology','JQ4pYs6FytI','السوابق 1',1006000),
('medical-terminology','GUp5j_Mydas','السوابق 2',966000),
('medical-terminology','uOgjZoKxGN0','اللواحق 1',1272000),
('medical-terminology','0Ao4Mmcqo7k','اللواحق 2',1197000),
('medical-terminology','OAMkOweZI1Q','مصطلحات القلب والأوعية',1672000),
('medical-terminology','J9iDjj5Mtv0','مصطلحات الجهاز التنفسي',1381000),
('medical-terminology','jjHjU058pSw','مصطلحات الجهاز العصبي',1637000),
('general-anatomy','IXCZY0hJUP8','البطن: جدار البطن الأمامي',461000),
('general-anatomy','qyFmEsLQp-I','البطن: الصفاق',314000),
('general-anatomy','0WeIT3X-ZHc','البطن: التروية الدموية للأمعاء',324000),
('physiology','9lXeRZEdE-w','سوائل الجسم (١)',3182000),
('physiology','cqk7d4Qzy0I','سوائل الجسم (٢)',3635000),
('physiology','coU38qzzDOU','الغشاء الخلوي والانتشار البسيط',3671000),
('physiology','a3lo5uFYb7U','جهد الفعل',3268000),
('physiology','BTzm2oWl4vU','جهد الغشاء في الراحة',1808000),
('physiology','wsiA28Ar9kA','تطبيق عملي: فسيولوجيا العضلات',2560000),
('physiology','ORaf4XdPF6I','مدخل إلى فسيولوجيا الدم',2691000),
('physiology','OyNW1nCD2uo','بروتينات البلازما',2987000),
('physiology','6oktiNl4dbI','تكوّن الدم وكريات الدم الحمراء',4079000),
('physiology','gOJbBRTRTPM','مقدمة عضلة القلب',2647000),
('physiology','j5T3cTqkJm8','دورة القلب',5416000),
('physiology','lsA50mh2YRA','النتاج القلبي',5151000),
('physiology','Dgt4byM-3ao','تركيب الجهاز التنفسي ووظيفته',3074000),
('physiology','lH9w0Nuf5FI','مراحل وآلية التهوية',3761000),
('physiology','wwVa_njA3Go','حجوم الرئة وسعاتها',3765000),
('physiology','H8froyyhZQE','مقدمة فسيولوجيا الكلى',3459000),
('physiology','ZNRC7ST-DoA','بنية الكلى ودورانها وتنظيمه الذاتي',5047000),
('physiology','n1a6gf2AH7I','التصفية الكلوية',1870000),
('physiology','r8RvWYQM0No','مقدمة الجهاز الهضمي وهرموناته (١)',1145000),
('physiology','E7UvTYwj4co','هرمونات الجهاز الهضمي (٢)',943000),
('physiology','dbJl9n8924o','فسيولوجيا إفراز اللعاب',799000),
('physiology','KVkOH-VoPyg','مقدمة الغدد الصماء (١)',4451000),
('physiology','3T04cC6Q-FI','مقدمة الغدد الصماء (٢)',4357000),
('physiology','pgcCYia3ONQ','فسيولوجيا الغدة الدرقية',3021000),
('physiology','_vVJUQIXHWY','مراجعة الجهاز العصبي وضغط الدم',3603000),
('biochemistry','-9qwpiB2CRg','مقدمة الكيمياء الحيوية',875000),
('biochemistry','JG6bSjX5oqI','مدخل للسكريات الأحادية',4588000),
('biochemistry','P9mxGNeLpy0','مقدمة الكربوهيدرات والسكريات الأحادية',3658000),
('biochemistry','18dEmsZj0FI','خصائص السكريات الأحادية',2454000),
('biochemistry','AGOSo-ATffo','مشتقات السكريات',1940000),
('biochemistry','uc4qsuz7Wao','السكريات الثنائية',671000),
('biochemistry','YUOn9KI5xRU','السكريات المتعددة',1316000),
('biochemistry','qxWW2gJDR64','الغليكوزأمينوغليكانات',1328000),
('biochemistry','TqqEL7DUrC4','الأحماض الأمينية',4326000),
('biochemistry','wD8DARplLqY','الببتيدات',985000),
('biochemistry','U-xCiWFfHfI','البنية الفراغية للبروتينات',2108000),
('biochemistry','LGrC_l_CBpw','تصنيف البروتينات',2557000),
('biochemistry','IpYFV2W-B94','الهيموغلوبين والميوغلوبين ١',2327000),
('biochemistry','avmmytPIFTI','الهيموغلوبين والميوغلوبين ٢',1253000),
('biochemistry','QIxm5pWEX64','تعريف الإنزيمات وتخصصها',1555000),
('biochemistry','YLieT8Oclns','عوامل تؤثر في نشاط الإنزيمات',1866000),
('biochemistry','xsFTVsz4mM4','تصنيف الإنزيمات',3002000),
('biochemistry','5KOJQ-OxKw4','مقدمة الاستقلاب',2967000),
('biochemistry','NTTkSBHTm7k','هضم الكربوهيدرات',1225000),
('biochemistry','GtKG0Uam8ro','امتصاص الكربوهيدرات',1436000),
('biochemistry','6eINAz_diHU','تحلل الغلوكوز ١',3672000),
('biochemistry','2-98FjSqiRE','تحلل الغلوكوز ٢',2123000),
('biochemistry','kkiKWgqSN2o','استقلاب البيروفات',1335000),
('biochemistry','HVS-liO5rgg','دورة كريبس',2045000),
('biochemistry','B5ZOVfiuY1A','نقل NADH من خارج الميتوكوندريا',680000),
('biochemistry','uprxxTuT12Q','السلسلة التنفسية',2009000),
('biochemistry','e3jRVe3Xzs0','مسار فوسفات البنتوز',1793000),
('biochemistry','6ow7n8pkMWo','مسار أحماض اليورونيك',553000),
('biochemistry','5_BbNycolEo','استقلاب الغليكوجين',1961000),
('biochemistry','b5q4lF3J33s','استحداث الغلوكوز',1203000),
('biochemistry','QIaaJ23P2K4','استقلاب الغالاكتوز',637000),
('biochemistry','I_oJoxZUCHM','استقلاب الفركتوز',564000),
('biochemistry','azF8QoMlGG4','تنظيم الغلوكوز والسكري',2584000),
('biochemistry','L56fe6XXz70','هضم الدهون',1189000),
('biochemistry','drqpk2Ijk1A','مقدمة وتحلل الدهون',957000),
('biochemistry','hlAxztB0PrM','أكسدة الأحماض الدهنية',2616000),
('biochemistry','ubvJ17HprI4','الأجسام الكيتونية',1214000),
('biochemistry','RkHBJhxWx88','تخليق الأحماض الدهنية وتكوّن الدهون',2208000),
('biochemistry','QtVm6jgjlxc','الكوليسترول والإيكوسانويدات',1189000),
('biochemistry','nVaw8seG5bA','الدهون المقترنة',1665000),
('biochemistry','ZQEiot6oUhU','البروتينات الدهنية',2255000),
('biochemistry','wDCOqWCtBnA','هضم البروتين وامتصاصه',1917000),
('biochemistry','CN7e-VwkIkc','مسارات الهدم',1898000),
('biochemistry','umyj8cmdXNs','الأمونيا ودورة اليوريا',1347000),
('biochemistry','ArK43FMBnWg','استقلاب الغليسين',2348000),
('biochemistry','2b2h9cynXfY','استقلاب الفينيل ألانين والتيروزين',2014000),
('biochemistry','v8aTpIIC1x8','استقلاب التريبتوفان',926000),
('biochemistry','QuFyXSWgxiE','استقلاب الأحماض الأمينية الأخرى',3308000),
('biochemistry','xMJ8xpZkYig','فيتامين A',2241000),
('biochemistry','RFlrFrVQN8I','فيتامين D',1253000),
('biochemistry','ZANUAhS6b9E','فيتامينا E وK',722000),
('biochemistry','ODypCB4Lk_A','فيتامين C',682000),
('biochemistry','6zE8Zf09uYk','فيتامينات B1 وB2 وB3',1479000),
('biochemistry','Ieny4479KRg','فيتامين B6 والبيوتين وحمض البانتوثينيك',1252000),
('biochemistry','UqNt_MI4Y8U','كيمياء النيوكليوتيدات',3356000),
('biochemistry','O7TQm67yqIk','مراجعة أساسيات الحمض النووي',6018000),
('biochemistry','6qfUyEUjLpg','الترجمة وتخليق البروتين',2901000),
('biochemistry','4eLjRcHnMCk','Michaelis–Menten kinetics',1374000),
('biochemistry','jJUoQMLMV2E','Enzyme inhibition',1955000),
('biochemistry','y43pIHUtjeM','Lineweaver–Burk plot',1335000),
('pathology','iJMD3iTRv0k','أذية الخلية: النخر والاستماتة والتكلّس',2371000),
('pathology','-lu0QNjUgsg','الالتهاب: الجزء الأول',4590000),
('pathology','KcRTjuK88JI','الالتهاب: الجزء الثاني',1999000),
('pathology','O9vDneksv6M','الالتهاب الحبيبي والسل',1121000),
('pathology','dJOqp_hBEQ8','تجدّد الأنسجة وإصلاحها',2934000),
('pathology','ORkKk3cl0R8','اضطرابات الدورة الدموية: الإقفار والاحتشاء',3297000),
('pathology','LAXA8U0NN8Y','الأورام: الحميدة والخبيثة والنقائل',5216000),
('pathology','0wKeq1T5YI4','أورام العظام وأمراض المفاصل',2134000)
) v(slug,video,title,duration_ms) join public.courses c on c.slug=v.slug;
