"use strict";
const {chromium}=require("playwright"), assert=require("node:assert/strict");
const base=process.env.BASE_URL||"http://127.0.0.1:8876/nabd-academy-2023/";
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
 try{
  for(const width of [320,390,1440]){
   const context=await browser.newContext({viewport:{width,height:820},reducedMotion:"reduce"});
   await context.route("https://**/*",route=>route.abort());
   const page=await context.newPage();
   await page.goto(base+"login-portals.html",{waitUntil:"domcontentloaded"});
   await page.locator('a[href="nabd-campus.html#student-navigation"]').first().click();
   await page.waitForURL("**/nabd-campus.html#student-navigation");
   const hub=page.locator("#student-navigation");
   assert.equal(await hub.locator("h2").innerText(),"مسارات الطالب");
   const widthOfHub=()=>hub.evaluate(el=>el.scrollWidth<=el.clientWidth+2);
   assert.ok(await widthOfHub(),"Arabic hub should fit at "+width);
   await page.waitForFunction(()=>document.querySelector(".sn-visual img")?.naturalWidth>0);
   assert.equal(await hub.locator(".sn-specialty").count(),6,"all specialty cards are visible");
   assert.equal(await hub.evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(246, 243, 237)");
   assert.ok(await hub.locator(".sn-specialty a").first().count());
   assert.ok(await hub.evaluate(el=>el.scrollWidth<=el.clientWidth+1),"directory has no horizontal overflow");
   if(width<500){
    await page.locator("#nb-chat-launch").waitFor();
    const controls=await Promise.all(["#nabdInstitutionalLauncher",".nfs-floating-search","#nb-chat-launch"].map(id=>page.locator(id).boundingBox()));
    const [left,middle,right]=controls;
    assert.ok(left.x+left.width<=middle.x&&middle.x+middle.width<=right.x,"compact tools share one nonoverlapping row");
    assert.ok(Math.abs(left.y+left.height-right.y-right.height)<=2,"tools share a bottom edge");
   }
   const id=width===320?"dentistry":width===390?"nursing":"medicine";
   await hub.locator('a[href="health-campus/'+id+'.html"]').click();
   await page.waitForURL("**/health-campus/"+id+".html");
   for(const id of ["curriculum","studios","standards"]){
    await page.locator('a.dash-tile[href="#'+id+'"]').click();
    assert.equal(await page.locator("#"+id).isVisible(),true,id+" opens");
   }
   await page.locator('.sn-trail a[href="../nabd-campus.html#student-navigation"]').click();
   await page.waitForURL("**/nabd-campus.html#student-navigation");
   await page.locator("#languageButton").click();
   assert.equal(await hub.locator("h2").innerText(),"Student pathways");
   assert.ok(await widthOfHub(),"English hub should fit at "+width);
   const exams=hub.locator("#student-study");
   assert.equal(await exams.locator('a[href="student-exams.html"]').isVisible(),false);
   await exams.locator("summary").focus();await page.keyboard.press("Enter");
   assert.equal(await exams.locator('a[href="student-exams.html"]').isVisible(),true);
   await exams.locator('a[href="nabd-moodle.html"]').click();
   await page.waitForURL("**/nabd-moodle.html");
   assert.equal(await page.locator("#mdl-login").isVisible(),true,"open route still requires sign-in");
   assert.equal(await page.locator("#mdl-app").isVisible(),false,"no guest access to personal results");
   await context.close();
  }
  // Navigation is native HTML: no script or API required to navigate guest study paths.
  const ctx=await browser.newContext({javaScriptEnabled:false});
  await ctx.route("https://**/*",route=>route.abort());
  const p=await ctx.newPage();
  await p.goto(base+"nabd-campus.html#student-navigation");
  await p.locator("#student-resources summary").press("Enter");
  await p.locator("#student-resources a[href='learning/#library']").press("Enter");
  await p.waitForURL("**/learning/#library");
  await ctx.close();
  console.log("Student routes verified: 320/390/1440px, Arabic/English, keyboard, specialty sections, guest gate, native navigation.");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
