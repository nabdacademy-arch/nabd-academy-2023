const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base=process.env.SEI_TEST_URL || "http://127.0.0.1:8768/scientific-evidence/";
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
 const page=await browser.newPage({viewport,acceptDownloads:true});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 const response=await page.goto(base,{waitUntil:"domcontentloaded"});assert.equal(response.status(),200);
 await page.locator(".reference-hero").evaluate(img=>img.decode());
 assert.ok(await page.locator(".reference-hero").evaluate(img=>img.naturalWidth>0));
 assert.equal(await page.locator(".cap").count(),4);
 assert.equal(await page.locator(".preview-grid>article").count(),4);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.getByRole("link",{name:"Launch Evidence Observatory"}).click();
 await page.waitForFunction(()=>document.querySelector("#ni").textContent==="PASS");
 assert.equal(await page.locator("#ns").textContent(),"3");
 assert.equal(await page.locator("#ne").textContent(),"3");
 assert.equal(await page.locator("#nr").textContent(),"1");
 await page.locator("#filter").fill("no empirical result");assert.equal(await page.locator("#evidence article").count(),1);
 await page.locator("#filter").fill("");
 await page.locator("#reviews select").selectOption("needs-expert");
 await page.locator("#reviews textarea").fill("Synthetic browser verification");
 const dl=page.waitForEvent("download");await page.locator("#export").click();assert.equal((await dl).suggestedFilename(),"nabd-review.json");
 await page.locator("#file").setInputFiles({name:"invalid.json",mimeType:"application/json",buffer:Buffer.from('{"schema":"invalid"}')});
 await page.waitForFunction(()=>document.querySelector("#status").textContent==="Import rejected");
 await page.locator("#demo").click();await page.waitForFunction(()=>document.querySelector("#ni").textContent==="PASS");
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.deepEqual(errors,[]);await page.close();console.log("PASS browser "+viewport.width+"px: navigation, SHA-256 demo, filtering, review download, malformed bundle rejection, responsive layout");
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
