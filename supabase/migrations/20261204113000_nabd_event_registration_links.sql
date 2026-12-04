begin;
create schema nabd_event_private;
revoke all on schema nabd_event_private from public,anon,authenticated;
create table nabd_event_private.events (
 id uuid primary key default gen_random_uuid(),
 token uuid not null unique default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 title text not null check (char_length(title) between 3 and 140),
 speaker text not null default '' check (char_length(speaker)<=140),
 purpose text not null default '' check (char_length(purpose)<=300),
 summary text not null default '' check (char_length(summary)<=1600),
 schedule_note text not null default '' check (char_length(schedule_note)<=140),
 state text not null check (state in ('draft','published','closed','archived')),
 capacity integer not null check(capacity between 1 and 1000),
 signup_count integer not null default 0 check(signup_count>=0 and signup_count<=capacity),
 revision integer not null default 1,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check (state <> 'published' or char_length(summary)>=8)
);
create index event_owner_updated on nabd_event_private.events(owner_id,updated_at desc,id desc);
create table nabd_event_private.signups (
 id bigint generated always as identity primary key,
 event_id uuid not null references nabd_event_private.events(id) on delete cascade,
 request_id uuid not null,
 full_name_ar text not null check (char_length(full_name_ar) between 3 and 120),
 full_name_en text not null check (char_length(full_name_en) between 3 and 120),
 major text not null check(major in ('medicine','dentistry','nursing','physiotherapy','psychology','veterinary','natural-sciences','other')),
 study_year smallint not null check(study_year between 0 and 8),
 academy_feedback text not null default '' check(char_length(academy_feedback)<=500),
 founder_knowledge text not null default '' check(char_length(founder_knowledge)<=500),
 expected_benefit text not null default '' check(char_length(expected_benefit)<=500),
 created_at timestamptz not null default now(),
 unique(event_id,request_id)
);
create index event_signups_cursor on nabd_event_private.signups(event_id,id desc);
create index event_signups_by_time on nabd_event_private.signups(event_id,created_at desc);
alter table nabd_event_private.events enable row level security;
alter table nabd_event_private.signups enable row level security;
revoke all on all tables in schema nabd_event_private from public,anon,authenticated;
revoke all on all sequences in schema nabd_event_private from public,anon,authenticated;

create function nabd_event_private.require_director()
returns uuid language plpgsql stable security definer set search_path='' as $$
declare uid uuid := auth.uid();
begin
 if uid is null or not public.is_admin() then raise exception 'DIRECTOR_REQUIRED' using errcode='42501'; end if;
 return uid;
end
$$;
revoke all on function nabd_event_private.require_director() from public,anon,authenticated;

create function public.nabd_event_director_list(p_offset integer default 0)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare uid uuid := nabd_event_private.require_director();
begin
 if p_offset is null or p_offset<0 or p_offset>100000 then raise exception 'INVALID_OFFSET'; end if;
 return coalesce((select jsonb_agg(to_jsonb(e)-'owner_id' order by e.updated_at desc,e.id desc)
 from (select * from nabd_event_private.events x where x.owner_id=uid
       order by x.updated_at desc,x.id desc offset p_offset limit 21) e),'[]'::jsonb);
end
$$;
create function public.nabd_event_director_save(
 p_id uuid,p_revision integer,p_title text,p_speaker text,p_purpose text,
 p_summary text,p_schedule text,p_capacity integer,p_action text
)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := nabd_event_private.require_director(); e nabd_event_private.events%rowtype;
 t text := btrim(coalesce(p_title,'')); s text := btrim(coalesce(p_summary,''));
 sp text := btrim(coalesce(p_speaker,'')); pu text := btrim(coalesce(p_purpose,''));
 sc text := btrim(coalesce(p_schedule,''));
begin
 if p_action is null or p_action not in ('draft','published') or p_capacity is null or p_capacity not between 1 and 1000
 or char_length(t) not between 3 and 140 or char_length(s)>1600 or char_length(sp)>140
 or char_length(pu)>300 or char_length(sc)>140 or (p_action='published' and char_length(s)<8)
 then raise exception 'INVALID_EVENT'; end if;
 if p_id is null then
  if p_revision is not null then raise exception 'EVENT_CHANGED'; end if;
  insert into nabd_event_private.events(owner_id,title,speaker,purpose,summary,schedule_note,capacity,state)
  values(uid,t,sp,pu,s,sc,p_capacity,p_action) returning * into e;
 else
  select * into e from nabd_event_private.events where id=p_id and owner_id=uid for update;
  if not found or e.state='archived' then raise exception 'EVENT_NOT_AVAILABLE'; end if;
  if e.revision is distinct from p_revision then raise exception 'EVENT_CHANGED'; end if;
  if p_capacity<e.signup_count then raise exception 'BELOW_REGISTERED'; end if;
  if p_action='draft' and e.state='published' then raise exception 'CLOSE_FIRST'; end if;
  if p_action='draft' and e.state<>'draft' then raise exception 'USE_CLOSE'; end if;
  update nabd_event_private.events set title=t,speaker=sp,purpose=pu,summary=s,schedule_note=sc,
    capacity=p_capacity,state=p_action,revision=revision+1,updated_at=now()
   where id=e.id returning * into e;
 end if;
 return to_jsonb(e)-'owner_id';
