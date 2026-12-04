const fs=require("node:fs");
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"],headless:true});
 try{
  const p=await b.newPage({viewport:{width:375,height:800}});
  const faults=[];p.on("pageerror",e=>faults.push(e.message));
  const lib=process.env.NABD_PDFJS_DIST||"/tmp/nabd-pdf-lib.mjs",worker=process.env.NABD_PDFJS_WORKER||"/tmp/nabd-pdf-worker.mjs";
  const pdf=process.env.NABD_TEST_PDF||"/tmp/nabd-player-two-pages.pdf";
  const reqs=[];
  await p.route("**/*",async r=>{
   const u=new URL(r.request().url());
   if(u.hostname==="classroom.test"){
     return r.fulfill({contentType:"text/html",body:'<!doctype html><html lang="ar" dir="rtl"><meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="viewer"></div><div id="courses"><article class="student-course-card">Course</article></div></body></html>'});
   }
   if(u.hostname==="cdn.jsdelivr.net"&&u.pathname.endsWith("pdf.min.mjs")){reqs.push(u.href);return r.fulfill({contentType:"text/javascript",headers:{"access-control-allow-origin":"*"},body:fs.readFileSync(lib)});}
   if(u.hostname==="cdn.jsdelivr.net"&&u.pathname.endsWith("pdf.worker.min.mjs")){reqs.push(u.href);return r.fulfill({contentType:"text/javascript",headers:{"access-control-allow-origin":"*"},body:fs.readFileSync(worker)});}
   if(u.hostname==="private-file.test"){reqs.push(u.href);return r.fulfill({contentType:"application/pdf",headers:{"access-control-allow-origin":"*"},body:fs.readFileSync(pdf)});}
   return r.abort();
  });
  await p.goto("https://classroom.test/");
  await p.addStyleTag({path:"assets/css/student-classroom.css"});
  for(const file of ["assets/js/classroom-attachments.js","assets/js/classroom-pdf.js","assets/js/student-classroom.js"])await p.addScriptTag({path:file});
  await p.evaluate(()=>{
   const course="00000000-0000-4000-8000-000000000001", file="00000000-0000-4000-8000-000000000002";
   const row={id:"p",course_id:course,status:"published",kind:"resource",title:"Private handout",attachment_name:"Handout.pdf",attachment_path:course+"/"+file+"/"+file+".pdf"};
   const db={from:()=>({select(){return this},eq(){return this},order(){return this},range:async()=>({data:[row]})}),
    storage:{from:()=>({createSignedUrl:async()=>({data:{signedUrl:"https://private-file.test/Handout.pdf?token=mock-only"}})})}};
   window.NABDClassroom.mount(document.querySelector("#courses"),[{course_id:course,status:"active"}],{id:"fixture"},()=>true,db,[],s=>s,document.querySelector("#viewer"));
  });
  await p.locator(".nsc-classroom summary").click();
  await p.getByRole("button",{name:"Open attachment",exact:true}).waitFor();
  assert.deepEqual(reqs,[]);
  await p.getByRole("button",{name:"Open attachment",exact:true}).click();
  const panel=p.locator("#viewer .nsc-study-viewer");
  await panel.locator("canvas:visible").waitFor({timeout:15000});
  assert.equal(await panel.locator(".nsc-pdf-tools span").textContent(),"1 / 2");
  await panel.getByRole("button",{name:"التالية",exact:true}).click();
  await p.waitForFunction(()=>document.querySelector(".nsc-pdf-tools span")?.textContent==="2 / 2");
  assert(await panel.locator("canvas").evaluate(c=>{const d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;return d.some((v,i)=>i%4===2&&v>150&&d[i-2]<135&&d[i+1]===255);}));
  assert.equal(await panel.locator("iframe").getAttribute("src"),null);
  assert.equal(reqs.filter(u=>u.includes("token=")).length,1);
  assert(reqs.filter(u=>u.includes("cdn.jsdelivr")).every(u=>!u.includes("token")));
  await panel.getByRole("button",{name:"الرجوع للقائمة"}).click();
  assert.equal(await panel.count(),0);
  assert.deepEqual(faults,[]);
  console.log("Actual PDF.js worker draws both pages in the in-page private viewer, without passing the signed URL to an external viewer");
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
