const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const origin=process.env.NABD_TEST_ORIGIN||"http://127.0.0.1:8911/";
const slug={
 "medical-terminology":["المصطلحات الطبية","Medical terminology"],
 "general-anatomy":["التشريح العام","General anatomy"],
 physiology:["الفسلجة","Physiology"],pathology:["علم الأمراض","Pathology"]
};
const cases=[
 {width:320,major:"dentistry",year:1,allowed:["general-anatomy","medical-terminology"],enrolled:"general-anatomy",suggest:"medical-terminology",pick:"من سطح السن إلى اللب"},
 {width:390,major:"nursing",year:4,allowed:["medical-terminology","physiology","general-anatomy"],suggest:"physiology",pick:"موضوعات التمريض"},
 {width:1440,major:"psychology",year:3,allowed:[],pick:"موضوعات علم النفس والصحة النفسية"}
];
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"],headless:true});
 try{
  for(const v of cases){
   const ctx=await b.newContext({viewport:{width:v.width,height:850}});
   await ctx.addInitScript(({v,slug})=>{
    let signed=true;
    window.supabase={createClient:()=>({
     auth:{getUser:async()=>({data:{user:signed?{id:"student-test"}:null}}),signOut:async()=>{signed=false;return {};}},
     from(t){return {select(){return this;},eq(){return this;},order(){return this;},
      maybeSingle:async()=>({data:t==="profiles"?{role:"student",full_name:"طالب تجريبي"}:{major_code:v.major,academic_year:v.year}}),
      limit:async()=>({data:t==="courses"?v.allowed.map(s=>({id:s,slug:s,title_ar:slug[s][0],title_en:slug[s][1],hours:30})):
       t==="enrollments"&&v.enrolled?[{course_id:v.enrolled,status:"active"}]:[]})};},
     rpc:async()=>({data:[]})
    })};
   },{v,slug});
   await ctx.route("https://**",r=>r.abort());
   await ctx.route("**/assets/js/*.js*",r=>/nabd-moodle|config\.js|student-academic-path|supabase-client/.test(r.request().url())?r.continue():r.abort());
   const p=await ctx.newPage();
   const errors=[];p.on("pageerror",e=>errors.push(e.message));
   await p.goto(origin+"nabd-moodle.html");
   await p.locator("#mdl-recommendations h3").first().waitFor();
   await p.waitForFunction(n=>document.querySelector("#mdl-course-total").textContent.startsWith(String(n)),v.allowed.length);
   assert.equal(await p.locator("#mdl-recommendations h3").first().innerText(),v.pick);
   const cards=p.locator("#mdl-courses article");
   assert.equal(await cards.count(),v.allowed.length);
   assert.equal(await p.locator('#mdl-courses [data-course="pathology"]').count(),0);
   if(v.enrolled)assert.equal(await cards.first().getAttribute("data-course"),v.enrolled);
   if(v.suggest)assert.equal(await cards.locator(".mdl-study-tag").evaluate(n=>n.closest("article").dataset.course),v.suggest);
   else assert.match(await p.locator("#mdl-courses").innerText(),/لا توجد مساقات/);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await p.locator("#mdl-language").click();
   assert.equal(await p.locator("#mdl-courses-title").innerText(),"My specialty courses");
   assert.equal(await p.locator("#mdl-recommendations-title").innerText(),"Recommended for me");
   assert.match(await p.locator("#mdl-course-path").innerText(),new RegExp("Year "+v.year));
   assert.equal(await p.locator("html").getAttribute("dir"),"ltr");
   await p.locator("#mdl-sign-out").click();
   await p.locator("#mdl-login").waitFor();
   assert.equal(await p.locator("#mdl-recommendations-nav").isVisible(),false);
   assert.equal(await p.locator("#mdl-recommendations h3").count(),0);
   assert.deepEqual(errors,[]);
   await ctx.close();
   console.log(v.width+"px: "+v.major+" | scoped courses, priorities, recommended resources, language, sign-out");
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
