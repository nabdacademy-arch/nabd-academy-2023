create schema nabd_volunteer_private;
revoke all on schema nabd_volunteer_private from public,anon,authenticated;
grant usage on schema nabd_volunteer_private to authenticated;

create table public.nabd_volunteer_activities (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid(),
 council_code text not null check(council_code in ('trustees','academic','research','students','international','quality','digital','humanitarian')),
 member_code text not null default '',
 work_date date not null,
 category text not null check(category in ('coordination','education','research','quality','community','digital')),
 title text not null check(length(btrim(title)) between 5 and 160),
 description text not null check(length(btrim(description)) between 20 and 2000),
 evidence text not null check(length(btrim(evidence)) between 5 and 1000),
 minutes integer not null check(minutes between 15 and 480),
 status text not null default 'pending' check(status in ('pending','approved','returned')),
 reviewer_note text not null default '' check(length(reviewer_note)<=1000),
 reviewed_by uuid,
 reviewed_at timestamptz,
 created_at timestamptz not null default now(),
 points integer generated always as (case when status='approved' then case category when 'research' then 10 when 'education' then 10 when 'quality' then 8 when 'digital' then 8 when 'community' then 8 else 5 end else 0 end) stored,
 check((status='pending' and reviewed_by is null and reviewed_at is null) or (status in ('approved','returned') and reviewed_by is not null and reviewed_by<>user_id and reviewed_at is not null))
);
create unique index nabd_volunteer_unique_activity on public.nabd_volunteer_activities(user_id,council_code,work_date,lower(btrim(title)));
create index nabd_volunteer_council_month on public.nabd_volunteer_activities(council_code,work_date,status);
alter table public.nabd_volunteer_activities enable row level security;
revoke all on public.nabd_volunteer_activities from public,anon,authenticated;
grant select on public.nabd_volunteer_activities to authenticated;
grant insert(council_code,work_date,category,title,description,evidence,minutes) on public.nabd_volunteer_activities to authenticated;
grant update(status,reviewer_note) on public.nabd_volunteer_activities to authenticated;
create policy nabd_volunteer_read on public.nabd_volunteer_activities for select to authenticated using(user_id=(select auth.uid()) or (select public.is_admin()) or exists(select 1 from public.nabd_council_memberships m where m.user_id=(select auth.uid()) and m.active and m.council_code=nabd_volunteer_activities.council_code and m.position in ('chair','vice_chair')));
create policy nabd_volunteer_submit on public.nabd_volunteer_activities for insert to authenticated with check(user_id=(select auth.uid()) and status='pending' and exists(select 1 from public.nabd_council_memberships m where m.user_id=(select auth.uid()) and m.active and m.council_code=nabd_volunteer_activities.council_code));
create policy nabd_volunteer_review on public.nabd_volunteer_activities for update to authenticated using(status='pending' and user_id<>(select auth.uid()) and ((select public.is_admin()) or exists(select 1 from public.nabd_council_memberships m where m.user_id=(select auth.uid()) and m.active and m.council_code=nabd_volunteer_activities.council_code and m.position in ('chair','vice_chair')))) with check(status in ('approved','returned') and reviewed_by=(select auth.uid()) and user_id<>(select auth.uid()) and ((select public.is_admin()) or exists(select 1 from public.nabd_council_memberships m where m.user_id=(select auth.uid()) and m.active and m.council_code=nabd_volunteer_activities.council_code and m.position in ('chair','vice_chair'))));
create function nabd_volunteer_private.activity_guard() returns trigger language plpgsql set search_path='' as $$
declare m record;
begin
if tg_op='INSERT' then
 select member_code,appointed_at into m from public.nabd_council_memberships where user_id=auth.uid() and council_code=new.council_code and active;
 if auth.uid() is null or new.user_id<>auth.uid() or not found then raise exception 'Active council membership required'; end if;
 if new.work_date>(now() at time zone 'Asia/Gaza')::date or new.work_date<(m.appointed_at at time zone 'Asia/Gaza')::date then raise exception 'Date must be within appointment and not in future'; end if;
 new.member_code=m.member_code;
