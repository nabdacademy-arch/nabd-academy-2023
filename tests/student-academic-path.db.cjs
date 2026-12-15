// Run against an isolated Postgres WASM instance: npm install --prefix /tmp/route-db @electric-sql/pglite
// NABD_PGLITE_PATH=/tmp/route-db/node_modules/@electric-sql/pglite node --test tests/student-academic-path.db.cjs
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const {PGlite}=require(process.env.NABD_PGLITE_PATH||"@electric-sql/pglite");
const fixture=fs.readFileSync("tests/fixtures/student-academic-path-setup.sql","utf8");
const migration=fs.readFileSync("supabase/migrations/20261204111900_student_academic_path.sql","utf8");
const uid=n=>"10000000-0000-0000-0000-"+String(n).padStart(12,"0");
const auth=(d,n,role="authenticated")=>d.exec(`reset role; set request.jwt.claim.sub='${n===null?"":uid(n)}'; set role ${role};`);
const values=(d,q)=>d.query(q).then(x=>x.rows.map(r=>Object.values(r)[0]));
test("specialty authorization is enforced in Postgres, not by the UI",async()=>{
 const d=new PGlite();
 try {
  await d.exec(fixture);
  await d.exec(`insert into public.courses values ('${uid(11)}','general-anatomy','active'),('${uid(12)}','biochemistry','active'),('${uid(13)}','veterinary-core','active');
     insert into auth.users values ('${uid(4)}','{}','legacy@test.invalid');
     insert into public.enrollments values ('${uid(4)}','${uid(12)}','active',42,now());`);
  await d.exec(migration);
  await d.exec(`insert into auth.users values ('${uid(1)}','{"nabd_major":"dentistry","nabd_academic_year":"2"}','d@test.invalid'),
     ('${uid(2)}','{"nabd_major":"medicine","nabd_academic_year":3}','m@test.invalid'),
     ('${uid(3)}','{"nabd_major":"veterinary","nabd_academic_year":"99"}','v@test.invalid');
     insert into public.profiles values ('${uid(5)}','admin');
     insert into public.profiles values ('${uid(6)}','lecturer');
     insert into public.nabd_os_faculty_assignments values ('${uid(6)}','${uid(13)}',true);
     insert into public.nabd_course_academic_majors values ('${uid(13)}','veterinary');
     insert into public.enrollments values ('${uid(1)}','${uid(12)}','active',27,now());
     insert into public.nabd_os_course_modules values ('${uid(11)}','anatomy-lesson'),('${uid(12)}','biochemistry-lesson');
     insert into public.nabd_teaching_records values ('${uid(11)}','dental-lecture'),('${uid(12)}','medical-lecture');
     insert into storage.objects values ('nabd-classroom-files','dental.pdf','${uid(11)}'),('nabd-classroom-files','medical.pdf','${uid(12)}');
     insert into public.nabd_quality_exams(id,course_id,title) values ('${uid(21)}','${uid(11)}','anatomy'),('${uid(22)}','${uid(12)}','biochem'),('${uid(23)}',null,'unclassified');
     insert into public.nabd_quality_exams(id,course_id,title,nabd_academy_wide_exam) values ('${uid(24)}',null,'general',true);
     insert into public.nabd_os_exams values ('${uid(25)}','${uid(12)}');`);
  await auth(d,1);
  assert.deepEqual(await values(d,"select major_code from public.nabd_student_academic_paths"),["dentistry"]);
  assert.deepEqual(await values(d,"select slug from public.courses"),["general-anatomy"]);
  assert.deepEqual(await values(d,`select slug from public.courses where id='${uid(12)}'`),[]);
  assert.deepEqual(await values(d,"select count(*)::int from public.enrollments"),[0]);
  await assert.rejects(d.query(`select * from public.nabd_moodle_self_enroll('${uid(12)}')`),/COURSE_NOT_OPEN/);
  await d.query(`select * from public.nabd_moodle_self_enroll('${uid(11)}')`);
  assert.deepEqual(await values(d,"select title from public.nabd_os_course_modules"),["anatomy-lesson"]);
  assert.deepEqual(await values(d,"select title from public.nabd_teaching_records"),["dental-lecture"]);
  assert.deepEqual(await values(d,"select name from storage.objects"),["dental.pdf"]);
  assert.deepEqual(await values(d,"select title from public.nabd_quality_active_exams() order by title"),["anatomy","general"]);
  assert.deepEqual(await values(d,`select public.nabd_quality_student_questions('${uid(22)}')`),[null]);
  await assert.rejects(d.query(`select public.nabd_quality_submit_exam('${uid(22)}','{}')`),/EXAM_NOT_AVAILABLE/);
  await assert.rejects(d.query(`select public.nabd_os_submit_exam('${uid(25)}','{}')`),/EXAM_NOT_AVAILABLE/);
  await assert.rejects(d.exec(`insert into public.nabd_quality_submissions values ('${uid(31)}','${uid(22)}','${uid(1)}')`),/row-level security/);
  await d.exec(`insert into public.nabd_quality_submissions values ('${uid(32)}','${uid(21)}','${uid(1)}')`);
  await assert.rejects(d.query(`select nabd_academic_private.nabd_quality_student_questions('${uid(22)}')`),/permission denied/);
  assert.deepEqual(await values(d,"select major_code from public.nabd_choose_student_academic_path('medicine',5::smallint)"),["dentistry"]);
  await d.exec("update public.nabd_student_academic_paths set major_code='medicine'");
  assert.deepEqual(await values(d,"select major_code from public.nabd_student_academic_paths"),["dentistry"]);
  await auth(d,2);
  assert.deepEqual(await values(d,"select slug from public.courses order by slug"),["biochemistry","general-anatomy"]);
  await auth(d,3);
  assert.deepEqual(await values(d,"select major_code from public.nabd_student_academic_paths"),[]);
  await assert.rejects(d.query("select * from public.nabd_choose_student_academic_path('fake',2::smallint)"),/INVALID_ACADEMIC_PATH/);
  assert.deepEqual(await values(d,"select major_code from public.nabd_choose_student_academic_path('veterinary',2::smallint)"),["veterinary"]);
  assert.deepEqual(await values(d,"select slug from public.courses"),["veterinary-core"]);
  await auth(d,4);
  assert.deepEqual(await values(d,"select progress::int from public.enrollments"),[42]);
  await assert.rejects(d.query(`select * from public.nabd_moodle_self_enroll('${uid(11)}')`),/COURSE_NOT_OPEN/);
  await auth(d,5);
  assert.deepEqual(await values(d,"select count(*)::int from public.enrollments"),[3]);
  assert.deepEqual(await values(d,"select count(*)::int from public.nabd_student_academic_paths"),[3]);
  await d.query(`update public.nabd_student_academic_paths set major_code='medicine' where student_id='${uid(1)}'`);
  await auth(d,6);
  assert.deepEqual(await values(d,"select slug from public.courses where slug='veterinary-core'"),["veterinary-core"]);
  await auth(d,null,"anon");
  assert.deepEqual(await values(d,"select slug from public.courses order by slug"),["biochemistry","general-anatomy"]);
  await assert.rejects(d.query("select * from public.nabd_student_academic_paths"),/permission denied/);
  await assert.rejects(d.query("select * from public.nabd_choose_student_academic_path('medicine',1::smallint)"),/permission denied/);
 } finally {await d.close();}
});


