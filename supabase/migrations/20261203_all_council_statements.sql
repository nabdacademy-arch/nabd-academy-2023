begin;
create schema nabd_council_docs_private;
revoke all on schema nabd_council_docs_private from public,anon,authenticated;
create table nabd_council_docs_private.councils(code text primary key,prefix text unique not null,name_ar text not null,name_en text not null);
insert into nabd_council_docs_private.councils values ('trustees','BOT','المجلس الأعلى للأمناء','Board of Trustees'),
('academic','ACA','المجلس العلمي والأكاديمي','Scientific & Academic Council'),
('students','STU','المجلس الطلابي الأعلى','Supreme Student Council'),
('international','INT','مجلس العلاقات والشراكات الدولية','International Relations Council'),
('quality','QLT','مجلس الجودة والنزاهة الأكاديمية','Quality & Integrity Council'),
('digital','DIG','مجلس الذكاء الاصطناعي والتحول الرقمي','AI & Digital Transformation Council'),
('humanitarian','HUM','مجلس العمل الإنساني والاستدامة','Humanitarian & Sustainability Council'),
('executive','EXE','المجلس التنفيذي','Executive Council');
create table nabd_council_docs_private.types(council text references nabd_council_docs_private.councils,kind text,title_ar text not null,title_en text not null,primary key(council,kind));
insert into nabd_council_docs_private.types values ('trustees','appointment','إفادة تكليف مؤسسي','Institutional appointment'),
('trustees','governance','إفادة مساهمة في الحوكمة','Governance contribution'),
('trustees','decision','إفادة مشاركة في أعمال المجلس','Council service'),
('academic','training','إفادة مشاركة في برنامج تعليمي','Educational programme participation'),
('academic','teaching','إفادة مساهمة تعليمية','Teaching contribution'),
('academic','review','إفادة مراجعة أكاديمية','Academic review contribution'),
('students','representation','إفادة تمثيل طلابي','Student representation'),
('students','activity','إفادة مشاركة طلابية','Student activity participation'),
('students','leadership','إفادة قيادة مبادرة طلابية','Student initiative leadership'),
('international','collaboration','إفادة مساهمة في التعاون الدولي','International collaboration contribution'),
('international','representation','إفادة تمثيل مؤسسي','Institutional representation'),
('international','event','إفادة مشاركة في فعالية دولية','International event participation'),
('quality','review','إفادة مساهمة في مراجعة الجودة','Quality review contribution'),
('quality','integrity','إفادة مشاركة في مبادرة النزاهة','Academic integrity initiative participation'),
('quality','improvement','إفادة مساهمة في تحسين الأداء','Performance improvement contribution'),
('digital','project','إفادة مساهمة في مشروع رقمي','Digital project contribution'),
('digital','innovation','إفادة ابتكار تقني','Technology innovation contribution'),
('digital','training','إفادة مشاركة في تدريب تقني','Technical training participation'),
('humanitarian','volunteer','إفادة عمل تطوعي','Volunteer service'),
('humanitarian','initiative','إفادة مشاركة في مبادرة إنسانية','Humanitarian initiative participation'),
('humanitarian','sustainability','إفادة مساهمة في الاستدامة','Sustainability contribution'),
('executive','appointment','إفادة تكليف إداري','Administrative appointment'),
('executive','service','إفادة خدمة مؤسسية','Institutional service'),
('executive','project','إفادة مساهمة في مشروع تنفيذي','Executive project contribution');
create table nabd_council_docs_private.issuers(council text primary key references nabd_council_docs_private.councils,user_id uuid not null references auth.users(id) on delete cascade,name_ar text not null check(char_length(name_ar) between 1 and 160),name_en text not null check(char_length(name_en) between 1 and 160),assigned_by uuid not null references auth.users(id),assigned_at timestamptz not null default now());
create table nabd_council_docs_private.statements(serial bigint generated always as identity primary key,council text not null,kind text not null,foreign key(council,kind) references nabd_council_docs_private.types,verification_code uuid not null unique default gen_random_uuid(),request_id uuid not null unique,name_ar text not null check(char_length(name_ar) between 1 and 160),name_en text not null check(char_length(name_en) between 1 and 160),detail_ar text not null check(char_length(detail_ar) between 1 and 240),detail_en text not null check(char_length(detail_en) between 1 and 240),title_ar text not null,title_en text not null,council_ar text not null,council_en text not null,issuer_ar text not null,issuer_en text not null,issued_by uuid not null references auth.users(id),issued_at timestamptz not null default now(),issue_date date not null default (now() at time zone 'Asia/Gaza')::date,certificate_no text unique,revoked_at timestamptz);
alter table nabd_council_docs_private.councils enable row level security;
alter table nabd_council_docs_private.types enable row level security;
alter table nabd_council_docs_private.issuers enable row level security;
alter table nabd_council_docs_private.statements enable row level security;
revoke all on all tables in schema nabd_council_docs_private from public,anon,authenticated;
create function nabd_council_docs_private.eligible(c text,u uuid) returns boolean language sql stable security definer set search_path='' as $$
select case when c='executive' then exists(select 1 from public.portal_profiles p where p.user_id=u and p.role::text='founder' and p.is_active)
else exists(select 1 from public.nabd_council_memberships m where m.user_id=u and m.council_code=c and m.position='chair' and m.active) end
$$;
create function nabd_council_docs_private.allowed(c text) returns boolean language sql stable security definer set search_path='' as $$
select exists(select 1 from nabd_council_docs_private.issuers i where i.council=c and i.user_id=auth.uid() and nabd_council_docs_private.eligible(c,i.user_id))
$$;
create function nabd_council_docs_private.assign(p_council text,p_user_id uuid,p_name_ar text,p_name_en text) returns boolean language plpgsql security definer set search_path='' as $$
begin
if auth.uid() is null or not public.is_admin() then raise exception 'Not authorized' using errcode='42501'; end if;
if not exists(select 1 from auth.users where id=p_user_id and email_confirmed_at is not null) or not nabd_council_docs_private.eligible(p_council,p_user_id) then raise exception 'Confirmed active chair account required'; end if;
if coalesce(btrim(p_name_ar),'') !~ '[ء-ي]' or coalesce(btrim(p_name_en),'') !~ '[A-Za-z]' then raise exception 'Both official names required'; end if;
insert into nabd_council_docs_private.issuers(council,user_id,name_ar,name_en,assigned_by) values(p_council,p_user_id,btrim(p_name_ar),btrim(p_name_en),auth.uid()) on conflict(council) do update set user_id=excluded.user_id,name_ar=excluded.name_ar,name_en=excluded.name_en,assigned_by=excluded.assigned_by,assigned_at=now();return true;end $$;
create function nabd_council_docs_private.catalog() returns jsonb language sql stable security definer set search_path='' as $$
select coalesce(jsonb_agg(jsonb_build_object('code',c.code,'name_ar',c.name_ar,'name_en',c.name_en,'can_issue',nabd_council_docs_private.allowed(c.code),'types',(select jsonb_agg(jsonb_build_object('kind',t.kind,'title_ar',t.title_ar,'title_en',t.title_en) order by t.kind) from nabd_council_docs_private.types t where t.council=c.code)) order by c.code),'[]'::jsonb) from nabd_council_docs_private.councils c
$$;
create function nabd_council_docs_private.payload(s nabd_council_docs_private.statements) returns jsonb language sql stable set search_path='' as $$
select jsonb_build_object('council',s.council,'council_ar',s.council_ar,'council_en',s.council_en,'certificate_no',s.certificate_no,'verification_code',s.verification_code,'name_ar',s.name_ar,'name_en',s.name_en,'title_ar',s.title_ar,'title_en',s.title_en,'detail_ar',s.detail_ar,'detail_en',s.detail_en,'issuer_ar',s.issuer_ar,'issuer_en',s.issuer_en,'issue_date',s.issue_date,'status',case when s.revoked_at is null then 'valid' else 'revoked' end)
$$;
create function nabd_council_docs_private.issue(p_council text,p_kind text,p_name_ar text,p_name_en text,p_detail_ar text,p_detail_en text,p_request_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare s nabd_council_docs_private.statements; c nabd_council_docs_private.councils; t nabd_council_docs_private.types; i nabd_council_docs_private.issuers;
begin
if not nabd_council_docs_private.allowed(p_council) then raise exception 'Not authorized' using errcode='42501'; end if;
if p_request_id is null or coalesce(btrim(p_name_ar),'') !~ '[ء-ي]' or coalesce(btrim(p_name_en),'') !~ '[A-Za-z]' or coalesce(btrim(p_detail_ar),'')='' or coalesce(btrim(p_detail_en),'')='' then raise exception 'Both names and descriptions required';end if;
select * into strict c from nabd_council_docs_private.councils where code=p_council;
select * into strict t from nabd_council_docs_private.types where council=p_council and kind=p_kind;
select * into strict i from nabd_council_docs_private.issuers where council=p_council and user_id=auth.uid();
insert into nabd_council_docs_private.statements(council,kind,name_ar,name_en,detail_ar,detail_en,title_ar,title_en,council_ar,council_en,issuer_ar,issuer_en,issued_by,request_id)
values(p_council,p_kind,btrim(p_name_ar),btrim(p_name_en),btrim(p_detail_ar),btrim(p_detail_en),t.title_ar,t.title_en,c.name_ar,c.name_en,i.name_ar,i.name_en,auth.uid(),p_request_id) on conflict(request_id) do nothing returning * into s;
if found then update nabd_council_docs_private.statements set certificate_no='NABD-'||c.prefix||'-'||extract(year from s.issue_date)::text||'-'||lpad(s.serial::text,greatest(6,length(s.serial::text)),'0') where serial=s.serial returning * into s;
else select * into strict s from nabd_council_docs_private.statements where request_id=p_request_id and issued_by=auth.uid() and council=p_council;
if (s.kind,s.name_ar,s.name_en,s.detail_ar,s.detail_en) is distinct from (p_kind,btrim(p_name_ar),btrim(p_name_en),btrim(p_detail_ar),btrim(p_detail_en)) then raise exception 'Request conflict';end if;end if;
return nabd_council_docs_private.payload(s);end $$;
create function nabd_council_docs_private.recent(p_council text) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin if not nabd_council_docs_private.allowed(p_council) then raise exception 'Not authorized' using errcode='42501';end if;
return coalesce((select jsonb_agg(nabd_council_docs_private.payload(s) order by s.serial desc) from (select * from nabd_council_docs_private.statements where council=p_council order by serial desc limit 100) s),'[]'::jsonb);end $$;
create function nabd_council_docs_private.verify(p_code uuid) returns jsonb language sql stable security definer set search_path='' as $$
select coalesce((select nabd_council_docs_private.payload(s) from nabd_council_docs_private.statements s where s.verification_code=p_code),'{"status":"not_found"}'::jsonb)
$$;
revoke all on all functions in schema nabd_council_docs_private from public,anon,authenticated;
grant usage on schema nabd_council_docs_private to anon,authenticated;
grant execute on function nabd_council_docs_private.verify(uuid) to anon,authenticated;
grant execute on function nabd_council_docs_private.catalog(),nabd_council_docs_private.assign(text,uuid,text,text),nabd_council_docs_private.issue(text,text,text,text,text,text,uuid),nabd_council_docs_private.recent(text) to authenticated;
create function public.nabd_ccd_catalog() returns jsonb language sql stable security invoker set search_path='' as $$select nabd_council_docs_private.catalog()$$;
create function public.nabd_ccd_assign(p_council text,p_user_id uuid,p_name_ar text,p_name_en text) returns boolean language sql security invoker set search_path='' as $$select nabd_council_docs_private.assign(p_council,p_user_id,p_name_ar,p_name_en)$$;
create function public.nabd_ccd_issue(p_council text,p_kind text,p_name_ar text,p_name_en text,p_detail_ar text,p_detail_en text,p_request_id uuid) returns jsonb language sql security invoker set search_path='' as $$select nabd_council_docs_private.issue(p_council,p_kind,p_name_ar,p_name_en,p_detail_ar,p_detail_en,p_request_id)$$;
create function public.nabd_ccd_recent(p_council text) returns jsonb language sql stable security invoker set search_path='' as $$select nabd_council_docs_private.recent(p_council)$$;
create function public.nabd_ccd_verify(p_code uuid) returns jsonb language sql stable security invoker set search_path='' as $$select nabd_council_docs_private.verify(p_code)$$;
revoke all on function public.nabd_ccd_catalog(),public.nabd_ccd_assign(text,uuid,text,text),public.nabd_ccd_issue(text,text,text,text,text,text,uuid),public.nabd_ccd_recent(text),public.nabd_ccd_verify(uuid) from public,anon,authenticated;
grant execute on function public.nabd_ccd_catalog(),public.nabd_ccd_assign(text,uuid,text,text),public.nabd_ccd_issue(text,text,text,text,text,text,uuid),public.nabd_ccd_recent(text) to authenticated;
grant execute on function public.nabd_ccd_verify(uuid) to anon,authenticated;
commit;