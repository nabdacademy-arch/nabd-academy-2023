"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const data=require("../assets/js/lingua-general-data.js");
const {normal,choices}=require("../assets/js/lingua-campus.js");
test("six everyday topics provide four aligned phrases in every language",()=>{
 assert.deepEqual(data.locales.map(locale=>locale[0]),["en","fr","es","de","tr","ru"]);
 assert.equal(data.lessons.length,6);
 assert.equal(new Set(data.lessons.map(l=>l[0])).size,6);
 for(const lesson of data.lessons){
  assert.ok(lesson.slice(1,5).every(Boolean));
  assert.equal(lesson[5].length,4);
  for(const row of lesson[5]){assert.equal(row.length,7);assert.ok(row.every(x=>x.trim().length>3));}
  for(let j=0;j<7;j++)assert.equal(new Set(lesson[5].map(row=>row[j])).size,4);
 }
});
test("typing tolerates case, punctuation, and accents without accepting different phrases",()=>{
 assert.equal(normal("¿Dónde está la biblioteca?","es-ES"),normal("donde esta la biblioteca","es-ES"));
 assert.equal(normal("J’ai une question.","fr-FR"),normal("J'ai une question","fr-FR"));
 assert.equal(normal("Счёт, пожалуйста.","ru-RU"),normal("Счет пожалуйста","ru-RU"));
 assert.notEqual(normal("Can I see the menu?","en-US"),normal("Where can I see the menu?","en-US"));
 assert.deepEqual(choices("a",["a","a","b","b","c"],1),["b","a","c"]);
});