end
$$;
create function public.nabd_event_director_change(p_id uuid,p_revision integer,p_action text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := nabd_event_private.require_director(); e nabd_event_private.events%rowtype;
begin
 select * into e from nabd_event_private.events where id=p_id and owner_id=uid for update;
 if not found or e.state='archived' then raise exception 'EVENT_NOT_AVAILABLE'; end if;
 if e.revision is distinct from p_revision then raise exception 'EVENT_CHANGED'; end if;
 if p_action='close' and e.state='published' then
  update nabd_event_private.events set state='closed',updated_at=now(),revision=revision+1 where id=e.id returning * into e;
 elsif p_action='archive' then
  update nabd_event_private.events set state='archived',updated_at=now(),revision=revision+1 where id=e.id returning * into e;
 else raise exception 'INVALID_EVENT_ACTION';
 end if;
 return to_jsonb(e)-'owner_id';
end
$$;
create function public.nabd_event_director_signups(p_id uuid,p_before bigint default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare uid uuid := nabd_event_private.require_director();
begin
 if not exists(select 1 from nabd_event_private.events where id=p_id and owner_id=uid) then raise exception 'EVENT_NOT_AVAILABLE'; end if;
 return coalesce((select jsonb_agg(to_jsonb(x)-'request_id'-'event_id' order by x.id desc)
 from (select * from nabd_event_private.signups s where s.event_id=p_id and (p_before is null or s.id<p_before)
 order by s.id desc limit 51) x),'[]'::jsonb);
end
$$;
create function public.nabd_event_public_details(p_token uuid)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('title',e.title,'speaker',e.speaker,'purpose',e.purpose,'summary',e.summary,
   'schedule_note',e.schedule_note,'available',e.signup_count<e.capacity)
 from nabd_event_private.events e where e.token=p_token and e.state='published'
$$;
create function public.nabd_event_public_signup(
 p_token uuid,p_request uuid,p_name_ar text,p_name_en text,p_major text,p_year smallint,
 p_academy text,p_founder text,p_benefit text
)
returns boolean language plpgsql security definer set search_path='' as $$
declare e nabd_event_private.events%rowtype;
 ar text := btrim(coalesce(p_name_ar,'')); en text := btrim(coalesce(p_name_en,''));
 a text := btrim(coalesce(p_academy,'')); f text := btrim(coalesce(p_founder,''));
 b text := btrim(coalesce(p_benefit,''));
begin
 if p_request is null or char_length(ar) not between 3 and 120 or char_length(en) not between 3 and 120
 or char_length(a)>500 or char_length(f)>500 or char_length(b)>500 or p_year is null or p_year not between 0 and 8
 or p_major is null or p_major not in ('medicine','dentistry','nursing','physiotherapy','psychology','veterinary','natural-sciences','other')
 then raise exception 'INVALID_SIGNUP'; end if;
 select * into e from nabd_event_private.events where token=p_token for update;
 if not found then raise exception 'REGISTRATION_CLOSED'; end if;
 -- An exact retry receives the same receipt, even if the final seat closed the form.
 if exists(select 1 from nabd_event_private.signups where event_id=e.id and request_id=p_request) then return true; end if;
 if e.state<>'published' then raise exception 'REGISTRATION_CLOSED'; end if;
 if e.signup_count>=e.capacity then raise exception 'REGISTRATION_FULL'; end if;
 if (select count(*) from nabd_event_private.signups where event_id=e.id and created_at>now()-interval '1 minute')>=120
 then raise exception 'REGISTRATION_BUSY'; end if;
 insert into nabd_event_private.signups(event_id,request_id,full_name_ar,full_name_en,major,study_year,academy_feedback,founder_knowledge,expected_benefit)
 values(e.id,p_request,ar,en,p_major,p_year,a,f,b);
 update nabd_event_private.events set signup_count=signup_count+1 where id=e.id;
 return true;
end
$$;
revoke all on function public.nabd_event_director_list(integer),public.nabd_event_director_save(uuid,integer,text,text,text,text,text,integer,text),
 public.nabd_event_director_change(uuid,integer,text),public.nabd_event_director_signups(uuid,bigint) from public,anon,authenticated;
grant execute on function public.nabd_event_director_list(integer),public.nabd_event_director_save(uuid,integer,text,text,text,text,text,integer,text),
 public.nabd_event_director_change(uuid,integer,text),public.nabd_event_director_signups(uuid,bigint) to authenticated;
revoke all on function public.nabd_event_public_details(uuid),public.nabd_event_public_signup(uuid,uuid,text,text,text,smallint,text,text,text)
 from public,anon,authenticated;
grant execute on function public.nabd_event_public_details(uuid),public.nabd_event_public_signup(uuid,uuid,text,text,text,smallint,text,text,text)
 to anon,authenticated;
commit;
