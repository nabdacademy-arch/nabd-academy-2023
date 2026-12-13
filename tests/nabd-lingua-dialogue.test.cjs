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

const catalog=require("../assets/js/lingua-dialogue-catalog.js");
test("1,000 distinct two-turn conversations in each language; 50 scenarios in each of 20 topics",()=>{
 assert.equal(catalog.scenes.length,1000);
 assert.equal(catalog.lookup.size,1000);
 for(const ch of catalog.chapters){
  const items=catalog.find("",ch.id,"en");
  assert.equal(items.length,50);
  for(const skill of ["intent","can","timing","help","change"])assert.equal(items.filter(s=>s.skillId===skill).length,10);
 }
 for(const [code] of catalog.locales){
  const signatures=new Set();
  for(const [i,item] of catalog.scenes.entries()){
   assert.equal(item.serial,i+1);
   const lines=catalog.dialogue(item,code);
   assert.equal(lines.length,3);
   for(const turn of lines.slice(0,2)){
    assert.equal(turn.length,2);
    assert.ok(turn.every(v=>typeof v==="string"&&!!v.trim()&&!v.includes("%s")));
   }
   assert.ok(lines[2].length>5);
   signatures.add(JSON.stringify(lines));
  }
  assert.equal(signatures.size,1000,code);
  for(const [i,original] of scenes.entries()){
   assert.deepEqual(catalog.dialogue(catalog.scenes[catalog.lookup.get(original.id)],code),scripts[code][i]);
  }
 }
});
test("directory matches bilingual titles, target-language terms and Arabic digits",()=>{
 for(const digits of ["1000","١٠٠٠","۱۰۰۰"])assert.deepEqual(catalog.find(digits,"services","en").map(s=>s.id),["services-10-change"]);
 assert.equal(catalog.find("١٠٠٠","home","en").length,0);
 assert.ok(catalog.find("مفقوداتي","services","en").length>=5);
 assert.ok(catalog.find("OBJETOS PERDIDOS","services","es").length>=5);
 assert.equal(catalog.find("   ","","en").length,1000);
});
