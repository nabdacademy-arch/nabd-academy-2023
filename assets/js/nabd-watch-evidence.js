/* Session-scoped YouTube playback evidence; no offline credit or attention claims. */
(function(root){
"use strict";
const sampleMs=700, checkpointMs=5000;
function plausible(previous,next,ms,rate){
 return Number.isFinite(previous)&&Number.isFinite(next)&&next>=previous&&ms>=0&&ms<=2200&&
  next-previous<=ms*Math.min(2,Math.max(.25,rate))+220;
}
let loading=null;
function youtube(){
 if(root.YT?.Player)return Promise.resolve(root.YT);
 if(loading)return loading;
 loading=new Promise((resolve,reject)=>{
  const script=document.createElement("script");script.src="https://www.youtube.com/iframe_api";script.async=true;script.referrerPolicy="strict-origin-when-cross-origin";
  const start=Date.now(),timer=setInterval(()=>{if(root.YT?.Player){clearInterval(timer);resolve(root.YT)}else if(Date.now()-start>12000){clearInterval(timer);script.remove();reject(new Error("provider"));}},100);
  script.onerror=()=>{clearInterval(timer);script.remove();reject(new Error("provider"))};document.head.append(script);
 }).catch(e=>{loading=null;throw e});return loading;
}
const child=(tag,text)=>{const x=document.createElement(tag);if(text)x.textContent=text;return x};
function mount({host,db,course,video,t,valid,refreshPlayer,onChange}){
 let generation=0,active=false,adapter=null,timer=null,disposed=false,snapshot=null;
 let nonce=null,chain=Promise.resolve(),submittedAt=0,last=null,manualSeek=false,activeFrame=null,anchorNeeded=true,readyTimer=null;
 const title=child("strong",t("إكمال المشاهدة","Watch completion")),info=child("p"),meter=child("progress"),controls=child("div"),start=child("button",t("ابدأ احتساب المشاهدة","Start tracking")),resume=child("button",t("تابع من أول جزء غير محسوب","Resume at first uncounted point"));
 host.className="nsc-watch-evidence";controls.className="nsc-study-toolbar";meter.max=100;meter.value=0;meter.setAttribute("aria-label",title.textContent);
 [start,resume].forEach(x=>{x.type="button";x.className="nsc-button"});resume.hidden=true;
 controls.append(start,resume);info.setAttribute("role","status");host.append(title,meter,info,controls);
 const alive=()=>!disposed&&valid();
 const stamp=()=>performance.now();
 const position=p=>Math.max(0,Math.round((p.getCurrentTime()||0)*1000));
 function paint(data){
  if(!alive()||!data?.available)return;
  const prior=snapshot?.completed;snapshot=data;
  const percent=Math.min(data.completed?100:99,Math.floor(100*data.watched_ms/data.duration_ms));
  meter.value=percent;
  const text=data.completed?t("اكتملت المشاهدة المسجلة. هذا ليس إصدار شهادة.","Recorded viewing complete. No certificate has been issued."):
   t("المشاهدة المحسوبة: ","Recorded viewing: ")+percent+"% · "+t("الأجزاء المتخطّاة لا تُحسب.","Skipped sections do not count.");
  if(info.textContent!==text)info.textContent=text;
  resume.hidden=!active||data.completed||!adapter||data.resume_ms<=0;
  if(data.completed&&!prior)onChange?.();
 }
 function failure(message){if(!alive())return;info.textContent=message;start.disabled=false;}
 async function rpc(name,extra={}){
  const r=await db.rpc(name,{p_course:course,p_video:video,...extra});
  if(r.error)throw r.error;return r.data;
 }
 function enqueue(ms,credit,ended=false){
  const g=generation;if(!nonce||!alive())return;
  submittedAt=stamp();
  chain=chain.then(async()=>{
   if(!alive()||g!==generation||!nonce)return;
   const result=await rpc("nabd_watch_tick",{p_nonce:nonce,p_position_ms:ms,p_credit:credit,p_ended:ended});
   if(!alive()||g!==generation)return;
   if(result?.stale){nonce=null;active=false;clearInterval(timer);start.hidden=false;resume.hidden=true;failure(t("تغيّرت جلسة المشاهدة. اضغط البدء مرة أخرى.","Viewing session changed. Start tracking again."));return;}
   paint(result);
  }).catch(()=>{if(alive()&&g===generation){anchorNeeded=true;failure(t("توقف حفظ المشاهدة مؤقتًا؛ لا يُحسب الوقت أثناء الانقطاع.","Saving paused. Disconnected time is not credited."));}});
 }
 function resetAdapter(){
  generation++;clearTimeout(readyTimer);clearInterval(timer);timer=null;nonce=null;last=null;anchorNeeded=true;manualSeek=false;
  if(adapter){if(!activeFrame?.isConnected)try{adapter.destroy()}catch{}adapter=null;}
 }
 function onFrame(frame){
  if(!active||!alive())return;
  resetAdapter();activeFrame=frame;
  const g=generation;
  youtube().then(YT=>{
   if(!alive()||g!==generation||!frame.isConnected)return;
   readyTimer=setTimeout(()=>{if(alive()&&g===generation&&!nonce){start.hidden=false;failure(t("لم يستجب المشغّل للتتبّع. يمكنك إعادة المحاولة.","The player did not respond to tracking. You can retry."));}},15000);
   adapter=new YT.Player(frame,{events:{
    onReady:async e=>{
     if(!alive()||g!==generation)return;clearTimeout(readyTimer);
     try{const result=await rpc("nabd_watch_start");if(!alive()||g!==generation)return;
      if(!result?.nonce)throw Error("media");nonce=result.nonce;paint(result);last=null;submittedAt=stamp();
      timer=setInterval(()=>{
       if(!alive()||g!==generation||!nonce||!adapter)return;
       const ms=position(adapter),now=stamp();
       if(document.hidden||navigator.onLine===false||adapter.getPlayerState()!==1){
        if(last){enqueue(last.ms,true);last=null;}anchorNeeded=true;return;
       }
       if(anchorNeeded||!last||manualSeek||!plausible(last.ms,ms,now-last.at,adapter.getPlaybackRate())){
        enqueue(ms,false);last={ms,at:now};anchorNeeded=false;manualSeek=false;return;
       }
       last={ms,at:now};
       if(now-submittedAt>=checkpointMs)enqueue(ms,true);
      },sampleMs);
     }catch{if(alive()&&g===generation){start.hidden=false;failure(t("تعذّر بدء الحفظ. يمكنك مشاهدة الفيديو دون اعتماد هذا الوقت.","Could not start saving. You can still watch without recorded credit."));}}
    },
    onStateChange:e=>{
     if(!alive()||g!==generation||!nonce)return;
     if(e.data===1&&!last&&!document.hidden){const ms=position(e.target);enqueue(ms,false);last={ms,at:stamp()};anchorNeeded=false;manualSeek=false;return;}
     if(!last)return;
     if(e.data===0){const ms=position(e.target),now=stamp();if(!document.hidden&&plausible(last.ms,ms,now-last.at,e.target.getPlaybackRate()))enqueue(ms,true,true);last=null;anchorNeeded=true;}
     else if(e.data===2||e.data===3){enqueue(last.ms,true);last=null;anchorNeeded=true;}
    },
    onError:()=>{if(!alive()||g!==generation)return;clearTimeout(readyTimer);clearInterval(timer);nonce=null;last=null;start.hidden=false;failure(t("يوتيوب لم يفتح الفيديو داخل نبض. الفتح من المصدر لا يُحسب آليًا.","YouTube did not open this video in NABD. Watching at the original source is not recorded."));}
   }});
  }).catch(()=>{if(alive()&&g===generation){start.hidden=false;failure(t("واجهة التتبّع غير متاحة الآن؛ جرّب مرة أخرى.","Tracking is unavailable. Try again."));}});
 }
 start.addEventListener("click",()=>{if(!alive())return;active=true;start.hidden=true;info.textContent=t("جارٍ تجهيز التتبّع. شغّل الفيديو بعد التحميل.","Preparing tracking. Play the video after loading.");refreshPlayer();});
 resume.addEventListener("click",()=>{if(!alive()||!adapter||!snapshot)return;manualSeek=true;last=null;anchorNeeded=true;adapter.seekTo(Math.max(0,(snapshot.resume_ms-800)/1000),true);});
 info.textContent=t("للاحتساب، ابدأ التتبّع هنا ثم شغّل الفيديو داخل نبض. لا كاميرا ولا تسجيل صوت.","Start tracking here, then play inside NABD. No camera or microphone recording.");
 rpc("nabd_watch_status").then(result=>{if(!alive())return;if(result?.available){paint(result);if(!result.completed)info.textContent+=t(" اضغط «ابدأ احتساب المشاهدة» للتسجيل."," Choose Start tracking to record playback.");}else{start.hidden=true;info.textContent=t("هذا الفيديو ليس ضمن سجل المشاهدة بعد.","This video is not registered for watch evidence.");}}).catch(()=>failure(t("تعذّر تحميل سجل المشاهدة الآن.","Could not load watch evidence.")));
 return {src(url){if(!active)return url;const u=new URL(url);u.searchParams.set("enablejsapi","1");u.searchParams.set("origin",root.location.origin);return u.href;},onFrame,dispose(){disposed=true;resetAdapter()}};
}
const api={plausible,mount,playerApi:youtube};
if(typeof module==="object"&&module.exports)module.exports=api;else root.NABDWatchEvidence=Object.freeze(api);
})(typeof window!=="undefined"?window:globalThis);
