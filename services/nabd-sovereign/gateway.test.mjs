import test from "node:test";
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createHmac} from "node:crypto";
import {createServer} from "node:net";
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function freePort(){const server=createServer();await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve)});const p=server.address().port;await new Promise(r=>server.close(r));return p}
test("local HTTP integration: signed group events, consent, dedup, isolation, review, tasks, pause and withdrawal",{timeout:20000},async()=>{
 const temp=mkdtempSync(join(tmpdir(),"nabd-sovereign-")),port=String(await freePort()),origin="http://127.0.0.1:"+port;
 const token="test-admin-token-1234567890abcdef",app="test-app-secret-1234567890abcdef";
 const child=spawn(process.execPath,["server.mjs"],{cwd:new URL(".",import.meta.url),env:{...process.env,HOST:"127.0.0.1",PORT:port,SOVEREIGN_DB:join(temp,"db.sqlite"),SOVEREIGN_ADMIN_TOKEN:token,SOVEREIGN_PRIVACY_KEY:"test-privacy-key-1234567890abcdef",WA_APP_SECRET:app,WA_VERIFY_TOKEN:"test-verify-token-1234567890abcdef",WA_WABA_ID:"w",WA_PHONE_ID:"12345",WA_OWN_NUMBER:"2222222222",WA_GROUPS_JSON:JSON.stringify({students:{groupId:"test_students_group",mode:"review",noticeConfirmed:true,replyToAll:true},research:{groupId:"test_research_group",mode:"review",noticeConfirmed:true,replyToAll:true}}),WA_SEND_ENABLED:"false",OPENAI_API_KEY:""},stdio:["ignore","ignore","pipe"]});
 let stderr="";child.stderr.on("data",c=>stderr+=c);
 const admin=async(path,body)=>{const r=await fetch(origin+"/admin/"+path,{method:body===undefined?"GET":"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},...(body===undefined?{}:{body:JSON.stringify(body)})});assert.ok(r.ok,await r.clone().text());return r.json()};
 let seq=0;
 const event=async(text,opts={})=>{
  const message={from:"1111111111",group_id:"test_students_group",type:"text",id:"wamid."+(++seq),timestamp:String(Math.floor(Date.now()/1000)),text:{body:text},...opts.message};
  const value={messaging_product:"whatsapp",metadata:{phone_number_id:"12345"},messages:[message]};
  const raw=JSON.stringify({object:"whatsapp_business_account",entry:[{id:"w",changes:[{field:"messages",value}]}]});
  const sig="sha256="+createHmac("sha256",app).update(raw).digest("hex");
  const response=await fetch(origin+"/webhook",{method:"POST",headers:{"x-hub-signature-256":opts.invalid?"sha256=bad":sig},body:raw});
  assert.equal(response.status,opts.invalid?401:200,await response.text());return response;
 };
 try{
  let ok=false;for(let i=0;i<50;i++){try{ok=(await fetch(origin+"/health")).ok;if(ok)break}catch{}if(child.exitCode!==null)break;await delay(100)}assert.ok(ok,stderr);
  assert.equal((await fetch(origin+"/admin/status")).status,404);
  const consoleResponse=await fetch(origin+"/console");assert.ok(consoleResponse.ok);assert.match(consoleResponse.headers.get("content-security-policy"),/frame-ancestors 'none'/);
  await event("/موافق",{invalid:true});
  await event("أين الامتحانات؟");assert.equal((await admin("queue?council=students")).items.length,0);
  await event("/موافق");await event("أين الامتحانات؟",{message:{id:"wamid.same"}});await event("أين الامتحانات؟",{message:{id:"wamid.same"}});
  await event("أين الامتحانات؟",{message:{group_id:"test_research_group"}});
  await event("أين الامتحانات؟",{message:{group_id:undefined}});
  assert.equal((await admin("queue?council=research")).items.length,0);
  const queue=await admin("queue?council=students");assert.equal(queue.items.length,1);assert.match(queue.items[0].body,/Moodle/);
  assert.equal((await admin("decision",{id:queue.items[0].id,action:"approve"})).sent,false);
  await event("/مهمة مراجعة منهج");const task=(await admin("queue?council=students")).tasks[0];assert.equal(task.state,"proposed");
  await admin("task",{id:task.id,state:"approved"});assert.equal((await admin("queue?council=students")).tasks[0].state,"approved");
  await admin("pause",{paused:true});await event("/إيقاف");await admin("pause",{paused:false});await event("أين الامتحانات؟");
  const state=await admin("status");assert.equal(state.agents.length,9);assert.equal(state.agents.find(a=>a.code==="students").consenting,0);assert.equal(state.live,false);
  assert.equal((await admin("queue?council=students")).items.length,2);
 }finally{if(child.exitCode===null){const exited=new Promise(r=>child.once("exit",r));child.kill();await exited}rmSync(temp,{recursive:true,force:true})}
});
