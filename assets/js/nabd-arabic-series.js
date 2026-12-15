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
 host.hidden=true;host.replaceChildren();
 stop?.();
 if(restore&&trigger.isConnected)trigger.focus();
}
function play({player,box,b,isCurrent,t,title,embed,original}){
 let standard=false,simple=false;
 function open(focus=true){
  if(!box.isConnected||!box.open||!isCurrent())return;
  clear();const session={host:player,trigger:b,box};active=session;
  const heading=n("h3","",title);heading.tabIndex=-1;
  const close=n("button","mdl-ar-play",t("أغلق المشغّل","Close player"));close.type="button";close.addEventListener("click",()=>clear(true));
  const frame=n("iframe","mdl-ar-iframe");frame.title=title;
  const youtube=root.NABDYoutubePlayer;
  frame.setAttribute("allowfullscreen","");frame.referrerPolicy="strict-origin-when-cross-origin";
  frame.src=youtube?.configure(frame,embed,standard)||embed;
  const status=n("p","mdl-ar-note");status.setAttribute("role","status");status.hidden=true;
  const retry=n("button","mdl-ar-play",t("أعد تحميل الفيديو","Reload video"));retry.type="button";retry.addEventListener("click",()=>open());
  const swap=n("button","mdl-ar-play",standard?t("استخدم مشغّل الخصوصية","Use privacy-enhanced player"):t("جرّب مشغّل يوتيوب الآخر هنا","Try the other YouTube player here"));swap.type="button";swap.addEventListener("click",()=>{standard=!standard;open();});
  if(document.body?.hasAttribute("data-moodle-root")){
   const stage=n("div",simple?"mdl-cinema mdl-cinema-simple":"mdl-cinema");
   const cinema=n("button","mdl-ar-play mdl-cinema-toggle",t("قاعة السينما","Cinema view"));
   cinema.type="button";cinema.setAttribute("aria-pressed",String(!simple));
   cinema.addEventListener("click",()=>{
    simple=stage.classList.toggle("mdl-cinema-simple");
    cinema.setAttribute("aria-pressed",String(!simple));
   });
   stage.append(frame);player.append(heading,cinema,stage,status,retry);
  }else player.append(heading,frame,status,retry);
  if(youtube)player.append(swap);
  player.append(close,anchor(original,t("افتح على يوتيوب ↗","Open on YouTube ↗")));player.hidden=false;
  session.stop=youtube?.watch(frame,{valid:()=>active===session&&isCurrent(),
   onReady:()=>{status.hidden=true;},
   onError:code=>{status.textContent=youtube.status(code,t);status.hidden=false;}
  });
  if(focus){heading.focus();player.scrollIntoView?.({block:"start"});}
 }
 b.addEventListener("click",()=>{standard=false;open();});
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
  const original=new URL(item.url);
  const id=original.hostname==="www.youtube.com"&&original.pathname==="/playlist"?original.searchParams.get("list"):null;
  if(player&&/^PL[A-Za-z0-9_-]{10,80}$/.test(id||"")){
   const b=n("button","mdl-ar-play",t("شاهد قائمة المحاضرات هنا","Watch playlist here"));b.type="button";
   play({player,box,b,isCurrent,t,title:item.title,embed:"https://www.youtube-nocookie.com/embed/videoseries?list="+id+"&playsinline=1",original:item.url});sect.append(b);
  }
  if(item.clips.length){
   const list=n("ol","mdl-ar-clips");
   for(const clip of item.clips){
    const li=n("li");
    if(player){
     const b=n("button","mdl-ar-play",clip.title);b.type="button";
     play({player,box,b,isCurrent,t,title:clip.title,embed:"https://www.youtube-nocookie.com/embed/"+clip.id+"?playsinline=1",original:"https://www.youtube.com/watch?v="+clip.id});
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
