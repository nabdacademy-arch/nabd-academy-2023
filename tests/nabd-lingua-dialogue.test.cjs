"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {scenes,scripts}=require("../assets/js/lingua-dialogue-data.js");
const {locales}=require("../assets/js/lingua-curriculum.js");
test("all studio languages have complete scripted scenarios and bilingual objectives",()=>{
 assert.deepEqual(Object.keys(scripts).sort(),locales.map(([key])=>key).sort());
 assert.equal(new Set(scenes.map(s=>s.id)).size,3);
 for(const [i,s] of scenes.entries()){
  assert.equal(s.steps.length,2);
  for(const pair of [s.label,s.role,...s.steps]){
   assert.match(pair[0],/\p{Script=Arabic}/u);assert.match(pair[1],/[A-Za-z]/);
  }
  for(const series of Object.values(scripts)){
   assert.equal(series.length,scenes.length);
   const turns=series[i];assert.equal(turns.length,s.steps.length+1);
   for(const couple of turns.slice(0,-1)){
    assert.equal(couple.length,2);assert.ok(couple.every(v=>typeof v==="string"&&v.length>7));
   }
   assert.equal(typeof turns.at(-1),"string");
  }
 }
});
