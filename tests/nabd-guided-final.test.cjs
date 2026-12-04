const assert=require("node:assert/strict");
const test=require("node:test");
const fs=require("node:fs");
const path=require("node:path");
const api=require("../assets/js/nabd-short-courses.js");
const pathways=require("../assets/js/nabd-moodle-pathways.js");
const catalog=require("./fixtures/nabd-final-catalog.json");
const load=f=>fs.readFileSync(path.resolve(__dirname,"../supabase/migrations",f),"utf8");
test("two specialty-specific courses per intended major",()=>{
 const actual=Object.fromEntries([...new Set(catalog.map(c=>c.major))].map(m=>[m,catalog.filter(c=>c.major===m).length]));
 assert.deepEqual(actual,{dentistry:2,nursing:2,physiotherapy:2,psychology:2,veterinary:2});
});
for(const c of catalog)test(c.code+" has complete study work and intended specialty",()=>{
 const sql=load(c.filename),modules=JSON.parse(sql.split("$units$")[1]);
 assert.ok(api.has(c.slug));assert.ok(sql.includes("values ('"+c.slug+"','"+c.code+"'"));
 assert.ok(sql.includes("select id,'"+c.major+"' from new_course;"));
 assert.match(sql,/30,'active',\$units\$/);assert.match(sql,/\$units\$::jsonb,false/);
 assert.doesNotMatch(sql,/alter table|delete from|update public/i);
 assert.equal(modules.filter(x=>typeof x==="string").length,10);
 assert.equal(pathways.build({major_code:c.major,academic_year:3},[{id:c.code,slug:c.slug}],[],"ar").firstSuggested,c.code);
 for(const lang of ["ar","en"]){
  const units=api.lessons(modules,lang);
  assert.equal(units.length,10);assert.equal(api.workMinutes(units),1800);
  assert.ok(units.every(l=>l.guided&&l.work.length===4&&l.work.every(w=>w.task.length>=25)));
  assert.equal(new Set(units.map(u=>u.work[2].task)).size,10);
 }
});
for(const [i,key,slug,unitsCount,seconds] of [[0,"anatomy","general-anatomy",10,1099],[1,"terminology","medical-terminology",9,13140],[2,"pathology","pathology",8,23662]])test(key+" companion plus tracked video meets the 30-hour study threshold",()=>{
 const sql=load("2026120421431"+i+"_"+key+"_applied_plan.sql"),m=JSON.parse(sql.split("$units$")[1]);
 assert.equal(m.length,unitsCount);assert.ok(api.hasCompanion(slug));assert.ok(!api.has(slug));
 for(const lang of ["ar","en"]){const l=api.lessons(m,lang);assert.equal(l.length,unitsCount);assert.equal(api.workMinutes(l),180*unitsCount);assert.ok(seconds+api.workMinutes(l)*60>=108000);}
 assert.match(sql,/course_matches\(p_course,false\)/);assert.match(sql,/e\.student_id=uid/);
 assert.doesNotMatch(sql,/update public|insert into public|delete from/i);
});
