import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {webcrypto} from "node:crypto";
import {readVerificationInput,classifyRecord} from "../assets/js/nabd-certificate-verification.mjs";
const page="https://example.test/nabd/admin.html";
const code=readFileSync(new URL("../assets/js/nabd-emerald-course-certificate.js",import.meta.url),"utf8");
function setup(){
 const seen=[],ctx={measureText(s){return {width:s.length*Number(this.font.match(/\d+/g).at(-1))*.52}},createLinearGradient(){return{addColorStop(){}}},fillText(s){seen.push(s)}};
 for(const n of ["scale","fillRect","beginPath","fill","stroke","moveTo","lineTo","strokeRect","bezierCurveTo","save","restore","arc","quadraticCurveTo","closePath","drawImage","translate","rotate"])ctx[n]=()=>{};
 const bars=[],window={JsBarcode(c,id,o){bars.push({id,format:o.format})}};
 const document={createElement(){return{getContext(){return ctx}}}};
 class ImageMock { constructor(){this.naturalWidth=1536;this.naturalHeight=1024;} async decode(){assert.match(this.src,/assets\/certificates\/NABD-original-master\.png$/);} }
 runInNewContext(code,{window,crypto:webcrypto,URL,document,Image:ImageMock,location:{href:page}});
 return {api:window.NABD_EmeraldCertificate,seen,bars};
}
test("unique 128-bit IDs accepted by existing verification route",()=>{
 const {api}=setup(), ids=new Set(Array.from({length:1000},()=>api.newId("2026-12-15")));
 assert.equal(ids.size,1000);
 for(const id of ids){
  assert.match(id,/^NABD-CC-\d{4}-[A-F0-9]{32}$/);
  assert.equal(readVerificationInput(api.url(id,page),new URL("verify-certificate.html",page).href),id);
 }
 assert.throws(()=>api.url("fake",page));
});
test("same record ID in printed data, QR and linear barcode; founder independent",async()=>{
 const {api,seen,bars}=setup(),id=api.newId("2026-12-15");
 const record={certificateId:id,publicName:"طالب تجريبي",courseTitle:"Medical Terminology",hours:30,startDate:"2026-12-01",endDate:"2026-12-10",issueDate:"2026-12-15"};
 let link;
 const canvas=await api.render(record,async u=>{link=u;return{}},page);
 assert.equal(canvas.width,3072);assert.equal(canvas.height,2048);
 assert.equal(new URL(link).searchParams.get("certificate"),id);
 assert.deepEqual(bars,[{id,format:"CODE128"}]);
 for(const v of [id.slice(0,13),id.slice(13),record.publicName,record.courseTitle,"MOHAMMED K.S.ALRJA","M. K. S. Alrja","Founder & General Director","President of the Scientific","Academic Council"])assert.ok(seen.includes(v),v);
 assert.equal(classifyRecord([{certificate_id:id,status:"valid",public_name:record.publicName,course_title:record.courseTitle,hours:30,issue_date:record.issueDate}],id).state,"valid");
 assert.equal(classifyRecord([{certificate_id:id,status:"revoked"}],id).state,"revoked");
 await assert.rejects(api.render({...record,hours:0},async()=>({}),page));
 await assert.rejects(api.render({...record,endDate:"2026-12-16"},async()=>({}),page));
});

test("director-issued exceptional ID works with same public verification; preview is not valid",async()=>{
 const {api,seen,bars}=setup();
 const id="NABD-EX-2026-ABC12345", record={certificateId:id,publicName:"External learner",courseTitle:"Medical Terminology",hours:30,startDate:"2026-12-01",endDate:"2026-12-10",issueDate:"2026-12-15"};
 let link;
 await api.render(record,async u=>{link=u;return{}},page);
 assert.equal(readVerificationInput(link,new URL("verify-certificate.html",page).href),id);
 assert.equal(bars.at(-1).id,id);
 await api.render({...record,preview:true},async u=>{link=u;return{}},page);
 assert.equal(link,"NABD PREVIEW - NOT ISSUED");
 assert.equal(bars.at(-1).id,"PREVIEW");
 assert.ok(seen.includes("PREVIEW — NOT ISSUED"));
});

// Deployment must never proceed without the original artwork asset.
test("original artwork asset is present and has its original dimensions",()=>{
 const png=readFileSync(new URL("../assets/certificates/NABD-original-master.png",import.meta.url));
 assert.equal(png.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
 assert.equal(png.readUInt32BE(16),1536);assert.equal(png.readUInt32BE(20),1024);
});
