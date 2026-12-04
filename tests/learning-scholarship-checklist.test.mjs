import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const app=readFileSync(new URL('../learning/app.mjs',import.meta.url),'utf8');
const helperStart=app.indexOf('const scholarshipChecklistKey=');
const helper=helperStart===-1?'':app.slice(helperStart,app.indexOf('function scholarships(',helperStart));
const start=app.indexOf("$('view').addEventListener('change'");
const listener=app.slice(start,app.indexOf("\n$('language').onclick",start));
function checklist(lang,initial){
 let state=initial,writable=false,change,message='';
 const context={route:'scholarships',$:()=>({addEventListener(_,handler){change=handler;}}),
  read:()=>structuredClone(state),write(key,next){
   assert.equal(key,'nabd-learning-checklist');
   if(!writable)return false;
   state=structuredClone(next);return true;
  },t:(ar,en)=>lang==='ar'?ar:en,notice:text=>{message=text;}};
 runInNewContext(helper+listener,context);
 return {toggle(field,checked){
  const target={dataset:{checklist:field},checked};change({target});return target.checked;
 },allowWrites(){writable=true;},get state(){return state;},get message(){return message;}};
}

for(const lang of ['ar','en']){
 test(lang+': checklist restores the saved selection when a device write fails',()=>{
  const page=checklist(lang,{cv:true,transcript:false});
  assert.equal(page.toggle('cv',false),true);
  assert.equal(page.toggle('transcript',true),false);
  assert.match(page.message,lang==='ar'?/تعذّر حفظ/:/Could not save/);
  page.allowWrites();
  assert.equal(page.toggle('transcript',true),true);
  assert.deepEqual(page.state,{cv:true,transcript:true});
  assert.equal(page.message,'');
 });
}
test('a legacy malformed checklist can be saved again',()=>{
 const page=checklist('en','invalid');
 page.allowWrites();
 assert.equal(page.toggle('cv',true),true);
 assert.deepEqual(page.state,{cv:true});
});
