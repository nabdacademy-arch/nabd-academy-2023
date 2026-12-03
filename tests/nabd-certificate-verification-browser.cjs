"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=process.env.NABD_TEST_URL||"http://127.0.0.1:8123/";
const id="NABD-TEST-CERT-2026";
const link=(path)=>new URL(path,root).href;
const rpc="**/rest/v1/rpc/verify_certificate";
async function main(){
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
 try{
  for(const width of [320,390,1440]){
   const context=await browser.newContext({viewport:{width,height:850},serviceWorkers:"block",permissions:["clipboard-read","clipboard-write"]});
   const page=await context.newPage();page.setDefaultTimeout(10000);
   let responses=0;
   await page.route("**/*",route=>route.request().url().startsWith(root)?route.continue():route.abort());
   await page.route(rpc,async route=>{
    const request=route.request(),headers={"access-control-allow-origin":"*","access-control-allow-headers":"apikey, content-type","access-control-allow-methods":"POST, OPTIONS"};
    if(request.method()==="OPTIONS")return route.fulfill({status:204,headers});
    assert.equal(request.headers().authorization,undefined,"lookup must not use a student session");
    assert.equal(request.headers().referer,undefined,"certificate query string must not leak through Referer");
    const cert=request.postDataJSON().input_certificate_id;responses++;
    if(cert==="NABD-TEST-SERVICE-DOWN")return route.fulfill({status:503,headers, json:{}});
    if(cert==="NABD-TEST-REVOKED")return route.fulfill({headers,json:[{certificate_id:cert,status:"revoked"}]});
    if(cert===id)return route.fulfill({headers,json:[{certificate_id:cert,status:"valid",public_name:"Test published name",student_name:"Test private name",course_title:"Medical terminology",issue_date:"2026-01-01",hours:12}]});
    return route.fulfill({headers,json:[]});
   });
   const result=page.locator("#verifyResult");
   const state=(expected)=>page.locator('#verifyResult[data-state="'+expected+'"]').waitFor();
   async function submit(text){await page.locator("#certificateId").fill(text);await page.locator("#cv-verify").click();}
   await page.goto(link("login-portals.html"));
   await page.locator('.nw-services a[href="verify-certificate.html"]').click();
   await page.waitForURL(link("verify-certificate.html"));
   assert.equal(await page.locator("html").getAttribute("dir"),"rtl");
   await submit("invalid input");await state("invalid");assert.equal(responses,0);
   await submit(link("academy-full.html?cert="+id+"#verify"));await state("valid");
   assert.match(await result.innerText(),/Test published name/);
   assert.doesNotMatch(await result.innerText(),/Test private name/);
   await page.locator("#cv-copy").click();
   await page.locator("#cv-copy-status").filter({hasText:"نُسخ رابط"}).waitFor();
   assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),link("verify-certificate.html?certificate="+id));
   await page.locator("#cv-lang").click();
   await result.getByText("Valid in the NABD register",{exact:true}).waitFor();
   assert.equal(await page.locator("html").getAttribute("dir"),"ltr");
   await submit("NABD-TEST-SERVICE-DOWN");await state("unavailable");
   assert.match(await result.innerText(),/does not mean/);
   await submit("NABD-TEST-MISSING");await state("not_found");
   await submit("NABD-TEST-REVOKED");await state("revoked");
   assert.equal(await page.locator("#cv-copy").isVisible(),false);
   for(const p of ["?certificate="+id+"#verify","index.html?cert="+id+"#verify","academy-full.html?certificate="+id+"#verify"]){
    await page.goto(link(p));await page.waitForURL(link("verify-certificate.html?certificate="+id));
    await state("valid");
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"Responsive containment");
   await context.close();
   console.log("PASS independent verifier and legacy QR links at "+width+"px");
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
