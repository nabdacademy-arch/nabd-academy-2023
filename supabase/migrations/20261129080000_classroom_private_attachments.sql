-- Additive private attachments for lecturer studio; no Moodle changes.
-- Storage paths are course UUID / record lecturer UUID / random UUID.extension.
alter table public.nabd_teaching_records add column if not exists attachment_path text;
alter table public.nabd_teaching_records add column if not exists attachment_name text;
alter table public.nabd_teaching_records add constraint nabd_teaching_attachment_consistent check (
 (attachment_path is null and attachment_name is null) or
 (attachment_path is not null and attachment_name is not null
 and char_length(attachment_name) between 1 and 200
 and attachment_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.](pdf|pptx|mp4|webm)$'
 and split_part(attachment_path,'/',1)=course_id
 and split_part(attachment_path,'/',2)=lecturer_id::text)
);
create index if not exists nabd_teaching_attachment_idx on public.nabd_teaching_records(attachment_path) where attachment_path is not null;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('nabd-classroom-files','nabd-classroom-files',false,6291456,array['application/pdf','application/vnd.openxmlformats-officedocument.presentationml.presentation','video/mp4','video/webm']);
-- Preserve staff access and enforce enrollment state on published student records.
alter policy teaching_read on public.nabd_teaching_records to authenticated using (
 (select public.nabd_teaching_is_admin())
 or (lecturer_id=(select auth.uid()) and exists(select 1 from public.nabd_teaching_assignments a where a.lecturer_id=(select auth.uid()) and a.course_id=nabd_teaching_records.course_id and a.active))
 or (status='published' and exists(select 1 from public.enrollments e where e.student_id=(select auth.uid()) and e.course_id::text=nabd_teaching_records.course_id and lower(trim(e.status)) in ('active','approved','completed','complete')))
);
create policy classroom_files_insert on storage.objects for insert to authenticated with check (
 bucket_id='nabd-classroom-files'
 and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.](pdf|pptx|mp4|webm)$'
 and exists(select 1 from public.courses c where c.id::text=split_part(name,'/',1))
 and ((select public.nabd_teaching_is_admin()) or
   (split_part(name,'/',2)=(select auth.uid())::text and exists(select 1 from public.nabd_teaching_assignments a where a.lecturer_id=(select auth.uid()) and a.course_id=split_part(name,'/',1) and a.active)))
);
create policy classroom_files_select on storage.objects for select to authenticated using (
 bucket_id='nabd-classroom-files' and (
 (select public.nabd_teaching_is_admin())
 or (split_part(name,'/',2)=(select auth.uid())::text and exists(select 1 from public.nabd_teaching_assignments a where a.lecturer_id=(select auth.uid()) and a.course_id=split_part(name,'/',1) and a.active))
 or exists(select 1 from public.nabd_teaching_records t join public.enrollments e on e.course_id::text=t.course_id
   where t.attachment_path=storage.objects.name and t.status='published' and e.student_id=(select auth.uid()) and lower(trim(e.status)) in ('active','approved','completed','complete'))
 ));
-- No overwrite or delete policy: existing material cannot be accidentally destroyed.
