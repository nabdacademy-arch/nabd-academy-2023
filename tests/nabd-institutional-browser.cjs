"use strict";
const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"..");
const url=page=>pathToFileURL(path.join(root,page)).href;
const results=[];
async function main(){
 const browser=await chromium.launch({headless:true});
 try{
  for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
   const page=await browser.newPage({viewport,locale:"ar-PS"});
   const errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.goto(url("academy-directory.html"),{waitUntil:"domcontentloaded"});
   await page.locator("#directoryGrid a:visible").first().waitFor({state:"visible"});
   assert.equal(await page.locator("#directoryGrid a:visible").count(),10,"Essential view should be short");
   assert.equal(await page.locator('a[href$="/admin.html"]:visible').count(),0,"Staff tools must not clutter essential list");
   await page.fill("#directorySearch","research");
   assert.ok(await page.locator("#directoryGrid a:visible").count()>=3,"Global search must span groups");
   const studentPortal=page.locator('#directoryGrid a[href$="/portal.html"]');
   for(const query of ["grades   portal", "الطَّالِب   بوابة", "grades بوابة", "PORTAL\tgrades"]){
    await page.fill("#directorySearch",query);
    assert.ok(await studentPortal.isVisible(),"Portal matches all search terms: "+query);
   }
   await page.fill("#directorySearch","grades no-such-service");
   assert.ok(await page.locator("#directoryEmpty").isVisible(),"Every term must match");
   await page.fill("#directorySearch","");
   assert.equal(await page.locator("#directoryGrid a:visible").count(),10,"Clearing search restores essentials");
   await page.fill("#directorySearch","not-a-matching-academy-service");
   assert.equal(await page.locator("#directoryEmpty").isVisible(),true);
   await page.click('[data-filter="management"]');
   assert.ok(await page.locator("#directoryGrid a:visible").count()>=5);
   assert.equal(await page.locator(".directory-item-restricted:visible").count()>=5,true);
   const ops=page.locator('[data-filter="management"]');
   const paths=()=>page.locator('#directoryGrid a:visible').evaluateAll(links=>links.map(link=>link.href));
   const managementPaths=await paths();
   // Wait for the shared language observer to arm. Reassigning the same language
   // keeps the directory local state intact and proves the observer is persisting.
   await page.waitForFunction(()=>{
    const lang=document.documentElement.lang;
    if(window.__directoryObserverProbe && localStorage.getItem("nabd_lang")===lang) return true;
    window.__directoryObserverProbe=true;
    localStorage.removeItem("nabd_lang");
    document.documentElement.setAttribute("lang",lang);
    return false;
   });
   await page.click("#directoryLang");
   assert.equal(await page.locator("html").getAttribute("lang"),"en");
   assert.equal(await page.locator("html").getAttribute("dir"),"ltr");
   assert.match(await page.locator("#directoryHeading").textContent(),/Management|Operations/);
   assert.equal(await ops.getAttribute("aria-pressed"),"true");
   assert.deepEqual(await paths(),managementPaths,"Switching language must retain the selected operation cards");
   await page.click("#directoryLang");
   assert.equal(await page.locator("#directoryHeading").textContent(),"الإدارة والتشغيل");
   assert.equal(await ops.getAttribute("aria-pressed"),"true");
   assert.deepEqual(await paths(),managementPaths);
   await page.click('[data-filter="all"]');
   assert.equal(await page.locator("#directoryGrid a:visible").count(),47);
   assert.equal(await page.locator('#directoryGrid a[href$="/next-generation/index.html"]:visible').count(),1);
   const width=await page.evaluate(()=>({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
   assert.ok(width.scroll<=width.client+2,"Directory must not overflow: "+JSON.stringify(width));
   assert.deepEqual(errors,[],"Directory scripts must not crash");
   results.push({page:"academy-directory.html",viewport,cards:47,errors});
   await page.close();
  }
  for(const pagePath of ["academy.html","scholarships.html","portal.html","atlas/index.html","admin.html"]){
   const page=await browser.newPage({viewport:{width:390,height:844}});
   await page.goto(url(pagePath),{waitUntil:"domcontentloaded"});
   const launcher=page.locator("#nabdInstitutionalLauncher");
   await launcher.waitFor({state:"visible",timeout:12000});
   assert.equal(await launcher.getAttribute("aria-expanded"),"false");
   await launcher.click();
   await page.locator("#nabdInstitutionalPanel").waitFor({state:"visible"});
   assert.equal(await launcher.getAttribute("aria-expanded"),"true");
   assert.equal(await page.locator(".nabd-institutional-link:visible").count(),10,"Only essential shortcuts should be visible by default");
   await page.locator(".nabd-institutional-mode").nth(1).click();
   assert.equal(await page.locator(".nabd-institutional-link:visible").count(),47,"All services reveals the full catalog");
   await page.locator(".nabd-institutional-mode").nth(0).click();
   assert.equal(await page.locator(".nabd-institutional-link:visible").count(),10,"Essentials returns to the compact view");
   await page.fill(".nabd-institutional-search","Motivation");
   assert.equal(await page.locator('.nabd-institutional-link[href$="/motivation-studio.html"]').isVisible(),true);
   assert.equal(await page.locator('.nabd-institutional-link[href$="/admin.html"]').isVisible(),false);
   await page.keyboard.press("Escape");
   assert.equal(await page.locator("#nabdInstitutionalPanel").isVisible(),false);
   assert.equal(await launcher.getAttribute("aria-expanded"),"false");
   results.push({page:pagePath,navigation:"passed"});
   await page.close();
  }
  // The section finder operates on existing tab buttons without needing credentials.
  const adminPage=await browser.newPage({viewport:{width:390,height:844}});
  await adminPage.goto(url("admin.html"),{waitUntil:"domcontentloaded"});
  const initialTabs=await adminPage.evaluate(()=>[...document.querySelectorAll("#app .tabs [data-tab]")].filter(n=>!n.hidden).map(n=>n.dataset.tab).sort());
  assert.deepEqual(initialTabs,["hopeScholarship","overview","students","enrollments","os-admin-suite","executiveTasks","consultations","eventRegistrations"].sort(),"Essential navigation must retain the approved modules, including Hope Scholarship and event registrations");
  const allCount=await adminPage.evaluate(()=>{
   const area=document.getElementById("nabdAdminCategory");
   area.value="all";area.dispatchEvent(new Event("change",{bubbles:true}));
   return [...document.querySelectorAll("#app .tabs [data-tab]")].filter(n=>!n.hidden).length;
  });
  assert.ok(allCount>=17,"Director must still access every original module");
  const searchCount=await adminPage.evaluate(()=>{
   const search=document.getElementById("nabdAdminSearch");
   search.value="شهادات";search.dispatchEvent(new Event("input",{bubbles:true}));
   return [...document.querySelectorAll("#app .tabs [data-tab]")].filter(n=>!n.hidden).length;
  });
  assert.ok(searchCount>=1&&searchCount<allCount,"Arabic module search must filter the full list");
  await adminPage.close();
  const studentPage=await browser.newPage({viewport:{width:390,height:844}});
  await studentPage.goto(url("portal.html"),{waitUntil:"domcontentloaded"});
  assert.equal(await studentPage.locator("details.portal-more-actions").count(),1);
  const studentLinks=await studentPage.locator("details.portal-more-actions .portal-more-links a").evaluateAll(links=>links.map(link=>link.getAttribute("href")).sort());
  assert.deepEqual(studentLinks,["academy.html","index.html#courses","learning/","lecturers.html","nabd-campus.html#student-navigation","university-os.html"]);
  assert.equal(await studentPage.locator("#logoutButton").count(),1);
  await studentPage.close();
  const facultyPage=await browser.newPage({viewport:{width:390,height:844}});
  await facultyPage.goto(url("lecturers.html"),{waitUntil:"domcontentloaded"});
  assert.equal(await facultyPage.locator("#studio-workspace .nabd-faculty-shortcuts a").count(),2);
  await facultyPage.close();
 }finally{await browser.close();}
 console.log(JSON.stringify(results));
}
main().catch(e=>{console.error(e);process.exitCode=1});