else
 if auth.uid() is null or old.user_id=auth.uid() or old.status<>'pending' or new.status not in ('approved','returned') then raise exception 'Invalid review'; end if;
 if new.status='returned' and length(btrim(new.reviewer_note))<5 then raise exception 'Return requires explanation'; end if;
 new.reviewed_by=auth.uid(); new.reviewed_at=now();
end if;
return new;
end $$;
revoke all on function nabd_volunteer_private.activity_guard() from public,anon,authenticated;
create trigger nabd_volunteer_activity_guard before insert or update on public.nabd_volunteer_activities for each row execute function nabd_volunteer_private.activity_guard();

create table public.nabd_volunteer_certificates (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid(),
 council_code text not null check(council_code in ('trustees','academic','research','students','international','quality','digital','humanitarian')),
 period_start date not null,
 period_end date not null,
 member_code text not null default '',
 member_name text not null default '',
 approved_count integer not null default 0,
 approved_minutes integer not null default 0,
 approved_points integer not null default 0,
 status text not null default 'requested' check(status in ('requested','issued','returned')),
 reviewer_note text not null default '',
 issued_by uuid, issued_at timestamptz, verification_code uuid unique,
 created_at timestamptz not null default now(),
 unique(user_id,council_code,period_start,period_end),
 check(period_end>=period_start),
 check((status='issued' and issued_by is not null and issued_by<>user_id and issued_at is not null and verification_code is not null and approved_count>0) or (status<>'issued' and issued_by is null and issued_at is null and verification_code is null))
);
alter table public.nabd_volunteer_certificates enable row level security;
revoke all on public.nabd_volunteer_certificates from public,anon,authenticated;
grant select on public.nabd_volunteer_certificates to authenticated;
grant insert(council_code,period_start,period_end) on public.nabd_volunteer_certificates to authenticated;
grant update(status,reviewer_note) on public.nabd_volunteer_certificates to authenticated;
create policy nabd_volunteer_cert_read on public.nabd_volunteer_certificates for select to authenticated using(user_id=(select auth.uid()) or (select public.is_admin()));
create policy nabd_volunteer_cert_request on public.nabd_volunteer_certificates for insert to authenticated with check(user_id=(select auth.uid()) and status='requested' and approved_count>0);
create policy nabd_volunteer_cert_issue on public.nabd_volunteer_certificates for update to authenticated using((select public.is_admin()) and user_id<>(select auth.uid()) and status='requested') with check((select public.is_admin()) and user_id<>(select auth.uid()) and status in ('issued','returned'));
create function nabd_volunteer_private.cert_guard() returns trigger language plpgsql set search_path='' as $$
begin
if tg_op='INSERT' then
 if auth.uid() is null or new.user_id<>auth.uid() or new.period_end>(now() at time zone 'Asia/Gaza')::date then raise exception 'Invalid certificate period'; end if;
 select count(*),coalesce(sum(minutes),0),coalesce(sum(points),0),max(member_code) into new.approved_count,new.approved_minutes,new.approved_points,new.member_code from public.nabd_volunteer_activities where user_id=auth.uid() and council_code=new.council_code and status='approved' and work_date between new.period_start and new.period_end;
 if new.approved_count=0 then raise exception 'No approved contributions during period'; end if;
 select full_name into new.member_name from public.profiles where id=auth.uid();
 if new.member_name is null or length(btrim(new.member_name))<2 then raise exception 'Verified profile name required'; end if;
else
 if auth.uid() is null or not public.is_admin() or old.user_id=auth.uid() or old.status<>'requested' or new.status not in ('issued','returned') then raise exception 'Invalid certificate review'; end if;
 if new.status='returned' and length(btrim(new.reviewer_note))<5 then raise exception 'Return requires explanation'; end if;
 if new.status='issued' then new.issued_by=auth.uid();new.issued_at=now();new.verification_code=gen_random_uuid();end if;
