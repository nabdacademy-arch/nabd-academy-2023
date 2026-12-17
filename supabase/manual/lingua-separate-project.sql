-- Bootstrap ONLY on the separate NABD Lingua project. Never run in the Academy migrations.
do $$
begin
  if pg_catalog.to_regclass('public.lingua_progress') is not null then
    raise exception 'Shared Academy schema detected';
  end if;
end $$;
create table public.lingua_admissions_config (
  id boolean primary key default true check (id),
  registration_open boolean not null default false,
  terms_version text check (length(terms_version) between 1 and 32),
  fee_ils numeric(12,2) not null default 50 check (fee_ils > 0),
  fee_usd numeric(12,2) not null default 17 check (fee_usd > 0),
  refund_policy text check (length(trim(refund_policy)) between 12 and 2000),
  check (not registration_open or (terms_version is not null and refund_policy is not null))
);
insert into public.lingua_admissions_config(id) values (true);

create table public.lingua_admissions_reviewers (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table public.lingua_admissions_payment_methods (
  code text primary key check (code in ('jawwal','paypal','binance')),
  label text not null,
  destination text not null,
  recipient text not null,
  currency text not null check (currency in ('ILS','USD')),
  enabled boolean not null default false,
  check (length(trim(recipient)) >= 2)
);
create table public.lingua_admissions_applications (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 2 and 100),
  goal text not null check (goal in ('study','daily','work','other')),
  terms_version text not null check (length(terms_version) between 1 and 32),
  fee_ils numeric(12,2) not null,
  fee_usd numeric(12,2) not null,
  fee_amount numeric(12,2),
  currency text,
  refund_policy text not null,
  payment_method text references public.lingua_admissions_payment_methods(code),
  submitted_at timestamptz,
  decided_at timestamptz,
  decided_by uuid references auth.users(id),
  status text not null default 'draft' check (status in ('draft','pending','approved','declined')),
  check (status = 'draft' or (payment_method is not null and submitted_at is not null))
);
create index lingua_admissions_pending_queue on public.lingua_admissions_applications(submitted_at) where status='pending';
create schema if not exists lingua_admissions_private;
revoke all on schema lingua_admissions_private from public, anon, authenticated;
create function lingua_admissions_private.stamp_application() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if tg_op='INSERT' then
    select c.fee_ils,c.fee_usd,c.refund_policy into new.fee_ils,new.fee_usd,new.refund_policy
      from public.lingua_admissions_config c where c.registration_open and c.terms_version=new.terms_version;
    if new.fee_ils is null then raise exception 'Registration closed or policy changed'; end if;
  elsif old.status='draft' and new.status='pending' then
    select m.currency into new.currency from public.lingua_admissions_payment_methods m where m.enabled and m.code=new.payment_method;
    if new.currency is null then raise exception 'Payment method not enabled'; end if;
    new.fee_amount=case new.currency when 'ILS' then old.fee_ils else old.fee_usd end;
    new.submitted_at=pg_catalog.now();
  elsif old.status='pending' and new.status in ('approved','declined') then
    if new.payment_method is distinct from old.payment_method then raise exception 'Payment method cannot be replaced during review'; end if;
    new.decided_at=pg_catalog.now();
    new.decided_by=auth.uid();
  end if;
  return new;
end $$;
revoke all on function lingua_admissions_private.stamp_application() from public, anon, authenticated;
create trigger lingua_stamp_application before insert or update on public.lingua_admissions_applications
for each row execute function lingua_admissions_private.stamp_application();

