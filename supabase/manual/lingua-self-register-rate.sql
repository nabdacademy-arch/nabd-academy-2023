-- Dedicated NABD Lingua project ONLY. The service-only RPC atomically caps direct signups.
create table if not exists lingua_admissions_private.self_signup_limits (
  bucket text not null, window_start timestamptz not null, hits integer not null check (hits>0),
  primary key(bucket,window_start)
);
alter table lingua_admissions_private.self_signup_limits enable row level security;
revoke all on lingua_admissions_private.self_signup_limits from public,anon,authenticated;
create or replace function public.lingua_self_signup_allow(p_email_bucket text,p_network_bucket text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare w timestamptz:=date_trunc('hour',now()); b text; cap integer; n integer;
begin
 if p_email_bucket !~ '^email:[a-f0-9]{64}$' or p_network_bucket !~ '^network:[a-f0-9]{64}$' then return false; end if;
 delete from lingua_admissions_private.self_signup_limits where window_start<w-interval '2 hours';
 for b,cap in select * from (values ('global',250),(p_network_bucket,60),(p_email_bucket,4)) as limits(bucket,maximum) loop
   insert into lingua_admissions_private.self_signup_limits(bucket,window_start,hits) values(b,w,1)
   on conflict(bucket,window_start) do update set hits=lingua_admissions_private.self_signup_limits.hits+1
    where lingua_admissions_private.self_signup_limits.hits<cap returning hits into n;
   if not found then return false; end if;
 end loop;
 return true;
end $$;
revoke all on function public.lingua_self_signup_allow(text,text) from public,anon,authenticated;
grant execute on function public.lingua_self_signup_allow(text,text) to service_role;
grant usage on schema lingua_admissions_private to service_role;
grant select,insert,update,delete on lingua_admissions_private.self_signup_limits to service_role;
