/* Curated teaching sources. Deliberately separate from required videos and award logic. */
(function(root){
"use strict";
const protectedSlugs=new Set(["general-anatomy","medical-terminology","physiology","biochemistry","pathology"]);
const instituteHosts=new Set(["lectures.najah.edu","lectures.iugaza.edu.ps","www.edraak.org","www.youtube.com","az-haddou.net","elearning.univ-biskra.dz"]);
const videoId=/^[A-Za-z0-9_-]{11}$/;
let active=null;
function secureLink(value){
 if(typeof value!=="string")return null;
 try{
  const u=new URL(value);if(u.protocol!=="https:"||u.username||u.password||u.port||!instituteHosts.has(u.hostname))return null;
  if(u.hostname==="www.youtube.com"&&!(u.pathname==="/playlist"&&/^PL[A-Za-z0-9_-]{8,79}$/.test(u.searchParams.get("list")||"")||
     u.pathname==="/watch"&&videoId.test(u.searchParams.get("v")||"")))return null;
  return u.href;
 }catch{return null;}
}
function series(slug){
 if(protectedSlugs.has(slug))return [];
 const db=root.NABDArabicSeriesCatalog;
 if(!db||!Object.hasOwn(db,slug)||!Array.isArray(db[slug]))return [];
 return db[slug].flatMap(s=>{
  if(!s||typeof s.title!=="string"||!s.title.trim()||typeof s.presenter!=="string"||!s.presenter.trim()||
      !Array.isArray(s.topics)||s.topics.length!==2||s.topics.some(t=>typeof t!=="string"||!t.trim())||
      s.scope!=="course")return [];
  const url=secureLink(s.url);
  const clips=Array.isArray(s.clips)?s.clips.filter(c=>c&&videoId.test(c.id)&&typeof c.title==="string"&&c.title.trim()):[];
  // Require the complete original index; selected inline clips are optional.
  if(!url)return [];
  const sources=Array.isArray(s.sources)?s.sources.flatMap(m=>{
   const target=secureLink(m?.url);
   return target&&Array.isArray(m.label)&&m.label.length===2&&m.label.every(v=>typeof v==="string"&&v.trim())?[{url:target,label:m.label}]:[];
  }):[];
  return [{...s,url,clips,sources}];
 });
}
function n(tag,className,value){
 const el=document.createElement(tag);
 if(className)el.className=className;
 if(value)el.textContent=value;
 return el;
}
function anchor(href,label){
 const a=n("a","mdl-ar-source-link",label);a.href=href;a.target="_blank";a.rel="noopener noreferrer";return a;
}
function clear(restore=false){
 if(!active)return;
 const {host,trigger,stop}=active;active=null;
 stop?.();
 host.hidden=true;host.replaceChildren();
 if(restore&&trigger.isConnected)trigger.focus();
}
function monitor(session,frame,status,t,retry){
 const api=root.NABDWatchEvidence?.playerApi;
 let adapter=null;
 const alive=()=>active===session&&frame.isConnected;
 const paint=(ar,en,canRetry=false)=>{
  if(!alive())return;
  status.textContent=t(ar,en);status.hidden=false;retry.hidden=!canRetry;
 };
 let timer=setTimeout(()=>paint("لم نتلقَّ تأكيدًا من يوتيوب. جرّب تشغيل الفيديو أو أعد التحميل.","YouTube did not confirm playback. Try pressing play or reload.",true),18000);
 session.stop=()=>{
  clearTimeout(timer);
  try{adapter?.destroy()}catch{}
 };
 if(!api){clearTimeout(timer);return}
 api().then(YT=>{
  if(!alive())return;
  adapter=new YT.Player(frame,{events:{
   onReady:()=>{
    if(!alive())return;
    clearTimeout(timer);status.hidden=true;retry.hidden=true;
   },
   onStateChange:event=>{
    if(!alive()||event.data!==1)return;
    clearTimeout(timer);status.hidden=true;retry.hidden=true;
   },
   onError:event=>{
    clearTimeout(timer);
    const code=event.data;
    if(code===101||code===150)paint("ناشر الفيديو لا يسمح بتشغيله داخل نبض. يمكنك فتحه من المصدر.","The publisher does not allow playback inside NABD. You can open the original.");
    else if(code===100)paint("يوتيوب لم يُتح الفيديو؛ ربما أزاله الناشر أو جعله خاصًا.","YouTube did not make this video available. It may have been removed or made private.");
    else if(code===153)paint("يوتيوب لم يتعرّف على صفحة نبض. جرّب إعادة التحميل من المتصفح.","YouTube did not recognize the NABD page. Try reloading in your browser.",true);
    else paint("تعذّر تشغيل الفيديو داخل نبض الآن. جرّب إعادة التحميل.","This video could not play inside NABD right now. Try reloading.",true);
   }
  }});
 }).catch(()=>{}); // Leave the original iframe working when the monitoring script is unavailable.
}
function mount(parent,{course,enrollment,lang,isCurrent,player}){
 const items=series(course?.slug);
 if(!items.length||!enrollment||enrollment.course_id!==course.id||
     !["active","enrolled","approved","completed","complete"].includes(enrollment.status))return;
 const t=(ar,en)=>lang==="en"?en:ar;
 const box=n("details","mdl-ar-series"),head=n("summary","",t("محاضرات عربية","Arabic lectures"));
 const info=n("p","mdl-ar-note",t("مواد من مصادرها الأصلية، منفصلة عن مشاهدة نبض المطلوبة والاختبار والشهادة.","Teaching from original publishers, separate from required NABD viewing, exams and certificates."));
 box.append(head,info);parent.append(box);
 for(const item of items){
  const sect=n("section","mdl-ar-item");
  const scope=item.curated===true?t("مسار عربي يغطي محاور المساق","Arabic pathway covering the course topics"):t("دورة عربية كاملة","Complete Arabic course");
  sect.append(n("span","mdl-study-tag",scope),n("h4","",item.title),n("p","mdl-ar-presenter",item.presenter),n("p","mdl-ar-note",item.topics[lang==="en"?1:0]));
  if(item.url)sect.append(anchor(item.url,item.curated===true?t("بداية المسار من المصدر ↗","First lecture at the source ↗"):item.sources.length?t("الفهرس الأساسي ↗","Primary source index ↗"):t("افتح جميع المحاضرات في المصدر ↗","Open all lectures at the source ↗")));
  for(const source of item.sources)sect.append(anchor(source.url,t(...source.label)));
  if(item.clips.length){
   const list=n("ol","mdl-ar-clips");
   for(const clip of item.clips){
    const li=n("li");
    if(player){
     const b=n("button","mdl-ar-play",clip.title);b.type="button";
     const open=()=>{
      if(!box.isConnected||!box.open||!isCurrent())return;
      clear();const session={host:player,trigger:b,box};active=session;
      const title=n("h3","",clip.title);title.tabIndex=-1;
      const close=n("button","mdl-ar-play",t("أغلق المشغّل","Close player"));close.type="button";
      close.addEventListener("click",()=>clear(true));
      const iframe=n("iframe","mdl-ar-iframe");iframe.title=clip.title;
      const media=new URL("https://www.youtube-nocookie.com/embed/"+clip.id);
      media.searchParams.set("playsinline","1");
      if(root.NABDWatchEvidence?.playerApi&&/^https?:$/.test(root.location.protocol)){
       media.searchParams.set("enablejsapi","1");media.searchParams.set("origin",root.location.origin);
      }
      iframe.src=media.href;
      const status=n("p","mdl-ar-note");status.setAttribute("role","status");status.hidden=true;
      const retry=n("button","mdl-ar-play",t("أعد تحميل الفيديو","Reload video"));retry.type="button";retry.hidden=true;retry.addEventListener("click",open);
      iframe.setAttribute("allowfullscreen","");iframe.referrerPolicy="strict-origin-when-cross-origin";
      player.append(title,iframe,status,retry,close,anchor("https://www.youtube.com/watch?v="+clip.id,t("افتح الفيديو على يوتيوب ↗","Open on YouTube ↗")));player.hidden=false;
      monitor(session,iframe,status,t,retry);
      title.focus();
      if(typeof player.scrollIntoView==="function")player.scrollIntoView({block:"start"});
     };
     b.addEventListener("click",open);
     li.append(b);
    }else li.append(anchor("https://www.youtube.com/watch?v="+clip.id,clip.title));
    list.append(li);
   }
   sect.append(list);
  }
  box.append(sect);
 }
 box.addEventListener("toggle",()=>{if(!box.open&&active?.box===box)clear()});
}
const api=Object.freeze({series,mount,clear,secureLink});
if(typeof module!=="undefined"&&module.exports)module.exports=api;
root.NABDArabicSeries=api;
})(typeof window!=="undefined"?window:globalThis);