test("pharmacy and PharmD are distinct stored signup and existing student choices",async()=>{
 const d=new PGlite();
 try {
  await d.exec(fixture);
  await d.exec(migration);
  const addition=fs.readFileSync("supabase/migrations/20261215094700_add_pharmacy_pharmd_majors.sql","utf8");
  await d.exec(addition);
  await d.exec(addition);
  assert.deepEqual(await values(d,"select code from public.nabd_academic_majors where code in ('pharmacy','pharmd') order by code"),["pharmacy","pharmd"]);
  await d.exec(`insert into auth.users values ('${uid(71)}','{"nabd_major":"pharmacy","nabd_academic_year":2}','pharm@test.invalid'), ('${uid(72)}','{"nabd_major":"pharmd","nabd_academic_year":6}','pharmd@test.invalid'), ('${uid(73)}','{}','existing@test.invalid');`);
  await auth(d,71);
  assert.deepEqual(await values(d,"select major_code from public.nabd_student_academic_paths"),["pharmacy"]);
  assert.deepEqual(await values(d,"select academic_year::int from public.nabd_student_academic_paths"),[2]);
  await auth(d,72);
  assert.deepEqual(await values(d,"select major_code from public.nabd_student_academic_paths"),["pharmd"]);
  assert.deepEqual(await values(d,"select academic_year::int from public.nabd_student_academic_paths"),[6]);
  await auth(d,73);
  assert.deepEqual(await values(d,"select major_code from public.nabd_choose_student_academic_path('pharmd',4::smallint)"),["pharmd"]);
  assert.deepEqual(await values(d,"select major_code from public.nabd_choose_student_academic_path('pharmacy',4::smallint)"),["pharmd"]);
  assert.deepEqual(await values(d,"select slug from public.courses"),[]);
 }finally{await d.close();}
});
