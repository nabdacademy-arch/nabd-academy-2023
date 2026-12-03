begin;
create function nabd_council_docs_private.appoint(p_council text,p_user_id uuid,p_name_ar text,p_name_en text) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.is_admin() then raise exception 'Not authorized' using errcode='42501'; end if;
 if not exists(select 1 from nabd_council_docs_private.councils where code=p_council) then raise exception 'Unsupported council'; end if;
 if not exists(select 1 from auth.users where id=p_user_id and email_confirmed_at is not null) then raise exception 'Confirmed account required';end if;
 perform 1 from nabd_council_docs_private.councils where code=p_council for update;
 if p_council<>'executive' then
  if exists(select 1 from public.nabd_council_memberships where council_code=p_council and position='chair' and active and user_id<>p_user_id) then raise exception 'Another active chair exists; suspend or change that appointment first';end if;
  insert into public.nabd_council_memberships(user_id,council_code,position,active) values(p_user_id,p_council,'chair',true) on conflict(user_id,council_code) do update set position='chair',active=true;
  insert into public.nabd_council_account_audit(action,actor_user_id,target_user_id,council_code,position,active) values('assign_existing',auth.uid(),p_user_id,p_council,'chair',true);
 end if;
 return nabd_council_docs_private.assign(p_council,p_user_id,p_name_ar,p_name_en);
end $$;
create function nabd_council_docs_private.assignments() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.is_admin() then raise exception 'Not authorized' using errcode='42501';end if;
 return coalesce((select jsonb_agg(jsonb_build_object('council',c.code,'name_ar',c.name_ar,'name_en',c.name_en,'issuer_ar',i.name_ar,'issuer_en',i.name_en,'active',coalesce(nabd_council_docs_private.eligible(c.code,i.user_id),false)) order by c.code) from nabd_council_docs_private.councils c left join nabd_council_docs_private.issuers i on i.council=c.code),'[]'::jsonb);
end $$;
revoke all on function nabd_council_docs_private.appoint(text,uuid,text,text),nabd_council_docs_private.assignments() from public,anon,authenticated;
grant execute on function nabd_council_docs_private.appoint(text,uuid,text,text),nabd_council_docs_private.assignments() to authenticated;
create function public.nabd_ccd_appoint(p_council text,p_user_id uuid,p_name_ar text,p_name_en text) returns boolean language sql security invoker set search_path='' as $$select nabd_council_docs_private.appoint(p_council,p_user_id,p_name_ar,p_name_en)$$;
create function public.nabd_ccd_assignments() returns jsonb language sql stable security invoker set search_path='' as $$select nabd_council_docs_private.assignments()$$;
revoke all on function public.nabd_ccd_appoint(text,uuid,text,text),public.nabd_ccd_assignments() from public,anon,authenticated;
grant execute on function public.nabd_ccd_appoint(text,uuid,text,text),public.nabd_ccd_assignments() to authenticated;
commit;