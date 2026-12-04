const assert=require("node:assert/strict");
const test=require("node:test");
const fs=require("node:fs");
const path=require("node:path");
const api=require("../assets/js/nabd-short-courses.js");
const pathways=require("../assets/js/nabd-moodle-pathways.js");
const files=fs.readdirSync(path.resolve(__dirname,"../supabase/migrations")).filter(x=>/^2026120421210[0-5]_/.test(x));
const specs=[
 ["MED-F06","med-evidence-reading",["medicine"]],
 ["MED-F07","med-cell-tissue-foundations",["medicine","natural-sciences"]],
 ["SCI-F03","science-general-chemistry",["natural-sciences"]],
 ["SCI-F04","science-life-physics",["natural-sciences"]],
 ["SCI-F05","science-ecology-data",["natural-sciences"]],
 ["SCI-F06","science-inheritance-foundations",["natural-sciences"]]
];
test("all six new courses have migrations",()=>assert.equal(files.length,6));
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
