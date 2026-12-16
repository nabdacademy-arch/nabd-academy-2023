const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs"),http=require("node:http");const root=path.resolve(".");
const server=http.createServer((req,res)=>{const url=new URL(req.url,"http://localhost");const f=path.resolve(root,"."+url.pathname);if(url.pathname==="/fixture"){res.setHeader("Content-Type","text/html");res.end('<!doctype html><html lang="ar" dir="rtl"><meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="mdl-lecture-player"></div><div id="mdl-lecture-signature"></div><div id="cards"><article class="student-course-card"></article></div></body></html>');return;}if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return;}res.setHeader("Content-Type",({".webp":"image/webp",".svg":"image/svg+xml",".html":"text/html; charset=utf-8",".js":"application/javascript; charset=utf-8",".css":"text/css; charset=utf-8"})[path.extname(f)]||"text/plain");fs.createReadStream(f).pipe(res);});
server.listen(0,"127.0.0.1",async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});try{const page=await browser.newPage({viewport:{width:390,height:844}});const base="http://127.0.0.1:"+server.address().port;await page.route("https://**/*",r=>r.fulfill({body:"Mock media"}));await page.goto(base+"/fixture");for(const p of ["assets/css/student-classroom.css","assets/css/nabd-lecture-signature.css"])await page.addStyleTag({path:p});for(const p of ["assets/js/student-study-paths.js","assets/js/student-classroom.js","assets/js/nabd-lecture-signature.js"])await page.addScriptTag({path:p});await page.evaluate(()=>{window.valid=true;const courses=[{id:"c",slug:"medical-terminology",title_ar:"المصطلحات",title_en:"Terminology"}];const db={from(){return{select(){return this},eq(){return this},order(){return this},range(){return Promise.resolve({data:[]})}}}};const box=document.querySelector("#cards");NABDClassroom.mount(box,[{course_id:"c",status:"active"}],{id:"student"},()=>window.valid,db,courses,value=>value,document.querySelector("#mdl-lecture-player"));NABDLectureSignature.mount(document.querySelector("#mdl-lecture-signature"),box,courses,()=>window.valid,"ar");});
assert.ok(await page.locator(".nls-card").count()>0);assert.equal(await page.locator(".nls-card").count(),6);assert.equal(await page.locator(".nls-feature").count(),0);assert.equal(await page.locator(".nls-extra").evaluate(el=>el.open),false);assert.equal(await page.locator(".nls-materials").evaluate(el=>el.open),false);assert.equal(await page.locator(".nsc-external-paths").first().isVisible(),false);await page.locator(".nls-pagination button").last().click();assert.ok(await page.locator(".nls-card").count()<=6);await page.locator(".nls-pagination button").first().click();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await page.locator(".nls-card .nls-primary").first().click();await page.locator("#mdl-lecture-player .nsc-study-viewer").waitFor();assert.equal(await page.locator("dialog[open]").count(),0);await page.getByRole("button",{name:"تكبير داخل الصفحة"}).click();assert.equal(await page.locator(".nsc-study-expanded").count(),1);await page.locator(".nsc-study-nav button").last().click();await page.locator("#mdl-lecture-player .nsc-study-viewer").waitFor();assert.equal(await page.locator(".nsc-study-viewer .nsc-study-title").textContent(),"مقدمة وبنية المصطلحات · 1/2");await page.getByRole("button",{name:"الرجوع للقائمة"}).click();assert.equal(await page.locator(".nsc-study-viewer").count(),0);assert.match(await page.locator(".nls-side progress").getAttribute("max"),/\d+/);assert.equal(await page.locator(".nls-side progress").evaluate(x=>x.value),1);await page.locator(".nls-card .nls-actions button").nth(1).click();assert.equal(await page.locator(".nls-mini-button").count(),2);await page.locator(".nls-filters input").fill("no-match-999");assert.equal(await page.locator(".nls-card").count(),0);await page.locator(".nls-filters input").fill("مصطلحات القلب");await page.locator(".nls-card img").first().evaluate(img=>img.decode());await page.locator(".nls-filters input").fill("");assert.equal(await page.locator(".nls-card").count(),6);await page.setViewportSize({width:1440,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await page.evaluate(()=>{window.valid=false;NABDLectureSignature.clear();NABDClassroom.clear()});assert.equal(await page.locator(".nls-shell").count(),0);console.log("PASS: enrolled catalogue, actual player, local image, filters, session-only activity, responsive layout and cleanup");await testMoodleLayout(browser,base);await testPlayback(browser,base);}catch(e){console.error(e);process.exitCode=1;}finally{await browser.close();server.close();}});

