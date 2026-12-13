import test from "node:test";
import assert from "node:assert/strict";
import {normalizeId,readVerificationInput,classifyRecord,verifyFromRegister} from "../assets/js/nabd-certificate-verification.mjs";
const page="https://example.test/nabd/verify-certificate.html";
const id="NABD-MT-2026-0001";
test("Arabic digits and typography are normalized, other input is rejected",()=>{
 assert.equal(normalizeId(" nabd–mt–٢٠٢٦–۰۰۰۱ "),id);
 for(const input of ["NABD id","<script>","a","x".repeat(81),"a@example.org"])assert.equal(normalizeId(input),"");
});
test("accept own site QR paths and legacy parameter without visiting pasted URLs",()=>{
 for(const url of [page+"?certificate="+id,"https://example.test/nabd/?cert="+id+"#verify","https://example.test/nabd/index.html?certificate="+id+"#verify","https://example.test/nabd/academy-full.html?certificate="+id+"#verify"])
  assert.equal(readVerificationInput(url,page),id);
 for(const url of ["https://someone.invalid/nabd/verify-certificate.html?certificate="+id,"https://example.test/other/index.html?cert="+id,"https://example.test/nabd/council-verify.html?cert="+id,"javascript:alert(1)"])
  assert.equal(readVerificationInput(url,page),"");
});
test("allowlist and states distinguish failures, duplicates, absence and revocation",()=>{
 assert.deepEqual(classifyRecord([] ,id),{state:"not_found"});
 assert.deepEqual(classifyRecord(null,id),{state:"unavailable"});
 assert.deepEqual(classifyRecord([{certificate_id:id,status:"revoked",student_name:"Private"}],id),{state:"revoked"});
 assert.deepEqual(classifyRecord([{certificate_id:id,status:"expired"}],id),{state:"expired"});
 assert.deepEqual(classifyRecord([{certificate_id:id,status:"active"}],id),{state:"unconfirmed"});
 assert.deepEqual(classifyRecord([{certificate_id:"WRONG",status:"valid"}],id),{state:"unconfirmed"});
 assert.deepEqual(classifyRecord([{certificate_id:id,status:"valid"},{certificate_id:id,status:"valid"}],id),{state:"unconfirmed"});
 assert.deepEqual(classifyRecord([{certificate_id:id,status:"valid",public_name:"Public Name",student_name:"Private",course_title:"Terminology",hours:30,issue_date:"2026-10-01",email:"private@example.test"}],id),
  {state:"valid",record:{id,publicName:"Public Name",course:"Terminology",hours:30,issue:"2026-10-01"}});
});
test("only anonymous exact-code RPC, without session, referrer or fallback",async()=>{
 const config={supabaseUrl:"https://data.example.test",supabaseAnonKey:"publishable-key"};
 const opts={fetcher:async(url,options)=>{
  assert.equal(String(url),"https://data.example.test/rest/v1/rpc/verify_certificate");
  assert.equal(options.method,"POST");assert.equal(options.credentials,"omit");assert.equal(options.cache,"no-store");assert.equal(options.referrerPolicy,"no-referrer");
  assert.equal(options.headers.Authorization,undefined);assert.deepEqual(JSON.parse(options.body),{input_certificate_id:id});
  return {ok:false};
 }};
 assert.deepEqual(await verifyFromRegister(config,id,opts),{state:"unavailable"});
});


test("the homepage is an entry point and the standalone page owns the only public course PDF action",async()=>{
 const {readFile}=await import("node:fs/promises");
 const read=path=>readFile(new URL("../"+path,import.meta.url),"utf8");
 const [home,legacy,oldApp,verify]=await Promise.all(["index.html","academy-full.html","assets/js/app.js","verify-certificate.html"].map(read));
 const visible=home.slice(home.indexOf('<div class="neo-site"'),home.indexOf('<div id="nabdLegacyShell"'));
 assert.equal((visible.match(/href="verify-certificate\.html"/g)||[]).length,2);
 assert.match(visible,/<div class="nph-panel"[^>]*>[\s\S]*?<a href="verify-certificate\.html">/);
 assert.match(visible,/neo-certificate-cta/);
 assert.doesNotMatch(home+legacy,/id="(?:verifyForm|downloadCertificatePdf|cv-pdf)"/);
 assert.doesNotMatch(oldApp,/downloadCertificatePdf|ensureJsPDF|verify_certificate/);
 assert.equal((verify.match(/id="cv-pdf"/g)||[]).length,1);
});
