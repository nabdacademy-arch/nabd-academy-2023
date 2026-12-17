-- Deploy to the dedicated NABD Lingua Supabase project before publishing the matching frontend.
begin;
create table public.lingua_placement_results (
 user_id uuid primary key references public.lingua_admissions_applications(user_id) on delete cascade,
 answers integer[] not null check (cardinality(answers)=24),
 score integer not null default 0 check(score between 0 and 24),
 level text not null default 'A1' check(level in ('A1','A2','B1','B2','C1','C2')),
 completed_at timestamptz not null default now()
);
alter table public.lingua_placement_results enable row level security;
revoke all on public.lingua_placement_results from public, anon, authenticated;
grant select(user_id,score,level,completed_at) on public.lingua_placement_results to authenticated;
grant insert(user_id,answers) on public.lingua_placement_results to authenticated;
create policy lingua_placement_read on public.lingua_placement_results for select to authenticated using (
 (user_id=(select auth.uid()) and exists(select 1 from public.lingua_admissions_applications a where a.user_id=(select auth.uid()) and a.status='approved'))
 or exists(select 1 from public.lingua_admissions_reviewers r where r.user_id=(select auth.uid()))
);
create policy lingua_placement_submit on public.lingua_placement_results for insert to authenticated with check (
 user_id=(select auth.uid()) and exists(select 1 from public.lingua_admissions_applications a where a.user_id=(select auth.uid()) and a.status='approved')
);
create function public.lingua_grade_placement_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare
 correct constant integer[]:=array[1,2,0,1,0,2,1,0,2,1,0,2,0,1,2,0,1,2,0,1,2,0,1,2];
 marks integer:=0;
 band_marks integer:=0;
 passed integer:=0;
 i integer;
begin
 if array_ndims(new.answers)<>1 or array_lower(new.answers,1)<>1 or cardinality(new.answers)<>24 or exists(select 1 from unnest(new.answers) x where x is null or x<0 or x>2) then raise exception 'Invalid answers'; end if;
 for i in 1..24 loop
   if new.answers[i]=correct[i] then marks:=marks+1; end if;
 end loop;
 for b in 0..5 loop
   band_marks:=0;
   for i in (b*4+1)..(b*4+4) loop
     if new.answers[i]=correct[i] then band_marks:=band_marks+1; end if;
   end loop;
   if band_marks<3 then exit; end if;
   passed:=passed+1;
 end loop;
 new.score:=marks;
 -- First not-yet-secure band; C2 is a study recommendation, not a certified result.
 new.level:=(array['A1','A2','B1','B2','C1','C2'])[least(passed+1,6)];
 new.completed_at:=now();
 return new;
end $$;
revoke all on function public.lingua_grade_placement_v1() from public,anon,authenticated;
create trigger lingua_grade_placement_before_insert before insert on public.lingua_placement_results for each row execute function public.lingua_grade_placement_v1();
commit;