async function testMoodleLayout(browser,base){
 const demo=`(()=>{
  let signed=true;const user={id:"fixture-student",email:"fixture@example.invalid"};
  const tables={courses:[{id:"anatomy",slug:"general-anatomy",code:"MED-ANA",title_ar:"التشريح العام",title_en:"General Anatomy",status:"active"}],enrollments:[{course_id:"anatomy",status:"active"}]};
  const ok=data=>({data,error:null});
  window.nabdSupabase={auth:{getUser:async()=>ok({user:signed?user:null}),signOut:async()=>{signed=false;return ok(null);},onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
   from(name){return{select(){return this},eq(){return this},order(){return this},range:async()=>ok([]),limit:async()=>ok(tables[name]||[]),maybeSingle:async()=>ok(name==="profiles"?{id:user.id,full_name:"طالب تجريبي",role:"student"}:{major_code:"medicine",academic_year:2})}},rpc:async()=>ok([])};
 })();`;
 for(const width of [320,390,720,1440]){
  const page=await browser.newPage({viewport:{width,height:920},reducedMotion:"reduce"});
  await page.route(/^https:/,route=>route.abort());
  await page.route("**/assets/js/supabase-client.js?*",route=>route.fulfill({body:demo,contentType:"application/javascript"}));
  await page.goto(base+"/nabd-moodle.html#mdl-lectures-section");
  const index=page.locator("#mdl-lecture-signature");
  await index.locator(".nls-card").first().waitFor();
  const cards=index.locator(".nls-card");
  assert.equal(await cards.count(),6);
  assert.equal(await cards.first().locator("h3").innerText(),"مقدمة التشريح: الوضع التشريحي والمستويات");
  assert.equal(await cards.first().locator("img").count(),0,"An unillustrated topic does not occupy a fake poster");
  const layout=await cards.evaluateAll(elements=>elements.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,h:r.height}}));
  assert.ok(layout.slice(1).every((r,i)=>r.x===layout[0].x&&r.y>=layout[i].y+layout[i].h-2),"One compact list column");
  assert.ok(layout[0].h<180,"First row should not become a poster card: "+layout[0].h);
  assert.equal(await page.locator(".mdl-review-drawer").evaluate(el=>el.open),false);
  assert.equal(await page.locator(".mdl-review-drawer .nstudy").isVisible(),false);
  assert.equal(await page.locator(".nls-materials").evaluate(el=>el.open),false);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"Moodle with lectures has no horizontal overflow");
  if(process.env.NABD_LECTURE_SCREEN&&width===390){
   await index.scrollIntoViewIfNeeded();await page.evaluate(()=>document.querySelector("#mdl-lectures-section").scrollIntoView({block:"start"}));
   await page.screenshot({path:process.env.NABD_LECTURE_SCREEN});
  }
  await index.locator(".nls-filters input").fill("الطَّرَف السفلي");
  assert.ok((await cards.count())>=1);
  await index.locator(".nls-filters input").fill("");
  await index.getByRole("combobox",{name:"محور التشريح"}).selectOption("Pelvis");
  assert.equal(await cards.first().locator("h3").innerText(),"الحوض");
  await index.getByRole("button",{name:"سجل التشريح السابق"}).click();
  assert.equal(await cards.count(),3);
  await index.getByRole("button",{name:"الكل",exact:true}).click();
  await page.locator(".mdl-review-drawer > summary").click();
  await page.locator(".mdl-review-drawer .nstudy").waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  await page.locator("#mdl-language").click();
  assert.equal(await index.locator("h2").innerText(),"Lecture index");
  await page.locator("#mdl-sign-out").click();
  await page.locator("#mdl-login").waitFor();
  assert.equal(await index.locator(".nls-card").count(),0);
  await page.close();
  console.log("PASS Moodle anatomy lecture index and separate review at "+width+"px");
 }
}

