"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
const base=process.env.NABD_TEST_URL||"http://127.0.0.1:8123/";
const url=new URL("council-ai-pilot.html",base).href;
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
 try{
  for(const width of [390,1440]){
   const page=await browser.newPage({viewport:{width,height:900},serviceWorkers:"block"});page.setDefaultTimeout(10000);
   await page.route("**/*",route=>route.request().url().startsWith(base)?route.continue():route.abort());
   await page.addInitScript(()=>{
    window.__calls=[];window.__allowed=true;window.__engine="policy_only";
    window.supabase={createClient:()=>({
     auth:{getUser:async()=>({data:{user:{id:"fixture-admin-uid"}},error:null}),onAuthStateChange:cb=>{window.__auth=cb;return {data:{subscription:{unsubscribe(){}}}}}},
     rpc:async name=>{window.__calls.push({name});return {data:{authorized:window.__allowed},error:null}},
     functions:{invoke:async(name,{body})=>{window.__calls.push({name,body});return {data:{ok:true,engine:window.__engine,answer:"توصية اصطناعية",steps:["افحص المدخل"],dispatch_requested:false,executed_external_action:false},error:null}}}
    })};
   });
   await page.goto(url);await page.locator("#pilot-workspace").waitFor();
   const act=action=>page.locator('[data-pilot-action="'+action+'"]').click();
   const owner=async label=>page.locator("#pilot-owner").filter({hasText:label}).waitFor();
   await owner("الأكاديمي");await act("outage");await act("advance");await owner("البحث العلمي");
   await page.locator("#pilot-audit").filter({hasText:"عبر البديل"}).waitFor();
   await act("outage");assert.equal(await page.locator('[data-pilot-action="advance"]').count(),0);
   await page.reload();await owner("البحث العلمي");await page.locator("#pilot-message").filter({hasText:"لا يوجد بديل"}).waitFor();
   await act("restore");await act("advance");await owner("الأكاديمي");
   await page.locator("#pilot-message").filter({hasText:"الدليل ناقص"}).waitFor();
   await act("attach");await act("advance");
   await owner("البحث العلمي");
   assert.equal((await page.evaluate(()=>window.__calls.filter(x=>x.body))).length,0,"no automatic model call");
   await page.locator("#pilot-advisor").click();
   await page.locator("#pilot-advice").filter({hasText:"بقواعده فقط"}).waitFor();
   await page.evaluate(()=>window.__engine="llm_assisted");
   await page.locator("#pilot-advisor").click();
   await page.locator("#pilot-advice").filter({hasText:"توصية نموذجية غير معتمدة"}).waitFor();
   await owner("البحث العلمي");
   const calls=await page.evaluate(()=>window.__calls.filter(x=>x.body));
   assert.equal(calls.length,2);
   for(const c of calls){assert.equal(c.name,"nabd-cortex");assert.equal(c.body.dispatch,false);assert.match(c.body.task,/تمرين اصطناعي/);}
   await act("advance");await owner("الجودة");await act("advance");await owner("التحول الرقمي");
   await act("advance");await owner("المسؤول البشري");assert.equal(await page.locator('[data-pilot-action="advance"]').count(),0);
   await act("human");await page.locator("#pilot-message").filter({hasText:"لم تُنشر"}).waitFor();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
   await page.evaluate(()=>{window.__allowed=false;window.__auth("SIGNED_OUT",null)});
   await page.locator("#pilot-gate").waitFor();
   assert.equal(await page.locator("#pilot-workspace").isVisible(),false);
   assert.equal(await page.evaluate(()=>sessionStorage.getItem("nabd-council-relay-sim-v1")),null);
   await page.evaluate(()=>window.__auth("SIGNED_IN",{user:{id:"fixture-denied"}}));
   await page.locator("#gate-status").filter({hasText:"متاح فقط"}).waitFor();
   assert.equal(await page.locator("#pilot-workspace").isVisible(),false);
   await page.close();
   console.log("PASS relay, return and recovery, authorization and advisory isolation at "+width+"px");
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
