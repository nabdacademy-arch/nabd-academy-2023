const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {build}=require('../assets/js/nabd-moodle-pathways.js');
const {validate}=require('../assets/js/student-academic-path.js');
const root=path.resolve(__dirname,'..');
const majors=['medicine','dentistry','nursing','physiotherapy','veterinary','psychology','natural-sciences','pharmacy','pharmd'];
const record=(slug)=>Object.freeze({id:slug,slug});

test('course ordering prioritizes enrollments and only suggests a course in the supplied list',()=>{
 const rows=Object.freeze(['pathology','physiology','general-anatomy','medical-terminology','biochemistry'].map(record));
 const myPath=validate('medicine',1);
 const plan=build(myPath,rows,[{course_id:'physiology'}],'ar');
 assert.deepEqual(plan.ordered.map(c=>c.slug),['physiology','medical-terminology','general-anatomy','biochemistry','pathology']);
 assert.equal(plan.firstSuggested,'medical-terminology');
 assert.equal(build(validate('medicine',5),rows,[],'ar').firstSuggested,'pathology');
 const allowed=[record('general-anatomy')];
 assert.deepEqual(build(validate('nursing',1),allowed,[],'ar').ordered,allowed);
 assert.equal(build(myPath,[],[],'ar').firstSuggested,null);
 assert.equal(build(myPath,[record('other')],[],'ar').firstSuggested,null);
 assert.equal(rows[0].slug,'pathology');
});

test('nine verified majors receive localized picks; empty course lists never grow',()=>{
 for(const major of majors)for(let year=1;year<=8;year++){
  const p=validate(major,year);
  for(const lang of ['ar','en']){
   const result=build(p,[],[],lang);
   assert.equal(result.ordered.length,0);
   assert.ok(result.recommendations.length>=2);
   assert.equal(result.recommendations.every(r=>(lang==='ar')===/\p{Script=Arabic}/u.test(r.title)),true);
  }
 }
 assert.equal(build(validate('invalid',1),[],[],'ar'),null);
 assert.equal(build({major_code:'toString',academic_year:1},[],[],'ar'),null);
 assert.equal(build({major_code:'nursing',academic_year:9},[],[],'ar'),null);
 assert.notDeepEqual(build(validate('medicine',1),[],[],'en').recommendations,build(validate('medicine',4),[],[],'en').recommendations);
 assert.notDeepEqual(build(validate('dentistry',1),[],[],'en').recommendations,build(validate('nursing',1),[],[],'en').recommendations);
});

test('recommendations resolve to real local pages, anchors and open lessons',async()=>{
 const {CATALOG}=await import('../learning/content.mjs');
 for(const major of majors)for(const year of [1,4]){
  for(const {href} of build(validate(major,year),[],[],'en').recommendations){
   assert.doesNotMatch(href,/^[/\\]|^[a-z]+:/i);
   const [rel,fragment]=href.split('#');
   const html=fs.readFileSync(path.join(root,rel.endsWith('/')?rel+'index.html':rel),'utf8');
   if(fragment?.startsWith('lesson/'))assert.ok(CATALOG.lessons.some(l=>l.id===fragment.slice(7)),href);
   else if(fragment)assert.ok(html.includes('id="'+fragment+'"'),href);
  }
 }
});
