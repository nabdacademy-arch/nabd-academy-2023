create table public.nabd_faculty_activity_requests (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 pathway text not null check (pathway in ('volunteer','invited')),
 activity_type text not null check (activity_type in ('lecture','workshop','seminar','research','mentoring','curriculum_review','technical_training','public_health')),
 title text not null check (length(trim(title)) between 5 and 160),
 objective text not null check (length(trim(objective)) between 10 and 1200),
 duration_minutes integer not null check (duration_minutes between 15 and 180),
 delivery_language text not null check (delivery_language in ('ar','en','bilingual','other')),
 proposed_at timestamptz,
 status text not null default 'submitted' check(status in ('submitted','reviewing','approved','declined','completed')),
 review_note text check(length(review_note)<=1000),
 reviewed_at timestamptz,
 created_at timestamptz not null default now()
);
create index nabd_faculty_activity_owner_idx on public.nabd_faculty_activity_requests(user_id,created_at desc);
alter table public.nabd_faculty_activity_requests enable row level security;
revoke all on public.nabd_faculty_activity_requests from public,anon,authenticated;
grant select on public.nabd_faculty_activity_requests to authenticated;
grant insert(user_id,pathway,activity_type,title,objective,duration_minutes,delivery_language,proposed_at) on public.nabd_faculty_activity_requests to authenticated;
grant update(status,review_note) on public.nabd_faculty_activity_requests to authenticated;
create policy faculty_activity_read on public.nabd_faculty_activity_requests for select to authenticated using (user_id=(select auth.uid()) or (select public.is_admin()));
create policy faculty_activity_submit on public.nabd_faculty_activity_requests for insert to authenticated with check (
 user_id=(select auth.uid()) and status='submitted' and review_note is null and reviewed_at is null
 and (
 (pathway='invited' and exists(select 1 from public.nabd_faculty_invitations i where i.user_id=(select auth.uid()) and i.invitee_email=(select lower(auth.jwt()->>'email')) and i.status='accepted' and (i.engagement='guest_lecturer' or activity_type in ('research','mentoring','curriculum_review'))))
 or (pathway='volunteer' and exists(select 1 from public.nabd_360_lecturer_applications a where a.applicant_id=(select auth.uid()) and lower(a.contact_email)=(select lower(auth.jwt()->>'email')) and a.status='approved'))
 ));
create policy faculty_activity_staff_review on public.nabd_faculty_activity_requests for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create function public.nabd_faculty_activity_review_guard() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.status<>old.status and not ((old.status='submitted' and new.status in ('reviewing','approved','declined')) or (old.status='reviewing' and new.status in ('approved','declined')) or (old.status='approved' and new.status in ('completed','declined'))) then raise exception 'Invalid activity status transition' using errcode='23514'; end if;
 new.reviewed_at=now(); return new;
end $$;
revoke all on function public.nabd_faculty_activity_review_guard() from public,anon,authenticated;
create trigger nabd_faculty_activity_review_guard before update on public.nabd_faculty_activity_requests for each row execute function public.nabd_faculty_activity_review_guard();
