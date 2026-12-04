const assert=require("node:assert/strict");
const test=require("node:test");
const fs=require("node:fs");
const path=require("node:path");
const api=require("../assets/js/nabd-short-courses.js");
const root=path.resolve(__dirname,"../supabase/migrations");
const checks=[
 ["20261204205700_vet_welfare_30h.sql","VET-F01","vet-animal-welfare","veterinary"],
 ["20261204205701_memory_30h.sql","PSY-F02","psych-learning-memory","psychology"],
 ["20261204205702_vet_digestion_30h.sql","VET-F02","vet-comparative-digestion","veterinary"]
];
for(const [file,code,slug,major] of checks)test(code+" stays specialty-scoped and contains 1,800 minutes across 10 bilingual units",()=>{
 const sql=fs.readFileSync(path.join(root,file),"utf8");
 const modules=JSON.parse(sql.split("$curriculum$")[1]);
 assert.equal(modules.filter(x=>typeof x==="string").length,10);
 assert.ok(api.has(slug));
 assert.ok(sql.includes("c.slug='"+slug+"' and c.code='"+code+"' and c.hours=0 and c.status='draft'"));
 assert.ok(sql.includes("array['"+major+"']::text[]"));
 assert.match(sql,/c\.nabd_public_outline=false/);
 assert.doesNotMatch(sql,/\b(?:alter table|delete from)\b/i);
 for(const lang of ["ar","en"]){
  const units=api.lessons(modules,lang);
  assert.equal(units.length,10);
  assert.equal(api.workMinutes(units),1800);
  assert.ok(units.every(u=>u.guided&&u.work.length===4&&u.work.every(w=>w.task.length>=25)));
  assert.equal(new Set(units.map(u=>u.work[2].task)).size,10);
  assert.strictEqual(units.every(l=>(lang==="ar")===/\p{Script=Arabic}/u.test(l.title)),true);
 }
});
