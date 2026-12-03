create table public.nabd_faculty_invitations (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 invitee_email text not null check (length(invitee_email) between 5 and 180 and invitee_email=lower(trim(invitee_email)) and position('@' in invitee_email)>1),
 full_name text not null check (length(trim(full_name)) between 4 and 140),
 specialty text not null check (length(trim(specialty)) between 4 and 160),
 institution text not null check (length(trim(institution)) between 2 and 180),
 country text not null check (length(trim(country)) between 2 and 90),
 engagement text not null check (engagement in ('guest_lecturer','research_collaborator')),
 topic text not null check (length(trim(topic)) between 5 and 800),
 status text not null default 'invited' check (status in ('invited','accepted','declined','revoked')),
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now(),
 responded_at timestamptz
);
create unique index nabd_faculty_one_open_invite on public.nabd_faculty_invitations(user_id) where status in ('invited','accepted');
alter table public.nabd_faculty_invitations enable row level security;
revoke all on public.nabd_faculty_invitations from public, anon, authenticated;
grant select on public.nabd_faculty_invitations to authenticated;
grant insert(user_id,invitee_email,full_name,specialty,institution,country,engagement,topic,created_by) on public.nabd_faculty_invitations to authenticated;
grant update(status) on public.nabd_faculty_invitations to authenticated;
create policy faculty_invite_read on public.nabd_faculty_invitations for select to authenticated using ((select public.is_admin()) or (user_id=(select auth.uid()) and invitee_email=(select lower(auth.jwt()->>'email'))));
create policy faculty_invite_admin_create on public.nabd_faculty_invitations for insert to authenticated with check ((select public.is_admin()) and created_by=(select auth.uid()) and user_id<>created_by and status='invited' and responded_at is null);
create policy faculty_invite_owner_response on public.nabd_faculty_invitations for update to authenticated using (user_id=(select auth.uid()) and invitee_email=(select lower(auth.jwt()->>'email')) and status='invited') with check (user_id=(select auth.uid()) and invitee_email=(select lower(auth.jwt()->>'email')) and status in ('accepted','declined'));
create policy faculty_invite_admin_revoke on public.nabd_faculty_invitations for update to authenticated using ((select public.is_admin()) and status in ('invited','accepted')) with check ((select public.is_admin()) and status='revoked');
create function public.nabd_faculty_invite_response_time() returns trigger language plpgsql security invoker set search_path='' as $$ begin if new.status is distinct from old.status then new.responded_at=now(); end if; return new; end; $$;
revoke all on function public.nabd_faculty_invite_response_time() from public,anon,authenticated;
create trigger nabd_faculty_invite_response_time before update of status on public.nabd_faculty_invitations for each row execute function public.nabd_faculty_invite_response_time();
