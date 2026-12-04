// Connects the actual director and public pages to disposable Postgres via a local RPC adapter.
const fs=require("node:fs"),assert=require("node:assert/strict");
const {chromium}=require("playwright");
const {PGlite}=require(process.env.NABD_PGLITE_PATH||"@electric-sql/pglite");
const src=fs.readFileSync("supabase/migrations/20261204113000_nabd_event_registration_links.sql","utf8");
const root=process.env.NABD_TEST_ORIGIN||"http://127.0.0.1:8910/";
const owner="10000000-0000-0000-0000-000000000001";
const fixture=`window.supabase={createClient:()=>{
 const isAdmin=location.pathname.endsWith("admin.html"),u={id:"${owner}",email:"test@invalid"};
 return {
 auth:{
 getSession:async()=>({data:{session:isAdmin?{user:u}:null}}),getUser:async()=>({data:{user:isAdmin?u:null}}),
 onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),
 signOut:async()=>({error:null})},
 from(table){return {select(){return this},eq(){return this},order(){return this},limit(){return this},
 maybeSingle:async()=>({data:table==="profiles"?{role:"admin",full_name:"مدير تجريبي"}:null,error:null}),
 then(ok){return Promise.resolve({data:[],error:null}).then(ok)}}},
 rpc:(name,params)=>window.testRpc(isAdmin,name,params)
 };
}};`;
const order={
 nabd_event_director_list:["p_offset"],
 nabd_event_director_save_v2:["p_id","p_revision","p_title","p_speaker","p_purpose","p_summary","p_schedule","p_capacity","p_action","p_show_in_moodle","p_urgent_in_moodle"],
 nabd_event_director_change:["p_id","p_revision","p_action"],
 nabd_event_director_signups:["p_id","p_before"],
 nabd_event_public_details:["p_token"],
 nabd_event_public_signup:["p_token","p_request","p_name_ar","p_name_en","p_major","p_year","p_academy","p_founder","p_benefit"]
};
(async()=>{
 const sql=new PGlite();
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"],headless:true});
 try{
  await sql.exec(`create role anon;create role authenticated;create schema auth; grant usage on schema auth to anon,authenticated;
     create function auth.uid() returns uuid language sql stable as 'select nullif(current_setting(''request.jwt.claim.sub'',true),'''')::uuid';
     create table public.profiles(id uuid,role text);create table auth.users(id uuid primary key);insert into auth.users values ('${owner}');
     create function public.is_admin() returns boolean language sql stable as 'select auth.uid()=''${owner}''::uuid';`);
  await sql.exec(src);
  await sql.exec(fs.readFileSync("supabase/migrations/20261204113900_nabd_moodle_event_news.sql","utf8"));
  let tail=Promise.resolve();
  for(const width of [320,390,1440]){
   const c=await browser.newContext({viewport:{width,height:900}});
   await c.exposeBinding("testRpc",async (_,isAdmin,name,params)=>{
    if(!order[name])return {data:null,error:{message:"Not a test RPC"}};
    const job=tail.then(async()=>{
      try{
       await sql.exec(`reset role; set request.jwt.claim.sub='${isAdmin?owner:""}'; set role ${isAdmin?"authenticated":"anon"};`);
       const vals=order[name].map(k=>params?.[k]??null);
       const {rows}=await sql.query("select public."+name+"("+vals.map((_,i)=>"$"+(i+1)).join(",")+") as result",vals);
       return {data:rows[0].result,error:null};
      }catch(e){return {error:{message:e.message}};}
    });tail=job.catch(()=>{});return job;
   });
   await c.addInitScript({content:fixture});
   await c.route("https://**",r=>r.abort());
   await c.route("**/assets/js/*.js*",r=>/nabd-event-registration|nabd-admin-module-finder|config\.js|supabase-client/.test(r.request().url())?r.continue():r.abort());
   const page=await c.newPage();page.on("dialog",d=>d.accept());
   await page.goto(root+"admin.html#eventRegistrations");
   await page.locator("#app:visible").waitFor({timeout:10000});
   await page.locator("#eventRegistrationTab").click();
   await page.locator("#nre-new").click();
   await page.locator('#nre-editor [name="title"]').fill("لقاء اختبار "+width);
   await page.locator('#nre-editor [name="speaker"]').fill("د. محاضر");
   await page.locator('#nre-editor [name="summary"]').fill("ملخص تعليمي مع تفاصيل العرض");
   await page.locator('#nre-editor [name="capacity"]').fill("1");
   assert.equal(await page.locator('[name="show_in_moodle"]').isChecked(),true);
   await page.locator('[name="urgent_in_moodle"]').check();
   await page.locator("#nre-draft").click();
   await page.waitForFunction(()=>document.querySelector("#nre-status").textContent.includes("حفظت المسودة"));
   assert.equal(await page.locator("#nre-share").isVisible(),false);
   await page.locator("#nre-publish").click();
   await page.locator("#nre-link:visible").waitFor();
   const link=await page.locator("#nre-link").inputValue();
   const pub=await c.newPage();
   await pub.goto(link);
   await pub.locator("#nre-signup:visible").waitFor();
   assert.match(await pub.locator("h1").innerText(),new RegExp(width));
   for(const [k,val] of [["name_ar","اسم تجريبي"],["name_en","Test Name"],["benefit","تعلّم مهارة"]])await pub.locator(`#nre-signup [name="${k}"]`).fill(val);
   await pub.locator('[name="major"]').selectOption("dentistry");
   await pub.locator('[name="year"]').selectOption("2");
   await pub.locator("#nre-submit").click();
   await pub.locator("#nre-receipt:visible").waitFor();
   await pub.reload();
   await pub.waitForFunction(()=>document.querySelector("#nre-public-status").textContent.includes("اكتمل"));
   assert.equal(await pub.locator("#nre-signup").isVisible(),false);
   assert.equal(await pub.getByText("Test Name",{exact:true}).count(),0);
   assert(await pub.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.locator("#nre-list-reload").click();
   const event=page.locator(".nre-record").filter({hasText:"لقاء اختبار "+width}).first();
   await event.getByRole("button",{name:"المسجّلون"}).click();
   await page.locator("#nre-roster").getByText("Test Name",{exact:true}).waitFor();
   await page.locator("#nre-roster summary").click();
   assert.equal(await page.locator("#nre-roster").getByText("تعلّم مهارة",{exact:true}).isVisible(),true);
   await event.getByRole("button",{name:"أوقف التسجيل"}).click();
   await page.waitForFunction(()=>document.querySelector("#nre-status").textContent.includes("توقّف التسجيل"));
   await pub.reload();
   await pub.waitForFunction(()=>document.querySelector("#nre-public-status").textContent.includes("غير متاح أو التسجيل مغلق"));
   await event.getByRole("button",{name:"حذف الرابط"}).click();
   await page.waitForFunction(()=>document.querySelector("#nre-status").textContent.includes("تم حذف الرابط"));
   await event.getByRole("button",{name:"المسجّلون"}).click();
   await page.locator("#nre-roster").getByText("Test Name",{exact:true}).waitFor();
   await c.close();
   console.log(width+"px: director draft/publish, public signup, private responses, capacity, closure and archived history");
  }
 }finally{await browser.close();await sql.close();}
})().catch(e=>{console.error(e);process.exit(1);});
