-- Research statements: locked until the verified chair account is explicitly bound.
create schema if not exists nabd_research_private;
revoke all on schema nabd_research_private from public, anon, authenticated;
create table nabd_research_private.issuer (
  singleton boolean primary key default true check(singleton),
  user_id uuid not null references auth.users(id) on delete cascade
);
create table nabd_research_private.statements (
  id uuid primary key default gen_random_uuid(),
  serial bigint generated always as identity unique,
  verification_code uuid not null unique default gen_random_uuid(),
  request_id uuid not null unique,
  name_ar text not null check(char_length(name_ar) between 1 and 160),
  name_en text not null check(char_length(name_en) between 1 and 160),
  title_ar text not null check(char_length(title_ar) between 1 and 200),
  title_en text not null check(char_length(title_en) between 1 and 200),
  issued_by uuid not null references auth.users(id),
  issued_at timestamptz not null default now(),
  issue_date date not null default (now() at time zone 'Asia/Gaza')::date,
  revoked_at timestamptz
);
alter table nabd_research_private.issuer enable row level security;
alter table nabd_research_private.statements enable row level security;
revoke all on all tables in schema nabd_research_private from public,anon,authenticated;
create function nabd_research_private.allowed() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from nabd_research_private.issuer i join public.nabd_council_memberships m on m.user_id=i.user_id
 where i.singleton and i.user_id=auth.uid() and m.council_code='research' and m.position='chair' and m.active)
$$;
create function nabd_research_private.payload(s nabd_research_private.statements) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('certificate_no','NABD-SRC-'||extract(year from s.issue_date)::text||'-'||lpad(s.serial::text,greatest(6,length(s.serial::text)),'0'),
 'verification_code',s.verification_code,'name_ar',s.name_ar,'name_en',s.name_en,'title_ar',s.title_ar,'title_en',s.title_en,
 'issue_date',s.issue_date,'status',case when s.revoked_at is null then 'valid' else 'revoked' end)
$$;
create function nabd_research_private.issue(p_name_ar text,p_name_en text,p_title_ar text,p_title_en text,p_request_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
 declare s nabd_research_private.statements;
 begin
 if not nabd_research_private.allowed() then raise exception 'Not authorized' using errcode='42501'; end if;
 if p_request_id is null or coalesce(btrim(p_name_ar),'') !~ '[ء-ي]' or coalesce(btrim(p_name_en),'') !~ '[A-Za-z]' then raise exception 'Both names required'; end if;
 insert into nabd_research_private.statements(name_ar,name_en,title_ar,title_en,issued_by,request_id)
 values(btrim(p_name_ar),btrim(p_name_en),btrim(p_title_ar),btrim(p_title_en),auth.uid(),p_request_id)
 on conflict(request_id) do nothing returning * into s;
 if not found then select * into strict s from nabd_research_private.statements where request_id=p_request_id and issued_by=auth.uid();
 if (s.name_ar,s.name_en,s.title_ar,s.title_en) is distinct from (btrim(p_name_ar),btrim(p_name_en),btrim(p_title_ar),btrim(p_title_en)) then raise exception 'Request conflict'; end if; end if;
 return nabd_research_private.payload(s);
 end $$;
create function nabd_research_private.verify(p_code uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce((select nabd_research_private.payload(s) from nabd_research_private.statements s where s.verification_code=p_code),'{"status":"not_found"}'::jsonb)
$$;
create function nabd_research_private.recent() returns jsonb language plpgsql stable security definer set search_path='' as $$
 begin if not nabd_research_private.allowed() then raise exception 'Not authorized' using errcode='42501'; end if;
 return coalesce((select jsonb_agg(nabd_research_private.payload(s) order by s.serial desc) from (select * from nabd_research_private.statements order by serial desc limit 100) s),'[]'::jsonb); end $$;
revoke all on all functions in schema nabd_research_private from public,anon,authenticated;
grant usage on schema nabd_research_private to anon,authenticated;
grant execute on function nabd_research_private.verify(uuid) to anon,authenticated;
grant execute on function nabd_research_private.allowed(),nabd_research_private.issue(text,text,text,text,uuid),nabd_research_private.recent() to authenticated;
create function public.nabd_src_can_issue() returns boolean language sql stable security invoker set search_path='' as $$select nabd_research_private.allowed()$$;
create function public.nabd_src_issue(p_name_ar text,p_name_en text,p_title_ar text,p_title_en text,p_request_id uuid) returns jsonb language sql security invoker set search_path='' as $$select nabd_research_private.issue(p_name_ar,p_name_en,p_title_ar,p_title_en,p_request_id)$$;
create function public.nabd_src_recent() returns jsonb language sql stable security invoker set search_path='' as $$select nabd_research_private.recent()$$;
create function public.nabd_src_verify(p_code uuid) returns jsonb language sql stable security invoker set search_path='' as $$select nabd_research_private.verify(p_code)$$;
revoke all on function public.nabd_src_can_issue(),public.nabd_src_issue(text,text,text,text,uuid),public.nabd_src_recent(),public.nabd_src_verify(uuid) from public,anon,authenticated;
grant execute on function public.nabd_src_can_issue(),public.nabd_src_issue(text,text,text,text,uuid),public.nabd_src_recent() to authenticated;
grant execute on function public.nabd_src_verify(uuid) to anon,authenticated;
