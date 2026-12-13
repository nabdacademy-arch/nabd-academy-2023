"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const base=process.env.NABD_TEST_URL||"http://127.0.0.1:8123/";
const fixture=`
(() => {
 let signedIn=location.search.includes("fixture=research"), listener;
 const user={id:"researcher-fixture",email:"researcher@example.invalid"};
 const rows=[
  {id:"r1",title:"أثر التعلّم المفتوح",abstract:"ملخص بحث تجريبي للتحقق من واجهة التحرير.",author_name:"باحث تجريبي",status:"published",pdf_path:"r1.pdf",published_at:"2026-12-11"},
  {id:"r2",title:"Cardiology education",abstract:"A fixture publication.",status:"archived",pdf_path:"r2.pdf",published_at:"2026-12-10"}
 ];
 const client={auth:{
  getUser:async()=>({data:{user:signedIn?user:null},error:null}),
  signOut:async()=>{signedIn=false;listener?.("SIGNED_OUT",null);return {error:null}},
  onAuthStateChange:fn=>{listener=fn;return {data:{subscription:{unsubscribe(){}}}}},
 },from(table){
  const api={select:()=>api,eq:()=>api,order:()=>api,
    maybeSingle:async()=>({data:{active:!location.search.includes("role=denied")},error:null}),
    limit:async()=>({data:table==="nabd_research_papers"?rows:[],error:null})};
  return api;
 }};
 window.supabase={createClient:()=>client};
})();
`;
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.route("**/*",route=>{
    const url=route.request().url();
    if (url.startsWith(base)) return route.continue();
    if (url.includes("cdn.jsdelivr.net/npm/@supabase/")) return route.fulfill({body:fixture,contentType:"application/javascript"});
    return route.abort();
   });
   const go=path=>page.goto(new URL(path,base).href);
   const rows=page.locator("#res-managed-posts .sch-manage-item");
   await go("research-manager.html?fixture=research&role=denied");
   await page.locator("#res-auth-status").waitFor();
   assert.equal(await page.locator("#res-dashboard").isVisible(),false);
   assert.equal(await rows.count(),0);
   await go("research-manager.html?fixture=research");
   await rows.last().waitFor();
   assert.equal(await rows.count(),2);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true);
   await page.locator('a[href="#research-desk-records"]').click();
   await page.locator("#research-desk-query").fill("اَثر التَّعلم");
   assert.equal(await rows.filter({visible:true}).count(),1);
   await page.getByRole("button",{name:"تعديل",exact:true}).first().click();
   assert.equal(await page.locator("#res-title").inputValue(),"أثر التعلّم المفتوح");
   assert.equal(await page.locator("#res-edit-id").inputValue(),"r1");
   assert.equal(await page.locator("#res-pdf").evaluate(el=>el.required),false);
   await page.locator("#res-cancel-edit").click();
   assert.equal(await page.locator("#res-title").inputValue(),"");
   await page.locator("#research-desk-query").fill("missing");
   assert.equal(await rows.filter({visible:true}).count(),0);
   assert.match(await page.locator("#research-desk-results").innerText(),/لا توجد أبحاث/);
   await page.locator(".research-desk-extras summary").click();
   await page.locator("#research-desk-tools .nx-workspace").waitFor();
   await page.locator("#res-logout").click();
   await page.locator("#res-login-panel").waitFor();
   assert.equal(await page.locator("#res-dashboard").isVisible(),false);
   assert.equal(await page.locator("#research-desk-query").inputValue(),"");
   await page.close();
   console.log("Research desk: auth gate, RTL, filtering and original edit/logout at "+width+"px");
  }
 } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
