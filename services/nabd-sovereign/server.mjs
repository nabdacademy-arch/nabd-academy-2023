import {createServer} from "node:http";
import {DatabaseSync} from "node:sqlite";
import {randomUUID} from "node:crypto";
import {mkdirSync,readFileSync} from "node:fs";
import {dirname} from "node:path";
import {councils,equal,signature,validateGroups,parseEvents,pseudonym,classify,label,prompt,safeModelReply,approvedFAQ} from "./engine.mjs";
const env=process.env,requireSecret=k=>{const v=env[k];if(!v||v.length<24)throw Error("Missing secure server setting: "+k);return v};
const cfg={wabaId:env.WA_WABA_ID||"",phoneId:env.WA_PHONE_ID||"",ownNumber:env.WA_OWN_NUMBER||"",privacyKey:requireSecret("SOVEREIGN_PRIVACY_KEY"),groups:validateGroups(JSON.parse(env.WA_GROUPS_JSON||"{}"))};
const adminToken=requireSecret("SOVEREIGN_ADMIN_TOKEN"),appSecret=requireSecret("WA_APP_SECRET"),verifyToken=requireSecret("WA_VERIFY_TOKEN");
const graphVersion=env.WA_GRAPH_VERSION||"v25.0";
if(!/^v\d+\.\d+$/.test(graphVersion)||!/^\d*$/.test(cfg.phoneId))throw Error("Invalid Meta settings");
const live=env.WA_SEND_ENABLED==="true";
if(live&&(!cfg.phoneId||!cfg.wabaId||!cfg.ownNumber||!env.WA_ACCESS_TOKEN||!cfg.groups.size))throw Error("Incomplete live configuration");
const dbPath=env.SOVEREIGN_DB||"./private-data/sovereign.sqlite";mkdirSync(dirname(dbPath),{recursive:true,mode:0o700});
process.umask(0o077);const db=new DatabaseSync(dbPath);
db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS members(council TEXT NOT NULL, member TEXT NOT NULL, consent INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(council,member)); CREATE TABLE IF NOT EXISTS inbox(id TEXT PRIMARY KEY,council TEXT NOT NULL,member TEXT NOT NULL,kind TEXT NOT NULL,created INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS outbox(id TEXT PRIMARY KEY,council TEXT NOT NULL,member TEXT NOT NULL,body TEXT NOT NULL,state TEXT NOT NULL,created INTEGER NOT NULL,provider_id TEXT,group_tag TEXT NOT NULL,attempted INTEGER); CREATE TABLE IF NOT EXISTS tasks(id TEXT PRIMARY KEY,council TEXT NOT NULL,owner TEXT NOT NULL,title TEXT NOT NULL,state TEXT NOT NULL,due TEXT,created INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS notes(id TEXT PRIMARY KEY,council TEXT NOT NULL,body TEXT NOT NULL,created INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY,v TEXT NOT NULL);");
const get=(sql,...args)=>db.prepare(sql).get(...args),all=(sql,...args)=>db.prepare(sql).all(...args),run=(sql,...args)=>db.prepare(sql).run(...args);
const paused=()=>get("SELECT v FROM settings WHERE k='pause'")?.v==="1";
const groupFor=code=>[...cfg.groups.values()].find(g=>g.code===code);
const consent=(code,member)=>get("SELECT consent FROM members WHERE council=? AND member=?",code,member)?.consent===1;
function prune(){const cutoff=Date.now()-30*86400000;run("DELETE FROM inbox WHERE created<?",cutoff);run("DELETE FROM outbox WHERE created<? AND state NOT IN ('sending')",cutoff)}
function enqueue(e,body,state="review"){const id=randomUUID();run("INSERT INTO outbox(id,council,member,body,state,created,group_tag) VALUES(?,?,?,?,?,?,?)",id,e.code,e.member,label(e.code,body),state,Date.now(),e.groupTag);return id}
async function model(e){
 if(!env.OPENAI_API_KEY)return "";
 const p=prompt(e.code,e.text,all("SELECT body FROM notes WHERE council=? ORDER BY created DESC LIMIT 10",e.code).map(n=>n.body));
 const response=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",headers:{Authorization:"Bearer "+env.OPENAI_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({model:env.SOVEREIGN_MODEL||"gpt-4.1-mini",messages:[{role:"system",content:p.system},{role:"user",content:p.user}],max_completion_tokens:400}),signal:AbortSignal.timeout(12000)});
 if(!response.ok)return "";
 const result=await response.json();return safeModelReply(result.choices?.[0]?.message?.content);
}
async function send(id){
 const row=get("SELECT * FROM outbox WHERE id=?",id),g=row&&groupFor(row.council);
 if(!row||!g||row.group_tag!==pseudonym(cfg.privacyKey,row.council,g.groupId)||!g.noticeConfirmed||g.mode==="off"||paused()||!live||!consent(row.council,row.member)||Date.now()-row.created>23*3600000)return false;
 const recent=get("SELECT count(*) AS n FROM outbox WHERE council=? AND attempted>? AND state IN ('sending','sent','uncertain','failed')",row.council,Date.now()-60000).n;
 if(recent>=5)return false;
 const claim=run("UPDATE outbox SET state='sending',attempted=? WHERE id=? AND state='approved'",Date.now(),id);
 if(!claim.changes)return false;
 try{
  const response=await fetch("https://graph.facebook.com/"+graphVersion+"/"+cfg.phoneId+"/messages",{method:"POST",headers:{Authorization:"Bearer "+env.WA_ACCESS_TOKEN,"Content-Type":"application/json"},body:JSON.stringify({messaging_product:"whatsapp",recipient_type:"group",to:g.groupId,type:"text",text:{preview_url:false,body:row.body}}),signal:AbortSignal.timeout(10000)});
  const result=await response.json().catch(()=>({})),pid=result.messages?.[0]?.id;
  run("UPDATE outbox SET state=?,provider_id=? WHERE id=?",response.ok&&typeof pid==="string"?"sent":"failed",typeof pid==="string"?pid:null,id);
  return response.ok&&typeof pid==="string";
 }catch{run("UPDATE outbox SET state='uncertain' WHERE id=?",id);return false}
}
async function ingest(e){
 const kind=classify(e.text);
 if(paused()&&kind!=="withdraw")return;
 if(!run("INSERT OR IGNORE INTO inbox VALUES(?,?,?,?,?)",e.id,e.code,e.member,kind,Date.now()).changes)return;
 if(kind==="withdraw"){run("INSERT INTO members VALUES(?,?,0) ON CONFLICT(council,member) DO UPDATE SET consent=0",e.code,e.member);run("UPDATE outbox SET state='cancelled',body='' WHERE council=? AND member=? AND state IN ('review','approved')",e.code,e.member);return}
 if(kind==="consent"){run("INSERT INTO members VALUES(?,?,1) ON CONFLICT(council,member) DO UPDATE SET consent=1",e.code,e.member);return}
 if(!consent(e.code,e.member))return;
 if(kind==="private"){enqueue(e,"لا تُشارك البيانات الشخصية أو الطبية في المجموعة. استخدم قناة المسؤول المختص الآمنة.");return}
 if(kind==="review"){enqueue(e,"هذا الاستفسار يحتاج مراجعة بشرية من رئيس المجلس؛ لا يُعد الرد قرارًا رسميًا.");return}
 if(kind==="task"){const title=e.text.replace(/^\/(?:task|مهمة)\s+/i,"").slice(0,300);if(title)run("INSERT INTO tasks VALUES(?,?,?,?,?,?,?)",randomUUID(),e.code,e.member,title,"proposed",null,Date.now());enqueue(e,"تم تسجيل مقترح مهمة للمراجعة. التكليف الرسمي يحتاج اعتماد المسؤول.");return}
 if(!e.replyToAll&&!/^(?:نبض|NABD|\/help|\/مساعدة)\b/i.test(e.text)&&!e.text.startsWith("نبض"))return;
 const faq=approvedFAQ(e.text);
 if(faq){const id=enqueue(e,faq,e.mode==="auto"?"approved":"review");if(e.mode==="auto")await send(id);return}
 // All generated answers require human review in V1. No raw chat logs.
 let answer="";try{answer=await model(e)}catch{}
 if(consent(e.code,e.member)&&!paused())enqueue(e,answer||"سأرفع الاستفسار إلى المسؤول المختص؛ لا توجد إجابة موثوقة متاحة الآن.");
}
const j=(res,status,value)=>{res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});res.end(JSON.stringify(value))};
async function read(req){const chunks=[];let n=0;for await(const c of req){n+=c.length;if(n>256*1024)throw Error("body too large");chunks.push(c)}return Buffer.concat(chunks)}
function validCode(code){return Object.hasOwn(councils,code)}
let pending=0;
const server=createServer(async(req,res)=>{
 try{
 const u=new URL(req.url,"http://localhost"),method=req.method;
 if(u.pathname==="/health"&&method==="GET")return j(res,200,{ok:true,live:false===live?"disabled":"configured",paused:paused()});
 if(u.pathname==="/webhook"&&method==="GET"){
  if(u.searchParams.get("hub.mode")==="subscribe"&&equal(u.searchParams.get("hub.verify_token"),verifyToken)){res.writeHead(200,{"Content-Type":"text/plain"});return res.end(u.searchParams.get("hub.challenge")||"")}
  return j(res,403,{ok:false});
 }
 if(u.pathname==="/webhook"&&method==="POST"){
  const raw=await read(req);
  if(!signature(raw,appSecret,req.headers["x-hub-signature-256"]))return j(res,401,{ok:false});
  const events=parseEvents(JSON.parse(raw.toString("utf8")),cfg);
  if(pending+events.length>100)return j(res,503,{ok:false});
  // Acknowledge only after processing, with dedup. No silent fire-and-forget.
  pending+=events.length;try{for(const e of events)await ingest(e)}finally{pending-=events.length}
  return j(res,200,{ok:true});
 }
 if(method==="GET"&&["/console","/console.js","/console.css"].includes(u.pathname)){
  const file=u.pathname==="/console"?"console.html":u.pathname.slice(1);
  const mime=file.endsWith(".html")?"text/html":file.endsWith(".css")?"text/css":"application/javascript";
  res.writeHead(200,{"Content-Type":mime+"; charset=utf-8","Cache-Control":"no-store","Content-Security-Policy":"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'","X-Content-Type-Options":"nosniff"});
  return res.end(readFileSync(new URL("./"+file,import.meta.url)));
 }
 if(!u.pathname.startsWith("/admin/")||!equal(req.headers.authorization,"Bearer "+adminToken))return j(res,404,{ok:false});
 if(method==="GET"&&u.pathname==="/admin/status"){prune();return j(res,200,{live,paused:paused(),agents:Object.entries(councils).map(([code,c])=>({code,...c,mode:groupFor(code)?.mode||"off",noticeConfirmed:groupFor(code)?.noticeConfirmed||false,consenting:get("SELECT count(*) n FROM members WHERE council=? AND consent=1",code).n,pending:get("SELECT count(*) n FROM outbox WHERE council=? AND state='review'",code).n,tasks:get("SELECT count(*) n FROM tasks WHERE council=? AND state!='closed'",code).n})),modelConfigured:!!env.OPENAI_API_KEY})}
 if(method==="GET"&&u.pathname==="/admin/queue"&&validCode(u.searchParams.get("council")))return j(res,200,{items:all("SELECT id,council,body,state,created,provider_id FROM outbox WHERE council=? ORDER BY created DESC LIMIT 100",u.searchParams.get("council")),tasks:all("SELECT * FROM tasks WHERE council=? ORDER BY created DESC LIMIT 100",u.searchParams.get("council"))});
 if(method!=="POST")return j(res,404,{ok:false});
 const data=JSON.parse((await read(req)).toString("utf8"));
 if(u.pathname==="/admin/pause"&&typeof data.paused==="boolean"){run("INSERT INTO settings VALUES('pause',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v",data.paused?"1":"0");return j(res,200,{ok:true,paused:paused()})}
 if(u.pathname==="/admin/note"&&validCode(data.council)&&typeof data.body==="string"&&data.body.trim()&&data.body.length<=1000&&!["private","review"].includes(classify(data.body))){run("INSERT INTO notes VALUES(?,?,?,?)",randomUUID(),data.council,data.body.trim(),Date.now());return j(res,201,{ok:true})}
 if(u.pathname==="/admin/decision"&&typeof data.id==="string"&&["approve","reject"].includes(data.action)){
  const row=get("SELECT * FROM outbox WHERE id=? AND state='review'",data.id);if(!row)return j(res,409,{ok:false});
  const state=data.action==="approve"?"approved":"cancelled";
  run("UPDATE outbox SET state=? WHERE id=? AND state='review'",state,row.id);
  return j(res,200,{ok:true,state,sent:state==="approved"?await send(row.id):false});
 }
 if(u.pathname==="/admin/send-approved"&&typeof data.id==="string"){return j(res,200,{ok:true,sent:await send(data.id)})}
 if(u.pathname==="/admin/task"&&typeof data.id==="string"&&["approved","in_progress","closed"].includes(data.state)){
  const row=get("SELECT * FROM tasks WHERE id=?",data.id);if(!row)return j(res,404,{ok:false});
  const owner=typeof data.owner==="string"?data.owner:row.owner;
  if(!consent(row.council,owner))return j(res,409,{ok:false});
  const due=typeof data.due==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(data.due)?data.due:row.due;
  run("UPDATE tasks SET owner=?,state=?,due=? WHERE id=?",owner,data.state,due,row.id);return j(res,200,{ok:true})
 }
 return j(res,400,{ok:false});
 }catch{if(!res.headersSent)j(res,400,{ok:false,error:"Request rejected"})}
});
server.listen(Number(env.PORT||8787),env.HOST||"127.0.0.1",()=>console.log("NABD SOVEREIGN gateway listening; outbound="+(live?"configured":"disabled")));
