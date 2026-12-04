const assert=require("node:assert/strict");
const test=require("node:test");
const fs=require("node:fs");
const path=require("node:path");
const api=require("../assets/js/nabd-short-courses.js");
const pathways=require("../assets/js/nabd-moodle-pathways.js");
const files=fs.readdirSync(path.resolve(__dirname,"../supabase/migrations")).filter(x=>/^2026120421280[0-4]_/.test(x));
const specs=[
 ["DENT-F04","dental-oral-tissues-development",["dentistry"]],
 ["DENT-F05","dental-material-properties",["dentistry"]],
 ["PT-F04","physio-function-participation",["physiotherapy"]],
 ["PSY-F04","psych-cognition-attention",["psychology"]],
 ["VET-F04","vet-general-physiology",["veterinary"]]
];
test("all five new courses have migrations",()=>assert.equal(files.length,5));
for(const [[code,slug,majors],i] of specs.map((item,i)=>[item,i]))test(code+" has 1,800 planned minutes and exact specialty scopes",()=>{
 const sql=fs.readFileSync(path.resolve(__dirname,"../supabase/migrations",files[i]),"utf8");
 const modules=JSON.parse(sql.split("$curriculum$")[1]);
 assert.ok(api.has(slug));assert.ok(sql.includes("values ('"+slug+"','"+code+"'"));
 assert.ok(sql.includes("unnest(array["+majors.map(m=>"'"+m+"'").join(",")+"]::text[])"));
 assert.match(sql,/30,'active',\$curriculum\$/);
 assert.match(sql,/\$curriculum\$::jsonb,false/);
 assert.doesNotMatch(sql,/alter table|delete from|update public/i);
 for(const major of majors){
  const p=pathways.build({major_code:major,academic_year:2},[{id:code,slug}],[],"ar");
  assert.equal(p.firstSuggested,code);
 }
 for(const lang of ["ar","en"]){
  const units=api.lessons(modules,lang);
  assert.equal(units.length,10);assert.equal(api.workMinutes(units),1800);
  assert.ok(units.every(u=>u.guided&&u.work.length===4&&u.work.every(w=>w.task.length>=25)));
  assert.equal(new Set(units.map(u=>u.work[2].task)).size,10);
 }
});

test("Legacy catalogs are not represented as verified duration on the student view",()=>{
 const js=fs.readFileSync(path.resolve(__dirname,"../assets/js/nabd-moodle.js"),"utf8");
 const doc=fs.readFileSync(path.resolve(__dirname,"../docs/NABD_LEGACY_COURSE_HOURS_AR.md"),"utf8");
 assert.match(js,/pendingStudyHourAudit=new Set\(\["general-anatomy","medical-terminology","physiology","pathology"\]\)/);
 assert.match(js,/pendingStudyHourAudit.has\(course.slug\)\?t\("مدة المساق قيد التدقيق","Course hours under review"\)/);
 for(const exact of ["0:18:19","3:39:00","6:34:22","22:19:50","30:42:31"])assert.ok(doc.includes(exact));
});
