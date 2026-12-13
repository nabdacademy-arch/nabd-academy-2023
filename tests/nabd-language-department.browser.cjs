"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs/promises");
const {chromium}=require("playwright");
const base=process.env.NABD_TEST_ORIGIN||"http://127.0.0.1:8123/";
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:840},acceptDownloads:true,reducedMotion:"reduce"});
   const errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.route(/^https:/,route=>route.abort()); // Guests do not need third-party services.
   await page.goto(base+"login-portals.html");
   const entry=page.locator(".ni-language-entry a");
   assert.equal(await entry.getAttribute("href"),"language-department.html");
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
   await entry.click();
   const studio=page.locator("#lingua-campus");
   await studio.getByRole("heading",{name:"حرمك اللغوي الرقمي"}).waitFor();
   assert.equal(await studio.locator(".lingua-course").count(),6);
   assert.equal(await studio.locator(".lingua-panel .lingua-tabs").first().getByRole("button").count(),3);
   await page.getByRole("link",{name:"Español",exact:true}).click();
   assert.match(page.url(),/course=es#lingua-campus$/);
   assert.equal(await studio.locator(".lingua-phrase").innerText(),"Hola");
   await page.reload();
   assert.equal(await studio.locator(".lingua-phrase").innerText(),"Hola");
   await studio.getByRole("button",{name:"المدخل العلمي والصحي"}).click();
   await studio.getByRole("button",{name:"اختبار قصير"}).click();
   await studio.getByRole("button",{name:"بحث",exact:true}).click();
   await studio.getByRole("button",{name:"متابعة",exact:true}).click();
   await studio.getByRole("button",{name:"صحة",exact:true}).click();
   await studio.getByRole("button",{name:"متابعة",exact:true}).click();
   assert.match(await studio.locator(".lingua-course[aria-pressed=true]").innerText(),/1\/3/);
   await page.locator("#langSwitch").click();
   assert.equal(await page.locator("html").getAttribute("dir"),"ltr");
   await page.getByRole("heading",{name:"Your digital language campus"}).waitFor();
   assert.match(await studio.locator(".lingua-course[aria-pressed=true]").innerText(),/Español.*1\/3/);
   const download=page.waitForEvent("download");
   await studio.getByRole("button",{name:"Export practice record"}).click();
   const exported=JSON.parse(await fs.readFile(await (await download).path(),"utf8"));
   assert.equal(exported.notCredential,true);
   assert.equal(exported.courses.find(l=>l.language==="Español").completed,1);
   await page.reload();assert.match(await studio.locator(".lingua-course[aria-pressed=true]").innerText(),/1\/3/);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"Department fits viewport");
   await page.locator(".lang-hero-actions a[href='nabd-moodle.html']").click();
   const moodle=page.locator(".mdl-toplinks a[href='language-department.html']");
   await moodle.waitFor();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"Moodle fits viewport with the public link");
   await moodle.click();
   await studio.getByRole("heading",{name:"حرمك اللغوي الرقمي"}).waitFor();
   assert.deepEqual(errors,[]);
   await page.close();console.log(width+"px: both public entry points, deep link, language switch, quiz, local progress and export");
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
