begin;
create table public.lingua_progress (
 user_id uuid primary key references auth.users(id) on delete cascade,
 snapshot jsonb not null check(jsonb_typeof(snapshot)='object' and octet_length(snapshot::text)<=500000),
 revision bigint not null default 1 check(revision>0),
 updated_at timestamptz not null default now()
);
alter table public.lingua_progress enable row level security;
revoke all on public.lingua_progress from public,anon,authenticated;
grant select,insert,update,delete on public.lingua_progress to authenticated;
create policy lingua_progress_read on public.lingua_progress for select to authenticated using ((select auth.uid())=user_id);
create policy lingua_progress_insert on public.lingua_progress for insert to authenticated with check ((select auth.uid())=user_id and revision=1);
create policy lingua_progress_update on public.lingua_progress for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy lingua_progress_delete on public.lingua_progress for delete to authenticated using ((select auth.uid())=user_id);
create function public.lingua_revision_guard() returns trigger language plpgsql security invoker set search_path='' as $$begin if new.revision<>old.revision+1 then raise exception 'Revision conflict'; end if; new.updated_at=now();return new;end;$$;
create trigger lingua_revision before update on public.lingua_progress for each row execute function public.lingua_revision_guard();
create table public.lingua_classes (id uuid primary key default gen_random_uuid(),title text not null,starts_at timestamptz not null,ends_at timestamptz not null check(ends_at>starts_at),join_url text not null check(join_url ~ '^https://'),published boolean not null default false);
alter table public.lingua_classes enable row level security;
revoke all on public.lingua_classes from public,anon,authenticated;
grant select on public.lingua_classes to authenticated;
create policy lingua_classes_read on public.lingua_classes for select to authenticated using (published);
create table public.lingua_attempts(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,exam_code text not null,score integer not null check(score>=0),total integer not null check(total>0 and score<=total),created_at timestamptz not null default now());
alter table public.lingua_attempts enable row level security;
revoke all on public.lingua_attempts from public,anon,authenticated;
grant select on public.lingua_attempts to authenticated;
grant select,insert on public.lingua_attempts to service_role;
create policy lingua_attempts_read on public.lingua_attempts for select to authenticated using ((select auth.uid())=user_id);
create table public.lingua_credentials(code uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,display_name text not null check(length(display_name) between 1 and 120),course_name text not null,issued_at timestamptz not null default now(),revoked_at timestamptz);
alter table public.lingua_credentials enable row level security;
revoke all on public.lingua_credentials from public,anon,authenticated;
grant select on public.lingua_credentials to authenticated;
grant select on public.lingua_credentials to service_role;
create policy lingua_credentials_read on public.lingua_credentials for select to authenticated using ((select auth.uid())=user_id);
create index lingua_attempts_user_idx on public.lingua_attempts(user_id);
create index lingua_credentials_user_idx on public.lingua_credentials(user_id);
commit;