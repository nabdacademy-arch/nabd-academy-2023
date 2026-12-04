const assert=require("node:assert/strict");
const test=require("node:test");
const fs=require("node:fs");
const path=require("node:path");
const api=require("../assets/js/nabd-short-courses.js");
const pathways=require("../assets/js/nabd-moodle-pathways.js");
const specs=[
 ["20261204210900_dental_morphology_30h.sql","DENT-F03","dental-anatomy-morphology","dentistry"],
 ["20261204210901_physio_kinesiology_30h.sql","PT-F03","physio-kinesiology","physiotherapy"],
 ["20261204210902_nursing_quality_30h.sql","NUR-F04","nursing-patient-safety-quality","nursing"]
];
function read(file){
 const sql=fs.readFileSync(path.resolve(__dirname,"../supabase/migrations",file),"utf8");
 return {sql,modules:JSON.parse(sql.split("$curriculum$")[1])};
}
for(const [file,code,slug,major] of specs)test(code+" scope, learning route and 1,800-minute plan",()=>{
 const {sql,modules}=read(file);
 assert.ok(api.has(slug));
 assert.ok(sql.includes("values ('"+slug+"','"+code+"'"));
 assert.ok(sql.includes("select id,'"+major+"' from new_course;"));
 assert.match(sql,/30,'active',\$curriculum\$/);
 assert.match(sql,/\$curriculum\$::jsonb,false/);
 assert.doesNotMatch(sql,/alter table|delete from|update public/i);
 assert.equal(modules.filter(x=>typeof x==="string").length,10);
 const plan=pathways.build({major_code:major,academic_year:2},[{id:code,slug}],[],"ar");
 assert.equal(plan.firstSuggested,code);
 for(const lang of ["ar","en"]){
  const units=api.lessons(modules,lang);
  assert.equal(units.length,10);
  assert.equal(api.workMinutes(units),1800);
  assert.ok(units.every(u=>u.guided&&u.work.length===4&&u.work.every(w=>w.task.length>=25)));
  assert.equal(new Set(units.map(u=>u.work[2].task)).size,10);
 }
});
