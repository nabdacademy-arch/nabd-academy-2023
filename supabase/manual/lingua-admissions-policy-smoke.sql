-- Run as postgres, after applying the bootstrap to the SEPARATE project.
-- All fixtures and temporary opening of registration roll back.
begin;
insert into auth.users (id,email,email_confirmed_at)
values ('10000000-0000-4000-8000-000000000001','fixture-applicant@example.invalid',now()),
       ('10000000-0000-4000-8000-000000000002','fixture-other@example.invalid',now()),
       ('10000000-0000-4000-8000-000000000003','fixture-reviewer@example.invalid',now());
insert into public.lingua_admissions_reviewers values ('10000000-0000-4000-8000-000000000003');
set local role anon;
do $$ begin
  if exists(select 1 from public.lingua_admissions_config where registration_open) then raise exception 'Launch should start closed'; end if;
  begin
    perform count(*) from public.lingua_admissions_applications;
    raise exception 'Anonymous user could read applications';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000001","email":"fixture-applicant@example.invalid","is_anonymous":false}',true);
do $$ begin
  begin
    insert into public.lingua_admissions_applications (user_id,display_name,goal,english_level,terms_version)
    values (auth.uid(),'Fixture One','study','b1','fixture-terms');
    raise exception 'Closed registration was bypassed';
  exception when raise_exception then if sqlerrm <> 'Registration closed or policy changed' then raise; end if; end;
end $$;
reset role;
update public.lingua_admissions_config set registration_open=true,terms_version='fixture-terms',fee_ils=50,fee_usd=17,refund_policy='Synthetic staging only';
insert into public.lingua_admissions_payment_methods(code,label,destination,recipient,currency,enabled) values ('jawwal','Fixture method','0590000000','Fixture recipient','ILS',true) on conflict (code) do update set enabled=true;
set local role authenticated;
do $$ begin
  begin
    insert into public.lingua_admissions_applications (user_id,display_name,goal,english_level,terms_version)
    values (auth.uid(),'Fixture One','study','b1','wrong-version');
    raise exception 'Outdated terms were accepted';
  exception when raise_exception then if sqlerrm <> 'Registration closed or policy changed' then raise; end if; end;
end $$;
insert into public.lingua_admissions_applications (user_id,display_name,goal,english_level,terms_version)
values (auth.uid(),'Fixture One','study','b1','fixture-terms');
do $$ begin
  update public.lingua_admissions_applications set status='approved';
  raise exception 'Applicant was able to approve directly';
  exception when insufficient_privilege then null;
end $$;
do $$ begin
  update public.lingua_admissions_applications set status='pending',payment_method='jawwal';
  raise exception 'Submission accepted before upload';
  exception when insufficient_privilege then null;
end $$;
insert into storage.objects (bucket_id,name) values ('lingua-receipts','10000000-0000-4000-8000-000000000001/receipt');
do $$ begin
  update public.lingua_admissions_applications set status='pending',payment_method='jawwal';
  if not found then raise exception 'Could not submit with receipt'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000002","email":"fixture-other@example.invalid","is_anonymous":false}',true);
do $$ begin
  if exists(select 1 from public.lingua_admissions_applications) then raise exception 'Cross-student visibility'; end if;
  if exists(select 1 from storage.objects where bucket_id='lingua-receipts') then raise exception 'Cross-student receipt visibility'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000003","email":"fixture-reviewer@example.invalid","is_anonymous":false}',true);
do $$ begin
  if not exists(select 1 from storage.objects where bucket_id='lingua-receipts') then raise exception 'Reviewer cannot see submitted receipt'; end if;
  update public.lingua_admissions_applications set status='approved' where status='pending';
  if not found then raise exception 'Approved reviewer could not review'; end if;
  update public.lingua_admissions_applications set status='declined';
  if found then raise exception 'Reviewer could overwrite a recorded decision'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000001","email":"fixture-applicant@example.invalid","is_anonymous":false}',true);
do $$ begin
  if not exists(select 1 from public.lingua_admissions_applications where status='approved' and fee_amount=50 and currency='ILS') then raise exception 'Applicant could not see their approval'; end if;
end $$;
reset role;
rollback;
select 'PASS: closed, anonymous, ownership, terms, reviewer and final decision policies' as result;
