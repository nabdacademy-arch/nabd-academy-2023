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
 const {host,trigger}=active;active=null;
 host.hidden=true;host.replaceChildren();
 if(restore&&trigger.isConnected)trigger.focus();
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
    if(player&&clip.external!==true){
     const b=n("button","mdl-ar-play",clip.title);b.type="button";
     b.addEventListener("click",()=>{
      if(!box.isConnected||!box.open||!isCurrent())return;
      clear();active={host:player,trigger:b,box};
      const title=n("h3","",clip.title);title.tabIndex=-1;
      const close=n("button","mdl-ar-play",t("أغلق المشغّل","Close player"));close.type="button";
      close.addEventListener("click",()=>clear(true));
      const iframe=n("iframe","mdl-ar-iframe");iframe.title=clip.title;iframe.src="https://www.youtube-nocookie.com/embed/"+clip.id+"?playsinline=1";
      iframe.setAttribute("allowfullscreen","");iframe.referrerPolicy="strict-origin-when-cross-origin";
      player.append(title,iframe,close,anchor("https://www.youtube.com/watch?v="+clip.id,t("افتح الفيديو على يوتيوب ↗","Open on YouTube ↗")));player.hidden=false;
      title.focus();
      if(typeof player.scrollIntoView==="function")player.scrollIntoView({block:"start"});
     });
     li.append(b);
    }else li.append(anchor("https://www.youtube.com/watch?v="+clip.id,clip.title+(clip.external===true?t(" · يوتيوب ↗"," · YouTube ↗"):"")));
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
