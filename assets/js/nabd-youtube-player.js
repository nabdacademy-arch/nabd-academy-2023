/* Shared inline YouTube status and recovery; no enrollment or watch-credit decisions. */
(function(root){
"use strict";
let loading=null;
function playerApi(){
 if(root.YT?.Player)return Promise.resolve(root.YT);
 if(loading)return loading;
 loading=new Promise((resolve,reject)=>{
  const script=document.createElement("script");script.src="https://www.youtube.com/iframe_api";script.async=true;script.referrerPolicy="strict-origin-when-cross-origin";
  const start=Date.now(),timer=setInterval(()=>{if(root.YT?.Player){clearInterval(timer);resolve(root.YT)}else if(Date.now()-start>12000){clearInterval(timer);script.remove();reject(new Error("provider"));}},100);
  script.onerror=()=>{clearInterval(timer);script.remove();reject(new Error("provider"))};document.head.append(script);
 }).catch(e=>{loading=null;throw e});return loading;
}
const hosts=["www.youtube-nocookie.com","www.youtube.com"];
function playerUrl(value){
 try{
  const url=new URL(value);
  if(url.protocol!=="https:"||url.username||url.password||url.port||!hosts.includes(url.hostname))return null;
  if(url.pathname==="/embed/videoseries")return /^PL[A-Za-z0-9_-]{10,80}$/.test(url.searchParams.get("list")||"")?url:null;
  if(/^\/embed\/[A-Za-z0-9_-]{11}$/.test(url.pathname))return url;
 }catch{}
 return null;
}
function configure(frame,value,standard=false){
 const url=playerUrl(value);
 if(!url)return null;
 url.hostname=hosts[standard?1:0];
 url.searchParams.set("playsinline","1");
 if(/^https?:$/.test(root.location.protocol)){
  url.searchParams.set("enablejsapi","1");
  url.searchParams.set("origin",root.location.origin);
 }
 frame.referrerPolicy="strict-origin-when-cross-origin";
 frame.allow="autoplay; fullscreen; encrypted-media; picture-in-picture";
 frame.allowFullscreen=true;
 return url.href;
}
function watch(frame,{valid,onError,onReady}){
 const api=root.NABDWatchEvidence?.playerApi||playerApi;
 let live=true,adapter=null;
 const alive=()=>live&&valid()&&frame.isConnected;
 // A missing API response is not proof that playback failed; never replace a
 // working frame on a timeout. Keep the user-initiated fallback available.
 const timer=setTimeout(()=>{if(alive())onError(null)},15000);
 api().then(YT=>{
  if(!alive())return;
  adapter=new YT.Player(frame,{events:{
   onReady:()=>{clearTimeout(timer);if(alive())onReady();},
   onStateChange:e=>{if(e.data===1){clearTimeout(timer);if(alive())onReady();}},
   onError:e=>{clearTimeout(timer);if(alive())onError(e.data);}
  }});
 }).catch(()=>{}); // The iframe runs even if the status API is blocked.
 return ()=>{live=false;clearTimeout(timer);if(!frame.isConnected)try{adapter?.destroy()}catch{}};
}
function status(code,t){
 switch(code){
  case 100:return t("يوتيوب لم يُتح هذا الفيديو؛ ربما أُزيل أو أصبح خاصًا.","YouTube did not make this video available. It may have been removed or made private.");
  case 101:case 150:return t("ناشر الفيديو لا يسمح بتشغيله داخل نبض. استخدم رابط المصدر.","The publisher does not permit playback inside NABD. Use the original source.");
  case 153:return t("يوتيوب لم يتعرّف على صفحة نبض. إذا كنت داخل واتساب أو تطبيق آخر، افتح صفحة نبض نفسها في Chrome أو Safari وجرب مجددًا.","YouTube did not recognize the NABD page. If you opened it in WhatsApp or another app, open the NABD page itself in Chrome or Safari and try again.");
  case null:return t("لم يؤكد يوتيوب جاهزية المشغّل. إذا لم يعمل، جرّب إعادة التحميل أو بدّل المشغّل هنا.","YouTube did not confirm the player is ready. If it does not work, reload or switch player here.");
  default:return t("تعذّر تشغيل الفيديو. جرّب إعادة التحميل أو المشغّل الآخر هنا.","The video could not play. Try reloading or switching player here.");
 }
}
const api=Object.freeze({playerApi,playerUrl,configure,watch,status});
if(typeof module==="object"&&module.exports)module.exports=api;else root.NABDYoutubePlayer=api;
})(typeof window!=="undefined"?window:globalThis);
