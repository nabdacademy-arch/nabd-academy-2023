begin;
-- Extend the authoritative catalogue; existing paths, RLS and offerings are unchanged.
insert into public.nabd_academic_majors (code,title_ar,title_en,position)
values ('pharmacy','الصيدلة','Pharmacy',8),
       ('pharmd','دكتور صيدلة (PharmD)','Doctor of Pharmacy (PharmD)',9)
on conflict (code) do nothing;
commit;
