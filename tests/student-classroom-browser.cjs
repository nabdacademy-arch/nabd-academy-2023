"use strict";
const {chromium}=require("playwright");
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const requests=[],errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/*",async route=>{
  const u=new URL(route.request().url());
  if(u.hostname==="nabd.test"){
   const body='<!doctype html><html><body><div id="cards"><article class="student-course-card"><h3>Medical terminology</h3></article><article class="student-course-card"><h3>Other course</h3></article><article class="student-course-card"><h3>Pending course</h3></article></div></body></html>';
   return route.fulfill({contentType:"text/html",body});
  }
  requests.push(u.href);return route.fulfill({contentType:"text/html",body:"<!doctype html><title>Mock external resource</title>"});
 });
 await page.goto("https://nabd.test/");
 await page.addStyleTag({path:path.resolve("assets/css/student-classroom.css")});
 await page.addScriptTag({path:path.resolve("assets/js/student-study-paths.js")});
 await page.addScriptTag({path:path.resolve("assets/js/classroom-attachments.js")});
 await page.addScriptTag({path:path.resolve("assets/js/student-classroom.js")});
 await page.evaluate(()=>{
   window.calls=[];window.current=true;window.signs=[];const key="12345678-1234-1234-1234-123456789abc";
   const records=[
    {id:"one",course_id:"c1",status:"published",kind:"session",title:"Terminology basics",description:"<img src=x onerror=alert(1)>",resource_url:"https://youtu.be/abcdefghijk"},
    {id:"two",course_id:"c1",status:"published",kind:"resource",title:"PDF notes",resource_url:"https://example.org/notes.pdf",attachment_path:key+"/"+key+"/"+key+".pdf",attachment_name:"Private notes.pdf"},
    {id:"hidden",course_id:"c1",status:"draft",kind:"session",title:"Private draft"},
    {id:"three",course_id:"c2",status:"published",kind:"session",title:"Second course",resource_url:"https://vimeo.com/1234567"}
   ];
   const db={storage:{from(bucket){return {createSignedUrl:async(path,ttl)=>{window.signs.push({bucket,path,ttl});return {data:{signedUrl:"https://mock.supabase.co/storage/v1/object/sign/"+path+"?token=mock"}}}}}},from(name){let filters={};return {select(){return this},eq(k,v){filters[k]=v;return this},order(){return this},range(a,b){window.calls.push({name,filters,a,b});return Promise.resolve({data:records.filter(row=>row.course_id===filters.course_id)})}}}};
   window.NABDClassroom.mount(document.querySelector("#cards"),[{course_id:"c1",status:"active"},{course_id:"c2",status:"completed"},{course_id:"c3",status:"pending"}],{id:"student"},()=>window.current,db,[{id:"c1",slug:"medical-terminology"},{id:"c2",slug:"physiology"},{id:"c3",slug:"pathology"}]);
 });
 assert.equal(await page.locator(".nsc-classroom").count(),2);
 assert.equal(await page.evaluate(()=>window.calls.length),0);
 assert.equal(requests.length,0);
 const first=page.locator(".nsc-classroom").nth(0),second=page.locator(".nsc-classroom").nth(1);
 await first.locator(":scope > summary").click();
 await first.getByText("Terminology basics",{exact:true}).waitFor();
 assert.equal(await first.locator(".nsc-lessons .nsc-lesson").count(),2);
 assert.equal(await first.locator(".nsc-language-path").count(),2);
 assert.equal(await first.locator(".nsc-language-path").first().locator(".nsc-lecture-number").count(),10);
 await first.locator(".nsc-language-path").first().locator("summary").click();
 await first.locator(".nsc-language-path").first().getByRole("button",{name:"Open lecture",exact:true}).first().click();
 const studio=page.locator(".nsc-study-viewer");await studio.waitFor();
 assert.equal(await page.locator("dialog[open]").count(),0);
 await studio.getByRole("tab",{name:"Notes"}).click();await studio.getByRole("textbox",{name:"Lecture notes"}).fill("Study note");await studio.getByRole("button",{name:"Save note"}).click();
 assert.match(await studio.innerText(),/Note saved for this session/);
 await studio.getByRole("tab",{name:"Files & sources"}).click();assert.equal(await studio.getByRole("link",{name:"Source reference ↗"}).count(),1);
 await studio.getByRole("tab",{name:"Notes"}).click();assert.equal(await studio.getByRole("textbox").inputValue(),"Study note");
 assert.equal(await first.locator("iframe").getAttribute("src"),"https://www.youtube-nocookie.com/embed/o3dUpdKI5UU?playsinline=1");
 await studio.getByRole("button",{name:"Back to list"}).click();
 await first.locator("iframe").waitFor({state:"detached"});
 await first.locator(".nsc-language-path").first().getByRole("button",{name:"Open lecture",exact:true}).first().click();
 await studio.getByRole("tab",{name:"Notes"}).click();assert.equal(await studio.getByRole("textbox").inputValue(),"Study note");
 await studio.getByRole("button",{name:"Next lecture"}).click();await studio.waitFor();assert.equal(await studio.locator("iframe").getAttribute("src"),"https://www.youtube-nocookie.com/embed/PJ8EKy0u_Vs?playsinline=1");
 await page.keyboard.press("Escape");await studio.waitFor({state:"detached"});
 await first.locator(".nsc-language-path").first().locator("summary").click();
 assert.equal(await first.locator("img").count(),0);
 assert.equal(await first.getByText("Private draft").count(),0);
 assert.ok(requests.every(url=>url.startsWith("https://www.youtube-nocookie.com/")));
 await first.locator(".nsc-lessons .nsc-lesson").first().getByRole("button",{name:"Preview",exact:true}).click();
 await first.locator("iframe").waitFor();
 assert.equal(await first.locator("iframe").getAttribute("src"),"https://www.youtube-nocookie.com/embed/abcdefghijk?playsinline=1");
 assert.equal(await first.locator("iframe").getAttribute("referrerpolicy"),"strict-origin-when-cross-origin");
 await first.locator(".nsc-lessons .nsc-lesson").nth(1).getByRole("button",{name:"Preview",exact:true}).click();
 assert.equal(await first.locator("iframe").count(),1);
 assert.equal(await first.locator("iframe").getAttribute("sandbox"),"");
 assert.equal(await page.evaluate(()=>window.signs.length),0);
 await first.getByRole("button",{name:"Open attachment",exact:true}).click();
 await first.locator(".nsc-study-viewer iframe").waitFor();
 assert.match(await first.locator(".nsc-study-viewer iframe").getAttribute("src"),/mock\.supabase\.co.*token=mock$/);
 assert.equal(await first.locator(".nsc-study-viewer iframe").getAttribute("sandbox"),"");
 assert.equal(await first.locator("iframe").count(),1);
 assert.equal(await page.evaluate(()=>window.signs[0].ttl),600);
 assert.equal(await page.evaluate(()=>window.signs[0].bucket),"nabd-classroom-files");
 await second.locator(":scope > summary").click();await second.getByText("Second course",{exact:true}).waitFor();
 await second.locator(".nsc-lessons").getByRole("button",{name:"Preview",exact:true}).click();
 assert.equal(await page.locator("iframe").count(),1);
 assert.equal(await first.locator("iframe").count(),0);
 await second.locator(":scope > summary").click();await second.locator("iframe").waitFor({state:"detached"});
 await first.locator(".nsc-lessons .nsc-lesson").first().getByRole("button",{name:"Preview",exact:true}).click();
 await page.evaluate(()=>{window.current=false;window.NABDClassroom.clear()});
 assert.equal(await page.locator(".nsc-classroom").count(),0);
 assert.equal(await page.locator("iframe").count(),0);
 assert.deepEqual(errors,[]);
 console.log("Student classroom browser test: scoped published resources, no eager network, safe previews, one player and logout cleanup.");
 const moodle=await browser.newPage({viewport:{width:390,height:844}});
 const moodleErrors=[];moodle.on("pageerror",e=>moodleErrors.push(e.message));
 const moodleEmbeds=[];
 await moodle.route("**/*",route=>{
  const u=new URL(route.request().url());
  if(u.pathname.startsWith("/embed/"))moodleEmbeds.push({host:u.hostname,path:u.pathname,referer:route.request().headers().referer});
  return route.fulfill({contentType:"text/html",body:u.hostname==="www.youtube-nocookie.com"?"<!doctype html><title>Test unavailable</title><p>هذا الفيديو غير متوفر</p>":u.hostname==="www.youtube.com"?"<!doctype html><title>Test alternate</title><button>تشغيل</button>":"<!doctype html><title>Mock</title>"});
 });
 await moodle.goto("https://nabd.test/moodle");
 await moodle.setContent(fs.readFileSync("nabd-moodle.html","utf8").replace(/<script[\s\S]*?<\/script>/gi,"").replace(/<link[^>]*rel="stylesheet"[^>]*>/gi,""));
 for(const css of ["assets/css/nabd-moodle.css","assets/css/student-classroom.css"])await moodle.addStyleTag({path:path.resolve(css)});
 for(const script of ["assets/js/student-study-paths.js","assets/js/classroom-attachments.js","assets/js/student-classroom.js","assets/js/student-academic-path.js"])await moodle.addScriptTag({path:path.resolve(script)});
 await moodle.evaluate(()=>{
  const courses=[{id:"c1",slug:"medical-terminology",title_ar:"المصطلحات الطبية",title_en:"Medical terminology"},{id:"c2",slug:"physiology",title_ar:"علم وظائف الأعضاء",title_en:"Physiology"}];
  const enrollments=[{course_id:"c1",status:"active"},{course_id:"c2",status:"pending"}];
  window.nabdSupabase={auth:{getUser:async()=>({data:{user:{id:"student"}}}),signOut:async()=>({})},from(name){return {select(){return this},eq(){return this},order(){return this},limit:async()=>({data:name==="courses"?courses:name==="enrollments"?enrollments:[]}),range:async()=>({data:[]}),maybeSingle:async()=>({data:name==="profiles"?{role:"student",full_name:"Test Student"}:{major_code:"medicine",academic_year:2}})}},rpc:async()=>({data:[]})};
 });
 await moodle.addScriptTag({path:path.resolve("assets/js/nabd-moodle.js")});
 await moodle.locator("#mdl-lecture-c1").waitFor();
 assert.equal(await moodle.locator("#mdl-lecture-c2").count(),0);
 await moodle.locator("#mdl-lectures-nav").click();
 await moodle.locator("#mdl-lecture-c1 > .nsc-classroom > summary").click();
 const ar=moodle.locator("#mdl-lecture-c1 .nsc-language-path").first();await ar.locator("summary").click();
 const initialEmbed=moodle.waitForRequest(r=>r.url().startsWith("https://www.youtube-nocookie.com/embed/o3dUpdKI5UU"));
 await ar.getByRole("button",{name:"فتح المحاضرة",exact:true}).first().click();
 await initialEmbed;
 const viewer=moodle.locator("#mdl-lecture-player .nsc-study-viewer");await viewer.waitFor();
 assert.equal(await viewer.locator("iframe").getAttribute("src"),"https://www.youtube-nocookie.com/embed/o3dUpdKI5UU?playsinline=1");
 await moodle.evaluate(()=>document.querySelector("#mdl-refresh").click());await moodle.waitForFunction(()=>!document.querySelector("#mdl-refresh").disabled);
 assert.equal(await viewer.count(),1);
 assert.equal(moodleEmbeds.some(x=>x.host==="www.youtube.com"),false);
 const before=moodle.url();
 const fallbackRequest=moodle.waitForRequest(r=>r.url().startsWith("https://www.youtube.com/embed/o3dUpdKI5UU"));
 await viewer.getByRole("button",{name:"جرّب مشغّل يوتيوب العادي هنا",exact:true}).click();
 await fallbackRequest;
 assert.equal(await viewer.locator("iframe").count(),1);
 assert.equal(await viewer.locator("iframe").getAttribute("src"),"https://www.youtube.com/embed/o3dUpdKI5UU?playsinline=1");
 assert.equal(moodle.url(),before);
 assert.equal(await viewer.getByRole("link",{name:"فتح المصدر الأصلي ↗",exact:true}).getAttribute("href"),"https://www.youtube.com/watch?v=o3dUpdKI5UU");
 const reloadRequest=moodle.waitForRequest(r=>r.url().startsWith("https://www.youtube.com/embed/o3dUpdKI5UU"));
 await viewer.getByRole("button",{name:"إعادة تحميل الفيديو",exact:true}).click();
 await reloadRequest;
 await viewer.getByRole("button",{name:"المحاضرة التالية"}).click();
 assert.equal(await viewer.locator("iframe").getAttribute("src"),"https://www.youtube.com/embed/PJ8EKy0u_Vs?playsinline=1");
 await viewer.getByRole("button",{name:"العودة إلى مشغّل الخصوصية",exact:true}).click();
 assert.equal(await viewer.locator("iframe").getAttribute("src"),"https://www.youtube-nocookie.com/embed/PJ8EKy0u_Vs?playsinline=1");
 await moodle.evaluate(()=>document.querySelector("#mdl-sign-out").click());await viewer.waitFor({state:"detached"});
 assert.equal(await moodle.locator("#mdl-lecture-c1").count(),0);assert.deepEqual(moodleErrors,[]);await moodle.close();
 console.log("Moodle lecture integration: enrolled courses, ordered playback, refresh preservation and logout cleanup.");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