async function testPlayback(browser,base){
 const page=await browser.newPage({viewport:{width:390,height:850}});
 page.setDefaultTimeout(12000);
 const slugs=["general-anatomy","medical-terminology","physiology","biochemistry","pathology","med-cell-tissue-foundations","course-without-catalog"];
 const demo=`(()=>{
  let signed=true;const user={id:"fixture-student"};const slugs=${JSON.stringify(slugs)};
  const ok=data=>({data,error:null});const courses=slugs.map(slug=>({id:slug,slug,code:slug,title_ar:slug,title_en:slug,status:"active"}));
  const tables={courses,enrollments:slugs.map(slug=>({course_id:slug,status:"active"}))};
  window.players=[];window.watchStarts=[];
  window.YT={Player:class{constructor(frame,{events}){window.players.push({frame,events});this.getPlayerState=()=>2;this.getCurrentTime=()=>0;this.getPlaybackRate=()=>1;}destroy(){}}};
  window.nabdSupabase={auth:{getUser:async()=>ok({user:signed?user:null}),signOut:async()=>{signed=false;return ok(null)},onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
   from(name){let course;return{select(){return this},eq(key,id){if(key==="course_id")course=id;return this},order(){return this},range:async()=>ok(name==="nabd_teaching_records"?[{id:"lesson-"+course,course_id:course,status:"published",kind:"session",title:"Faculty video",resource_url:"https://www.youtube-nocookie.com/embed/o3dUpdKI5UU"}]:[]),limit:async()=>ok(tables[name]||[]),maybeSingle:async()=>ok(name==="profiles"?{id:user.id,full_name:"Fixture",role:"student"}:{major_code:"medicine",academic_year:2})}},
   rpc:async(name,args)=>{if(name==="nabd_watch_start"){window.watchStarts.push(args);return ok({nonce:"fixture"})}if(name==="nabd_watch_status")return ok({available:true,watched_ms:0,duration_ms:1000});return ok([])}};
 })();`;
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 const embeds=[];await page.route(/^https:/,route=>{
  const request=route.request(),url=new URL(request.url());if(!url.pathname.startsWith("/embed/"))return route.abort();
  embeds.push({url,referer:request.headers().referer});
  return route.fulfill({body:`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>Test player</title>
   <body style="margin:0;height:100vh;background:radial-gradient(ellipse at 32% 65%,#204857,#0a1828 75%);color:#f5f0dc;display:grid;place-items:center;font:16px system-ui;text-align:center">
    <div><small style="color:#e4c389">NABD · نموذج عرض</small><h1 style="font-size:clamp(18px,6vw,46px);margin:10px">مقدمة في التشريح</h1>
     <button style="border:1px solid #e6cd9a;border-radius:50%;width:42px;height:42px;background:#fae1a5;color:#142630;cursor:pointer" aria-label="Play" onclick="this.textContent='Ⅱ'">▶</button>
    </div></body></html>`,contentType:"text/html"});
 });
 await page.route("**/assets/js/supabase-client.js?*",route=>route.fulfill({body:demo,contentType:"application/javascript"}));
 await page.goto(base+"/nabd-moodle.html");
 const host=page.locator("#mdl-lecture-player"),index=page.locator("#mdl-lecture-signature");
 const frame=host.locator("iframe");await index.locator(".nls-card").first().waitFor();
 assert.equal(embeds.length,0,"No provider embeds before user action");
 // A stale filter must not hide the next course's lectures.
 await index.locator("input").fill("stale unmatched query");
 for(const slug of slugs.slice(0,5)){
  console.log("Testing catalogue playback:",slug);
  await page.locator(`[data-course="${slug}"]`).getByRole("link",{name:"افتح محاضرات المساق"}).click();
  const buttons=index.locator(".nls-card .nls-primary").filter({hasText:"مشاهدة"});
  await buttons.first().click();await frame.waitFor();assert.equal(await frame.count(),1);
  const url=new URL(await frame.getAttribute("src"));assert.ok(url.pathname.startsWith("/embed/"));
  assert.equal(url.searchParams.get("origin"),new URL(base).origin);
  if(slug===slugs[0]){
   assert.equal(url.pathname,"/embed/kkHbPwCnC4o");
   assert.equal(await host.getByText("أ.د. يوسف حسين",{exact:true}).count(),1);
   assert.equal(await host.getByRole("button",{name:"ابدأ احتساب المشاهدة"}).count(),0);
   for(const width of [320,390,1440]){
    await page.setViewportSize({width,height:850});
    const stage=host.locator(".mdl-cinema");
    assert.equal(await stage.count(),1);
    assert.match(await stage.evaluate(el=>getComputedStyle(el).backgroundImage),/nabd-lecture-cinema.svg/);
    const box=await frame.boundingBox();
    assert.ok(box.width>240,"Screen remains readable at "+width+"px: "+box.width);
    assert.ok(Math.abs(box.width/box.height-16/9)<0.03,"Screen preserves video ratio");
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
    if(width===390&&process.env.NABD_CINEMA_SCREEN){
     await frame.contentFrame().getByRole("button",{name:"Play"}).waitFor();
     await host.locator(".nsc-study-viewer").screenshot({path:process.env.NABD_CINEMA_SCREEN});
    }
   }
   await page.setViewportSize({width:390,height:850});
   const mode=host.getByRole("button",{name:"قاعة السينما"});
   const initialFrame=await frame.elementHandle();
   await mode.click();assert.equal(await mode.getAttribute("aria-pressed"),"false");
   assert.equal(await host.locator(".mdl-cinema-simple").count(),1);
   await frame.contentFrame().getByRole("button",{name:"Play"}).click();
   assert.equal(await frame.contentFrame().getByRole("button",{name:"Play"}).innerText(),"Ⅱ");
   await mode.click();assert.equal(await mode.getAttribute("aria-pressed"),"true");
   assert.equal(await initialFrame.evaluate(el=>el.isConnected),true,"Switching view does not reload the player");
   assert.equal(await frame.contentFrame().getByRole("button",{name:"Play"}).innerText(),"Ⅱ");
  }
  await host.getByRole("button",{name:"الرجوع للقائمة"}).click();assert.equal(await frame.count(),0);
  if(slug===slugs[0]){
   await index.getByRole("combobox",{name:"محور التشريح"}).selectOption("Pelvis");
   await buttons.first().click();await frame.waitFor();
   assert.equal(new URL(await frame.getAttribute("src")).searchParams.get("list"),"PL5BJr27LLk2mADSfbjzzvFJUM6R0cn-Ua");
   await host.getByRole("button",{name:/الحوض: /}).first().click();
   assert.equal(new URL(await frame.getAttribute("src")).pathname,"/embed/ghxEf9vGGok");
   await host.getByRole("button",{name:"الرجوع للقائمة"}).click();
  }
 }
 for(const slug of slugs.slice(5)){
  console.log("Testing faculty playback:",slug);
  await page.locator(`[data-course="${slug}"]`).getByRole("link",{name:"افتح محاضرات المساق"}).click();
  const card=page.locator("#mdl-lecture-"+slug);
  await card.getByRole("button",{name:"معاينة",exact:true}).click();await frame.waitFor();assert.equal(await frame.count(),1);
  assert.equal(await host.locator("h3").innerText(),"Faculty video");
  assert.equal(await host.getByRole("link",{name:"فتح المصدر الأصلي ↗"}).count(),1);
  await page.evaluate(()=>window.players.at(-1).events.onError({data:153}));
  assert.match(await host.getByRole("status").filter({hasText:"Chrome"}).innerText(),/Chrome/);
  const standard=new URL(await frame.getAttribute("src")).hostname==="www.youtube.com";
  const expected=standard?"www.youtube-nocookie.com":"www.youtube.com";
  await Promise.all([page.waitForRequest(r=>r.url().startsWith("https://"+expected+"/embed/")),
   host.getByRole("button",{name:standard?"العودة إلى مشغّل الخصوصية":"جرّب مشغّل يوتيوب العادي هنا"}).click()]);
  assert.equal(new URL(await frame.getAttribute("src")).hostname,expected);
  await page.evaluate(()=>window.players.at(-1).events.onReady({}));
  assert.equal(await host.getByRole("status").filter({hasText:"Chrome"}).count(),0);
  await host.getByRole("button",{name:"الرجوع للقائمة"}).click();
 }
 // Tracked playback still requires the explicit opt-in and uses one player.
 await page.locator('[data-course="medical-terminology"]').getByRole("link",{name:"افتح محاضرات المساق"}).click();
 await index.locator(".nls-card .nls-primary").first().click();
 assert.deepEqual(await page.evaluate(()=>window.watchStarts),[]);
 await host.getByRole("button",{name:"ابدأ احتساب المشاهدة"}).click();
 await page.evaluate(()=>window.players.at(-1).events.onReady({}));
 await page.waitForFunction(()=>window.watchStarts.length===1,null,{timeout:4000});
 assert.equal(await frame.count(),1);
 assert.equal(await frame.getAttribute("referrerpolicy"),"strict-origin-when-cross-origin");
 assert.ok(embeds.length>=9);
 await host.getByRole("button",{name:"الرجوع للقائمة"}).click();
 await page.evaluate(()=>{
  const app=document.querySelector("#mdl-courses-section");
  const box=document.createElement("div");box.id="fixture-arabic-series";app.append(box);
  const course={id:"fixture-dental",slug:"dental-anatomy-morphology"};
  NABDArabicSeries.mount(box,{course,enrollment:{course_id:course.id,status:"active"},lang:"ar",
    isCurrent:()=>true,player:document.querySelector("#mdl-ar-player")});
 });
 await page.locator("#fixture-arabic-series summary").click();
 await page.locator("#fixture-arabic-series").getByRole("button",{name:"شاهد قائمة المحاضرات هنا"}).first().click();
 const series=page.locator("#mdl-ar-player");
 assert.equal(await series.locator(".mdl-cinema iframe").count(),1);
 await series.getByRole("button",{name:"قاعة السينما"}).click();
 assert.equal(await series.locator(".mdl-cinema-simple iframe").count(),1);
 await series.getByRole("button",{name:"أغلق المشغّل"}).click();
 assert.equal(await series.locator("iframe").count(),0);
 await page.locator("#mdl-sign-out").click();await page.locator("#mdl-login").waitFor();assert.equal(await frame.count(),0);
 assert.deepEqual(errors,[]);
 await page.close();console.log("PASS inline videos across five study routes, two faculty-only pathways, provider errors, tracking opt-in and sign-out");
}
