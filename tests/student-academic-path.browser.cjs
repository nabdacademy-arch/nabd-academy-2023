const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const base=process.env.NABD_TEST_ORIGIN||"http://127.0.0.1:8908";
const fake=`
const current=()=>JSON.parse(sessionStorage.getItem("fixture-user")||"null");
const chosen=()=>JSON.parse(sessionStorage.getItem("fixture-path")||"null");
const response=(data)=>({data,error:null});
const path=(m,y)=>({major_code:m,academic_year:y});
const result=(table)=>{
 if(table==="profiles")return {id:current()?.id,role:"student",full_name:current()?.name||"Fixture"};
 if(table==="nabd_student_academic_paths")return chosen();
 if(table==="courses")return chosen()?.major_code==="dentistry"?[{id:"c-d",slug:"general-anatomy",title_en:"General Anatomy",title_ar:"التشريح العام",status:"active"}]:[];
 return [];
};
window.nabdSupabase={
 auth:{
  getSession:async()=>response({session:current()?{user:current()}:null}),
  getUser:async()=>response({user:current()}),
  onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),
  signUp:async p=>{
    window.fixtureSignup={major:p.options.data.nabd_major,year:p.options.data.nabd_academic_year};
    sessionStorage.setItem("fixture-user",JSON.stringify({id:"new",name:"New student",email:"new@test.invalid"}));
    sessionStorage.setItem("fixture-path",JSON.stringify(path(p.options.data.nabd_major,p.options.data.nabd_academic_year)));
    return response({user:current(),session:{user:current()}});
  },
  signOut:async()=>{sessionStorage.clear();return response(null);}
 },
 from(table){let selectedCode;return {select(){return this},eq(k,v){if(k==="code")selectedCode=v;return this},order(){return this},limit(){return this},
  maybeSingle:async()=>response(table==="nabd_academic_majors"?(sessionStorage.getItem("fixture-majors-disabled")?null:{code:selectedCode}):result(table)),then(resolve){return Promise.resolve(response(result(table))).then(resolve)}}},
 rpc:async(name,p)=>{if(name==="nabd_choose_student_academic_path"){
   if(!chosen())sessionStorage.setItem("fixture-path",JSON.stringify(path(p.p_major,p.p_year)));
   return response([chosen()]);
 }return response([])}
};`;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"],headless:true});
 for(const width of [320,390,1440]){
  const c=await b.newContext({viewport:{width,height:850}});
  await c.route("**/assets/js/supabase-client.js?*",r=>r.fulfill({contentType:"application/javascript",body:fake}));
  await c.route("https://**",r=>r.abort());
  const p=await c.newPage();
  await p.goto(base+"/portal.html#signUpTab");
  await p.locator("#signUpView.active").waitFor();
  assert.equal(await p.locator("#signUpMajor option").count(),10);
  for(const major of ["pharmacy","pharmd"]){
   assert.equal(await p.locator(`#signUpMajor option[value="${major}"]`).count(),1);
   assert.equal(await p.locator(`#existingMajor option[value="${major}"]`).count(),1);
  }
  await p.waitForFunction(()=>[...document.querySelectorAll('#signUpMajor option[value="pharmacy"],#signUpMajor option[value="pharmd"]')].every(o=>!o.disabled));
  await p.evaluate(()=>sessionStorage.setItem("fixture-majors-disabled","1"));
  await p.reload();
  await p.locator("#signUpView.active").waitFor();
  // Native option.disabled is the actual selectability state; wait for the async catalogue check.
  await p.waitForFunction(()=>{
   const options=[...document.querySelectorAll('#signUpMajor option[value="pharmacy"],#signUpMajor option[value="pharmd"],#existingMajor option[value="pharmacy"],#existingMajor option[value="pharmd"]')];
   return options.length===4&&options.every(o=>o.disabled===true);
  });
  await p.evaluate(()=>sessionStorage.removeItem("fixture-majors-disabled"));
  await p.reload();
  await p.locator("#signUpView.active").waitFor();
  await p.waitForFunction(()=>[...document.querySelectorAll('#signUpMajor option[value="pharmacy"],#signUpMajor option[value="pharmd"]')].every(o=>!o.disabled));
  assert.equal(await p.locator("#signUpYear option").count(),9);
  await p.locator("#signUpName").fill("New student");
  await p.locator("#signUpEmail").fill("new@test.invalid");
  await p.locator("#signUpPassword").fill("mock-pass-45");
  await p.locator("#signUpPasswordConfirm").fill("mock-pass-45");
  await p.locator("#signUpButton").click();
  assert.equal(await p.evaluate(()=>window.fixtureSignup),undefined);
  await p.locator("#signUpMajor").selectOption("dentistry");
  await p.locator("#signUpYear").selectOption("2");
  await p.locator("#signUpButton").click();
  await p.locator("#studentAcademicLabel:visible").waitFor();
  assert.deepEqual(await p.evaluate(()=>window.fixtureSignup),{major:"dentistry",year:2});
  assert.equal(await p.locator("#academicCatalogCourses a").count(),1);
  assert.equal(await p.locator("#academicCatalogCourses a").getAttribute("href"),"course.html?id=general-anatomy");
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await p.locator("#studentSubjectLink").click();
  await p.locator("#mdl-courses [data-course='general-anatomy']").waitFor();
  assert.equal(await p.locator("#mdl-courses [data-course]").count(),1);
  assert.match(await p.locator("#mdl-academic-label").innerText(),/Dentistry|طب الأسنان/);
  await p.evaluate(()=>sessionStorage.removeItem("fixture-path"));
  await p.reload();
  await p.locator("#mdl-path-setup:visible").waitFor();
  assert.equal(await p.locator("#mdl-app").isVisible(),false);
  await p.locator("#mdl-path-setup a").click();
  await p.locator("#academicSetupForm:visible").waitFor();
  await p.locator("#existingMajor").selectOption("veterinary");
  await p.locator("#existingYear").selectOption("4");
  await p.locator("#academicSetupForm button").click();
  await p.locator("#studentAcademicLabel:visible").waitFor();
  assert.match(await p.locator("#studentAcademicLabel").innerText(),/Veterinary|الطب البيطري/);
  await p.locator("#studentSubjectLink").click();
  await p.locator("#mdl-app:visible").waitFor();
  await p.locator("#mdl-courses .mdl-empty").waitFor({state:"visible"});
  assert.match(await p.locator("#mdl-courses").innerText(),/No courses are open|لا توجد مساقات تسجيل مفتوحة/);
  assert.equal(await p.locator("#mdl-courses [data-course]").count(),0);
  await c.close();
  console.log(width+"px: required signup, saved specialty, scoped catalogue, legacy setup, and intentional empty veterinary state");
 }
 // Independently exercise each new major through real form submission with mocked auth.
 for(const [major,year,width] of [["pharmacy",2,390],["pharmd",6,1440]]){
  const c=await b.newContext({viewport:{width,height:850}});
  await c.route("**/assets/js/supabase-client.js?*",r=>r.fulfill({contentType:"application/javascript",body:fake}));
  await c.route("https://**",r=>r.abort());
  const p=await c.newPage();
  await p.goto(base+"/portal.html#signUpTab");
  await p.locator("#signUpView.active").waitFor();
  await p.waitForFunction(m=>document.querySelector('#signUpMajor option[value="'+m+'"]')?.disabled===false,major);
  await p.locator("#signUpName").fill("New student");
  await p.locator("#signUpEmail").fill("new@test.invalid");
  await p.locator("#signUpPassword").fill("mock-pass-45");
  await p.locator("#signUpPasswordConfirm").fill("mock-pass-45");
  await p.locator("#signUpMajor").selectOption(major);
  await p.locator("#signUpYear").selectOption(String(year));
  await p.locator("#signUpButton").click();
  await p.locator("#studentAcademicLabel:visible").waitFor();
  assert.deepEqual(await p.evaluate(()=>window.fixtureSignup),{major,year});
  assert.match(await p.locator("#studentAcademicLabel").innerText(),major==="pharmd"?/PharmD|دكتور صيدلة/:/Pharmacy|الصيدلة/);
  assert.equal(await p.locator("#academicCatalogCourses a").count(),0);
  await c.close();
  console.log(major+": signup choice, saved year, and no unapproved course access");
 }
 await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
