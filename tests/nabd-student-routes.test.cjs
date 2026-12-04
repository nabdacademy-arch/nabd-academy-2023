"use strict";
const {test}=require("node:test"), assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path");
const root=path.resolve(__dirname,".."), read=p=>fs.readFileSync(path.join(root,p),"utf8");
const entry=read("nabd-campus.html");
const ids=["medicine","dentistry","nursing","physiotherapy","psychology","veterinary"];
const hub=entry.match(/<section [^>]*id="student-navigation"[\s\S]*?<\/section>/)?.[0]||"";
const section={
 "student-specialties":[...ids.map(x=>"health-campus/"+x+".html"),"global-health-specialties.html"],
 "student-study":["nabd-moodle.html","student-exams.html","learning/#learn","global-lectures.html","learning/zero.html"],
 "student-resources":["learning/#library","nabd-medical-knowledge.html","atlas/index.html","atlas/hospital-3d.html"],
 "student-research":["research-starter-lab.html","research.html","nabd-global-research.html"],
 "student-support":["portal.html","verify-certificate.html","scholarships.html","nabd-hope.html","nabd-connect.html"]
};
test("student destinations have one correct home in the existing campus",()=>{
 assert.equal([...hub.matchAll(/<details /g)].length,Object.keys(section).length);
 const seen=new Set();
 for(const [id,expected] of Object.entries(section)){
  const group=hub.split('id="'+id+'"')[1]?.split(id==="student-specialties"?'id="student-services"':"</details>")[0]||"";
  const actual=[...group.matchAll(/href="([^"]+)" data-ar="[^"]+" data-en="[^"]+"/g)].map(m=>m[1]);
  assert.deepEqual(actual,expected,id);
  for(const href of actual){
   assert.ok(!seen.has(href),"duplicate destination "+href);seen.add(href);
   const target=href.split("#")[0];
   assert.ok(fs.existsSync(path.join(root,target.endsWith("/")?target+"index.html":target)),href);
  }
 }
 const learningNav=read("learning/app.mjs");for(const link of ["learn","library"])assert.ok(learningNav.includes("['"+link+"'"));
});
test("each student entry and specialty has a plain, usable route back",()=>{
 for(const file of ["global-health-specialties.html","login-portals.html","portal.html","nabd-moodle.html","learning/index.html",...ids.map(x=>"health-campus/"+x+".html")]){
  const html=read(file);
  assert.match(html,/href="(?:\.\.\/)?nabd-campus\.html#student-navigation"/,file);
  if(!file.startsWith("health-campus/"))continue;
  assert.match(html,/href="\.\.\/global-health-specialties\.html#specialties"/,file);
  assert.match(html,/aria-current="page"/,file);
  for(const id of ["curriculum","studios","standards"])assert.ok(html.includes('href="#'+id+'"')&&html.includes('id="'+id+'"'),file+": "+id);
 }
});

test("six lightweight specialty illustrations and one collapsed services entry",()=>{
 assert.equal([...hub.matchAll(/<h1 /g)].length,1);
 assert.match(hub,/<details class="cg-services" id="student-services">/);
 const unique=new Set();let total=0;
 for(const id of ids){
  const asset="assets/images/student-specialties/"+id+".webp";
  assert.ok(hub.includes('src="'+asset+'"'),id);
  const bytes=fs.statSync(path.join(root,asset)).size;
  assert.ok(bytes>2000&&bytes<55000,asset+" "+bytes);
  total+=bytes;
  unique.add(fs.readFileSync(path.join(root,asset)).toString("base64"));
 }
 assert.equal(unique.size,6);
 assert.ok(total<135000,"All six covers together should stay lightweight");
});
