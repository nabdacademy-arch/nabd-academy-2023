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
 assert.match(html,/student-classroom\.js\?v=[0-9]+/);assert.match(html,/data-quality-destination="student-exams\.html"/);assert.match(html,/For assessments, use the exams center or the link listed in your course/);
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

test("lecture counts never conflate playlists with individual videos",()=>{const d=require("../assets/js/student-study-paths.js");const ar=api.trackStats(d["medical-terminology"].ar);assert.equal(ar.videos,10);assert.equal(ar.timed,10);assert.equal(ar.seconds,13140);assert.equal(api.trackStats(d.biochemistry.en).videos,9);assert.equal(d.biochemistry.en.indexedCount,34);assert.equal(api.trackStats(d["general-anatomy"].ar).videos,247);assert.equal(api.trackStats({items:[{kind:"series",url:"https://www.youtube.com/playlist?list=PLTF9h-T1TcJhB0HeD3fba49FTJuwPN8_O"}]}).videos,0);});

test("private attachment uploads validate size, path, MIME and short-lived signed URLs",async()=>{const f=require("../assets/js/classroom-attachments.js");const id="12345678-1234-1234-1234-123456789abc",p=id+"/"+id+"/"+id+".pdf";assert.equal(f.limit,6291456);assert.ok(f.validPath(p));assert.ok(!f.validPath("../"+p));assert.throws(()=>f.typeFor({name:"a.html",size:3,type:"text/html"}));assert.throws(()=>f.typeFor({name:"a.pdf",size:f.limit+1,type:"application/pdf"}));assert.throws(()=>f.typeFor({name:"a.pdf",size:2,type:"text/html"}));let called=0;const db={storage:{from(bucket){assert.equal(bucket,f.bucket);return {upload:async(path,file,opts)=>{assert.equal(path,p);assert.equal(opts.upsert,false);assert.equal(opts.cacheControl,"0");called++;return {data:{path}}},createSignedUrl:async(path,ttl,opts)=>{assert.equal(path,p);assert.equal(ttl,600);assert.equal(opts.download,true);return {data:{signedUrl:"https://example.supabase.co/storage/v1/object/sign/"+p+"?token=mock"}}}}}}};assert.deepEqual(await f.upload(db,{name:"Notes.pdf",size:20,type:"application/pdf"},id,id,id),{attachment_path:p,attachment_name:"Notes.pdf"});assert.equal(called,1);assert.match(await f.signed(db,p,true),/token=mock$/);await assert.rejects(f.signed(db,"../bad"));});

