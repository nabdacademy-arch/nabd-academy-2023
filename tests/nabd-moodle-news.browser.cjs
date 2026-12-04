const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const origin=process.env.NABD_TEST_ORIGIN||"http://127.0.0.1:8911/";
const id="40000000-0000-0000-0000-000000000001",token="40000000-0000-0000-0000-000000000002";
const initial={id,token,title:"لقاء دولي",speaker:"المحاضر",schedule_note:"الثلاثاء · غزة",summary:"تعلّم بالمشاركة",revision:1,urgent:true,status:"open"};
const mock=`window.supabase={createClient:()=>{
 const signed=()=> !sessionStorage.getItem("fixtureSignedOut");
 return {
   auth:{getUser:async()=>({data:{user:signed()?{id:"student-1",email:"test@invalid"}:null}}),
    signOut:async()=>{sessionStorage.setItem("fixtureSignedOut","yes");return {error:null};}},
   from(t){return {select(){return this;},eq(){return this;},order(){return this;},
    limit:async()=>({data:[]}),maybeSingle:async()=>({data:t==="profiles"?{role:"student",full_name:"طالب تجريبي"}:{major_code:"medicine",academic_year:2}})};},
   rpc:async n=>n==="nabd_moodle_event_news"?{data:await window.newsFixture()}:{data:[]}
 }
}};`;
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"],headless:true});
try{
 for(const width of [320,390,1440]){
  const ctx=await b.newContext({viewport:{width,height:900},reducedMotion:width===320?"reduce":"no-preference"});
  await ctx.addInitScript({content:mock});
  await ctx.route("https://**",r=>r.abort());
  await ctx.route("**/assets/js/*.js*",r=>/nabd-moodle-news|nabd-moodle\.js|config\.js|student-academic-path|supabase-client/.test(r.request().url())?r.continue():r.abort());
  let feed=[initial], reads=0;
  await ctx.exposeFunction("newsFixture",()=>{reads++;return feed;});
  const p=await ctx.newPage();
  await p.clock.install();
  await p.goto(origin+"nabd-moodle.html");
  const news=p.locator("#mdl-event-news");
  await news.getByText("عاجل",{exact:true}).waitFor();
  assert((await p.locator("#mdl-news-nav-dot").isVisible()));
  assert(await news.getByRole("link",{name:"سجّل الآن"}).isVisible());
  assert.equal(await news.getByRole("link",{name:"سجّل الآن"}).getAttribute("href"),"event-registration.html?t="+token);
  assert.equal(await news.evaluate(n=>Boolean(n.compareDocumentPosition(document.querySelector("#mdl-courses-section")) & Node.DOCUMENT_POSITION_FOLLOWING)),true);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(width===320)assert.equal(await p.locator(".mnews-card .mnews-dot").evaluate(n=>getComputedStyle(n).animationName),"none");
  await news.getByRole("button",{name:"تمت القراءة"}).click();
  assert.equal(await p.locator("#mdl-news-nav-dot").isVisible(),false);
  await p.reload();
  await news.getByText("عاجل",{exact:true}).waitFor();
  assert.equal(await p.locator("#mdl-news-nav-dot").isVisible(),false);
  const before=reads;
  feed=[{...initial,revision:2,title:"تعديل موعد اللقاء",schedule_note:"الأربعاء · غزة"}];
  await p.clock.runFor(46000);
  await news.getByText("تعديل موعد اللقاء",{exact:true}).waitFor();
  assert(await news.getByText(/الأربعاء/).isVisible());
  assert(reads>before,"periodic refresh queried the feed");
  assert(await news.getByText("تحديث جديد",{exact:true}).isVisible());
  assert(await p.locator("#mdl-news-nav-dot").isVisible());
  await news.getByRole("button",{name:"تمييز الكل كمقروء"}).click();
  feed=[{...feed[0],status:"full",token:null,urgent:false}];
  await p.clock.runFor(46000);
  await news.getByText("اكتمل التسجيل",{exact:true}).waitFor();
  assert.equal(await news.getByRole("link",{name:"سجّل الآن"}).count(),0);
  assert(await p.locator("#mdl-news-nav-dot").isVisible());
  feed=[{...feed[0],status:"closed",revision:3}];
  await p.clock.runFor(46000);
  await news.getByText("أُغلق التسجيل",{exact:true}).waitFor();
  feed=[];
  await p.clock.runFor(46000);
  await news.getByText(/ما في إعلانات/).waitFor();
  await p.locator("#mdl-sign-out").click();
  assert.equal(await news.isVisible(),false);
  assert.equal(await p.locator("#mdl-news-nav").isVisible(),false);
  await ctx.close();
  console.log(width+"px: real Moodle, urgent halo/reduced motion, read state, periodic edits/full/close/archive, and sign-out");
 }
}finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});
