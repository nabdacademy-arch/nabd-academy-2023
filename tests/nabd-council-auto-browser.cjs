"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),{chromium}=require("playwright");
const base=process.env.NABD_TEST_URL||"http://127.0.0.1:8123/";
const admin=fs.readFileSync(path.join(__dirname,"..","admin.html"),"utf8");
const panel=admin.match(/<details id="councilRelayAdmin"[^>]*>[\s\S]*?<\/details>/)?.[0];
const script=admin.match(/<script defer src="assets\/js\/nabd-admin-council-launcher\.js[^>]*><\/script>/)?.[0];
assert.ok(panel&&script);
assert.ok(admin.indexOf('<main id="app"')<admin.indexOf(panel)&&admin.indexOf(panel)<admin.indexOf("</main>"));
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
 try{
  for(const width of [390,1440]){
   const page=await browser.newPage({viewport:{width,height:900},serviceWorkers:"block"});page.setDefaultTimeout(10000);
   await page.route("**/*",route=>route.request().url().startsWith(base)?route.continue():route.abort());
   await page.route(base+"admin-launcher-fixture.html",route=>route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>.hidden{display:none}</style><main id="app" class="hidden">'+panel+'</main>'+script}));
   await page.addInitScript(()=>{
    window.__calls=[];
    window.supabase={createClient:()=>({
     auth:{getUser:async()=>({data:{user:{id:"auto-fixture-admin"}},error:null}),onAuthStateChange:()=>{}},
     rpc:async name=>({data:{authorized:name==="nabd_agent_admin_info"},error:null}),
     functions:{invoke:async(name,options)=>{window.__calls.push({name,options});throw new Error("Must not invoke CORTEX automatically");}}
    })};
   });
   await page.goto(base+"admin-launcher-fixture.html");
   assert.equal(await page.locator("#councilRelayFrameSlot iframe").count(),0,"not mounted behind admin gate");
   await page.evaluate(()=>document.querySelector("#app").classList.remove("hidden"));
   const summary=page.locator("#councilRelayAdmin summary"),frame=page.frameLocator("#councilRelayFrameSlot iframe");
   await summary.click();await frame.locator("#pilot-workspace").waitFor();
   assert.equal(await frame.locator("html").getAttribute("data-director-embed"),"");
   const owner=label=>frame.locator("#pilot-owner").filter({hasText:label}).waitFor();
   const status=state=>frame.locator('#pilot-auto-status[data-state="'+state+'"]').waitFor();
   const start=()=>frame.locator("#pilot-auto-start").click();
   const action=a=>frame.locator('[data-pilot-action="'+a+'"]').click();
   await owner("الأكاديمي");await start();await status("running");
   await frame.locator("#pilot-auto-stop").click();await status("manual");
   await new Promise(resolve=>setTimeout(resolve,1100));await owner("الأكاديمي");
   await start();await status("evidence");await owner("الأكاديمي");
   await action("attach");await start();await status("approval");await owner("المسؤول البشري");
   assert.equal(await frame.locator("#pilot-auto-start").isDisabled(),true);
   assert.equal(await frame.locator('[data-pilot-action="human"]').count(),1,"approval is not automatic");
   const child=page.frames().find(f=>f.url().includes("council-ai-pilot"));
   assert.deepEqual(await child.evaluate(()=>window.__calls),[]);
   await action("human");await owner("اكتملت");
   await frame.locator("#pilot-scenario").selectOption("ready");await frame.locator("#pilot-start").click();
   await start();await status("running");await summary.click();
   await page.locator("#councilRelayFrameSlot iframe").waitFor({state:"detached"});
   await summary.click();await frame.locator("#pilot-workspace").waitFor();await owner("الأكاديمي");await status("idle");
   await page.evaluate(()=>document.querySelector("#app").classList.add("hidden"));
   await page.locator("#councilRelayFrameSlot iframe").waitFor({state:"detached"});
   await page.close();console.log("PASS manager controls, immediate stop, evidence and approval gates, frame teardown at "+width+"px");
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
