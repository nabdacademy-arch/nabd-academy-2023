const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const api=require("../assets/js/nabd-short-courses.js");
const pathways=require("../assets/js/nabd-moodle-pathways.js");
const migration=fs.readFileSync(require.resolve("../supabase/migrations/20261204204500_specialty_short_courses.sql"),"utf8");
const rows=[...migration.matchAll(/\('([^']+)','(psychology|veterinary)','([^']+)',[^$]+\$lessons\$\s*([\s\S]*?)\s*\$lessons\$/g)]
 .map(([,slug,major,code,raw])=>({id:slug,slug,major,code,modules:JSON.parse(raw)}));
test("four scope-bound courses contain three real bilingual lessons and sourced self-checks each",()=>{
 assert.equal(rows.length,4);
 for(const major of ["psychology","veterinary"]){
  const courses=rows.filter(c=>c.major===major);
  assert.equal(courses.length,2);
  for(const year of [1,4]){
   const p=pathways.build({major_code:major,academic_year:year},courses,[],"ar");
   assert.ok(courses.some(c=>c.id===p.firstSuggested));
  }
 }
 for(const c of rows){
  assert.ok(api.has(c.slug));
  assert.equal(c.modules.filter(x=>typeof x==="string").length,3);
  for(const lang of ["ar","en"]){
   const lessons=api.lessons(c.modules,lang);assert.equal(lessons.length,3);
   assert.ok(lessons.every(l=>l.body.join(" ").length>150&&l.practice&&l.answer&&l.source.startsWith("https://")));
   assert.ok(lessons.every(l=>(lang==="ar")===/\p{Script=Arabic}/u.test(l.title)));
  }
 }
 assert.match(migration,/0,'active',modules,false/);
 assert.match(migration,/insert into public.nabd_course_academic_majors/);
 assert.doesNotMatch(migration,/\b(?:alter table|update public|delete from)\b/i);
});
test("malformed or unsafe resources do not render",()=>{
 const base=rows[0].modules[3];
 assert.deepEqual(api.lessons([{...base,source:"javascript:alert(1)"},{...base,body:[]}],"ar"),[]);
});
