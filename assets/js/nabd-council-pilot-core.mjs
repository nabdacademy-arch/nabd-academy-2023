/* Synthetic pilot: data and authority exist only inside this local exercise.
   The optional advisor is deliberately not an input to this transition engine. */
export const stages=Object.freeze(["academic","research","quality","digital"]);
export const fixtures=Object.freeze(["ready","missing"]);
const commands=new Set(["advance","attach","outage","restore","human"]);
const backups=new Set(["academic","digital"]);
const historyLimit=48;
export function makePilot(scenario="ready"){
 if(!fixtures.includes(scenario))throw new Error("Unknown scenario");
 return {scenario,version:0,revision:1,stage:"academic",state:"running",
  evidence:scenario==="ready",roundTrips:0,artifacts:{},outage:"",audit:[],commands:[]};
}
const denied=(pilot,reason)=>({ok:false,pilot,reason});
export function step(pilot,action,expectedVersion){
 if(!pilot||expectedVersion!==pilot.version)return denied(pilot,"stale");
 if(!commands.has(action)||pilot.commands.length>=historyLimit||pilot.state==="complete")return denied(pilot,"invalid");
 const next={...pilot,artifacts:{...pilot.artifacts},commands:[...pilot.commands,action],version:pilot.version+1,audit:[...pilot.audit]};
 const log=(kind,from,to,actor=from)=>next.audit.push({seq:next.version,kind,from,to,actor,revision:next.revision});
 const stage=pilot.stage;
 if(action==="outage"){
  if(pilot.state!=="running"||pilot.outage)return denied(pilot,"invalid");
  next.outage=stage;
  if(!backups.has(stage))next.state="blocked";
  log(backups.has(stage)?"backup_ready":"blocked",stage,stage,"coordinator");
 }else if(action==="restore"){
  if(pilot.outage!==stage)return denied(pilot,"invalid");
  next.outage="";
  if(pilot.state==="blocked")next.state="running";
  log("restored",stage,stage,"coordinator");
 }else if(action==="attach"){
  if(stage!=="academic"||pilot.evidence||!pilot.roundTrips||pilot.state!=="running")return denied(pilot,"invalid");
  next.evidence=true;next.revision++;next.state="running";next.outage="";
  delete next.artifacts.academic;delete next.artifacts.research;delete next.artifacts.quality;
  log("evidence",stage,stage,"operator");
 }else if(action==="human"){
  if(stage!=="human"||pilot.state!=="approval"||!stages.every(s=>pilot.artifacts[s]?.revision===pilot.revision))return denied(pilot,"invalid");
  next.state="complete";log("approval_demo","human","complete","operator");
 }else{
  if(pilot.state!=="running"||!stages.includes(stage))return denied(pilot,"invalid");
  const idx=stages.indexOf(stage);
  if(!stages.slice(0,idx).every(s=>pilot.artifacts[s]?.revision===pilot.revision))return denied(pilot,"invalid");
  const actor=pilot.outage===stage?"backup":stage;
  if(actor==="backup"&&!backups.has(stage))return denied(pilot,"invalid");
  if(stage==="research"&&!pilot.evidence){
   next.roundTrips++;next.stage="academic";next.outage="";
   log("return",stage,"academic",actor);
  }else{
   if(stage==="academic"&&pilot.roundTrips&&!pilot.evidence)return denied(pilot,"evidence_required");
   next.artifacts[stage]={revision:pilot.revision,actor};
   next.stage=stages[idx+1]||"human";next.outage="";
   if(next.stage==="human")next.state="approval";
   log("handoff",stage,next.stage,actor);
  }
 }
 return {ok:true,pilot:next};
}
export function replay(scenario,history){
 if(!Array.isArray(history)||history.length>historyLimit)throw new Error("Invalid pilot history");
 let pilot=makePilot(scenario);
 for(const action of history){
  const result=step(pilot,action,pilot.version);
  if(!result.ok)throw new Error("Invalid pilot history");
  pilot=result.pilot;
 }
 return pilot;
}
export function available(pilot){
 const {stage,state,outage,roundTrips,evidence}=pilot;
 if(state==="approval")return ["human"];
 if(state==="blocked")return ["restore"];
 if(state!=="running")return [];
 const items=[];
 if(stage==="academic"&&roundTrips&&!evidence)return ["attach"];
 items.push("advance");
 if(outage)items.push("restore");
 else items.push("outage");
 return items;
}
export function cortexRequest(stage,scenario,evidence){
 if(!stages.includes(stage)||!fixtures.includes(scenario))return null;
 const tasks={
  academic:"اقترح قائمة قصيرة لتجهيز أهداف درس اصطناعي في علم الأنسجة وتقييمه.",
  research:"اقترح كيف يتحقق المراجع من كفاية الدليل في درس اصطناعي، دون جلب مصادر أو اختلاقها.",
  quality:"اقترح قائمة تحقق تقيس اتساق أهداف درس اصطناعي مع أسئلة التقييم.",
  digital:"اقترح طريقة اختبار عرض مسودة درس اصطناعي على الهاتف قبل عرضها على المخوّل."
 };
 const task="NABD | تمرين اصطناعي فقط دون سجلات حقيقية. "+tasks[stage]+(evidence?" حزمة دليل تجريبية موجودة.":" حزمة الدليل التجريبية غير مكتملة.");
 return {task,domain:"education",department:({academic:"academic",research:"research",quality:"operations",digital:"technology"})[stage],dispatch:false};
}
