create table public.nabd_research_radar (
  id uuid primary key default gen_random_uuid(),
  automation_key text not null unique check (length(automation_key) between 3 and 240),
  kind text not null check (kind in ('opportunity','study')),
  title text not null check(length(title) between 5 and 300),
  source_name text not null check(length(source_name) between 2 and 250),
  source_url text not null check(source_url ~ '^https://[^[:space:]/]+(/|$)'),
  summary text not null check(length(summary) between 30 and 5000),
  limitations text not null check(length(limitations) between 15 and 2000),
  evidence_type text not null check(length(evidence_type) between 2 and 100),
  published_on date,
  deadline_at timestamptz,
  verified_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  status text not null default 'published' check(status in ('published','archived')),
  check ((kind='opportunity' and deadline_at is not null and published_on is null) or (kind='study' and deadline_at is null and published_on is not null))
);
alter table public.nabd_research_radar enable row level security;
revoke all on table public.nabd_research_radar from public, anon, authenticated;
grant select on table public.nabd_research_radar to anon, authenticated;
create policy "Read verified active public research radar" on public.nabd_research_radar for select to anon, authenticated using (
 status='published' and verified_at<=now() and
 ((kind='opportunity' and deadline_at>now() and verified_at>now()-interval '7 days') or
 (kind='study' and published_on<=current_date and verified_at>now()-interval '30 days'))
);
create index nabd_research_radar_kind_created_idx on public.nabd_research_radar(kind,created_at desc) where status='published';