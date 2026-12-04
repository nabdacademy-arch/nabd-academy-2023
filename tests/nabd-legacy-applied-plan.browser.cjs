const fs=require("node:fs");
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const origin=process.env.NABD_TEST_ORIGIN||"http://127.0.0.1:8911/";
const specs=[["anatomy","general-anatomy",10,1099],["terminology","medical-terminology",9,13140],["pathology","pathology",8,23662]];
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"],headless:true});
 try{
 for(const [[key,slug,count,total],i] of specs.map((x,i)=>[x,i]))for(const [enrolled,seconds] of [[true,total],[true,0],[false,total]]){
  const width=[320,390,1440][i];
  const modules=JSON.parse(fs.readFileSync(require.resolve("../supabase/migrations/2026120421431"+i+"_"+key+"_applied_plan.sql"),"utf8").split("$units$")[1]);
  const ctx=await b.newContext({viewport:{width,height:850}});
  await ctx.addInitScript(({enrolled,modules,seconds,key,slug})=>{
   window.fixtureRequests=0;let signedIn=true;
   const course={id:"phys",slug,title_ar:"علم وظائف الأعضاء",title_en:"Physiology",code:"PHYS",hours:30};
   window.supabase={createClient:()=>({
    auth:{getUser:async()=>({data:{user:signedIn?{id:"student-fixture"}:null}}),signOut:async()=>{signedIn=false;return {};}},
    from(table){return {select(){return this;},eq(){return this;},order(){return this;},
      limit:async()=>({data:table==="courses"?[course]:table==="enrollments"&&enrolled?[{course_id:course.id,status:"active"}]:[]}),
      maybeSingle:async()=>({data:table==="profiles"?{role:"student"}:{major_code:"nursing",academic_year:1}})};},
    rpc:async(name,args)=>{
     if(name==="nabd_moodle_"+key+"_study_plan"&&args.p_course===course.id){window.fixtureRequests++;return {data:{modules,required_video_seconds:seconds}};}
     return {data:[]};
    }
   })};
  },{enrolled,modules,seconds,key,slug});
  await ctx.route("https://**",r=>r.abort());
  await ctx.route("**/assets/js/*.js*",r=>/nabd-moodle|nabd-short-courses|config\.js|student-academic-path|supabase-client/.test(r.request().url())?r.continue():r.abort());
  const p=await ctx.newPage();const errors=[];p.on("pageerror",e=>errors.push(e.message));
  await p.goto(origin+"nabd-moodle.html");
  const card=p.locator('#mdl-courses [data-course="'+slug+'"]');
  await card.waitFor();
  assert.match(await card.locator(".mdl-course-info").innerText(),/قيد التدقيق/);
  assert.equal(await p.evaluate(()=>fixtureRequests),0);
  if(enrolled){
   assert.ok(await card.getByRole("link",{name:"افتح مساحة التعلم"}).isVisible());
   const box=card.locator(".mdl-short-lessons");
   await box.locator(":scope > summary").click();
   await box.locator(":scope > ol > li").first().waitFor();
   assert.equal(await box.locator(":scope > ol > li").count(),count);
   assert.match(await box.locator('[role="status"]').innerText(),/ليست اختبارًا/);
   assert.equal(await p.evaluate(()=>fixtureRequests),1);
   assert.match(await card.locator(".mdl-course-info").innerText(),seconds+count*10800>=108000?/تبلغ ٣٠ ساعة/:/قيد التدقيق/);
   await p.locator("#mdl-sign-out").click();assert.equal(await box.count(),0);
  }else{assert.equal(await card.locator(".mdl-short-lessons").count(),0);}
  assert.deepEqual(errors,[]);await ctx.close();
  console.log(key+" "+width+"px | on-demand companion, threshold-aware label, no unauthorized fetch");
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});
