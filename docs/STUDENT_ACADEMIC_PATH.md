# Student academic paths

The student portal collects one specialty and an academic year from 1 through 8. Existing students choose at their next portal sign-in. Staff correct the stored path through the admin-authorized table; the student's selection RPC never replaces an existing choice. Neither the cookie nor editable user metadata authorizes course access.

The initial offering map uses the five existing courses. Foundational courses may be explicitly offered to several specialties. Psychology/mental health and veterinary medicine have no mapped offering until a real course is assigned. Natural Sciences starts with Biochemistry. Visit public specialty outlines independently of the learning account; their public PDFs and free educational previews are intentionally open. New course outlines are private by default (`courses.nabd_public_outline`), and actual private lectures/attachments require an eligible enrollment. Old enrollment/grade/certificate records are not modified. Once a student has chosen a path, unmatched enrollments no longer supply access; staff can correct the path or authorize a shared offering by mapping the course. Existing no-path students can retain already-approved access through existing policies prior to choosing, but cannot self-enroll or enter the new learning dashboard without choosing.

For course-linked exams, assign the exam's course and map the course to the appropriate majors. An unlinked exam is not shown by default; a genuinely academy-wide exam must be explicitly marked `nabd_academy_wide_exam=true` while its course is null. Past results are not gated by present exam availability. An already-issued signed attachment URL can exist until its normal expiry; new signed links use current entitlement.

## Release
1. Run the independent database/browser checks. Deploy `20261204111900_student_academic_path.sql` to Supabase before the frontend.
2. Ensure the portal's signup trigger still follows the existing profile trigger. Confirm PostgREST sees the new student path endpoint and public catalogue still shows only intentional public outlines.
3. Publish the portal/Moodle files. Do not assign existing students by guessing specialty or copy public attachments into the protected catalogue.
4. Verify signup fields, existing account setup, by-specialty navigation, and unrelated historic results independently of current navigation.

The local database check uses synthetic accounts in a disposable Postgres instance via PGlite. The local browser check uses a scripted Supabase fixture and does not create real accounts or send email.

## Pharmacy and PharmD registration extension
Apply `20261215094700_add_pharmacy_pharmd_majors.sql` to Supabase to activate the new choices. The updated frontend keeps both new options disabled until the authoritative catalogue confirms their availability; the signup handler rechecks availability before account creation. Pharmacy (`pharmacy`) and Doctor of Pharmacy (`pharmd`) are separate choices for signup and legacy setup, with the existing year range. No private course entitlements are granted by this migration. Staff must explicitly map reviewed courses to each major; the UI recommends existing public learning resources without inventing available courses. Run the existing DB and browser checks and confirm the two catalogue rows in production; the frontend enables the new choices only after verifying each row.
