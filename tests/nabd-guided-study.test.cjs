const assert=require("node:assert/strict");
const test=require("node:test");
const fs=require("node:fs");
const api=require("../assets/js/nabd-short-courses.js");
const sql=fs.readFileSync(require.resolve("../supabase/migrations/20261204205300_psych_research_30h.sql"),"utf8");
const modules=JSON.parse(sql.split("$curriculum$")[1]);
test("verified-scope upgrade supplies ten complete bilingual units and exactly 1800 minutes of planned workload",()=>{
 for(const lang of ["ar","en"]){
  const units=api.lessons(modules,lang);
  assert.equal(units.length,10);
  assert.equal(api.workMinutes(units),1800);
  assert.ok(units.every(u=>u.work.length===4&&new Set(u.work.map(w=>w.label)).size===4&&u.body.length===2));
  assert.equal(new Set(units.map(u=>u.work[2].task)).size,10);
  assert.match(units[9].title,lang==="en"?/Capstone/:/مشروع/);
  assert.ok(units.every(u=>u.source.startsWith("https://openstax.org/")));
 }
 assert.match(sql,/where slug='psych-research-foundations' and code='PSY-F01' and hours=0 and status='active'/);
 assert.match(sql,/not exists\(select 1 from public.enrollments e where e.course_id=c.id\)/);
});
test("incomplete study plans do not count toward the workload",()=>{
 const base=modules[10];
 const invalid={...base,work:[...base.work.slice(0,3),{...base.work[3],minutes:0}]};
 assert.deepEqual(api.lessons([invalid],"ar"),[]);
 assert.equal(api.workMinutes(api.lessons([base],"en")),180);
});
