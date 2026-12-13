const {chromium}=require("playwright");
const assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"],headless:true});
 try{
 for(const width of [320,1280]){
  const ctx=await browser.newContext({viewport:{width,height:900}});
  await ctx.addInitScript(()=>{
   let signed=true,joined=false;
   window.confirm=()=>false;window.enrollmentCalls=0;
   const mk=(slug,title,code)=>({id:slug,slug,major:"dentistry",code,title_ar:title,title_en:title,hours:30});
   const a=mk("dental-anatomy-morphology","تشريح الأسنان","DEN-D01"),b=mk("general-anatomy","التشريح العام","MED-A01");
   const oral=mk("dental-oral-tissues-development","أنسجة الفم وتطوّر السن","DEN-D02");
   window.supabase={createClient:()=>({
    auth:{getUser:async()=>({data:{user:signed?{id:"student-test"}:null}}),signOut:async()=>{signed=false;return {}}},
    from(tab){return {select(){return this},eq(){return this},order(){return this},limit:async()=>({data:tab==="courses"?[a,b,oral]:tab==="enrollments"?[...(joined?[{course_id:a.id,status:"active"}]:[]),{course_id:b.id,status:"active"},{course_id:oral.id,status:"active"}]:[]}),
     maybeSingle:async()=>({data:tab==="profiles"?{role:"student"}:tab==="courses"?null:{major_code:"dentistry",academic_year:1}})}},
    rpc:async(n,args)=>{if(n==="nabd_moodle_self_enroll"&&args.p_course_id===a.id){if(++window.enrollmentCalls===1)return {error:{message:"COURSE_NOT_OPEN"}};joined=true;return {data:[{course_id:a.id}]}}return {data:[]}}
   })};
  });
  await ctx.route("https://**",r=>r.abort());
  await ctx.route("**/assets/js/*.js*",r=>/nabd-moodle|nabd-arabic-series|nabd-youtube-player|student-classroom|nabd-short-courses|config\.js|student-academic-path|supabase-client/.test(r.request().url())?r.continue():r.abort());
  const page=await ctx.newPage();
  const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
  await page.goto((process.env.NABD_TEST_ORIGIN||"http://127.0.0.1:8911/")+"nabd-moodle.html");
  const course=page.locator('[data-course="dental-anatomy-morphology"]');
  await course.waitFor();
  assert.equal(await course.locator(".mdl-ar-series").count(),0);
  const oral=page.locator('[data-course="dental-oral-tissues-development"] .mdl-ar-series');
  await oral.locator("summary").click();
  assert.equal(await oral.locator("ol .mdl-ar-play").count(),16);
  assert.equal(await oral.locator(".mdl-ar-source-link").count(),2);
  await oral.locator("ol .mdl-ar-play").last().click();
  assert.match(await page.locator("#mdl-ar-player iframe").getAttribute("src"),/QhaSgqkpvEA/);
  await page.locator("#mdl-ar-player").getByRole("button",{name:"أغلق المشغّل"}).click();
  const enroll=course.getByRole("button",{name:"التسجيل في الدورة",exact:true});
  const confirm=course.getByRole("button",{name:"تأكيد التسجيل",exact:true});
  await enroll.click();await confirm.waitFor();
  assert.equal(await page.evaluate(()=>window.enrollmentCalls),0);
  await course.getByRole("button",{name:"إلغاء",exact:true}).click();
  assert.equal(await confirm.isVisible(),false);
  assert.equal(await enroll.evaluate(b=>b===document.activeElement),true);
  await enroll.click();await confirm.click();
  assert.match(await course.locator(".mdl-enroll-status").innerText(),/غير متاح للتسجيل/);
  assert.equal(await confirm.isEnabled(),true);
  await confirm.click();
  await course.getByText("مسجّل بالدورة",{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>window.enrollmentCalls),2);
  assert.equal(await course.getByRole("link",{name:"افتح محاضرات المساق"}).count(),1);
  const details=course.locator(".mdl-ar-series");
  await details.locator("summary").click();
  assert.equal(await page.locator("#mdl-ar-player iframe").count(),0);
  await details.locator("ol .mdl-ar-play").first().click();
  const player=page.locator("#mdl-ar-player");
  assert.match(await player.locator("iframe").getAttribute("src"),/^https:\/\/www\.youtube-nocookie\.com\/embed\/PSLPGPhqQqw\?playsinline=1/);
  assert.equal(await player.locator("a").getAttribute("href"),"https://www.youtube.com/watch?v=PSLPGPhqQqw");
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await player.getByRole("button",{name:"أغلق المشغّل"}).click();
  assert.equal(await player.locator("iframe").count(),0);
  await page.locator("#mdl-language").click();
  await course.getByText("Arabic lectures",{exact:true}).click();
  await details.locator("ol .mdl-ar-play").nth(1).click();
  assert.equal(await player.locator("iframe").count(),1);
  await page.locator("#mdl-sign-out").click();
  assert.equal(await details.count(),0);
  assert.equal(await player.locator("iframe").count(),0);
  await page.evaluate(()=>{
   const host=document.createElement("div"),region=document.createElement("div");
   host.id="lifespan-fixture";region.id="lifespan-player";document.body.append(host,region);
   window.NABDArabicSeries.mount(host,{course:{id:"test",slug:"psych-lifespan-development"},enrollment:{course_id:"test",status:"active"},lang:"ar",isCurrent:()=>true,player:region});
  });
  const life=page.locator("#lifespan-fixture");
  await life.locator("summary").click();
  assert.equal(await life.locator("ol > li").count(),23);
  assert.equal(await page.locator("#lifespan-player iframe").count(),0);
  await page.evaluate(()=>{
   window.NABDWatchEvidence={playerApi:async()=>({Player:class {
    constructor(frame,{events}){window.playbackFixture=events;}
    destroy(){}
   }})};
  });
  await life.locator("ol > li").last().locator("button").click();
  const lifePlayer=page.locator("#lifespan-player");
  const frame=lifePlayer.locator("iframe");
  const media=new URL(await frame.getAttribute("src"));
  assert.equal(media.pathname,"/embed/Nk25gtZOuH8");
  assert.equal(media.searchParams.get("enablejsapi"),"1");
  assert.equal(media.searchParams.get("origin"),new URL(page.url()).origin);
  assert.equal(await frame.getAttribute("referrerpolicy"),"strict-origin-when-cross-origin");
  assert.equal(await frame.evaluate(f=>f.getBoundingClientRect().height>=200&&f.getBoundingClientRect().width>=200),true);
  await page.evaluate(()=>window.playbackFixture.onError({data:150}));
  assert.match(await lifePlayer.getByRole("status").innerText(),/ناشر الفيديو لا يسمح/);
  assert.equal(await lifePlayer.locator("a").getAttribute("href"),"https://www.youtube.com/watch?v=Nk25gtZOuH8");
  await life.locator("ol > li").nth(1).locator("button").click();
  await page.evaluate(()=>window.playbackFixture.onError({data:153}));
  assert.match(await lifePlayer.getByRole("status").innerText(),/Chrome/);
  await lifePlayer.getByRole("button",{name:"جرّب مشغّل يوتيوب الآخر هنا"}).click();
  assert.equal(new URL(await frame.getAttribute("src")).hostname,"www.youtube.com");
  await lifePlayer.getByRole("button",{name:"أعد تحميل الفيديو"}).click();
  await page.evaluate(()=>window.playbackFixture.onReady({}));
  await lifePlayer.getByRole("button",{name:"أغلق المشغّل"}).click();
  assert.equal(await lifePlayer.locator("iframe").count(),0);
  for(const [slug,count,first] of [
   ["biostatistics-data-analysis",10,"UGDBiPPiQPo"],
   ["science-general-chemistry",12,"ZEuHxehYi7w"],
   ["psych-learning-memory",16,"K5488G5p14Q"],
   ["med-cell-tissue-foundations",16,"6f2xCso-1lg"],
   ["psych-research-foundations",15,"qRqSEP9Uuzk"],
   ["dental-material-properties",9,"KE3sUMHrtKY"]
  ]){
   await page.evaluate(id=>{
    const host=document.createElement("div"), target=document.createElement("div");
    host.id="pathway-"+id;target.id="media-"+id;document.body.append(host,target);
    window.NABDArabicSeries.mount(host,{course:{id,slug:id},enrollment:{course_id:id,status:"active"},lang:"ar",isCurrent:()=>true,player:target});
   },slug);
   const deck=page.locator("#pathway-"+slug),target=page.locator("#media-"+slug);
   await deck.locator("summary").click();
   assert.equal(await deck.locator("li button").count(),count);
   assert.equal(await target.locator("iframe").count(),0);
   await deck.locator("li button").first().click();
   assert.equal(new URL(await target.locator("iframe").getAttribute("src")).pathname,"/embed/"+first);
   assert.equal(await target.locator("a").getAttribute("href"),"https://www.youtube.com/watch?v="+first);
   await target.getByRole("button",{name:"أغلق المشغّل"}).click();
   assert.equal(await target.locator("iframe").count(),0);
  }
  assert.deepEqual(errors,[]);
  await ctx.close();
  console.log(width+": enrollment gate, legacy exclusion, inline player, original link, locale and sign-out verified");
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
