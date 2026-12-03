import {available,stages} from "./nabd-council-pilot-core.mjs?v=1";
export function autoBlocker(pilot){
 if(pilot?.state==="approval")return "approval";
 if(pilot?.state==="blocked")return "reviewer";
 if(pilot?.state==="complete")return "complete";
 if(!pilot||pilot.state!=="running"||!stages.includes(pilot.stage))return "invalid";
 if(!available(pilot).includes("advance"))return pilot.roundTrips&&!pilot.evidence?"evidence":"invalid";
 return "";
}
// Browser-local only. The sole allowed operation is a guarded synthetic advance.
export function createAutoRunner({read,advance,allowed,onChange,schedule=setTimeout,cancel=clearTimeout,delay=950}){
 let generation=0,timer=null,running=false,completed=0;
 function publish(reason){onChange({running,reason});}
 function stop(reason="manual"){
  const wasRunning=running;running=false;++generation;
  if(timer!==null){cancel(timer);timer=null;}
  if(wasRunning)publish(reason);
 }
 function tick(token){
  if(token!==generation||!running)return;
  timer=null;
  const state=read(),blocked=!allowed()?"unavailable":autoBlocker(state);
  if(blocked){stop(blocked);return;}
  if(completed>=stages.length){stop("limit");return;}
  try{if(advance(state.version)!==true){stop("invalid");return;}}
  catch{stop("invalid");return;}
  if(token!==generation||!running)return;
  completed++;
  const next=autoBlocker(read());
  if(next){stop(next);return;}
  timer=schedule(()=>tick(token),delay);
 }
 function start(){
  if(running)return false;
  const blocked=!allowed()?"unavailable":autoBlocker(read());
  if(blocked){publish(blocked);return false;}
  running=true;completed=0;const token=++generation;
  timer=schedule(()=>tick(token),delay);publish("running");return true;
 }
 return {start,stop,get running(){return running;}};
}
