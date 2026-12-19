"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const fs=require("node:fs");
const base=process.env.NABD_TEST_URL||"http://127.0.0.1:8123/";
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
 try {
  for(const width of [320,390,720,980,1440]){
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
   await page.evaluate(()=>document.fonts.ready.then(()=>true));
   const heroGeometry=await page.evaluate(()=>{
    const hero=document.querySelector("#neo-welcome");
    const box=selector=>{const r=hero.querySelector(selector).getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right};};
    return {image:box(".uni-hero-photo img"),title:box("#neo-h1"),action:box(".ed-secondary"),height:innerHeight};
   });
   assert.ok(heroGeometry.title.top>=0&&heroGeometry.action.bottom<=heroGeometry.height,"Mission and pathways action fit in the first viewport at "+width+"px: "+JSON.stringify(heroGeometry));
   if(width<=900) assert.ok(heroGeometry.image.top>=heroGeometry.action.bottom,"Small screens start with the message and action, then the photograph");
   else assert.ok(heroGeometry.image.right<heroGeometry.title.left||heroGeometry.image.left>heroGeometry.title.right,"Desktop aligns the campus photograph alongside the mission");
   await snap("home");
   const trigger=page.locator("#neoPortals summary"), portals=page.locator("#neoPortalPanel");
   await trigger.waitFor();
   assert.equal(await portals.isVisible(),false,"Portal panel must not clutter the default homepage");
   await trigger.focus(); await page.keyboard.press("Enter");
   await portals.waitFor();
   assert.deepEqual(await portals.locator("a").evaluateAll(links=>links.map(a=>a.getAttribute("href"))),
    ["portal.html","research-news.html","scholarships.html","verify-certificate.html","login-portals.html"]);
   await within("Portals disclosure");
   const panelBox=await portals.boundingBox();
   assert.ok(panelBox.x>=0&&panelBox.x+panelBox.width<=width+1&&panelBox.height<420,"Compact portal panel fits viewport");
   await page.waitForFunction(()=>[...document.querySelectorAll("#neoPortalPanel img")].every(img=>img.complete&&img.naturalWidth>0));
   await page.keyboard.press("Tab");
   assert.equal(await page.evaluate(()=>document.activeElement.getAttribute("href")),"portal.html");
   await snap("home-portal-menu");
   await page.keyboard.press("Escape");
   await portals.waitFor({state:"hidden"});
   assert.equal(await trigger.evaluate(el=>el===document.activeElement),true,"Escape returns focus to NABD Portals");
   if(width===390||width===1440){
    await page.locator("#neoLang").click(); await page.locator('[data-home-lang="en"]').click(); await lang("en");
    await trigger.click(); await portals.waitFor();
    assert.equal((await trigger.innerText()).trim(),"NABD Portals");
    assert.equal(await portals.locator("a").first().innerText(),"Student Portal\nCourses and exams");
    await within("English portal menu");
    await portals.locator('a[href="research-news.html"]').click();
    await page.waitForURL("**/research-news.html");
    await page.goto(base); await lang("en");
    if(width===390){
     await page.locator("#neoLang").click(); await page.locator('[data-home-lang="fr"]').click();
     await page.waitForFunction(()=>document.documentElement.lang==="fr");
     await trigger.click(); await portals.waitFor();
     assert.equal((await trigger.innerText()).trim(),"Portails NABD");
     assert.match(await portals.innerText(),/Vérifier un certificat/);
     await page.keyboard.press("Escape"); await portals.waitFor({state:"hidden"});
    }
    await page.locator("#neoLang").click(); await page.locator('[data-home-lang="ar"]').click(); await lang("ar");
   }

   for(const image of await page.locator(".uni-specialty-photo,.uni-discovery-photo").all()){
    await image.scrollIntoViewIfNeeded();
    await page.waitForFunction(el=>el.complete&&el.naturalWidth>0,await image.elementHandle());
   }
   await within("Photographic academic sections");
   const discovery=await page.evaluate(()=>{
    const root=document.querySelector(".neo-news-pair");
    const cards=[...root.querySelectorAll(":scope > section")];
    const box=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom};};
    return {cards:cards.map(box),covers:cards.map(c=>box(c.querySelector(".uni-discovery-cover"))),buttons:cards.map(c=>box(c.querySelector(".sch-home-head > a"))),emblems:root.querySelectorAll(".uni-discovery-emblem").length,feeds:root.querySelectorAll("[data-research-home],[data-scholarship-home]").length};
   });
   assert.equal(discovery.emblems,2,"Both cards have editorial emblems");
   assert.equal(discovery.feeds,2,"Live research and scholarships feeds remain available");
   if(width>780){
    assert.ok(Math.abs(discovery.cards[0].y-discovery.cards[1].y)<2,"Desktop panels align at the top without forcing equal heights");
    assert.ok(Math.abs(discovery.covers[0].h-discovery.covers[1].h)<2,"Equal photo heights");
    assert.ok(Math.abs(discovery.buttons[0].y-discovery.buttons[1].y)<3,"Aligned primary links");
   }else{
    assert.ok(discovery.cards[1].y>=discovery.cards[0].bottom,"Narrow screens stack both editorial cards");
   }
   await page.locator(".uni-discovery-heading").scrollIntoViewIfNeeded();
   await snap("research-scholarships");
   if([320,390,1440].includes(width)){
    assert.equal(await page.locator("#neo-home-more").evaluate(el=>el.open),false,"Secondary services are collapsed by default");
    assert.equal(await page.locator(".ed-main .neo-hero-buttons a").count(),2,"Two primary hero actions");
    assert.equal(await page.locator("#nabd-sei-home-entry").count(),1,"Independent SEI entry");
    assert.equal(await page.locator("#nabd-sei-home-entry").getAttribute("href"),"scientific-evidence/");
    assert.ok(await page.locator("#nabd-sei-home-entry").isVisible());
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
    assert.ok((await image.evaluate(img=>new URL(img.currentSrc).pathname)).endsWith(width<=700?"nabd-interior-campus-540.webp":"nabd-interior-campus.webp"),"Responsive photo source");
    assert.deepEqual(await page.locator(".ni-hub-cards a").evaluateAll(links=>links.map(link=>link.getAttribute("href"))),["portal.html","research-news.html","scholarships.html","verify-certificate.html"]);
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
   }
   // Load unequal, realistic feeds through the actual public renderers. The
   // empty-state checks alone cannot catch a collapsed first carousel track.
   await page.route("**/assets/js/supabase-client.js?*",route=>route.fulfill({
    contentType:"application/javascript",
    body:`window.nabdSupabase={from(table){
      const row=id=>({id,title:id===1?"فرصة دراسية لطلبة العلوم الصحية في العام الأكاديمي المقبل":
        "An editorial example with a longer headline for small-screen layout verification",description:(id===1?"منحة دكتوراه بتمويل كامل. ":"منحة ماجستير بتمويل جزئي. ")+"تعريف بالفرصة والمواعيد وشروط التقديم. ".repeat(8),
        abstract:"Summary for the layout fixture. ".repeat(20),author_name:"Sample researcher",pdf_path:"fixture.pdf",
        application_url:"https://example.org/application",published_at:"2026-11-"+(19-id)});
      const q={select:()=>q,eq:()=>q,order:()=>q,limit:async()=>({
        data:table==="nabd_research_papers"?(location.pathname.endsWith("research-news.html")?[row(1),row(2)]:[row(2)]):[row(1),row(2),row(3)],error:null})};return q;
    }};`
   }));
   await page.goto(base);
   const grants=page.locator("[data-scholarship-home] .sch-card");
   await grants.nth(2).waitFor();
   assert.equal(await page.locator("[data-research-home] .sch-card").count(),1);
   const published=await page.evaluate(()=>Array.from(document.querySelectorAll(".neo-news-pair>section"),section=>{
    const track=section.querySelector(".sch-grid");
    const cards=[...track.querySelectorAll(".sch-card")].map(el=>el.getBoundingClientRect());
    const footer=section.querySelector(".sch-btn--muted").getBoundingClientRect();
    const box=track.getBoundingClientRect();
    return {trackWidth:track.clientWidth,trackHeight:track.clientHeight,
      slideWidths:cards.map(r=>r.width),slideHeights:cards.map(r=>r.height),footerGap:footer.top-box.bottom};
   }));
   for(const panel of published){
    assert.ok(panel.slideWidths.every(w=>Math.abs(w-panel.trackWidth)<=2),"Every published slide fills one track: "+JSON.stringify(panel));
    assert.ok(panel.trackHeight<400&&Math.max(...panel.slideHeights)<400&&panel.footerGap<100,
      "Published cards and their footer must not leave excessive space: "+JSON.stringify(panel));
   }
   const next=page.locator("#nabd-scholarships-news .neo-news-controls button").last();
   await next.click();
   await page.waitForFunction(()=>{const t=document.querySelector("[data-scholarship-home]"),card=t.querySelectorAll(".sch-card")[1];return Math.abs(card.getBoundingClientRect().left-t.getBoundingClientRect().left)<3});
   assert.equal(await grants.nth(1).locator("a").getAttribute("href"),"https://example.org/application");
   await within("Published discovery feeds");
   const artwork=async()=> {
    await page.waitForFunction(()=>document.querySelector(".ni-public-art img")?.naturalWidth>0);
    const shape=await page.evaluate(()=>{
      const hero=document.querySelector(".sch-hero").getBoundingClientRect();
      const image=document.querySelector(".ni-public-art").getBoundingClientRect();
      const copy=document.querySelector(".ni-public-copy").getBoundingClientRect();
      return {hero:hero.height,image:image.height,below:image.top>=copy.bottom-2};
    });
    assert.ok(shape.hero<550&&shape.image>=100,"Compact hero with loaded artwork");
    assert.equal(shape.below,width<=760,"Artwork stacks below copy only on narrow screens");
   };
   await page.goto(new URL("research-news.html",base).href);
   await page.locator("[data-research-list] article").nth(1).waitFor();
   await artwork(); await within("Public research");
   await page.selectOption("#res-order","old");
   assert.match(await page.locator("[data-research-list] h3").first().innerText(),/editorial/);
   await page.fill("#res-search","فرصة");
   assert.equal(await page.locator("[data-research-list] article").count(),1);
   assert.equal(await page.locator("[data-research-list] .res-read-btn").count(),1);
   await snap("interior-research");
   await page.goto(new URL("scholarships.html",base).href);
   await page.locator("[data-scholarship-list] article").nth(2).waitFor();
   await artwork(); await within("Public scholarships");
   await page.selectOption("#sch-degree","doctorate");
   await page.selectOption("#sch-funding","full");
   assert.equal(await page.locator("[data-scholarship-list] article").count(),1);
   assert.equal(await page.locator("[data-scholarship-list] article a").getAttribute("href"),"https://example.org/application");
   await page.selectOption("#sch-funding","partial");
   assert.equal(await page.locator("[data-scholarship-list] article").count(),0);
   assert.match(await page.locator("[data-scholarship-list]").innerText(),/لا توجد نتائج/);
   await snap("interior-scholarships");
   await page.unroute("**/assets/js/supabase-client.js?*");
   await page.route("**/assets/js/supabase-client.js?*",route=>route.fulfill({
    contentType:"application/javascript",
    body:`const result=data=>({data,error:null}); const student={id:"visual-fixture",email:"fixture@example.invalid"};
    const found=location.search.includes("student=fixture")?student:null;
    window.nabdSupabase={auth:{getSession:async()=>result({session:found?{user:found}:null}),getUser:async()=>result({user:found}),signOut:async()=>result(null),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
      courses:[
        {id:"anatomy",slug:"general-anatomy",title_ar:"التشريح العام",title_en:"General Anatomy",status:"active"},
        {id:"physiology",slug:"physiology",title_ar:"علم وظائف الأعضاء",title_en:"Physiology",status:"active"},
        {id:"pathology",slug:"pathology",title_ar:"علم الأمراض",title_en:"Pathology",status:"active"}
      ],
      enrollments:[
        {course_id:"pathology",status:"pending",progress_percent:0},
        {course_id:"physiology",status:"completed",progress_percent:100},
        {course_id:"anatomy",status:"active",progress_percent:42},
        {course_id:"outside",status:"active",progress_percent:99}
      ],
      from(table){const data=table==="profiles"?{id:student.id,role:"student",full_name:"Fixture Student"}:table==="nabd_student_academic_paths"?{major_code:"medicine",academic_year:2}:table==="courses"?this.courses:table==="enrollments"?this.enrollments:[];
        const q={select:()=>q,eq:()=>q,order:()=>q,limit:()=>q,in:()=>q,maybeSingle:async()=>result(data),single:async()=>result(data),then:resolve=>Promise.resolve(result(data)).then(resolve)};return q;},
      rpc:async()=>result([])};`
   }));
   await page.goto(new URL("portal.html",base).href);
   await page.locator("#signInForm").waitFor();
   assert.equal(await page.locator("#dashboardSection").isVisible(),false);
   assert.equal(await page.locator("#studentContinueText").innerText(),"");
   await page.goto(new URL("portal.html?student=fixture",base).href);
   await page.locator("#dashboardSection.active").waitFor();
   assert.equal(await page.locator(".nabd-gate--student").isVisible(),false);
   assert.match(await page.locator("#studentName").innerText(),/Fixture Student/);
   const h1=await page.locator(".dashboard-hero h1").boundingBox();
   assert.ok(h1.width>=180 && h1.height<155, "Welcome heading must not collapse into a tall column: "+JSON.stringify(h1));
   await page.waitForFunction(()=>document.querySelector(".ni-student-photo img")?.naturalWidth>0);
   await within("Authenticated student workspace"); await snap("interior-student");
   assert.equal(await page.locator("#studentContinueLink").getAttribute("href"),"course.html?id=general-anatomy");
   assert.equal(await page.locator("#studentContinueValue").getAttribute("value"),"42");
   assert.equal(await page.locator("#studentCourses .student-course-card").count(),3,"unscoped course must not appear");
   assert.equal(await page.locator("#student-extra-tools").evaluate(el=>el.open),false);
   await page.locator("#student-extra-tools summary").click();
   await page.locator("#student-nexus-mount .nx-workspace").waitFor();
   await page.locator("#student-extra-tools summary").click();
   await page.selectOption("#studentCourseState","complete");
   assert.equal(await page.locator("#studentCourses [data-study-state]:visible").count(),1);
   assert.match(await page.locator("#studentCourses [data-study-state]:visible").innerText(),/Physiology|علم وظائف الأعضاء/);
   await page.selectOption("#studentCourseState","all");
   const original=await page.locator("#studentCourses [data-study-state=progress] .nsc-classroom").elementHandle();
   await page.fill("#studentCourseQuery","التَّشريح");
   assert.equal(await page.locator("#studentCourses [data-study-state]:visible").count(),1);
   assert.equal(await page.evaluate(node=>node.isConnected,original),true,"Filtering preserves the classroom and its listeners");
   await page.fill("#studentCourseQuery","no matching title");
   assert.equal(await page.locator("#studentCourses [data-study-state]:visible").count(),0);
   await page.fill("#studentCourseQuery","");
   const before=(await page.locator("html").getAttribute("lang"));
   await page.locator("#portalLangBtn").click();
   await page.waitForFunction(old=>document.documentElement.lang!==old,before);
   assert.match(await page.locator("#studentContinueText").innerText(),before==="ar"?/General Anatomy/:/التشريح العام/);
   await within("Filtered and translated student workspace");
   if(width===390){
    await page.locator("#logoutButton").click();
    assert.equal(await page.locator("#dashboardSection").isVisible(),false);
    assert.equal(await page.locator("#studentContinueText").textContent(),"");
    assert.equal(await page.locator("#studentContinueLink").getAttribute("href"),"#student-course-section");
   }
   await page.close(); console.log("PASS responsive homepage and published discovery feeds at "+width+"px");
  }
 } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
