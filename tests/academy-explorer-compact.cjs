const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {chromium}=require("playwright");
const root=process.cwd();
const html=fs.readFileSync("academy-full.html","utf8");
assert.ok(!fs.readFileSync("index.html","utf8").includes("academy-explorer-compact"));
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 let enabled=false;
 await page.route("**/*",async route=>{
  const u=new URL(route.request().url());
  if(u.hostname==="www.youtube-nocookie.com"||u.hostname==="www.youtube.com")return route.fulfill({contentType:"text/html",body:"<!doctype html><title>Mock external player</title>"});
 if(u.hostname!=="nabd.test")return route.abort();
  const file=path.resolve(root,"."+decodeURIComponent(u.pathname));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
  // Isolate layout from remote APIs and shared application initialization.
  if(file.endsWith(".js")&&(!enabled||!file.endsWith("academy-explorer-compact.js")&&!file.endsWith("med-minute-video.js")))return route.fulfill({contentType:"application/javascript",body:""});
  await route.fulfill({path:file,contentType:file.endsWith(".html")?"text/html":file.endsWith(".css")?"text/css":file.endsWith(".js")?"application/javascript":undefined});
 });
 const snapshot=()=>page.evaluate(()=>({sections:[...document.querySelectorAll("main section[id]")].map(x=>x.id).sort(),links:[...document.querySelectorAll("a[href]")].map(x=>x.getAttribute("href")).sort(),fields:[...document.querySelectorAll("form input,form textarea,form select")].map(x=>x.id).sort(),height:document.documentElement.scrollHeight}));
 await page.goto("http://nabd.test/academy-full.html");await page.waitForLoadState("load");const before=await snapshot();
 enabled=true;await page.reload();await page.waitForFunction(()=>document.querySelector("main").dataset.explorerReady==="1");
 const after=await snapshot();
 assert.deepEqual(after.sections,before.sections);assert.deepEqual(after.links,before.links);assert.deepEqual(after.fields,before.fields);
 assert.equal(await page.locator(".explorer-group").count(),5);
 assert.equal(await page.locator(".explorer-group[open]").count(),0);
 assert.equal(await page.locator(".explorer-groups #med-minute-entry").count(),1);
 assert.equal(await page.locator("#med-minute-entry").getAttribute("href"),"med-minute.html");
 assert.equal(await page.locator('img[src*="founder.jpg"]').count(),0);
 assert.equal(await page.locator(".nfs-hero,.nfs-actions,#nabd-hope-home-entry,.final-cta,.hp-header-shortcuts").count(),0);
 assert.ok(await page.locator("#home .explorer-search").isVisible());
 assert.ok(await page.evaluate(()=>[...document.querySelectorAll(".explorer-group>summary")].every(el=>el.getBoundingClientRect().height>=120)));
 assert.equal(await page.locator(".explorer-group summary svg.explorer-icon").count(),5);
 assert.equal(await page.locator(".explorer-description").count(),5);
 assert.equal(await page.locator(".explorer-gallery-card").count(),3);
 assert.equal(await page.locator(".explorer-gallery-card img[loading=lazy]").count(),3);
 assert.ok(fs.existsSync("assets/images/hero-medical.jpg"));
 assert.ok(fs.existsSync("atlas/images/simulation.webp"));
 await page.locator(".explorer-gallery").scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>[...document.querySelectorAll(".explorer-gallery-card img")].every(img=>img.complete&&img.naturalWidth>0));
 assert.ok(await page.evaluate(()=>document.querySelector(".explorer-gallery").getBoundingClientRect().top>=document.querySelector(".explorer-groups").getBoundingClientRect().bottom));
 assert.ok(await page.evaluate(()=>new Set([...document.querySelectorAll(".explorer-group")].map(el=>getComputedStyle(el).getPropertyValue("--accent").trim())).size===5));
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"No horizontal overflow");
 for(const width of [320,390,768,1280]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>[...document.querySelectorAll(".explorer-group>summary")].every(el=>el.getBoundingClientRect().width>0&&el.getBoundingClientRect().height>=44)));}
 await page.setViewportSize({width:390,height:844});
 assert.ok(after.height<before.height*0.5,"Default height should be less than half: "+JSON.stringify({before:before.height,after:after.height}));
 await page.evaluate(()=>{location.hash="verify"});await page.waitForFunction(()=>document.querySelector("#explorer-support").open);
 const verifier=page.locator('#verify a[href="verify-certificate.html"]');
 assert.ok(await verifier.isVisible(),"The directory must expose the dedicated certificate verifier");
 await verifier.click();
 await page.waitForURL("**/verify-certificate.html");
 assert.ok(await page.locator("#certificateId").isVisible(),"The dedicated verifier must expose the certificate ID input");
 await page.goto("http://nabd.test/academy-full.html#verify");
 await page.waitForFunction(()=>document.querySelector("#explorer-support").open);
 await page.evaluate(()=>{document.documentElement.lang="ar";document.documentElement.dir="rtl"});
 await page.waitForFunction(()=>document.querySelector("#explorer-learning summary span").textContent==="التعليم والبوابات");
 await page.goto("http://nabd.test/academy-full.html?certificate=demo");await page.waitForFunction(()=>document.querySelector("#explorer-support").open);
 assert.ok(await page.locator("#feedbackForm").isVisible());
 await page.goto("http://nabd.test/academy-full.html#courses");
 await page.waitForFunction(()=>document.querySelector("#explorer-learning").open);
 const pathologyLink=page.locator('#courses a[href="pathology-course.html"]');
 assert.ok(await pathologyLink.isVisible());
 await pathologyLink.click();
 await page.waitForURL("**/pathology-course.html");
 assert.equal(await page.locator(".module").count(),5);
 assert.equal(await page.locator(".faq").count(),5);
 assert.ok(await page.locator(".status").textContent().then(x=>x.includes("has not been granted")));
 await page.locator(".module").nth(1).locator("summary").click();
 assert.ok(await page.locator(".module").nth(1).evaluate(el=>el.open));
 for(const width of [320,390,768,1280]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"Pathology overflow at "+width);}
 await page.setViewportSize({width:390,height:844});
 await page.goto("http://nabd.test/med-minute.html");
 assert.equal(await page.locator(".topic").count(),5);
 assert.equal(await page.locator(".topic .topic-photo").count(),5);
 assert.equal(await page.locator(".topic svg").count(),0);
 const topicImages=await page.locator(".topic .topic-photo").all();
 for(const img of topicImages){await img.scrollIntoViewIfNeeded();await img.evaluate(el=>el.decode());assert.ok(await img.evaluate(el=>el.naturalWidth===400&&el.naturalHeight===225));const src=await img.getAttribute("src");assert.ok(src.startsWith("assets/images/med-minute/")&&fs.statSync(src).size<10000);}
 assert.equal(new Set(await page.locator(".topic .topic-photo").evaluateAll(els=>els.map(e=>e.getAttribute("src")))).size,5);
 assert.equal(await page.locator(".topic .care.urgent").count(),2);
 assert.ok(await page.locator(".hero img").evaluate(img=>img.complete&&img.naturalWidth>0));
 assert.equal(await page.locator(".video-reference").count(),10);
 const arabicExpected={meningitis:"I6IFak9UW_E",asthma:"hIhmYcZGZLc",pcos:"k39KftzRO5M",orthostatic:"oD5VrHiSdyM",phantom:"DNDk64fT65I"};
 for(const [topic,id] of Object.entries(arabicExpected)){
   const ref=page.locator("#"+topic+' [data-language="ar"]');
   assert.equal(await ref.getAttribute("data-video"),id);
   const source=await ref.locator(".video-source").getAttribute("href");
   assert.equal(new URL(source).hostname,"altibbi.com");
 }
 assert.equal(await page.locator(".video-alternative").count(),3);
 assert.equal(await page.locator('.video-reference[data-language="ar"]').count(),5);
 assert.equal(await page.locator('.video-reference[data-language="en"]').count(),5);
 assert.equal(new Set(await page.locator(".video-reference").evaluateAll(els=>els.map(e=>e.dataset.video))).size,10);
 for(const topic of await page.locator(".topic").all()){
   assert.equal(await topic.locator('.video-languages [data-language="ar"]').count(),1);
   assert.equal(await topic.locator('.video-languages [data-language="en"]').count(),1);
 }
 assert.equal(await page.locator(".video-player iframe").count(),0);
 for(const video of await page.locator(".video-reference").all()){
   const id=await video.getAttribute("data-video");
   assert.match(id,/^[A-Za-z0-9_-]{11}$/);
   assert.equal(await video.locator(".video-external").getAttribute("href"),"https://www.youtube.com/watch?v="+id);
   await video.locator("summary").click();
   await video.locator("iframe").waitFor();
   assert.ok(await video.locator(".video-external").isVisible());
   const size=await video.locator("iframe").boundingBox();assert.ok(size.width>=200&&size.height>=200,JSON.stringify(size));
   assert.equal(await page.locator(".video-player iframe").count(),1);
   assert.equal(await video.locator("iframe").getAttribute("src"),"https://www.youtube-nocookie.com/embed/"+id+"?playsinline=1");
   await video.locator("summary").click();
   await video.locator("iframe").waitFor({state:"detached"});
 }
 const firstArabic=page.locator('#meningitis [data-language="ar"]');
 const firstEnglish=page.locator('#meningitis [data-language="en"]');
 await firstArabic.locator("summary").click();
 await firstArabic.locator("iframe").waitFor();
 await page.setViewportSize({width:320,height:844});
 const mobilePlayer=await firstArabic.locator("iframe").boundingBox();assert.ok(mobilePlayer.width>=200&&mobilePlayer.height>=200);
 await firstArabic.locator(".video-retry").click();
 assert.equal(await firstArabic.locator("iframe").getAttribute("src"),"https://www.youtube.com/embed/I6IFak9UW_E?playsinline=1");
 await firstArabic.locator(".video-retry").click();
 assert.equal(await firstArabic.locator("iframe").getAttribute("src"),"https://www.youtube-nocookie.com/embed/I6IFak9UW_E?playsinline=1");
 await page.setViewportSize({width:390,height:844});
 await firstEnglish.locator("summary").click();
 await firstEnglish.locator("iframe").waitFor();
 assert.equal(await page.locator(".video-player iframe").count(),1);
 assert.equal(await firstArabic.evaluate(el=>el.open),false);
 await firstEnglish.locator("summary").click();
 await firstEnglish.locator("iframe").waitFor({state:"detached"});
 for(const topic of await page.locator(".topic").all()){
   await topic.locator("details:not(.video-reference) > summary").click();
   assert.ok(await topic.locator(".care").isVisible());
   assert.ok(await topic.locator(".sources a").count()>0);
 }
 for(const width of [320,390,768,1280]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"Med Minute overflow at "+width);}
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({mobileBefore:before.height,mobileAfter:after.height,sections:after.sections.length,links:after.links.length,fields:after.fields.length}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
