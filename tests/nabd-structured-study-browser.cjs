const {chromium}=require("playwright"),assert=require("node:assert/strict");
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});try{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 await page.setContent('<!doctype html><html lang="ar" dir="rtl"><meta name="viewport" content="width=device-width,initial-scale=1"><body><main id="study"></main></body></html>');
 for(const p of ["assets/css/nabd-lecture-signature.css","assets/css/nabd-structured-study.css"])await page.addStyleTag({path:p});
 for(const p of ["assets/js/student-study-paths.js","assets/js/nabd-study-units.js","assets/js/nabd-structured-study.js"])await page.addScriptTag({path:p});
 await page.evaluate(()=>{
  window.rows=[];window.owner="student-a";window.live=true;
  const courses=[{id:"course-1",slug:"medical-terminology",title_ar:"المصطلحات الطبية",title_en:"Medical terminology"}];
  const db={from(name){if(name!=="nabd_self_study_progress")throw Error("unexpected table");let mode="read",record=null,filters={};const chain={
   select(){if(mode==="read")return chain;if(mode==="insert"){window.rows.push(record);return Promise.resolve({data:[record]})}const hits=window.rows.filter(r=>Object.entries(filters).every(([k,v])=>r[k]===v));window.rows=window.rows.filter(r=>!hits.includes(r));return Promise.resolve({data:hits})},
   eq(k,v){filters[k]=v;return chain},limit(){return Promise.resolve({data:window.rows.filter(r=>Object.entries(filters).every(([k,v])=>r[k]===v))})},
   insert(r){mode="insert";record=r;return chain},delete(){mode="delete";return chain}};return chain}};
  window.mountStudy=()=>{const owner={id:window.owner};NABDStructuredStudy.mount(document.getElementById("study"),courses,owner,db,()=>window.live&&window.owner===owner.id,"ar")};window.mountStudy();
 });
 const root=page.locator(".nstudy");
 await root.getByText("تم تحميل سجل الحساب.",{exact:true}).waitFor();
 const mark=root.getByRole("button",{name:"أؤكد أنني راجعت الوحدة"});
 assert.equal(await mark.isDisabled(),true);
 await root.locator('input[name=q0][value="0"]').check();await root.locator('input[name=q1][value="1"]').check();
 await root.getByRole("button",{name:"تحقق من الإجابات"}).click();assert.equal(await mark.isEnabled(),true);
 await mark.click();await root.getByText("تم تأكيد الحفظ في الحساب.",{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>window.rows.length),1);
 assert.match(await root.locator(".nstudy-stats").textContent(),/1\/4/);
 await page.evaluate(()=>{NABDStructuredStudy.clear();window.mountStudy()});
 await root.getByText("تم تحميل سجل الحساب.",{exact:true}).waitFor();
 assert.match(await root.locator(".nstudy-stats").textContent(),/1\/4/);
 await page.evaluate(()=>{NABDStructuredStudy.clear();window.owner="student-b";window.mountStudy()});
 await root.getByText("تم تحميل سجل الحساب.",{exact:true}).waitFor();
 assert.match(await root.locator(".nstudy-stats").textContent(),/0\/4/);
 await page.evaluate(()=>{NABDStructuredStudy.clear();window.owner="student-a";window.mountStudy()});
 await root.getByText("تم تحميل سجل الحساب.",{exact:true}).waitFor();
 await root.getByRole("button",{name:"إلغاء علامة المراجعة"}).click();
 await root.getByText("تم تأكيد الحفظ في الحساب.",{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>window.rows.length),0);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 await page.evaluate(()=>{window.live=false;NABDStructuredStudy.clear()});assert.equal(await root.count(),0);assert.deepEqual(errors,[]);
 console.log("PASS: practice feedback, verified write, simulated account reload/isolation, undo, mobile and sign-out cleanup");
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});