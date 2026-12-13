"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
const base=process.env.NABD_COUNCIL_TEST_URL||"http://127.0.0.1:8165/";
const PAGE=name=>new URL(name,base).href;
const fixture=()=>{
 const me={id:"council-fixture",email:"fixture@example.invalid"};
 const params=new URLSearchParams(location.search), fixture=params.get("fixture");
 const ok=data=>({data,error:null});
 const memberships=["academic","research"].map(council_code=>({user_id:me.id,council_code,position:"member",active:true}));
 const records=[
  {id:"am",council_code:"academic",kind:"meeting",title:"Academic minute",body:"Meeting fixture",status:"open",created_at:"2026-01-01"},
  {id:"rm",council_code:"research",kind:"meeting",title:"Research minute",body:"Meeting fixture",status:"open",created_at:"2026-01-01"},
  {id:"ad",council_code:"academic",kind:"decision",title:"Academic decision",body:"Decision fixture",status:"approved",created_at:"2026-01-01"}
 ];
 const tasks=[
  {id:"a",assigned_role:"secretary",title:"Later review",status:"todo",due_date:"2026-12-29"},
  {id:"b",assigned_role:"secretary",title:"First review",status:"in_progress",due_date:"2026-12-20"},
  {id:"c",assigned_role:"secretary",title:"Already done",status:"done",due_date:"2026-12-18"},
  {id:"d",assigned_role:"founder",title:"Different role task",status:"todo",due_date:"2026-12-22"},
  {id:"e",assigned_role:"secretary",title:"Undated review",status:"todo"}
 ];
 const client={
  auth:{getUser:async()=>ok({user:fixture?me:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
  rpc:async()=>ok(false),
  from(table){
   const data=({profiles:{full_name:"Council fixture",role:"student"},nabd_council_memberships:fixture==="allowed"?memberships:[],
    nabd_council_records:records,portal_profiles:{user_id:me.id,full_name:"Executive fixture",role:"secretary",is_active:true},portal_tasks:tasks})[table]||[];
   const q={select:()=>q,eq:()=>q,order:()=>q,limit:()=>q,maybeSingle:async()=>ok(data),then:resolve=>Promise.resolve(ok(data)).then(resolve),
    insert:()=>{throw Error("Unexpected write");},update:()=>{throw Error("Unexpected write");}};
   return q;
  }
 };
 window.supabase={createClient:()=>client};
};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900},serviceWorkers:"block"});
   page.setDefaultTimeout(8000);
   await page.route("**/*",r=>r.request().url().startsWith(base)?r.continue():r.abort());
   await page.addInitScript(fixture);
   const fits=label=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2).then(ok=>assert.ok(ok,label+" must fit at "+width));
   await page.goto(PAGE("councils.html?fixture=denied"));
   await page.locator("#gate-message").getByText(/ليس لديه تكليف فعّال|no active NABD/).waitFor();
   assert.equal(await page.locator("#ncw-heading").isVisible(),false);
   await page.goto(PAGE("councils.html?fixture=allowed&council=academic"));
   await page.locator("#records-list .record-card").first().waitFor();
   assert.equal(await page.locator("#membership-tab-button").isVisible(),false);
   await page.locator(".side-nav [data-tab=overview]").click();
   await page.locator("[data-council-record-kind=meeting]").click();
   assert.equal(await page.locator("#filter-council").inputValue(),"academic");
   assert.equal(await page.locator("#filter-kind").inputValue(),"meeting");
   assert.deepEqual(await page.locator("#records-list h3").allTextContents(),["Academic minute"]);
   assert.match(await page.locator("#ncw-record-count").textContent(),/1/);
   assert.equal(await page.evaluate(()=>document.activeElement?.id),"ncw-register-heading");
   await fits("Council records");
   await page.locator(".side-nav [data-tab=overview]").click();
   await page.locator("[data-council-record-kind=decision]").click();
   assert.deepEqual(await page.locator("#records-list h3").allTextContents(),["Academic decision"]);
   await page.goto(PAGE("portal/"));
   assert.equal(await page.locator("#ncw-task-heading").count(),0);
   await page.goto(PAGE("portal/?fixture=allowed"));
   await page.locator("#ncw-task-heading").waitFor();
   assert.deepEqual(await page.locator(".ncw-priority-list strong").allTextContents(),["First review","Later review","Undated review"]);
   await fits("Executive priorities");
   await page.locator(".ncw-task-link").click();
   await page.locator(".task-list").waitFor();
   assert.equal(await page.locator(".task-list").getByText("Different role task").count(),0);
   assert.equal(await page.locator(".task-list").getByText("Already done").count(),1);
   await page.close();console.log("PASS council record presets and executive task priorities at "+width+"px");
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
