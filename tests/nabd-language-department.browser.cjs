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
   await page.route(/^https:/,route=>route.abort());
   await page.addInitScript(()=>{
    window.SpeechSynthesisUtterance=class{constructor(value){this.text=value}};
    Object.defineProperty(window,"speechSynthesis",{value:{cancel(){},speak(v){window.lastSpeech={locale:v.lang,rate:v.rate,text:v.text}}}});
    if(!localStorage.getItem("nabd-lingua-local-v1"))localStorage.setItem("nabd-lingua-local-v1",JSON.stringify({es:{done:{0:6}}}));
   });
   await page.goto(base+"login-portals.html");
   const entry=page.locator(".ni-language-entry a");
   assert.equal(await entry.getAttribute("href"),"language-department.html");
   await entry.click();
   const studio=page.locator("#lingua-campus");
   await studio.getByRole("heading",{name:"استوديو نبض للغات العامة"}).waitFor();
   assert.equal(await studio.locator(".lingua-course").count(),6);
   assert.equal(await studio.locator(".lingua-topic").count(),6);
   await page.getByRole("link",{name:"Español",exact:true}).click();
   assert.match(page.url(),/course=es#lingua-campus$/);
   assert.equal(await studio.locator(".lingua-stage .lingua-phrase").innerText(),"Hola, ¿cómo está?");
   await studio.getByRole("button",{name:"استمع ببطء",exact:true}).click();
   assert.deepEqual(await page.evaluate(()=>window.lastSpeech),{locale:"es-ES",rate:.65,text:"Hola, ¿cómo está?"});
   await studio.getByRole("button",{name:"اختبار الفهم",exact:true}).click();
   await studio.locator(".lingua-option").filter({hasNotText:"مرحبًا، كيف حالك؟"}).first().click();
   assert.match(await studio.locator(".lingua-answer").innerText(),/مرحبًا، كيف حالك/);
   await studio.getByRole("button",{name:"راجع أخطاءك (1)",exact:true}).click();
   await studio.getByRole("button",{name:"مرحبًا، كيف حالك؟",exact:true}).click();
   await studio.getByRole("button",{name:"متابعة",exact:true}).click();
   assert.match(await studio.locator(".lingua-stage").innerText(),/1 \/ 1/);
   await studio.locator('[data-topic="cafe"]').click();
   await studio.getByRole("button",{name:"اختبار الفهم",exact:true}).click();
   await studio.getByRole("button",{name:"اختر العبارة",exact:true}).click();
   await studio.getByRole("button",{name:"¿Puedo ver el menú?",exact:true}).click();
   assert.match(await studio.locator(".lingua-answer").innerText(),/إجابة صحيحة/);
   await studio.getByRole("button",{name:"تدريب الكتابة",exact:true}).click();
   for(const answer of ["puedo ver el menu","quisiera un te por favor","cuanto cuesta","la cuenta por favor"]){
    await studio.getByRole("textbox",{name:"اكتب إجابتك"}).fill(answer);
    await studio.getByRole("button",{name:"تحقق من الإجابة"}).click();
    assert.match(await studio.locator(".lingua-answer").innerText(),/إجابة صحيحة/);
    await studio.getByRole("button",{name:"متابعة",exact:true}).click();
   }
   assert.match(await studio.locator(".lingua-course[aria-pressed=true]").innerText(),/1\/6/);
   await page.locator("#langSwitch").click();
   assert.equal(await page.locator("html").getAttribute("dir"),"ltr");
   await studio.getByRole("heading",{name:"NABD General Languages Studio"}).waitFor();
   const download=page.waitForEvent("download");
   await studio.getByRole("button",{name:"Export practice record"}).click();
   const exported=JSON.parse(await fs.readFile(await (await download).path(),"utf8"));
   assert.equal(exported.notCredential,true);
   const spanish=exported.courses.find(l=>l.language==="Español");
   assert.equal(spanish.completed,1);assert.equal(spanish.olderUnitsCompleted,1);
   assert.equal(spanish.units.find(x=>x.id==="cafe").writing,4);
   await page.reload();
   assert.equal(await studio.locator('[data-topic="cafe"]').getAttribute("aria-pressed"),"true");
   assert.match(await studio.locator(".lingua-course[aria-pressed=true]").innerText(),/1\/6/);
   assert.ok(await studio.evaluate(x=>x.scrollWidth<=x.clientWidth+2),"Studio fits viewport");
   await studio.locator(".lingua-course").filter({hasText:"Français"}).click();
   assert.match(new URL(page.url()).search,/course=fr/);
   await page.reload();
   assert.match(await studio.locator(".lingua-course[aria-pressed=true]").innerText(),/Français/);
   await page.locator(".lang-hero-actions a[href='nabd-moodle.html']").click();
   await page.locator(".mdl-toplinks a[href='language-department.html']").click();
   await studio.getByRole("heading",{name:"استوديو نبض للغات العامة"}).waitFor();
   assert.deepEqual(errors,[]);
   await page.close();console.log(width+"px: portal and Moodle, selected language, slow audio adapter, both quiz directions, writing, mistake review and progress export");
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
