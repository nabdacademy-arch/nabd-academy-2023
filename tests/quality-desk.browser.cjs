"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const base=process.env.NABD_TEST_URL||"http://127.0.0.1:8123/";
const fixture=`(()=>{const enabled=location.search.includes("fixture=authorized");
const query={select(){return this},eq(){return this},order(){return this},in(){return this},limit:async()=>({data:[]}),maybeSingle:async()=>({data:{user_id:"fixture-dir"}})};
const client={auth:{getUser:async()=>({data:{user:enabled?{id:"fixture-dir",email:"fixture@example.invalid"}:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},rpc:async()=>({data:{enabled:false}}),from:()=>query};window.supabase={createClient:()=>client};})();`;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:["--no-sandbox"]});
 try{for(const width of [320,390,1440]){
  const p=await b.newPage({viewport:{width,height:850},reducedMotion:"reduce"});
  await p.route("**/*",r=>r.request().url().startsWith(base)?r.continue():r.request().url().includes("cdn.jsdelivr.net/npm/@supabase/")?r.fulfill({body:fixture,contentType:"application/javascript"}):r.abort());
  await p.goto(new URL("quality-exams.html",base).href);
  assert.equal(await p.locator("#quality-desk").isVisible(),false);
  await p.goto(new URL("quality-exams.html?fixture=authorized",base).href);
  await p.locator("#quality-desk").waitFor();
  const actual=await p.locator(".quality-desk-actions a").evaluateAll(a=>a.map(a=>[a.hash,!!document.querySelector(a.hash)]));
  assert.deepEqual(actual,["#ql-manage","#ql-smart-exam","#ql-builder","#ql-paper-import","#ql-preview","#ql-proctor-panel"].map(x=>[x,true]));
  assert.equal(await p.evaluate(()=>{const b=document.querySelector("#quality-desk").getBoundingClientRect();return b.left>=0&&b.right<=innerWidth&&document.querySelector(".quality-desk-actions").scrollWidth<=document.querySelector(".quality-desk-actions").clientWidth+2}),true);
  await p.locator('.quality-desk-actions a[href="#ql-manage"]').click();
  assert.equal(new URL(p.url()).hash,"#ql-manage");
  await p.locator("#quality-desk-extras summary").click();
  await p.locator("#quality-desk-tools .nx-workspace").waitFor();
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"Entire quality page fits the viewport");
  await p.close();
  console.log("Quality desk: authorized-only local navigation at "+width+"px");
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
