const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const sql=fs.readFileSync(require.resolve("../supabase/migrations/20261204204500_specialty_short_courses.sql"),"utf8");
const rows=[...sql.matchAll(/\('([^']+)','(psychology|veterinary)','([^']+)','([^']+)','([^']+)',[^$]+\$lessons\$\s*([\s\S]*?)\s*\$lessons\$/g)]
 .map(([,slug,major,code,title_ar,title_en,raw])=>({id:slug,slug,major,code,title_ar,title_en,modules:JSON.parse(raw)}));
const guided=JSON.parse(fs.readFileSync(require.resolve("../supabase/migrations/20261204205300_psych_research_30h.sql"),"utf8").split("$curriculum$")[1]);
rows[0]={...rows[0],modules:guided,hours:30};
for(const [code,file] of [
 ["VET-F01","20261204205700_vet_welfare_30h.sql"],
 ["PSY-F02","20261204205701_memory_30h.sql"],
 ["VET-F02","20261204205702_vet_digestion_30h.sql"]
]){
 const row=rows.find(c=>c.code===code);
 row.hours=30;
 row.modules=JSON.parse(fs.readFileSync(require.resolve("../supabase/migrations/"+file),"utf8").split("$curriculum$")[1]);
}
for(const [file,major] of [
 ["20261204210500_biostat_30h.sql","natural-sciences"],
 ["20261204210501_vet_locomotor_30h.sql","veterinary"],
 ["20261204210502_lifespan_30h.sql","psychology"]
]){
 const sql=fs.readFileSync(require.resolve("../supabase/migrations/"+file),"utf8");
 const [,slug,code,title_ar,title_en]=sql.match(/values \('([^']+)','([^']+)','([^']+)','([^']+)'/);
 rows.push({id:slug,slug,code,title_ar,title_en,major,hours:30,modules:JSON.parse(sql.split("$curriculum$")[1])});
}
const mdir=require("node:path").resolve(__dirname,"../supabase/migrations");
for(const file of fs.readdirSync(mdir).filter(x=>/^2026120421340[0-3]_/.test(x))){
 const sql=fs.readFileSync(require("node:path").join(mdir,file),"utf8");
 const [,slug,code,title_ar,title_en]=sql.match(/values \('([^']+)','([^']+)','([^']+)','([^']+)'/);
 const majors=sql.match(/unnest\(array\[([^\]]+)\]/)[1].replace(/'/g,"").split(",");
 for(const major of majors)rows.push({id:slug,slug,code,title_ar,title_en,major,hours:30,modules:JSON.parse(sql.split("$curriculum$")[1])});
}
const finalCatalog=require("./fixtures/nabd-final-catalog.json");
for(const c of finalCatalog){
 const sql=fs.readFileSync(require.resolve("../supabase/migrations/"+c.filename),"utf8");
 rows.push({...c,id:c.slug,hours:30,modules:JSON.parse(sql.split("$units$")[1])});
}
const origin=process.env.NABD_TEST_ORIGIN||"http://127.0.0.1:8911/";
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"],headless:true});
 try{
  for(const [major,width,selected] of finalCatalog.map((c,i)=>[c.major,[320,390,1440][i%3],c.code])){
   const ctx=await browser.newContext({viewport:{width,height:900}});
   await ctx.addInitScript(({major,rows})=>{
    let signed=true,enrolled=null,failedOnce=false;
    const allowed=rows.filter(c=>c.major===major);
    window.supabase={createClient:()=>({
     auth:{getUser:async()=>({data:{user:signed?{id:"fixture"}:null}}),signOut:async()=>{signed=false;return {};}},
     from(tab){let id="";
      return {select(){return this;},eq(k,v){if(k==="id")id=v;return this;},order(){return this;},
       limit:async()=>({data:tab==="courses"?allowed.map(({modules,...c})=>c):tab==="enrollments"&&enrolled?[{course_id:enrolled,status:"active"}]:[]}),
       maybeSingle:async()=>{
        if(tab==="profiles")return {data:{role:"student"}};
        if(tab==="courses"){
         if(!failedOnce){failedOnce=true;return {error:{message:"fixture offline"}};}
         return {data:id===enrolled?allowed.find(c=>c.id===id):null};
        }
        return {data:{major_code:major,academic_year:1}};
       }};
     },
     rpc:async(n,a)=>{
      if(n==="nabd_moodle_self_enroll"&&allowed.some(c=>c.id===a.p_course_id)){enrolled=a.p_course_id;return {data:[{course_id:enrolled}]};}
      return {data:[]};
     }
    })};
   },{major,rows});
   await ctx.route("https://**",r=>r.abort());
   await ctx.route("**/assets/js/*.js*",r=>/nabd-moodle|nabd-short-courses|config\.js|student-academic-path|supabase-client/.test(r.request().url())?r.continue():r.abort());
   const page=await ctx.newPage();page.on("dialog",d=>d.accept());
   const errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.goto(origin+"nabd-moodle.html");
   const courses=page.locator("#mdl-courses article");
   await courses.first().waitFor();
   assert.equal(await courses.count(),rows.filter(c=>c.major===major).length);
   const slugs=await courses.evaluateAll(items=>items.map(x=>x.dataset.course));
   assert.ok(slugs.every(s=>rows.some(c=>c.slug===s&&c.major===major)));
   assert.equal(await page.locator(".mdl-short-lessons").count(),0);
   await courses.filter({hasText:rows.find(c=>c.code===selected).title_ar}).getByRole("button",{name:"التسجيل في الدورة",exact:true}).click();
   await page.getByRole("button",{name:"تأكيد التسجيل",exact:true}).click();
   const box=page.locator(".mdl-short-lessons");
   assert.equal(await page.getByText("30 ساعة دراسة تقديرية",{exact:true}).count(),rows.filter(c=>c.major===major).length);
   await box.locator(":scope > summary").click();
   await box.getByRole("button",{name:"أعد المحاولة"}).click();
   await box.locator("li").first().waitFor();
   assert.equal(await box.locator(":scope > ol > li").count(),10);
   await box.locator("li").first().locator("summary").first().click();
   assert.equal(await box.locator("li").first().locator(".mdl-unit-work > li").count(),4);
   await box.locator("li").first().getByText("قارن إجابتك",{exact:true}).click();
   assert.equal(await box.getByRole("link",{name:"اقرأ المرجع"}).count(),1);
   await page.locator("#mdl-refresh").click();
   assert.equal(await box.locator(":scope > ol > li").count(),10);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.locator("#mdl-language").click();
   await box.getByText("Open course units",{exact:true}).click();
   await box.locator("li").first().waitFor();
   assert.equal(await box.locator(":scope > ol > li").count(),10);
   await page.locator("#mdl-sign-out").click();
   assert.equal(await box.count(),0);
   assert.deepEqual(errors,[]);
   await ctx.close();
   console.log(selected+" / "+major+": correct catalog, enrollment, retry, all lessons, review, refresh, English and sign-out");
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
