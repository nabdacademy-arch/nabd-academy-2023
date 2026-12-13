"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
const fs=require("node:fs");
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
   let responses=0, revocableCalls=0, assetGets=0;
   const revocable="NABD-TEST-REVOKE-ON-PDF",missing="NABD-TEST-NO-PUBLISHED-PDF";
   await page.route("**/*",route=>route.request().url().startsWith(root)?route.continue():route.abort());
   await page.route(rpc,async route=>{
    const request=route.request(),headers={"access-control-allow-origin":"*","access-control-allow-headers":"apikey, content-type","access-control-allow-methods":"POST, OPTIONS"};
    if(request.method()==="OPTIONS")return route.fulfill({status:204,headers});
    assert.equal(request.headers().authorization,undefined,"lookup must not use a student session");
    assert.equal(request.headers().referer,undefined,"certificate query string must not leak through Referer");
    const cert=request.postDataJSON().input_certificate_id;responses++;
    if(cert==="NABD-TEST-SERVICE-DOWN")return route.fulfill({status:503,headers, json:{}});
    if(cert==="NABD-TEST-REVOKED")return route.fulfill({headers,json:[{certificate_id:cert,status:"revoked"}]});
    if(cert===revocable&&++revocableCalls>1)return route.fulfill({headers,json:[{certificate_id:cert,status:"revoked"}]});
    if([id,revocable,missing].includes(cert))return route.fulfill({headers,json:[{certificate_id:cert,status:"valid",public_name:"Test published name",student_name:"Test private name",course_title:"Medical terminology",issue_date:"2026-01-01",hours:12}]});
    return route.fulfill({headers,json:[]});
   });
   const result=page.locator("#verifyResult");
   const state=(expected)=>page.locator('#verifyResult[data-state="'+expected+'"]').waitFor();
   async function submit(text){await page.locator("#certificateId").fill(text);await page.locator("#cv-verify").click();}
   await page.goto(root);
   const jpg=Buffer.from(await page.evaluate(()=>{
    const c=document.createElement("canvas");c.width=1200;c.height=840;
    const g=c.getContext("2d");g.fillStyle="#f3eee2";g.fillRect(0,0,1200,840);
    g.strokeStyle="#224845";g.lineWidth=18;g.strokeRect(25,25,1150,790);
    g.fillStyle="#224845";g.font="bold 44px sans-serif";g.fillText("QA TEST ARTWORK - NOT A CERTIFICATE",100,260);
    return c.toDataURL("image/jpeg",.94).split(",")[1];
   }),"base64");
   await page.route("**/assets/certificates/*.jpg",route=>{
    assetGets++;
    if(route.request().url().endsWith(missing+".jpg"))return route.fulfill({status:404});
    assert.ok(route.request().url().endsWith(id+".jpg"),"only the verified code may request public artwork");
    return route.fulfill({contentType:"image/jpeg",body:jpg});
   });
   const homeShortcut=page.locator('#nabdNeoHome .neo-certificate-cta[href="verify-certificate.html"]');
   assert.equal(await page.locator('#neoPortalPanel a[href="verify-certificate.html"]').count(),1,"portal menu keeps a single link to the same verifier");
   assert.equal(await homeShortcut.count(),1,"one primary certificate shortcut outside the portal menu");
   assert.match(await homeShortcut.innerText(),/التحقق وتنزيل الشهادة PDF/);
   assert.equal(await page.locator("#cv-pdf,#downloadCertificatePdf,#verifyForm").count(),0);
   await homeShortcut.click();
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
   assert.equal(await page.locator("#cv-pdf").isVisible(),false);
   assert.equal(await page.locator("#cv-pdf").count(),1,"one actual certificate download action");
   await submit(missing);await state("valid");
   await page.locator("#cv-pdf").click();
   await page.locator("#cv-pdf-status").filter({hasText:"No downloadable copy"}).waitFor();
   const beforeRevoked=assetGets;
   await submit(revocable);await state("valid");
   await page.locator("#cv-pdf").click();await state("revoked");
   assert.equal(assetGets,beforeRevoked,"a newly revoked certificate cannot request artwork");
   await submit(id);await state("valid");
   const download=page.waitForEvent("download");
   await page.locator("#cv-pdf").click();
   const file=await download;
   assert.equal(file.suggestedFilename(),id+".pdf");
   const bytes=fs.readFileSync(await file.path());
   assert.ok(bytes.subarray(0,8).equals(Buffer.from("%PDF-1.4")));
   assert.ok(bytes.includes(jpg),"PDF embeds exact published JPEG bytes, not a recreated record");
   if(process.env.NABD_PDF_SAMPLE&&width===390)await file.saveAs(process.env.NABD_PDF_SAMPLE);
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
