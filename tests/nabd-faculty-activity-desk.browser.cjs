"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
const base=process.env.NABD_TEST_URL||"http://127.0.0.1:8123/";
const fixture=`
const who=new URL(location.href).searchParams.get("role");
const id="faculty-fixture";
const records=[
 {id:"r1",user_id:id,pathway:"volunteer",activity_type:"lecture",title:"أُسس التدريس",status:"submitted",objective:"Academic fixture",duration_minutes:30,delivery_language:"en"},
 {id:"r2",user_id:id,pathway:"invited",activity_type:"research",title:"Methods review",status:"approved",objective:"Research fixture",duration_minutes:45,delivery_language:"en"}];
window.fixtureReads=[];
window.supabase={createClient:()=>({
 auth:{onAuthStateChange:fn=>{window.fixtureAuth=fn;return {data:{subscription:{unsubscribe(){}}}};},getUser:async()=>({data:{user:who==="anon"?null:{id,email:"fixture@example.invalid"}}})},
 from(table){
  const filters=[],q={select:()=>q,order:()=>q,limit:()=>q,eq:(k,v)=>{filters.push([k,v]);return q;},maybeSingle:()=>Promise.resolve(get()),then:(resolve)=>Promise.resolve(get()).then(resolve)};
  function get(){window.fixtureReads.push({table,filters});return {data:table==="profiles"?{role:who==="admin"?"admin":"student"}:table==="nabd_faculty_activity_requests"?records:table==="nabd_360_lecturer_applications"?{status:who==="eligible"?"approved":"submitted",contact_email:"fixture@example.invalid"}:null,count:table==="nabd_teaching_assignments"?1:null,error:null};}
  return q;
 }
})};`;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:["--no-sandbox"]});
 try{
  for(const [width,role] of [[320,"eligible"],[390,"pending"],[1440,"admin"],[390,"anon"]]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.route("**/*",route=>route.request().url().includes("@supabase/supabase-js")?route.fulfill({contentType:"text/javascript",body:fixture}):route.request().url().startsWith(base)?route.continue():route.abort());
   await page.goto(new URL("faculty-workspace.html?role="+role,base).href);
   if(role==="anon"){await page.locator("#fw-status").filter({hasText:"سجّل الدخول"}).waitFor();assert.equal(await page.locator("#fw-desk").isVisible(),false);await page.close();continue;}
   await page.locator("#fw-desk").waitFor();
   assert.equal(await page.locator("#fw-propose-shortcut").isVisible(),role==="eligible");
   assert.equal(await page.locator("#fw-submit-panel").isVisible(),role==="eligible");
   const scope=await page.evaluate(()=>window.fixtureReads.find(q=>q.table==="nabd_faculty_activity_requests").filters);
   if(role!=="admin")assert.deepEqual(scope,[["user_id","faculty-fixture"]]);
   if(role==="admin"){
    await page.locator("#fw-records article").first().locator("textarea").fill("unsaved example");
    await page.selectOption("#fw-filter","approved");
    await page.selectOption("#fw-filter","all");
    assert.equal(await page.locator("#fw-records article").first().locator("textarea").inputValue(),"unsaved example");
   }
   await page.fill("#fw-search","اسس");
   assert.equal(await page.locator("#fw-records article:visible").count(),1);
   await page.selectOption("#fw-filter","approved");
   assert.equal(await page.locator("#fw-records article:visible").count(),0);
   assert.equal(await page.locator("#fw-empty").isVisible(),true);
   await page.click("#fw-lang");
   assert.match(await page.locator("#fw-result-count").innerText(),/0 of 2 loaded proposals/);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.evaluate(()=>window.fixtureAuth("SIGNED_OUT",null));
   assert.equal(await page.locator("#fw-desk").isVisible(),false);
   assert.equal(await page.locator("#fw-search").inputValue(),"");
   assert.equal(await page.locator("#fw-records article").count(),0);
   await page.close();
  }
 } finally {await browser.close();}
 console.log("PASS responsive international faculty desk: eligible, pending, admin, signed-out");
})().catch(e=>{console.error(e);process.exitCode=1;});