alter table public.lingua_admissions_config enable row level security;
alter table public.lingua_admissions_reviewers enable row level security;
alter table public.lingua_admissions_payment_methods enable row level security;
alter table public.lingua_admissions_applications enable row level security;
revoke all on public.lingua_admissions_config, public.lingua_admissions_reviewers, public.lingua_admissions_payment_methods, public.lingua_admissions_applications from public, anon, authenticated;
grant select (registration_open,terms_version,fee_ils,fee_usd,refund_policy) on public.lingua_admissions_config to anon, authenticated;
grant select (user_id) on public.lingua_admissions_reviewers to authenticated;
grant select (code,label,destination,recipient,currency,enabled) on public.lingua_admissions_payment_methods to authenticated;
grant select on public.lingua_admissions_applications to authenticated;
grant insert (user_id,display_name,goal,terms_version), update (status,payment_method) on public.lingua_admissions_applications to authenticated;

create policy lingua_read_config on public.lingua_admissions_config for select to anon, authenticated using (true);
create policy lingua_read_own_role on public.lingua_admissions_reviewers for select to authenticated
  using (user_id = (select auth.uid()));
create policy lingua_read_application on public.lingua_admissions_applications for select to authenticated using (
  user_id = (select auth.uid()) or
  (status <> 'draft' and exists (select 1 from public.lingua_admissions_reviewers r where r.user_id = (select auth.uid())))
);
create policy lingua_read_payment_methods on public.lingua_admissions_payment_methods for select to authenticated using (
  enabled and coalesce((select (auth.jwt()->>'is_anonymous')::boolean), false) = false
);
create policy lingua_create_draft on public.lingua_admissions_applications for insert to authenticated with check (
  user_id = (select auth.uid()) and status = 'draft' and
  coalesce((select (auth.jwt()->>'is_anonymous')::boolean), false) = false and
  nullif((select auth.jwt()->>'email'), '') is not null and
  exists (select 1 from public.lingua_admissions_config c where c.registration_open and c.terms_version = lingua_admissions_applications.terms_version)
);
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('lingua-receipts','lingua-receipts',false,5242880,array['image/jpeg','image/png','application/pdf']);
-- Exactly one object per applicant. No client deletes or replacements.
create policy lingua_receipt_upload on storage.objects for insert to authenticated with check (
  bucket_id='lingua-receipts' and name=(select auth.uid())::text||'/receipt' and
  exists (select 1 from public.lingua_admissions_applications a where a.user_id=(select auth.uid()) and a.status='draft')
);
create policy lingua_receipt_read on storage.objects for select to authenticated using (
  bucket_id='lingua-receipts' and (
    name=(select auth.uid())::text||'/receipt' or (
      exists (select 1 from public.lingua_admissions_reviewers r where r.user_id=(select auth.uid())) and
      exists (select 1 from public.lingua_admissions_applications a where a.user_id::text||'/receipt'=objects.name and a.status in ('pending','approved','declined'))
    )
  )
);
-- Narrow private lookup: binding to the authenticated caller avoids recursive application/storage RLS.
create function lingua_admissions_private.has_own_receipt() returns boolean
language sql stable security definer set search_path='' as $$
  select auth.uid() is not null and exists (
    select 1 from storage.objects o where o.bucket_id='lingua-receipts' and o.name=auth.uid()::text||'/receipt'
  )
$$;
revoke all on function lingua_admissions_private.has_own_receipt() from public, anon, authenticated;
grant usage on schema lingua_admissions_private to authenticated;
grant execute on function lingua_admissions_private.has_own_receipt() to authenticated;
create policy lingua_submit_with_receipt on public.lingua_admissions_applications for update to authenticated
  using (user_id=(select auth.uid()) and status='draft')
  with check (
    user_id=(select auth.uid()) and status='pending' and
    (select lingua_admissions_private.has_own_receipt())
  );
create policy lingua_reviewer_decides on public.lingua_admissions_applications for update to authenticated
  using (
    status = 'pending' and user_id <> (select auth.uid()) and
    exists (select 1 from public.lingua_admissions_reviewers r where r.user_id = (select auth.uid()))
  )
  with check (
    status in ('approved','declined') and user_id <> (select auth.uid()) and
    exists (select 1 from public.lingua_admissions_reviewers r where r.user_id = (select auth.uid()))
  );
