create or replace function public.verify_certificate(input_certificate_id text)
returns table(certificate_id text, public_name text, course_title text, hours integer, issue_date date, status text)
language sql
stable
security definer
set search_path = ''
as $function$
 select c.certificate_id,c.public_name,c.course_title,c.hours,c.issue_date,c.status
 from public.certificates c
 where lower(c.certificate_id)=lower(trim(input_certificate_id))
 union all
 select e.certificate_id,e.public_name,e.course_title,e.hours,e.issue_date,'valid'::text
 from nabd_cert_private.exceptional_certificates e
 where lower(e.certificate_id)=lower(trim(input_certificate_id))
   and not exists (
     select 1 from public.certificates c
     where lower(c.certificate_id)=lower(trim(input_certificate_id))
   )
 limit 1;
$function$;
