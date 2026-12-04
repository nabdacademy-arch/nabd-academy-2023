begin;
-- Existing invitation links do not become broadcasts without the director's choice.
alter table nabd_event_private.events add column show_in_moodle boolean not null default false;
alter table nabd_event_private.events add column urgent_in_moodle boolean not null default false;
alter table nabd_event_private.events add constraint nabd_event_urgent_requires_news check (not urgent_in_moodle or show_in_moodle);

-- Retain the existing director save endpoint for tabs opened before deployment.
-- This wrapper changes the two fields inside the same transaction as publishing.
create function public.nabd_event_director_save_v2(
 p_id uuid,p_revision integer,p_title text,p_speaker text,p_purpose text,p_summary text,
 p_schedule text,p_capacity integer,p_action text,p_show_in_moodle boolean,p_urgent_in_moodle boolean
)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := nabd_event_private.require_director();
 saved jsonb;
 e nabd_event_private.events%rowtype;
begin
 if p_show_in_moodle is null or p_urgent_in_moodle is null then raise exception 'INVALID_EVENT'; end if;
 saved:=public.nabd_event_director_save(p_id,p_revision,p_title,p_speaker,p_purpose,p_summary,p_schedule,p_capacity,p_action);
 update nabd_event_private.events x
 set show_in_moodle=p_show_in_moodle,
     urgent_in_moodle=p_show_in_moodle and p_urgent_in_moodle
 where x.id=(saved->>'id')::uuid and x.owner_id=uid
 returning * into e;
 if not found then raise exception 'EVENT_NOT_AVAILABLE'; end if;
 return to_jsonb(e)-'owner_id';
end
$$;
revoke all on function public.nabd_event_director_save_v2(uuid,integer,text,text,text,text,text,integer,text,boolean,boolean) from public,anon,authenticated;
grant execute on function public.nabd_event_director_save_v2(uuid,integer,text,text,text,text,text,integer,text,boolean,boolean) to authenticated;

create index nabd_event_moodle_news_sort on nabd_event_private.events(urgent_in_moodle desc,updated_at desc,id desc)
 where show_in_moodle and state in ('published','closed');

create function public.nabd_moodle_event_news()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(
   select 1 from public.profiles p where p.id=auth.uid() and p.role='student'
 ) then raise exception 'STUDENT_REQUIRED' using errcode='42501'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object(
   'id',e.id,'title',e.title,'speaker',e.speaker,'schedule_note',e.schedule_note,
   'summary',left(e.summary,250),'revision',e.revision,'urgent',e.urgent_in_moodle and e.state='published' and e.signup_count<e.capacity,
   'status',case when e.state='closed' then 'closed' when e.signup_count>=e.capacity then 'full' else 'open' end,
   'token',case when e.state='published' and e.signup_count<e.capacity then e.token end
 ) order by (e.urgent_in_moodle and e.state='published' and e.signup_count<e.capacity) desc,e.updated_at desc,e.id desc)
 from (
   select x.id,x.title,x.speaker,x.schedule_note,x.summary,x.revision,x.urgent_in_moodle,x.state,x.signup_count,x.capacity,x.token,x.updated_at
   from nabd_event_private.events x
   where x.show_in_moodle and (x.state='published' or (x.state='closed' and x.updated_at>now()-interval '3 days'))
   order by (x.urgent_in_moodle and x.state='published' and x.signup_count<x.capacity) desc,x.updated_at desc,x.id desc limit 12
 ) e),'[]'::jsonb);
end
$$;
revoke all on function public.nabd_moodle_event_news() from public,anon,authenticated;
grant execute on function public.nabd_moodle_event_news() to authenticated;
commit;