end if;
return new;
end $$;
revoke all on function nabd_volunteer_private.cert_guard() from public,anon,authenticated;
create trigger nabd_volunteer_cert_guard before insert or update on public.nabd_volunteer_certificates for each row execute function nabd_volunteer_private.cert_guard();

create function nabd_volunteer_private.dashboard() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=auth.uid(); monthstart date:=date_trunc('month',now() at time zone 'Asia/Gaza')::date; today date:=(now() at time zone 'Asia/Gaza')::date; result jsonb;
begin
 if uid is null then raise exception 'Login required'; end if;
 if not public.is_admin() and not exists(select 1 from public.nabd_council_memberships where user_id=uid and active) then return jsonb_build_object('councils','[]'::jsonb,'mine','[]'::jsonb,'review','[]'::jsonb); end if;
 with counts as(select m.council_code,count(*) n,coalesce(sum(a.p),0) p from public.nabd_council_memberships m left join lateral (select sum(points) p from public.nabd_volunteer_activities a where a.user_id=m.user_id and a.council_code=m.council_code and a.status='approved' and a.work_date between monthstart and today) a on true where m.active group by m.council_code),
 ranked as(select *,rank() over(order by p::numeric/n desc) r from counts where n>=3),
 own_totals as(select m.council_code,m.user_id,coalesce(sum(a.points),0) p from public.nabd_council_memberships m left join public.nabd_volunteer_activities a on a.user_id=m.user_id and a.council_code=m.council_code and a.status='approved' and a.work_date between monthstart and today where m.active group by m.council_code,m.user_id),
 own_ranks as(select *,rank() over(partition by council_code order by p desc) r,count(*) over(partition by council_code) n from own_totals)
 select jsonb_build_object('councils',coalesce((select jsonb_agg(jsonb_build_object('council_code',c.council_code,'eligible',c.n>=3,'rank',r.r,'points',case when c.n>=3 then c.p end,'per_member',case when c.n>=3 then round(c.p::numeric/c.n,2) end) order by r.r nulls last,c.council_code) from counts c left join ranked r using(council_code)),'[]'::jsonb),
 'mine',coalesce((select jsonb_agg(jsonb_build_object('council_code',o.council_code,'points',o.p,'rank',o.r,'n',o.n)) from own_ranks o where o.user_id=uid),'[]'::jsonb),
 'review',coalesce((select jsonb_agg(jsonb_build_object('council_code',m.council_code,'member_code',m.member_code,'last_approved',a.last_day,'review_due',today-greatest((m.appointed_at at time zone 'Asia/Gaza')::date,coalesce(a.last_day,(m.appointed_at at time zone 'Asia/Gaza')::date))>=30,'pending',a.pending)) from public.nabd_council_memberships m left join lateral(select max(work_date) filter(where status='approved') last_day,count(*) filter(where status='pending') pending from public.nabd_volunteer_activities a where a.user_id=m.user_id and a.council_code=m.council_code) a on true where m.active and (public.is_admin() or exists(select 1 from public.nabd_council_memberships r where r.user_id=uid and r.active and r.council_code=m.council_code and r.position in ('chair','vice_chair')))),'[]'::jsonb)) into result;
 return result;
end $$;
revoke all on function nabd_volunteer_private.dashboard() from public,anon,authenticated;
grant execute on function nabd_volunteer_private.dashboard() to authenticated;
create function public.nabd_volunteer_dashboard() returns jsonb language sql stable security invoker set search_path='' as $$ select nabd_volunteer_private.dashboard() $$;
revoke all on function public.nabd_volunteer_dashboard() from public,anon,authenticated;
grant execute on function public.nabd_volunteer_dashboard() to authenticated;