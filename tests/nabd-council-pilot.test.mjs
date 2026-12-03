import test from "node:test";
import assert from "node:assert/strict";
import {makePilot,step,replay,available,cortexRequest} from "../assets/js/nabd-council-pilot-core.mjs";
function apply(p,action){const r=step(p,action,p.version);assert.equal(r.ok,true,r.reason);return r.pilot;}
test("each council hands off the same case, and only the simulated operator closes it",()=>{
 let p=makePilot();
 for(const stage of ["academic","research","quality","digital"]){
  assert.equal(p.stage,stage);assert.equal(step(p,"human",p.version).ok,false);
  p=apply(p,"advance");assert.equal(p.artifacts[stage].revision,1);
 }
 assert.equal(p.state,"approval"); assert.deepEqual(available(p),["human"]);
 assert.equal(step(p,"advance",p.version).ok,false);
 p=apply(p,"human");
 assert.equal(p.state,"complete");assert.equal(p.audit.at(-1).actor,"operator");
 assert.deepEqual(replay("ready",p.commands),p);
});
test("missing evidence returns for correction; a new revision invalidates the earlier draft",()=>{
 let p=apply(apply(makePilot("missing"),"advance"),"advance");
 assert.equal(p.stage,"academic");assert.equal(p.audit.at(-1).kind,"return");
 assert.equal(step(p,"advance",p.version).reason,"evidence_required");
 p=apply(p,"attach");assert.equal(p.revision,2);assert.equal(p.artifacts.academic,undefined);
 p=apply(apply(p,"advance"),"advance");assert.equal(p.stage,"quality");
 assert.equal(p.artifacts.research.revision,2);
});
test("only permitted backups resume; no peer can bypass a specialist review",()=>{
 let p=apply(makePilot(),"outage");
 assert.equal(p.state,"running");p=apply(p,"advance");
 assert.equal(p.stage,"research");assert.equal(p.artifacts.academic.actor,"backup");
 p=apply(p,"outage");assert.equal(p.state,"blocked");assert.deepEqual(available(p),["restore"]);
 assert.equal(step(p,"advance",p.version).ok,false);
 const restored=replay("ready",p.commands);assert.deepEqual(restored,p);
 p=apply(apply(restored,"restore"),"advance");assert.equal(p.stage,"quality");
 assert.equal(p.artifacts.research.actor,"research");
});
test("reject stale, invented and malformed event history",()=>{
 const p=apply(makePilot(),"advance");
 assert.equal(step(p,"advance",0).reason,"stale");assert.equal(step(p,"publish",1).ok,false);
 assert.throws(()=>replay("ready",["human"]));assert.throws(()=>replay("unknown",[]));
 assert.throws(()=>replay("ready",Array(49).fill("advance")));
});
test("CORTEX receives only fixed synthetic text, not arbitrary data or dispatch authority",()=>{
 const p=cortexRequest("research","missing",false);
 assert.deepEqual(Object.keys(p),["task","domain","department","dispatch"]);
 assert.equal(p.dispatch,false);assert.equal(p.domain,"education");assert.equal(p.department,"research");
 assert.match(p.task,/اصطناعي فقط/);
 assert.equal(cortexRequest("human","ready",true),null);
 assert.equal(cortexRequest("research","custom data",true),null);
});

test("automatic execution stops at missing evidence, then resumes only on explicit start",async()=>{
 const {createAutoRunner}=await import("../assets/js/nabd-council-auto.mjs");
 let p=makePilot("missing"),cb,last;
 const auto=createAutoRunner({read:()=>p,advance:v=>{const r=step(p,"advance",v);p=r.pilot;return r.ok;},allowed:()=>true,onChange:x=>last=x,schedule:fn=>{cb=fn;return 1},cancel:()=>{cb=null}});
 assert.equal(auto.start(),true);cb();cb();
 assert.equal(auto.running,false);assert.equal(last.reason,"evidence");assert.equal(p.version,2);
 assert.equal(auto.start(),false);
 p=apply(p,"attach");assert.equal(auto.running,false);
 auto.start();
 for(let i=0;i<4;i++)cb();
 assert.equal(last.reason,"approval");assert.equal(p.state,"approval");
 assert.equal(auto.start(),false);
});
test("stop invalidates even a queued callback, and cannot skip lost reviewer or authorization",async()=>{
 const {createAutoRunner}=await import("../assets/js/nabd-council-auto.mjs");
 let p=makePilot(),queue=[],signedIn=true,last;
 const auto=createAutoRunner({read:()=>p,advance:v=>{const r=step(p,"advance",v);p=r.pilot;return r.ok;},allowed:()=>signedIn,onChange:x=>last=x,schedule:fn=>{queue.push(fn);return queue.length;},cancel:()=>{}});
 auto.start();assert.equal(auto.start(),false);auto.stop();queue.shift()();
 assert.equal(p.version,0);assert.equal(last.reason,"manual");
 auto.start();queue.shift()();assert.equal(p.stage,"research");
 p=apply(p,"outage");queue.shift()();assert.equal(last.reason,"reviewer");assert.equal(p.stage,"research");
 p=apply(p,"restore");auto.start();signedIn=false;queue.shift()();assert.equal(last.reason,"unavailable");assert.equal(p.stage,"research");
});
