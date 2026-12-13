"use strict";
const assert = require("node:assert/strict");
const {chromium} = require("playwright");
const base = process.env.NABD_GRANTS_TEST_ORIGIN || "http://127.0.0.1:8138";
const mock = `
  const result = data => ({data,error:null});
  const permitted = !location.search.includes("denied");
  let user = null, callback;
  window.nabdGrantFixtureWriteCount=0;
  const rows=[
    {id:"one",title:"مِنحة جامعة القاهرة",description:"فرصة تمويل للدراسة",application_url:"https://example.invalid/apply",status:"published",published_at:"2026-11-01"},
    {id:"two",title:"منحة الأبحاث الجامعية",description:"فرصة بحثية سابقة",application_url:"https://example.invalid/research",status:"archived",published_at:"2026-10-01"}
  ];
  window.supabase={createClient:(url,key,settings)=>{
    if(settings.auth.storageKey!=="nabd-scholarships-manager-auth-v1")throw new Error("wrong session");
    return {
      auth:{
        getUser:async()=>result({user}),
        signInWithPassword:async()=>{user={id:"staff-fixture",email:"staff@example.invalid"};return result({user});},
        signOut:async()=>{user=null;callback?.("SIGNED_OUT",null);return result(null);},
        onAuthStateChange:fn=>{callback=fn;}
      },
      from(table){
        const q={select:()=>q,eq:(field,value)=>{if(field==="published_by"&&value!=="staff-fixture")throw Error("unexpected publisher");return q;},order:()=>q,
          maybeSingle:async()=>result({active:permitted}),limit:async()=>result(rows),
          update:()=>{window.nabdGrantFixtureWriteCount++;throw Error("write forbidden");},
          insert:()=>{window.nabdGrantFixtureWriteCount++;throw Error("write forbidden");}};
        if(!["nabd_scholarship_publishers","nabd_scholarship_opportunities"].includes(table))throw Error(table);
        return q;
      }
    };
  }};
`;
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
  try {
    for(const width of [320,390,720,1440]){
      const page=await browser.newPage({viewport:{width,height:900}});
      await page.addInitScript({content:mock});
      await page.route("**/*",r=>r.request().url().startsWith(base)?r.continue():r.abort());
      page.setDefaultTimeout(6000);
      await page.goto(base+"/scholarship-manager.html");
      const desk=page.locator("#sch-dashboard"), login=page.locator("#sch-login-panel");
      assert.equal(await desk.isVisible(),false);
      assert.equal(await login.isVisible(),true);
      async function signIn(){
        await page.locator("#sch-email").fill("staff@example.invalid");
        await page.locator("#sch-password").fill("test-pass-not-real");
        await page.locator("#sch-login-button").click();
      }
      await signIn();
      await desk.waitFor();
      const posts=page.locator("#sch-managed-posts .sch-manage-item");
      await posts.nth(1).waitFor();
      assert.equal(await page.locator("html").evaluate(e=>e.scrollWidth<=innerWidth),true);
      assert.equal(await page.locator(".grants-tools").evaluate(e=>e.open),false);
      assert.equal(await page.locator("#grants-desk-tools .nx-workspace").count(),1);
      await page.selectOption("#grants-record-state","archived");
      assert.match(await page.locator("#sch-managed-posts .sch-manage-item:visible").innerText(),/الأبحاث/);
      await page.fill("#grants-record-search","القاهرة");
      assert.equal(await page.locator("#grants-record-empty").isVisible(),true);
      await page.selectOption("#grants-record-state","published");
      assert.match(await page.locator("#sch-managed-posts .sch-manage-item:visible").innerText(),/القاهرة/);
      await page.locator("#sch-title").fill("مسودة الاختبار");
      await page.getByRole("button",{name:"تعديل",exact:true}).first().click();
      assert.match(await page.locator("#sch-title").inputValue(),/القاهرة/);
      await page.locator("#sch-cancel-edit").click();
      assert.equal(await page.locator("#sch-title").inputValue(),"مسودة الاختبار");
      if(process.env.NABD_GRANTS_SCREENSHOT && width===390) {
        await page.evaluate(()=>window.scrollTo(0,0));
        await page.screenshot({path:process.env.NABD_GRANTS_SCREENSHOT});
      }
      await page.locator("#sch-logout").click();
      assert.equal(await desk.isVisible(),false);
      assert.equal(await posts.count(),0);
      assert.equal(await page.locator("#grants-record-search").inputValue(),"");
      assert.equal(await page.evaluate(()=>window.nabdGrantFixtureWriteCount),0);
      if(width===390){
        await page.goto(base+"/scholarship-manager.html?denied=1");
        await signIn();
        await page.locator("#sch-auth-status").getByText(/غير مخوّل/).waitFor();
        assert.equal(await desk.isVisible(),false);
        assert.equal(await posts.count(),0);
      }
      await page.close();
      console.log("PASS scholarships manager:",width);
    }
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
