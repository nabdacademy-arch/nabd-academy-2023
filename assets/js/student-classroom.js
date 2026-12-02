/* NABD Classroom: read-only published teaching records, existing Supabase RLS. */
(function(root){
"use strict";
const pageSize=20, fields="id,course_id,kind,title,objective,description,reference,resource_url,starts_at,status,created_at,attachment_path,attachment_name";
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
function trackStats(track){
 const videos=[...new Map(track.items.filter(x=>x.kind==="video"&&x.metadataVerified===true&&classify(x.url)?.kind==="embed").map(x=>[new URL(x.url).searchParams.get("v"),x])).values()];
 const timed=videos.filter(x=>Number.isInteger(x.durationSeconds)&&x.durationSeconds>0);
 return {videos:videos.length,timed:timed.length,seconds:timed.reduce((n,x)=>n+x.durationSeconds,0),pending:track.items.filter(x=>x.kind!=="video"||x.metadataVerified!==true).length};
}
function durationLabel(seconds){return Math.floor(seconds/3600)+":"+String(Math.floor(seconds/60)%60).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0")}
async function readPage(db,enrollment,offset=0){
 if(!eligible(enrollment))throw Error("ENROLLMENT_REQUIRED");
 const id=String(enrollment.course_id);
 const {data,error}=await db.from("nabd_teaching_records").select(fields).eq("course_id",id).eq("status","published").order("created_at",{ascending:true}).order("id",{ascending:true}).range(offset,offset+pageSize-1);
 if(error)throw error;
 const rows=Array.isArray(data)?data:[];
 return {rows:rows.filter(r=>r.course_id===id&&r.status==="published"&&["session","resource"].includes(r.kind)),next:offset+rows.length,more:rows.length===pageSize};
}
let generation=0;
const mounted=new Set();
function clear(){generation++;for(const item of mounted){item.dispose();item.node.remove()}mounted.clear()}
function mount(container,enrollments,owner,isCurrent,db,courses=[],translate=value=>value){
 clear();if(!container||!owner||!db)return;
 const token=generation,valid=()=>token===generation&&isCurrent();
 function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=String(translate(text));return n}
 function action(text){const b=el("button","nsc-button",text);b.type="button";return b}
 const cards=container.querySelectorAll(".student-course-card");
 enrollments.forEach((enrollment,i)=>{
  const card=cards[i];if(!card||!eligible(enrollment))return;
  const node=el("details","nsc-classroom"),summary=el("summary","nsc-summary","Lessons & lectures"),body=el("div","nsc-content"),status=el("p","nsc-status","Open to load published lessons."),list=el("div","nsc-lessons"),more=action("Load more lessons");
  status.setAttribute("role","status");more.hidden=true;body.append(status,list,more);node.append(summary,body);card.append(node);
  let offset=0,busy=false,request=0,seen=new Set(),hasLoaded=false,active=null;
  const studyNotes=new Map();
  function stop(){if(active){const old=active;active=null;if(old.dialog?.open)old.dialog.close();old.dialog?.remove();old.player.replaceChildren();if(!old.dialog)old.button.textContent=translate(old.button.closest(".nsc-attachment")?"Open attachment":"Preview");old.button.setAttribute("aria-expanded","false")}}
  function dispose(){request++;busy=false;stop();studyNotes.clear();list.replaceChildren();more.hidden=true;seen.clear();offset=0;hasLoaded=false;node.open=false;}
  mounted.add({node,dispose});
  function studyViewer(item,path,trigger,player,track,index){
   if(!valid()||!node.open||!trigger.isConnected)return;
   stop();for(const other of mounted)if(other.node!==node)other.stop?.();
   const ar=document.documentElement.lang==="ar",t=(a,e)=>ar?a:e,media=classify(item.url),portal=trigger.dataset.nlsPortal==="true";
   const dlg=el("dialog","nsc-study-dialog"),header=el("header","nsc-study-header"),brand=el("div","nsc-study-brand","NABD · "+t("استوديو المحاضرات","Lecture Studio")),close=action(t("رجوع إلى المحاضرات","Back to lectures"));
   dlg.lang=ar?"ar":"en";dlg.dir=ar?"rtl":"ltr";dlg.setAttribute("aria-label",item.title);
   close.classList.add("nsc-study-close");header.append(brand,close);
   const main=el("div","nsc-study-main"),stage=el("div","nsc-study-stage"),info=el("section","nsc-study-info"),title=el("h2","nsc-study-title",item.title);
   const teacher=el("p","nsc-study-teacher",path.teacher+(item.publisher?" · "+item.publisher:""));
   const meta=el("p","nsc-study-meta",item.kind==="series"?t("قائمة تشغيل متعددة المحاضرات","Multi-lecture playlist"):item.kind==="directory"?t("فهرس المصدر","Source directory"):item.durationSeconds?durationLabel(item.durationSeconds):t("المدة غير موثقة","Duration not verified"));
   const original=el("a","nsc-study-original",t("فتح المصدر الأصلي ↗","Open original source ↗"));
   if(media){original.href=media.url;original.target="_blank";original.rel="noopener noreferrer"}
   if(media?.kind==="embed"){
    const frame=el("iframe","nsc-study-video");frame.title=item.title;frame.referrerPolicy="strict-origin-when-cross-origin";frame.setAttribute("sandbox","allow-scripts allow-same-origin allow-presentation");frame.allow="fullscreen; encrypted-media; picture-in-picture";frame.allowFullscreen=true;frame.src=media.src;stage.append(frame);
   }else if(media?.kind==="video"){
    const video=el("video","nsc-study-video");video.controls=true;video.preload="none";video.playsInline=true;video.src=media.src;stage.append(video);
   }else{stage.classList.add("nsc-study-unavailable");stage.append(el("p","",t("هذا المصدر فهرس أو رابط خارجي. افتحه من الرابط أدناه.","This resource is an index or external link. Open it using the link below.")))}
   info.append(title,teacher,meta);if(media)info.append(original);
   info.append(el("p","nsc-study-meta",t("مادة تعليمية خارجية مقترحة؛ إذا تعذّر عرض الفيديو افتح المصدر الأصلي.","Suggested external learning material; if playback is unavailable, open the original source.")));
   const panel=el("section","nsc-study-panel"),tabs=el("div","nsc-study-tabs"),content=el("div","nsc-study-tab-content");tabs.setAttribute("role","tablist");tabs.setAttribute("aria-label",t("أدوات المحاضرة","Lecture tools"));
   content.setAttribute("role","tabpanel");const key=String(course.slug)+":"+item.url;
   const tabDefs=[[t("التعليق النصي","Transcript"),"transcript"],[t("ملاحظات","Notes"),"notes"],[t("ملفات ومصادر","Files & sources"),"files"]];
   let editor=null;const buttons=[];
   function showTab(which){
    for(const [b,id] of buttons){const selected=id===which;b.setAttribute("aria-selected",String(selected));b.tabIndex=selected?0:-1}
    content.replaceChildren();
    const selected=buttons.find(x=>x[1]===which)?.[0];if(selected)content.setAttribute("aria-labelledby",selected.id);
    if(which==="notes"){
     if(!editor){editor=el("textarea","nsc-study-notes");editor.value=studyNotes.get(key)||"";editor.maxLength=12000;editor.setAttribute("aria-label",t("ملاحظات المحاضرة","Lecture notes"));editor.placeholder=t("اكتب ملاحظاتك هنا…","Write your notes here…")}
     const save=action(t("حفظ الملاحظة","Save note")),status=el("p","nsc-study-meta",t("الحفظ لهذه الجلسة فقط؛ تُحذف الملاحظات عند تسجيل الخروج أو إعادة تحميل الصفحة.","Saved for this session only; notes are cleared on sign-out or reload."));status.setAttribute("role","status");
     save.addEventListener("click",()=>{studyNotes.set(key,editor.value);status.textContent=t("حُفظت الملاحظة لهذه الجلسة.","Note saved for this session.")});
     content.append(editor,save,status);
    }else if(which==="files"){
     content.append(el("p","",t("المصدر الموثق للمحاضرة. لا توجد ملفات مرفقة مستقلة ما لم ينشرها صاحب المحتوى.","Documented lecture source. No separate files are available unless published by the provider.")));
     const source=classify(item.source);if(source){const link=el("a","nsc-study-original",t("مرجع المصدر ↗","Source reference ↗"));link.href=source.url;link.target="_blank";link.rel="noopener noreferrer";content.append(link)}
    }else{content.append(el("p","",t("لا يتوفر نص مفرّغ موثّق داخل نبض لهذه المحاضرة. استخدم الترجمة النصية في مشغّل الفيديو إن أتاحها الناشر.","No verified transcript is stored in NABD for this lecture. Use the video player's captions if provided by the publisher.")))}
   }
   tabDefs.forEach(([label,id],i)=>{const b=action(label);b.id="nsc-study-"+id;b.setAttribute("role","tab");b.addEventListener("click",()=>showTab(id));b.addEventListener("keydown",e=>{if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;e.preventDefault();const delta=(e.key==="ArrowRight"?1:-1)*(ar?-1:1),j=e.key==="Home"?0:e.key==="End"?buttons.length-1:(i+delta+buttons.length)%buttons.length;showTab(buttons[j][1]);buttons[j][0].focus()});buttons.push([b,id]);tabs.append(b)});
   panel.append(tabs,content);showTab("transcript");
   const nav=el("nav","nsc-study-nav");nav.setAttribute("aria-label",t("التنقل بين المحاضرات","Lecture navigation"));
   for(const [delta,label] of [[-1,t("المحاضرة السابقة","Previous lecture")],[1,t("المحاضرة التالية","Next lecture")]]){
    const b=action(label),next=track[index+delta];b.disabled=!next;b.addEventListener("click",()=>{if(!next)return;const nextTrigger=next.trigger;stop();if(portal)nextTrigger.dataset.nlsPortal="true";try{nextTrigger.click()}finally{delete nextTrigger.dataset.nlsPortal}});nav.append(b);
   }
   main.append(stage,info,panel,nav);dlg.append(header,main);if(portal){dlg.classList.add("nls-portal-dialog");document.body.append(dlg);}else player.append(dlg);
   active={player,button:trigger,dialog:dlg};trigger.setAttribute("aria-expanded","true");
   close.addEventListener("click",stop);dlg.addEventListener("cancel",e=>{e.preventDefault();stop()});
   try{dlg.showModal();close.focus()}catch{stop()}
  }
  function render(row,study){
   const article=el("article","nsc-lesson"),title=el("h4","",row.title||"Learning material");
   article.append(el("span","nsc-type",row.kind==="session"?"Lecture":"Learning resource"),title);
   if(row.objective)article.append(el("p","nsc-objective",row.objective));
   if(row.description)article.append(el("p","",row.description));
   if(row.reference)article.append(el("p","nsc-reference",row.reference));
   if(row.starts_at){const time=new Date(row.starts_at);if(!Number.isNaN(time.getTime())){const t=el("time","nsc-reference",time.toLocaleString(document.documentElement.lang||"en"));t.dateTime=time.toISOString();article.append(t)}}
   const files=root.NABDClassroomFiles;
   if(files?.validPath(row.attachment_path)){
    const attachment=el("div","nsc-attachment"),label=el("p","nsc-reference","Private course attachment"),name=el("strong","",row.attachment_name||"Learning material"),actions=el("div","nsc-actions"),button=action("Open attachment"),player=el("div","nsc-player");
    button.setAttribute("aria-expanded","false");actions.append(button);attachment.append(label,name,actions,player);article.append(attachment);
    button.addEventListener("click",async()=>{
     if(!valid()||!node.open||!button.isConnected)return;
     const already=active?.button===button;stop();if(already)return;
     for(const other of mounted)if(other.node!==node)other.stop?.();
     const current={player,button};active=current;button.textContent=translate("Close preview");button.setAttribute("aria-expanded","true");
     player.append(el("p","nsc-reference","Preparing private attachment…"));
     try{
      const url=await files.signed(db,row.attachment_path,row.attachment_path.endsWith(".pptx"));
      if(!valid()||!node.open||active!==current||!button.isConnected)return;
      player.replaceChildren();
      const download=el("a","nsc-link","Open attachment ↗");download.href=url;download.target="_blank";download.rel="noopener noreferrer";player.append(download);
      const ext=row.attachment_path.split(".").pop();
      if(ext==="pdf"){const frame=el("iframe","nsc-media");frame.title=String(row.attachment_name||row.title||"PDF");frame.setAttribute("sandbox","");frame.referrerPolicy="no-referrer";frame.src=url;player.append(frame)}
      if(ext==="mp4"||ext==="webm"){const video=el("video","nsc-media");video.controls=true;video.preload="none";video.playsInline=true;video.src=url;player.append(video)}
      player.append(el("p","nsc-reference","Private link expires after 10 minutes. Reopen to refresh."));
     }catch{
      if(valid()&&active===current){player.replaceChildren(el("p","nsc-reference","Could not open attachment. Close and try again."))}
     }
    });
   }
   if(study){
    const actions=el("div","nsc-actions"),trigger=action("Open lecture"),player=el("div","nsc-player");trigger.setAttribute("aria-expanded","false");
    const titleButton=el("button","nsc-study-title-button",row.title);titleButton.type="button";title.replaceChildren(titleButton);
    study.track[study.index]={trigger};const open=()=>studyViewer(study.item,study.path,trigger,player,study.track,study.index);
    trigger.addEventListener("click",open);titleButton.addEventListener("click",open);actions.append(trigger);article.append(actions,player);return article;
   }
   const media=classify(row.resource_url);
   if(!media){if(!files?.validPath(row.attachment_path))article.append(el("p","nsc-reference","No preview link has been published."));return article}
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
     button.textContent=translate("Close preview");button.setAttribute("aria-expanded","true");active={player,button};
    });
   }
   article.append(actions,player);return article;
  }
  const course=courses.find(c=>String(c.id)===String(enrollment.course_id));
  const paths=course&&root.NABDStudyPaths?.[course.slug];
  if(paths){
   const external=el("section","nsc-external-paths"),heading=el("h4","","External study paths"),note=el("p","nsc-reference","Suggested external materials, not NABD recordings or approved 30-hour courses. Coverage and playback need review.");
   external.append(heading,note);
   for(const lang of ["ar","en","embryology"]){
    const path=paths[lang];if(!path)continue;
    const group=el("details","nsc-language-path"),heading=el("summary","nsc-summary",lang==="embryology"?(document.documentElement.lang==="ar"?"علم الأجنة · Embryology":"Embryology · Arabic"):lang==="ar"?"Arabic study path":"English study path");
    group.append(heading,el("p","nsc-teacher",path.teacher));
    const stats=trackStats(path),numbers=el("div","nsc-track-counts");
    const metric=(label,value)=>{const cell=el("div","nsc-count");cell.append(el("strong","",value),el("span","",label));return cell};
    numbers.append(metric("Individually documented videos",stats.videos),metric("Sources still to enumerate",stats.pending));
    if(stats.timed)numbers.append(metric("Known video duration",durationLabel(stats.seconds)),metric("Videos with known duration",stats.timed));
    if(Number.isInteger(path.indexedCount)){
      numbers.append(metric("Published index count",path.indexedCount));
      if(path.indexedSeconds)numbers.append(metric("Published index duration",durationLabel(path.indexedSeconds)));
      const evidence=el("a","nsc-link","Published index ↗");evidence.href=path.indexSource;evidence.target="_blank";evidence.rel="noopener noreferrer";group.append(evidence);
      group.append(el("p","nsc-reference","Index figures are separate from verified individual links."));
    }
    group.append(numbers,el("p","nsc-reference","Uncounted playlists are not counted as single lectures."));
    let number=0;const track=[];
    for(const [index,item] of path.items.entries()){
     const lesson=render({kind:"resource",title:item.title,objective:item.reference,reference:path.teacher,resource_url:item.url},{item,path,track,index});
     lesson.dataset.nscCourse=String(course.id);lesson.dataset.nscLanguage=lang;lesson.dataset.nscIndex=String(index);
     if(item.kind==="video"&&item.metadataVerified===true){
      const detail=el("div","nsc-lecture-number");detail.append(el("span","","Lecture"),el("strong","",String(++number)));
      if(item.durationSeconds)detail.append(el("span","",durationLabel(item.durationSeconds)));else detail.append(el("span","","Duration not verified"));
      lesson.prepend(detail);
     }
     lesson.append(el("p","nsc-reference",item.kind==="directory"?"Series directory — open original index":item.kind==="series"?"Playlist — multiple lessons":item.metadataVerified===true?"Documented individual lecture":"Individual link — metadata needs review"));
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
   busy=true;const seq=++request;more.disabled=true;status.textContent=translate("Loading lessons…");
   try{
    const result=await readPage(db,enrollment,offset);
    if(!valid()||seq!==request||!node.open)return;
    for(const row of result.rows)if(row.id&&!seen.has(row.id)){seen.add(row.id);list.append(render(row))}
    offset=result.next;hasLoaded=true;more.hidden=!result.more;more.textContent=translate("Load more lessons");
    status.textContent=translate(seen.size?"Published lessons":"No published lessons yet. New materials appear here when your lecturer publishes them.");
   }catch{
    if(!valid()||seq!==request||!node.open)return;
    status.textContent=translate("Could not load lessons. Check your connection and try again.");more.hidden=false;more.textContent=translate("Retry");
   }finally{if(valid()&&seq===request){busy=false;more.disabled=false}}
  }
  node.addEventListener("toggle",()=>{if(!node.open){request++;busy=false;stop();more.disabled=false;return}if(valid()&&(!hasLoaded||!seen.size))load()});
  more.addEventListener("click",load);
 });
}
const api={eligible,classify,readPage,mount,clear,trackStats,durationLabel};
if(typeof module==="object"&&module.exports)module.exports=api;else root.NABDClassroom=Object.freeze(api);
})(typeof window!=="undefined"?window:globalThis);