test("database migration restricts private storage to course staff and enrolled published learners",()=>{const sql=fs.readFileSync(require.resolve("../supabase/migrations/20261129080000_classroom_private_attachments.sql"),"utf8");assert.match(sql,/values\('nabd-classroom-files','nabd-classroom-files',false,6291456/);assert.match(sql,/create policy classroom_files_insert on storage\.objects for insert to authenticated/);assert.match(sql,/create policy classroom_files_select on storage\.objects for select to authenticated/);assert.match(sql,/t\.attachment_path=storage\.objects\.name and t\.status='published'/);assert.match(sql,/lower\(trim\(e\.status\)\) in \('active','approved','completed','complete'\)/);assert.match(sql,/split_part\(attachment_path,'\/',2\)=lecturer_id::text/);assert.doesNotMatch(sql,/for (?:delete|update) to authenticated/i);});

test("Moodle shares the classroom player and keeps lectures scoped to eligible enrollments",()=>{const html=fs.readFileSync(require.resolve("../nabd-moodle.html"),"utf8"),js=fs.readFileSync(require.resolve("../assets/js/nabd-moodle.js"),"utf8");assert.match(html,/href="#mdl-lectures-section"/);assert.equal((html.match(/id="mdl-lecture-player"/g)||[]).length,1);assert.match(html,/student-classroom\.js\?v=[0-9]+/);assert.match(html,/nabd-lecture-signature\.js\?v=[0-9]+/);assert.match(js,/filter\(e=>api\?\.eligible\(e\)\)/);assert.match(js,/NABDLectureSignature\?\.mount\(\$\("mdl-lecture-signature"\),box,courses,\(\)=>state\.user===owner&&!\$\("mdl-app"\)\.hidden,state\.language\)/);assert.match(js,/function clearLectureArea\(\)\{\s*lectureSignature=null;window\.NABDStructuredStudy\?\.clear\(\);window\.NABDLectureSignature\?\.clear\(\)/);assert.match(js,/if\(signature===lectureSignature\)return/);assert.match(js,/api\.mount\(box,courses\.map/);assert.match(js,/clearLectureArea\(\)/);});

test("standard YouTube fallback preserves only validated video and playlist IDs",()=>{
 const video=api.classify("https://youtu.be/abcdefghijk");
 assert.equal(api.youtubeStandardEmbed(video),"https://www.youtube.com/embed/abcdefghijk?playsinline=1");
 const playlist=api.classify("https://www.youtube.com/playlist?list=PLTF9h-T1TcJhB0HeD3fba49FTJuwPN8_O");
 assert.equal(api.youtubeStandardEmbed(playlist),"https://www.youtube.com/embed/videoseries?list=PLTF9h-T1TcJhB0HeD3fba49FTJuwPN8_O&playsinline=1");
 for(const src of ["https://www.youtube-nocookie.com.evil.example/embed/abcdefghijk?playsinline=1","https://www.youtube-nocookie.com/embed/abcdefghijk?playsinline=1&origin=evil","https://player.vimeo.com/video/12"])assert.equal(api.youtubeStandardEmbed({kind:"embed",src}),null);
});

test("Arabic anatomy lists the replacement's ten topics and separate historical watch evidence",()=>{
 const track=require("../assets/js/student-study-paths.js")["general-anatomy"].ar;
 assert.equal(track.teacher,"أ.د. يوسف حسين");
 const nodes=track.items.filter(i=>!i.legacyWatch);
 const series=nodes.filter(i=>i.kind==="series"),videos=nodes.filter(i=>i.kind==="video");
 assert.deepEqual(series.map(i=>i.unit.en),["Anatomical language","Upper limb","Lower limb","Thorax","Cardiovascular anatomy","Abdomen","Pelvis","Head and neck","Neuroanatomy","General embryology"]);
 assert.equal(videos.length,244);assert.equal(new Set(videos.map(i=>i.url)).size,videos.length);
 assert.ok(track.items[0].url.endsWith("kkHbPwCnC4o"));
 assert.ok(videos.every(i=>i.durationSeconds>0&&i.metadataVerified&&i.watchEvidence===false&&series.some(p=>p.url===i.source)));
 assert.ok(nodes.every(i=>api.classify(i.url)?.kind==="embed"&&i.watchEvidence===false));
 assert.deepEqual(track.items.filter(i=>i.legacyWatch).map(i=>new URL(i.url).searchParams.get("v")),["IXCZY0hJUP8","qyFmEsLQp-I","0WeIT3X-ZHc"]);
});

test("expanded Arabic courses retain verified video IDs, source order and timed chapters",()=>{
 const d=require("../assets/js/student-study-paths.js");
 for(const [key,min,chapters,head] of [["physiology",25,10,"9lXeRZEdE-w"],["biochemistry",61,10,"-9qwpiB2CRg"],["pathology",8,3,"iJMD3iTRv0k"]]){
  const ar=d[key].ar,videos=ar.items.filter(i=>i.kind==="video"&&i.primary===true);
  assert.equal(videos.length,min);
  assert.equal(new Set(videos.map(i=>i.unit.en)).size,chapters);
  assert.equal(new Set(videos.map(i=>i.url)).size,min);
  assert.equal(new URL(videos[0].url).searchParams.get("v"),head);
  assert.ok(videos.every(i=>i.unit.ar&&i.unit.en&&i.metadataVerified&&i.durationSeconds>0&&api.classify(i.url).kind==="embed"));
 }
 assert.ok(!d.biochemistry.ar.items.some(x=>x.url.includes("PL1rwcXyr-ClCEX-e4_4sbYXClKbDDSf")));
 assert.ok(!d.physiology.ar.items.some(x=>x.url.includes("PLbOrf2iRc2f3")));
 assert.equal(d.physiology.ar.items.filter(x=>x.kind==="series"&&x.embedAllowed===false).length,12);
 assert.equal(d.biochemistry.ar.items.filter(x=>x.kind==="video"&&x.embedAllowed===false).length,4);
 assert.ok(d.pathology.ar.items.some(x=>x.teacher==="د. أحمد النمر"&&x.url.endsWith("3F7vzT0Sow4")));
});

test("accept common YouTube embed, live and playlist links without opening unknown hosts",()=>{
 const id="o3dUpdKI5UU",list="PLQ9L9YPwJ5i9jKLL_mGt7tJfNZdMxbFT8";
 for(const link of [`https://www.youtube-nocookie.com/embed/${id}`,`https://m.youtube.com/live/${id}`,`https://www.youtube.com/watch?v=${id}&list=${list}`]){
  assert.equal(new URL(api.classify(link).src).pathname,"/embed/"+id);
 }
 for(const link of [`https://www.youtube-nocookie.com/embed/videoseries?list=${list}`,`https://www.youtube.com/watch?list=${list}`]){
  assert.equal(new URL(api.classify(link).src).searchParams.get("list"),list);
 }
 assert.equal(api.classify(`https://www.youtube.com:444/watch?v=${id}`).kind,"link");
 assert.equal(api.classify(`https://youtu.be/${id}/extra`).kind,"link");
 const player=require("../assets/js/nabd-youtube-player.js");
 assert.equal(player.playerUrl(`https://www.youtube.com.example.org/embed/${id}`),null);
 assert.equal(player.playerUrl(`https://www.youtube.com/embed/videoseries?list=malformed`),null);
 const catalog=require("../assets/js/student-study-paths.js");
 for(const [course,tracks] of Object.entries(catalog)){
  for(const track of Object.values(tracks)){
   for(const item of track.items.filter(i=>i.kind!=="directory"&&i.embedAllowed!==false)){
    const media=api.classify(item.url);
    assert.ok(media?.kind==="embed"&&player.playerUrl(media.src),course+": "+item.title);
   }
  }
 }
});
