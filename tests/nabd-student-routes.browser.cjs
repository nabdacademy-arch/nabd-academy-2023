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
   assert.equal(await hub.locator("h1").innerText(),"التخصصات الصحية");
   const widthOfHub=()=>hub.evaluate(el=>el.scrollWidth<=el.clientWidth+2);
   assert.ok(await widthOfHub(),"Arabic hub should fit at "+width);
   assert.equal(await hub.locator(".cg-card:visible").count(),6,"all specialty cards are visible");
   assert.equal(await hub.locator("#student-services").getAttribute("open"),null,"services are not in the way by default");
   const photos=hub.locator(".cg-card img");
   await photos.last().scrollIntoViewIfNeeded();
   for (const img of await photos.all()) await img.evaluate(el=>el.decode());
   await page.locator("#campus-tool-buttons #nb-chat-launch").waitFor({state:"attached"});
   for(const tool of ["#nabdInstitutionalLauncher",".nfs-floating-search","#nb-chat-launch"]){
    assert.equal(await page.locator(tool).isVisible(),false,"no floating overlays on gallery");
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
   assert.equal(await hub.locator("h1").innerText(),"Health specialties");
   assert.ok(await widthOfHub(),"English hub should fit at "+width);
   const services=hub.locator("#student-services");
   await services.locator(":scope > summary").press("Enter");
   const tool=page.locator("#campus-tool-buttons #nabdInstitutionalLauncher");
   await tool.click();
   assert.equal(await page.locator("#nabdInstitutionalPanel").isVisible(),true,"original guide still works");
   await page.keyboard.press("Escape");
   assert.equal(await page.locator("#nabdInstitutionalPanel").isVisible(),false);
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
  await p.locator("#student-services > summary").press("Enter");
  await p.locator("#student-resources summary").press("Enter");
  await p.locator("#student-resources a[href='learning/#library']").press("Enter");
  await p.waitForURL("**/learning/#library");
  await ctx.close();
  console.log("Student routes verified: 320/390/1440px, Arabic/English, keyboard, specialty sections, guest gate, native navigation.");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
