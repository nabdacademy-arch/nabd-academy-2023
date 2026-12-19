/* Browser and Node shared, no dependencies. Hashes prove consistency, not authenticity. */
(function(root){
"use strict";
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const bounded=(s,n)=>typeof s==="string"&&s.length<=n;
const cp=s=>Array.from(s);
async function sha(s){const c=root.crypto||(typeof require==="function"?require("node:crypto").webcrypto:null);assert(c&&c.subtle,"WebCrypto requires a trusted local browser context");return Array.from(new Uint8Array(await c.subtle.digest("SHA-256",new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,"0")).join("")}
function safeURL(s){try{if(!bounded(s,2048)||!/^https:\/\//.test(s))return false;const u=new URL(s);return !u.username&&!u.password&&!u.hash&&!u.port&&/^[a-z0-9.-]+$/.test(u.hostname)&&u.hostname.includes(".")&&/[a-z]/.test(u.hostname.split(".").pop())&&!/\.(local|internal|localhost)$/.test(u.hostname)}catch{return false}}
async function inspect(b){
 assert(b&&b.schema==="nabd-evidence/1"&&["synthetic","live"].includes(b.mode)&&bounded(b.query,300),"Unsupported bundle schema");
 assert(Array.isArray(b.sources)&&b.sources.length<=50&&Array.isArray(b.evidence)&&b.evidence.length<=200&&Array.isArray(b.review_queue)&&b.review_queue.length<=100,"Bundle size or structure invalid");
 const source=new Map(), evidence=new Map();const errors=[];
 for(const s of b.sources){
  assert(s&&bounded(s.id,40)&&bounded(s.title,300)&&bounded(s.text,240000)&&bounded(s.sha256,64)&&Number.isSafeInteger(s.characters),"Malformed source");
  assert(!source.has(s.id),"Duplicate source ID");source.set(s.id,s);
  if(!safeURL(s.url)||s.id!=="S-"+(await sha(s.url)).slice(0,16)||s.sha256!==await sha(s.text)||s.characters!==cp(s.text).length)errors.push("Source mismatch: "+s.id)
 }
 for(const e of b.evidence){
  assert(e&&bounded(e.id,40)&&bounded(e.source_id,40)&&bounded(e.excerpt,1000)&&Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end),"Malformed evidence");
  assert(!evidence.has(e.id),"Duplicate evidence ID");evidence.set(e.id,e);
  const s=source.get(e.source_id);
  if(!s||e.start<0||e.end<=e.start||e.end>cp(s.text).length||cp(s.text).slice(e.start,e.end).slice(0,500).join("")!==e.excerpt||e.id!=="E-"+(await sha(e.source_id+":"+s.sha256+":"+e.start+":"+e.end)).slice(0,16))errors.push("Evidence mismatch: "+e.id)
 }
 for(const p of b.review_queue){if(!p||!evidence.has(p.a)||!evidence.has(p.b)||p.a===p.b||!bounded(p.reason,2000))errors.push("Invalid review link")}
 return {ok:errors.length===0,errors,source,evidence}
}
async function synthetic(){
 const texts=["Offline medical education learning retention improved by 15% in a fictional group after four weeks.","Offline medical education learning retention improved by 8% in a fictional group after two weeks.","Offline medical education learning retention requires predefined measures; this fictional source has no empirical result."];
 const sources=[],evidence=[];
 for(let i=0;i<texts.length;i++){const text=texts[i],url="https://example.org/fictional-"+(i+1),id="S-"+(await sha(url)).slice(0,16),hash=await sha(text),end=cp(text).length;sources.push({id,url,title:"Synthetic scenario "+String.fromCharCode(65+i),text,characters:end,sha256:hash,retrieved_at:"Fictional fixture"});evidence.push({id:"E-"+(await sha(id+":"+hash+":0:"+end)).slice(0,16),source_id:id,start:0,end,excerpt:text,score:4,status:"unreviewed"})}
 return {schema:"nabd-evidence/1",mode:"synthetic",query:"Offline medical education learning retention",sources,evidence,review_queue:[{a:evidence[0].id,b:evidence[1].id,reason:"Different fictional values, follow-up periods and populations. Compare study context before interpretation.",status:"requires_human_review"}],api_calls:0}
}
function exportReview(bundle,decision){const items=[];for(const p of bundle.review_queue){const key=p.a+"|"+p.b,d=decision.get(key);if(d&&["context-differs","needs-expert","not-relevant"].includes(d.status)){items.push({a:p.a,b:p.b,status:d.status,note:String(d.note||"").slice(0,1000)})}}return {schema:"nabd-review/1",mode:bundle.mode,source_hashes:bundle.sources.map(s=>({id:s.id,sha256:s.sha256})),decisions:items,created_at:new Date().toISOString(),disclaimer:"Reviewer triage only; no scientific verdict, independent validation or authentication."}}
const api={sha,safeURL,inspect,synthetic,exportReview};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.NABDIntegrity=api
})(globalThis);
