"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const api=require("../assets/js/student-classroom.js");
test("only eligible existing enrollments can request lessons",()=>{
 for(const status of ["active","approved","completed","complete"])assert.equal(api.eligible({course_id:"c",status}),true);
 for(const status of ["pending","rejected","cancelled","",undefined])assert.equal(api.eligible({course_id:"c",status}),false);
 assert.equal(api.eligible({status:"active"}),false);
});
test("query published records only, exact course, paged and fail closed",async()=>{
 const calls=[];const rows=[{id:"one",course_id:"c",status:"published",kind:"resource"},{id:"two",course_id:"other",status:"published",kind:"resource"},{id:"three",course_id:"c",status:"draft",kind:"session"}];
 const chain={select(v){calls.push(["select",v]);return this},eq(...v){calls.push(v);return this},order(...v){calls.push(v);return this},range(...v){calls.push(v);return Promise.resolve({data:rows})}};
 const db={from(name){calls.push(name);return chain}};
 const result=await api.readPage(db,{course_id:"c",status:"active"},20);
 assert.deepEqual(result.rows,[rows[0]]);assert.equal(result.next,23);assert.equal(result.more,false);
 assert.ok(calls.some(v=>Array.isArray(v)&&v[0]==="course_id"&&v[1]==="c"));assert.ok(calls.some(v=>Array.isArray(v)&&v[0]==="status"&&v[1]==="published"));assert.deepEqual(calls.at(-1),[20,39]);
 await assert.rejects(api.readPage(db,{course_id:"c",status:"pending"}),/ENROLLMENT_REQUIRED/);
});
test("safe preview providers, external link fallback, rejects insecure URLs",()=>{
 assert.equal(api.classify("https://youtu.be/abcdefghijk").src,"https://www.youtube-nocookie.com/embed/abcdefghijk?playsinline=1");
 assert.equal(api.classify("https://www.youtube.com/watch?v=abcdefghijk").kind,"embed");
 assert.equal(api.classify("https://drive.google.com/file/d/abcdefghijk/view").src,"https://drive.google.com/file/d/abcdefghijk/preview");
 assert.equal(api.classify("https://docs.google.com/presentation/d/abcdefghijk/edit").kind,"embed");
 assert.equal(api.classify("https://example.org/a.pdf").kind,"pdf");assert.equal(api.classify("https://example.org/a.mp4").kind,"video");
 assert.equal(api.classify("https://youtube.com.evil.example/watch?v=abcdefghijk").kind,"link");
 for(const url of ["javascript:alert(1)","data:text/html,x","http://example.org/a.pdf","https://user:pass@example.org/a.pdf","//example.org/a.pdf",""])assert.equal(api.classify(url),null);
});
test("portal integrates existing enrollment state and clears previews on auth transitions; no exams added",()=>{
 const portal=fs.readFileSync(require.resolve("../assets/js/portal.js"),"utf8");const html=fs.readFileSync(require.resolve("../portal.html"),"utf8");
 assert.match(portal,/NABDClassroom\?\.mount\(container,state\.enrollments,owner/);
 assert.match(portal,/function showAuth\(\) \{\s*window\.NABDClassroom\?\.clear/);
 assert.match(portal,/async function handleLogout\(\) \{\s*window\.NABDClassroom\?\.clear/);
 assert.match(html,/student-classroom\.js\?v=3/);assert.match(html,/Exams remain exclusively in Moodle/);
 const code=fs.readFileSync(require.resolve("../assets/js/student-classroom.js"),"utf8");assert.doesNotMatch(code,/\.insert\(|\.update\(|\.delete\(|\.upsert\(|exam_questions/);
});

test("five course paths, bilingual source attribution and safe playlist previews",()=>{
 const paths=require("../assets/js/student-study-paths.js");
 assert.deepEqual(Object.keys(paths),["medical-terminology","general-anatomy","physiology","biochemistry","pathology"]);
 for(const item of Object.values(paths))for(const lang of ["ar","en"]){
  const track=item[lang];assert.ok(track.teacher&&track.source);assert.ok(track.items.length>=2);
  for(const entry of track.items){assert.ok(entry.title&&entry.reference&&entry.source);assert.ok(api.classify(entry.url));assert.equal(new URL(entry.source).protocol,"https:");}
 }
 const playlist=api.classify("https://www.youtube.com/playlist?list=PLTF9h-T1TcJhB0HeD3fba49FTJuwPN8_O");
 assert.equal(playlist.src,"https://www.youtube-nocookie.com/embed/videoseries?list=PLTF9h-T1TcJhB0HeD3fba49FTJuwPN8_O&playsinline=1");
 assert.equal(api.classify("https://evil.test/playlist?list=PLTF9h-T1TcJhB0HeD3fba49FTJuwPN8_O").kind,"link");
});

test("individual video totals exclude playlists and durations are explicit",()=>{
 const data=require("../assets/js/student-study-paths.js");
 assert.equal(data["medical-terminology"].ar.items.filter(x=>x.kind==="video").length,10);
 assert.equal(data.physiology.ar.items.filter(x=>x.kind==="video").length,16);
 assert.equal(data.pathology.ar.items.filter(x=>x.kind==="video").length,0);
 assert.equal(api.formatDuration(3661),"1:01:01");assert.equal(api.formatDuration(67),"01:07");
 for(const course of Object.values(data))for(const track of Object.values(course)){
 const items=track.items.filter(x=>x.kind==="video");assert.equal(new Set(items.map(x=>x.url)).size,items.length);
 for(const item of items){assert.match(item.url,/^https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}$/);assert.ok(item.durationSeconds===null||(Number.isInteger(item.durationSeconds)&&item.durationSeconds>0));assert.equal(api.classify(item.url).kind,"embed");}
 }
});
