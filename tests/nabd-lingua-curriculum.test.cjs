"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {lessons,chapters,locales,index}=require("../assets/js/lingua-curriculum.js");
const earlier=require("../assets/js/lingua-general-data.js");
const raw=require("../assets/js/lingua-situations.js");
test("each language has exactly 1,000 reachable, non-placeholder units",()=>{
 assert.equal(locales.length,8);
 assert.equal(lessons.length,1000);
 assert.equal(index.size,1000);
 assert.equal(chapters.length,20);
 assert.equal(raw.flatMap(x=>x[3]).length,200);
 for(const c of chapters){assert.equal(c.units.length,50);assert.equal(new Set(c.units.map(x=>x[6].skillId)).size,5);}
 const fingerprints=Array.from({length:locales.length+1},()=>new Set());
 for(const [i,l] of lessons.entries()){
  assert.equal(l[6].serial,i+1);
  assert.equal(index.get(l[0]),i);
  const rows=l[5];
  assert.equal(rows.length,4);
  for(const row of rows){assert.equal(row.length,9);assert.ok(row.every(p=>p.trim().length>5&&!p.includes("%s")));}
  for(const [col,seen] of fingerprints.entries()){
   const phrases=rows.map(row=>row[col]);assert.equal(new Set(phrases).size,4,l[0]);
   const key=phrases.join("|");
   assert.ok(!seen.has(key),l[0]+" duplicates a lesson in column "+col);
   seen.add(key);
  }
 }
});
test("old progress identifiers and all four original prompts remain intact",()=>{
 for(const l of earlier.lessons){
  const current=lessons[index.get(l[0])];
  assert.deepEqual([...current.slice(0,5),current[5].map(row=>row.slice(0,7))],l);
  assert.equal(current[6].starter,true);
 }
});
test("template samples preserve natural placement of action phrases",()=>{
 assert.deepEqual(lessons[index.get("transit-01-can")][5][0],[
  "هل يمكنني شراء تذكرة؟","Can I buy a ticket?","Est-ce que je peux acheter un billet ?","¿Puedo comprar un billete?","Kann ich eine Fahrkarte kaufen?","Bilet almak mümkün mü?","Я могу купить билет?","Posso comprare un biglietto?","Posso comprar uma passagem?"
 ]);
});
