"use strict";
const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const path=require("node:path");
const {chromium}=require("playwright");
const url=pathToFileURL(path.join(__dirname,"../admin.html")).href;
const fixture=role=>`
 const user={id:"fixture-id",email:"fixture@example.invalid"};
 const data={
  profiles:[{id:user.id,role:${JSON.stringify(role)},full_name:"Demo administrator"}],
  certificate_claims:[{id:"claim-0",certificate_id:"fixture-only",student_id:user.id,status:"pending"},{id:"claim-1",certificate_id:"fixture-done",student_id:user.id,status:"approved"}],
  executive_applications:[{id:"app-0",application_number:"DEMO-NEW",status:"new"},{id:"app-1",application_number:"DEMO-OLD",status:"selected"}]
 };
 const ok=data=>({data,error:null});
 const auth={getSession:async()=>ok({session:{user}}),getUser:async()=>ok({user}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:async()=>ok(null)};
 window.supabase={createClient:()=>({auth,rpc:async()=>ok([]),from(table){
 const q={select:()=>q,eq:()=>q,order:()=>q,limit:()=>q,maybeSingle:async()=>ok(data[table]?.[0]||null),then(fn){
 return Promise.resolve(table==="feedback"?{data:null,error:{message:"fixture unavailable"}}:ok(data[table]||[])).then(fn);
 }};return q;
 }})};
`;
async function main(){
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
 try{
  for(const [width,role] of [[390,"student"],[320,"admin"],[390,"admin"],[1440,"admin"]]){
   const page=await browser.newPage({viewport:{width,height:860}});
   await page.route(/^https?:\/\//,r=>r.request().url().includes("@supabase/supabase-js")?r.fulfill({contentType:"application/javascript",body:fixture(role)}):r.abort());
   await page.goto(url,{waitUntil:"domcontentloaded"});
   const desk=page.locator("#nabdAdminDesk");
   page.on("pageerror", e=>console.error(e.message));
   if(process.env.NABD_ADMIN_DEBUG)console.log(await page.evaluate(()=>({ready:!!window.NABDAdminDesk,state:window.nabdAdminState?.u?.id,count:document.querySelector("[data-admin-count]")?.textContent})));
   if(role!=="admin"){
    await page.waitForFunction(()=>/Access denied/.test(document.getElementById("loginMsg").textContent),null,{timeout:8000});
    assert.equal(await desk.isVisible(),false);await page.close();continue;
   }
   await page.waitForFunction(()=>document.querySelector('[data-admin-count="claims"]')?.textContent==="١ · طلبات معلّقة",null,{timeout:8000});
   assert.equal(await desk.locator('[data-admin-count="applications"]').textContent(),"١ · طلبات جديدة");
   assert.equal(await desk.locator('[data-admin-count="feedback"]').textContent(),"تعذّر التحميل");
   assert.ok(await desk.evaluate(el=>{const rect=el.getBoundingClientRect();return rect.left>=0&&rect.right<=innerWidth+1;}),"Desk fits within the viewport");
   await page.fill("#nabdAdminSearch","غير مطابق");
   await desk.locator('[data-admin-desk="claims"]').click();
   await page.locator("#claims").waitFor();
   assert.equal(await page.evaluate(()=>document.activeElement?.closest(".panel")?.id),"claims");
   await desk.locator('[data-admin-desk="applications"]').click();
   await page.locator("#applications").waitFor();
   assert.equal(await page.locator("#appFilter").inputValue(),"new");
   assert.match(await page.locator("#applicationsBody").innerText(),/DEMO-NEW/);
   assert.doesNotMatch(await page.locator("#applicationsBody").innerText(),/DEMO-OLD/);
   await desk.locator('[data-admin-desk="feedback"]').click();
   await page.locator("#feedback").waitFor();
   await page.close();
   console.log("Admin review desk passed "+width+"px");
  }
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
