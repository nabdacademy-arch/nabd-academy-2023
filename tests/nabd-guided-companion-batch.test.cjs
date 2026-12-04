const assert=require("node:assert/strict");
const test=require("node:test");
const fs=require("node:fs");
const path=require("node:path");
const api=require("../assets/js/nabd-short-courses.js");
const pathways=require("../assets/js/nabd-moodle-pathways.js");
const files=fs.readdirSync(path.resolve(__dirname,"../supabase/migrations")).filter(x=>/^2026120421340[0-3]_/.test(x));
const specs=[
 ["NUR-F05","nursing-team-communication",["nursing"]],
 ["PT-F05","physio-evidence-rehabilitation",["physiotherapy"]],
 ["PSY-F05","psych-social-behavior",["psychology"]],
 ["VET-F05","vet-domestic-behavior",["veterinary"]]
];
test("all four new courses have migrations",()=>assert.equal(files.length,4));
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


test("physiology practice is four bilingual units and never misrepresented as recorded watching",()=>{
 const sql=fs.readFileSync(path.resolve(__dirname,"../supabase/migrations/20261204213404_physiology_applied_plan.sql"),"utf8");
 const modules=JSON.parse(sql.split("$units$")[1]);
 const js=fs.readFileSync(path.resolve(__dirname,"../assets/js/nabd-short-courses.js"),"utf8");
 for(const lang of ["ar","en"]){
  const lessons=api.lessons(modules,lang);
  assert.equal(lessons.length,4);assert.equal(api.workMinutes(lessons),480);
  assert.ok(lessons.every(l=>api.workMinutes([l])===120));
 }
 assert.match(js,/Tracked required videos/);
 assert.match(js,/estimated applied study hours/);
 assert.match(js,/nabd_moodle_physiology_study_plan",minutes:480/);
 assert.doesNotMatch(sql,/update public|insert into public|delete from/i);
});
