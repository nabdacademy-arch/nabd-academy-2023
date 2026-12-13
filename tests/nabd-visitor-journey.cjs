"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const fs=require("node:fs");
const base=process.env.NABD_TEST_URL||"http://127.0.0.1:8123/";
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
 try {
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900},serviceWorkers:"block",reducedMotion:"reduce"});
   page.setDefaultTimeout(10000);
   // Use the real public content and deliberately simulate unavailable external APIs.
   await page.route("**/*",route=>route.request().url().startsWith(base)?route.continue():route.abort());
   const within=async(label)=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),label+" has horizontal overflow at "+width);
   const snap=async label=>{if(process.env.NABD_SCREENSHOTS){fs.mkdirSync(process.env.NABD_SCREENSHOTS,{recursive:true});await page.screenshot({path:process.env.NABD_SCREENSHOTS+"/"+label+"-"+width+".png"});}};
   const lang=async expected=>page.waitForFunction(value=>document.documentElement.lang===value&&document.documentElement.dir===(value==="ar"?"rtl":"ltr"),expected,{polling:100});
   await page.goto(base);
   await lang("ar");
   await within("Home");
   await page.waitForFunction(()=>document.querySelector(".uni-hero-photo img")?.naturalWidth>0);
   assert.ok((await page.locator(".uni-hero-photo img").evaluate(img=>new URL(img.currentSrc).pathname)).endsWith("nabd-future-campus.png"),"Locally hosted future campus illustration");
   assert.match(await page.locator(".uni-hero-photo figcaption").innerText(),/Future NABD campus concept/);
   assert.equal(await page.locator("#neo-h1").innerText(),"المعرفة الطبية متاحة للجميع.");
   assert.ok(await page.locator("#neo-h1 span").evaluateAll(els=>els.every(el=>getComputedStyle(el).color===getComputedStyle(els[0]).color)),"Uniform headline color");
   for(const image of await page.locator(".uni-specialty-photo,.uni-discovery-photo").all()){
    await image.scrollIntoViewIfNeeded();
    await page.waitForFunction(el=>el.complete&&el.naturalWidth>0,await image.elementHandle());
   }
   const discovery=await page.evaluate(()=>{const sections=[...document.querySelectorAll(".neo-news-pair>section")];return sections.map(el=>{const rect=el.getBoundingClientRect(),feature=el.querySelector(".uni-discovery-feature"),feed=el.querySelector(".uni-discovery-feed"),photo=feature.querySelector("img"),head=feature.querySelector(".sch-home-head");return {top:rect.top,bottom:rect.bottom,width:rect.width,photoGap:head.getBoundingClientRect().top-photo.getBoundingClientRect().bottom,feedWidth:feed.getBoundingClientRect().width,feedScroll:feed.scrollWidth,featureWidth:feature.getBoundingClientRect().width,layout:getComputedStyle(el.querySelector(".sch-container")).gridTemplateColumns.split(" ").length,visible:!!el.querySelector("[data-research-home],[data-scholarship-home]")};});});
   assert.equal(discovery.length,2);
   assert.ok(discovery[1].top>=discovery[0].bottom-1,"Discovery sections use separate full-width editorial rows");
   for(const d of discovery){assert.ok(d.photoGap>=0&&d.photoGap<=25,"No excessive blank gap beneath discovery photographs");assert.ok(d.feedScroll<=d.feedWidth+2&&d.visible&&d.featureWidth>100,"Contained public feed");assert.equal(d.layout,viewport.width<=700?1:2);}
   await within("Photographic academic sections");
   await page.evaluate(()=>window.scrollTo(0,0));
   const heroGeometry=await page.evaluate(()=>{const image=document.querySelector(".uni-hero-photo img").getBoundingClientRect(),intro=document.querySelector(".ed-main").getBoundingClientRect();return {fullWidth:image.width>=innerWidth-3,photoFirst:image.bottom<=intro.top+2};});
   assert.ok(heroGeometry.fullWidth&&heroGeometry.photoFirst,"University opening uses a full-width photo above the introduction");
   await snap("home");
   assert.equal(await page.locator("#neo-home-more").evaluate(el=>el.open),false,"Secondary services are collapsed by default");
   assert.equal(await page.locator(".ed-main .neo-hero-buttons a").count(),2,"Two primary hero actions");
   assert.equal(await page.locator(".nabd-medical-dashboard .nabd-leadership").count(),0,"Founder portrait is not in the primary academic directory");
   await page.locator('#neo-home-more > summary').click();
   await page.locator("#neo-home-more .nabd-leadership").waitFor({state:"visible"});
   await within("Expanded services");
   await page.locator('#neo-home-more > summary').click();
   await page.locator("#neo-about .neo-about-photo").scrollIntoViewIfNeeded();
   await page.waitForFunction(()=>{const img=document.querySelector("#neo-about .neo-about-photo");return img.complete&&img.naturalWidth>0&&!img.closest("details");});
   assert.equal(await page.locator("#neo-home-more").evaluate(el=>el.open),false,"Founder profile remains visible without expanding secondary services");
   await within("Visible founder profile");
   await page.goto(new URL("#neo-councils",base).href);
   await page.locator("#neo-councils").waitFor({state:"visible"});
   assert.equal(await page.locator("#neo-home-more").evaluate(el=>el.open),true,"Deep links reveal collapsed institutional sections");
   await page.goto(base);
   await page.locator('#neo-home-more > summary').waitFor({state:"visible"});

   await page.locator("#editorial-query").fill("medicine");
   await page.locator("#editorial-results a[href=\"health-campus/medicine.html\"]").waitFor({state:"visible"});
   await within("Home search");
   await page.locator("#editorial-query").fill("zzzz-no-matching-service");
   await page.locator("#editorial-results p").waitFor({state:"visible"});
   await page.locator("#editorial-query").fill("");
   await page.locator("#editorial-results").waitFor({state:"hidden"});
   await page.locator(".nw-home-start").click();
   await page.locator("#page-title").filter({hasText:"فكّ شفرة المصطلح الطبي"}).waitFor();
   await page.getByRole("radio",{name:"بطيء",exact:true}).check();
   await page.getByRole("radio",{name:"cardi",exact:true}).check();
   await page.getByRole("radio",{name:/لا؛ نحتاج/}).check();
   await page.getByRole("button",{name:"صحّح إجاباتي"}).click();
   await page.getByRole("heading",{name:"3/3"}).waitFor();
   await page.goto(new URL("login-portals.html",base).href); await lang("ar"); await within("Portal AR");
   const image=page.locator(".ne-portal-figure img");
   await page.waitForFunction(()=>document.querySelector(".ne-portal-figure img")?.naturalWidth>0);
   assert.ok((await image.evaluate(img=>new URL(img.currentSrc).pathname)).endsWith(width<=700?"portal-learning-540.webp":"portal-learning-1080.webp"),"Responsive photo source");
   const staffImage=page.locator(".ne-staff-image img");
   await staffImage.scrollIntoViewIfNeeded();
   await page.waitForFunction(()=>document.querySelector(".ne-staff-image img")?.naturalWidth>0);
   await page.locator("#main-title").scrollIntoViewIfNeeded();
   await snap("portals-ar");
   await page.locator('[data-language="en"]').click(); await lang("en"); await within("Portal EN"); await snap("portals-en");
   assert.equal(await page.locator("#main-title").innerText(),"NABD Portals");
   await page.getByRole("link",{name:"Student sign-in",exact:true}).click();
   await page.locator("#gateway-login input[type=email]").waitFor();
   await page.locator('a[href="nabd-moodle.html"]').first().click(); await lang("en"); await within("Moodle");
   await page.getByRole("link",{name:"Browse open lessons without an account"}).click();
   await lang("en"); await page.getByRole("heading",{name:"NABD LMS",exact:true}).first().waitFor();
   await page.goto(new URL("login-portals.html",base).href); await lang("en");
   await page.locator('a[href="faculty-portal.html#n360-faculty-access"]').click(); await lang("en");
   await page.getByRole("link",{name:"Open faculty invitation",exact:true}).waitFor();
   assert.ok(await page.locator("#n360-faculty-login").count()); await within("Faculty");
   await page.goto(new URL("health-campus/medicine.html",base).href);
   await page.locator('.nw-pathway-start a[href="../learning/#lesson/anatomical-language"]').click(); await lang("en");
   await page.getByRole("heading",{name:/Anatomy: directions and planes/i}).first().waitFor();
   await page.locator("#language").click(); await lang("ar");
   await page.goto(new URL("login-portals.html",base).href); await lang("ar");
   await page.locator('.nw-services a[href="verify-certificate.html"]').click();
   await page.locator("#verifyForm").waitFor();
   await page.close(); console.log("PASS guest, quiz, language, mobile geometry, teaching and verification routes at "+width+"px");
  }
 } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
