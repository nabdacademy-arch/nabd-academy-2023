/* NABD Classroom: read-only published teaching records, existing Supabase RLS. */
(function(root){
"use strict";
const pageSize=20, fields="id,course_id,kind,title,objective,description,reference,resource_url,starts_at,status,created_at";
const eligible=e=>!!e&&["active","approved","completed","complete"].includes(String(e.status??e.enrollment_status??"").trim().toLowerCase())&&!!e.course_id;
function classify(value){
 try{
  const u=new URL(value);if(u.protocol!=="https:"||u.username||u.password)return null;
  let id="";
  if(u.hostname==="youtu.be")id=u.pathname.split("/")[1];
  if(["youtube.com","www.youtube.com","m.youtube.com"].includes(u.hostname)){
   const playlist=u.pathname==="/playlist"?u.searchParams.get("list"):null;
   if(/^PL[A-Za-z0-9_-]{10,80}$/.test(playlist||""))return {kind:"embed",url:u.href,src:"https://www.youtube-nocookie.com/embed/videoseries?list="+playlist+"&playsinline=1"};
   id=u.pathname==="/watch"?u.searchParams.get("v"):u.pathname.match(/^\/(?:shorts|embed)\/([A-Za-z0-9_-]{11})\/?$/)?.[1];
  }
  if(/^[A-Za-z0-9_-]{11}$/.test(id||""))return {kind:"embed",url:u.href,src:"https://www.youtube-nocookie.com/embed/"+id+"?playsinline=1"};
  if(["vimeo.com","www.vimeo.com"].includes(u.hostname)&&/^\/\d+\/?$/.test(u.pathname))return {kind:"embed",url:u.href,src:"https://player.vimeo.com/video/"+u.pathname.split("/")[1]};
  const drive=u.hostname==="drive.google.com"&&u.pathname.match(/^\/file\/d\/([A-Za-z0-9_-]{10,})\/(?:view|preview)\/?$/);
  if(drive)return {kind:"embed",url:u.href,src:"https://drive.google.com/file/d/"+drive[1]+"/preview"};
  const docs=u.hostname==="docs.google.com"&&u.pathname.match(/^\/(document|presentation)\/d\/([A-Za-z0-9_-]{10,})\/(?:edit|view|preview)\/?$/);
  if(docs)return {kind:"embed",url:u.href,src:"https://docs.google.com/"+docs[1]+"/d/"+docs[2]+"/preview"};
  if(/\.pdf$/i.test(u.pathname))return {kind:"pdf",url:u.href,src:u.href};
  if(/\.(mp4|webm|ogg)$/i.test(u.pathname))return {kind:"video",url:u.href,src:u.href};
  return {kind:"link",url:u.href};
 }catch{return null}
}
async function readPage(db,enrollment,offset=0){
 if(!eligible(enrollment))throw Error("ENROLLMENT_REQUIRED");
 const id=String(enrollment.course_id);
 const {data,error}=await db.from("nabd_teaching_records").select(fields).eq("course_id",id).eq("status","published").order("created_at",{ascending:true}).order("id",{ascending:true}).range(offset,offset+pageSize-1);
 if(error)throw error;
 const rows=Array.isArray(data)?data:[];
 return {rows:rows.filter(r=>r.course_id===id&&r.status==="published"&&["session","resource"].includes(r.kind)),next:offset+rows.length,more:rows.length===pageSize};
}
function formatDuration(seconds){const n=Math.max(0,Math.floor(seconds));const h=Math.floor(n/3600),m=Math.floor(n/60)%60,s=n%60;return (h?h+':':'')+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')}
let generation=0;
const mounted=new Set();
function clear(){generation++;for(const item of mounted){item.dispose();item.node.remove()}mounted.clear()}
function mount(container,enrollments,owner,isCurrent,db,courses=[]){
 clear();if(!container||!owner||!db)return;
 const token=generation,valid=()=>token===generation&&isCurrent();
 function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=String(text);return n}
 function action(text){const b=el("button","nsc-button",text);b.type="button";return b}
 const cards=container.querySelectorAll(".student-course-card");
 enrollments.forEach((enrollment,i)=>{
  const card=cards[i];if(!card||!eligible(enrollment))return;
  const node=el("details","nsc-classroom"),summary=el("summary","nsc-summary","Lessons & lectures"),body=el("div","nsc-content"),status=el("p","nsc-status","Open to load published lessons."),list=el("div","nsc-lessons"),more=action("Load more lessons");
  status.setAttribute("role","status");more.hidden=true;body.append(status,list,more);node.append(summary,body);card.append(node);
  let offset=0,busy=false,request=0,seen=new Set(),hasLoaded=false,active=null;
  function stop(){if(active){active.player.replaceChildren();active.button.textContent="Preview";active.button.setAttribute("aria-expanded","false");active=null}}
  function dispose(){request++;busy=false;stop();list.replaceChildren();more.hidden=true;seen.clear();offset=0;hasLoaded=false;node.open=false;}
  mounted.add({node,dispose});
  function render(row){
   const article=el("article","nsc-lesson"),title=el("h4","",row.title||"Learning material");
   article.append(el("span","nsc-type",row.kind==="session"?"Lecture":"Learning resource"),title);
   if(row.objective)article.append(el("p","nsc-objective",row.objective));
   if(row.description)article.append(el("p","",row.description));
   if(row.reference)article.append(el("p","nsc-reference",row.reference));
   if(row.starts_at){const time=new Date(row.starts_at);if(!Number.isNaN(time.getTime())){const t=el("time","nsc-reference",time.toLocaleString(document.documentElement.lang||"en"));t.dateTime=time.toISOString();article.append(t)}}
   const media=classify(row.resource_url);
   if(!media){article.append(el("p","nsc-reference","No preview link has been published."));return article}
   const actions=el("div","nsc-actions"),link=el("a","nsc-link","Open original resource ↗");link.href=media.url;link.target="_blank";link.rel="noopener noreferrer";actions.append(link);
   const player=el("div","nsc-player");
   if(media.kind!=="link"){
    const button=action("Preview");button.setAttribute("aria-expanded","false");actions.prepend(button);
    button.addEventListener("click",()=>{
     if(!valid()||!node.open)return;
     const already=active?.button===button;stop();if(already)return;
     // Stop previews in every other course without clearing its lesson list.
     for(const other of mounted)if(other.node!==node)other.stop?.();
     if(media.kind==="video"){const video=el("video","nsc-media");video.controls=true;video.preload="none";video.playsInline=true;video.src=media.src;player.append(video)}
     else{const frame=el("iframe","nsc-media");frame.title=String(row.title||"Learning material");frame.referrerPolicy="strict-origin-when-cross-origin";frame.setAttribute("sandbox",media.kind==="pdf"?"":"allow-scripts allow-same-origin allow-presentation");frame.allow="fullscreen; encrypted-media; picture-in-picture";frame.allowFullscreen=true;frame.src=media.src;player.append(frame)}
     player.append(el("p","nsc-reference","If preview is unavailable, use the original resource link."));
     button.textContent="Close preview";button.setAttribute("aria-expanded","true");active={player,button};
    });
   }
   article.append(actions,player);return article;
  }
  const course=courses.find(c=>String(c.id)===String(enrollment.course_id));
  const paths=course&&root.NABDStudyPaths?.[course.slug];
  if(paths){
   const external=el("section","nsc-external-paths"),heading=el("h4","","External study paths"),note=el("p","nsc-reference","Suggested external materials, not NABD recordings or approved 30-hour courses. Coverage and playback need review.");
   external.append(heading,note);
   for(const lang of ["ar","en"]){
    const path=paths[lang];if(!path)continue;
    const group=el("details","nsc-language-path"),heading=el("summary","nsc-summary",lang==="ar"?"Arabic study path":"English study path");
    group.append(heading,el("p","nsc-teacher",path.teacher));
    const individual=path.items.filter(item=>item.kind==="video");
    const collections=path.items.filter(item=>item.kind!=="video");
    const countLine=el("p","nsc-index-count");
    countLine.append(el("strong","",individual.length),document.createTextNode(" "),el("span","","Individually indexed videos"));
    group.append(countLine);
    if(!individual.length)group.append(el("p","nsc-reference","Individual video links are not yet indexed for this path."));
    const known=individual.filter(item=>Number.isInteger(item.durationSeconds)&&item.durationSeconds>0);
    if(known.length){
     const seconds=known.reduce((sum,item)=>sum+item.durationSeconds,0);
     const duration=el("p","nsc-reference");
     duration.append(el("span","","Known video runtime"),document.createTextNode(": "+formatDuration(seconds)+" ("+known.length+"/"+individual.length+")"));
     group.append(duration);
    }
    if(path.sourceCount){
     const sourceCount=el("p","nsc-reference");
     sourceCount.append(el("span","",path.sourceCount.scope),document.createTextNode(": "+path.sourceCount.count+" · "));
     const countSource=el("a","nsc-link","Source reference ↗");countSource.href=path.sourceCount.source;countSource.target="_blank";countSource.rel="noopener noreferrer";sourceCount.append(countSource);group.append(sourceCount);
    }
    let number=0;
    for(const item of [...individual,...collections]){
     if(item.kind!=="video"&&number===individual.length){group.append(el("h5","nsc-collection-heading","Additional series and directories — not counted as videos"));number++;}
     const isVideo=item.kind==="video";
     const lesson=render({kind:"resource",title:item.title,objective:item.reference,reference:path.teacher,resource_url:item.url});
     if(isVideo){
      const meta=el("div","nsc-lecture-meta");
      meta.append(el("span","","Video"),document.createTextNode(" "+(++number)+" · "),el("span","",Number.isInteger(item.durationSeconds)&&item.durationSeconds>0?formatDuration(item.durationSeconds):"Duration not verified"));
      lesson.prepend(meta);
     }
     lesson.append(el("p","nsc-reference",item.kind==="directory"?"Series directory — open original index":item.kind==="series"?"Playlist — multiple lessons":"Selected lecture"));
     const source=el("a","nsc-link","Source reference ↗");source.href=item.source;source.target="_blank";source.rel="noopener noreferrer";lesson.append(source);
     group.append(lesson);
    }
    group.addEventListener("toggle",()=>{if(!group.open&&active&&group.contains(active.player))stop()});
    external.append(group);
   }
   body.insertBefore(external,status);
  }
  // Store the per-course media cleanup callback alongside the registration.
  for(const entry of mounted)if(entry.node===node)entry.stop=stop;
  async function load(){
   if(!valid()||!node.open||busy)return;
   busy=true;const seq=++request;more.disabled=true;status.textContent="Loading lessons…";
   try{
    const result=await readPage(db,enrollment,offset);
    if(!valid()||seq!==request||!node.open)return;
    for(const row of result.rows)if(row.id&&!seen.has(row.id)){seen.add(row.id);list.append(render(row))}
    offset=result.next;hasLoaded=true;more.hidden=!result.more;more.textContent="Load more lessons";
    status.textContent=seen.size?"Published lessons":"No published lessons yet. New materials appear here when your lecturer publishes them.";
   }catch{
    if(!valid()||seq!==request||!node.open)return;
    status.textContent="Could not load lessons. Check your connection and try again.";more.hidden=false;more.textContent="Retry";
   }finally{if(valid()&&seq===request){busy=false;more.disabled=false}}
  }
  node.addEventListener("toggle",()=>{if(!node.open){request++;busy=false;stop();more.disabled=false;return}if(valid()&&(!hasLoaded||!seen.size))load()});
  more.addEventListener("click",load);
 });
}
const api={eligible,classify,readPage,mount,clear,formatDuration};
if(typeof module==="object"&&module.exports)module.exports=api;else root.NABDClassroom=Object.freeze(api);
})(typeof window!=="undefined"?window:globalThis);
