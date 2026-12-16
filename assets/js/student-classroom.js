/* NABD Classroom: read-only published teaching records, existing Supabase RLS. */
(function(root){
"use strict";
const pageSize=20, fields="id,course_id,kind,title,objective,description,reference,resource_url,starts_at,status,created_at,attachment_path,attachment_name";
const eligible=e=>!!e&&["active","approved","completed","complete"].includes(String(e.status??e.enrollment_status??"").trim().toLowerCase())&&!!e.course_id;
function youtubeStandardEmbed(media){
 if(media?.kind!=="embed"||typeof media.src!=="string")return null;
 const embed=media.src.match(/^https:\/\/www\.youtube-nocookie\.com(\/embed\/(?:[A-Za-z0-9_-]{11}\?playsinline=1|videoseries\?list=PL[A-Za-z0-9_-]{10,80}&playsinline=1))$/);
 return embed?"https://www.youtube.com"+embed[1]:null;
}
function classify(value){
 try{
  const u=new URL(value);if(u.protocol!=="https:"||u.username||u.password)return null;
  let id="";
  const youtube=["youtube.com","www.youtube.com","m.youtube.com"].includes(u.hostname);
  const privatenocookie=["youtube-nocookie.com","www.youtube-nocookie.com"].includes(u.hostname);
  if(!u.port&&u.hostname==="youtu.be")id=u.pathname.match(/^\/([A-Za-z0-9_-]{11})\/?$/)?.[1];
  if(!u.port&&(youtube||privatenocookie)){
   const path=u.pathname.replace(/\/$/,"");
   const playlist=(path==="/embed/videoseries"||youtube&&(path==="/playlist"||path==="/watch"&&!u.searchParams.get("v")))?u.searchParams.get("list"):null;
   if(/^PL[A-Za-z0-9_-]{10,80}$/.test(playlist||""))return {kind:"embed",url:u.href,src:"https://www.youtube-nocookie.com/embed/videoseries?list="+playlist+"&playsinline=1"};
   id=path==="/embed/videoseries"?null:youtube&&path==="/watch"?u.searchParams.get("v"):path.match(privatenocookie?/^\/embed\/([A-Za-z0-9_-]{11})$/:/^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{11})$/)?.[1];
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
function mount(container,enrollments,owner,isCurrent,db,courses=[],translate=value=>value,viewerHost=null){
 clear();if(!container||!owner||!db)return;
 const token=generation,valid=()=>token===generation&&isCurrent();
 let standardYouTube=false; // Opt-in for this signed-in view only; reset on remount/sign-out.
 function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=String(translate(text));return n}
 function action(text){const b=el("button","nsc-button",text);b.type="button";return b}
 const cards=container.querySelectorAll(".student-course-card");
 enrollments.forEach((enrollment,i)=>{
  const card=cards[i];if(!card||!eligible(enrollment))return;
  const node=el("details","nsc-classroom"),summary=el("summary","nsc-summary","Lessons & lectures"),body=el("div","nsc-content"),status=el("p","nsc-status","Open to load published lessons."),list=el("div","nsc-lessons"),more=action("Load more lessons");
  status.setAttribute("role","status");more.hidden=true;body.append(status,list,more);node.append(summary,body);card.append(node);
  let offset=0,busy=false,request=0,seen=new Set(),hasLoaded=false,active=null,watchObserver=null;
  if(root.NABDWatchEvidence&&db.rpc){
   const box=el("section","nsc-watch-evidence"),summaryText=el("p",""),submit=action(""),refresh=action(""),header=el("strong","");
   const isArabic=()=>document.documentElement.lang==="ar";
   const lx=(a,e)=>isArabic()?a:e;
   header.textContent=lx("المشاهدة ومراجعة الشهادة","Viewing and certificate review");
   submit.textContent=lx("أرسل طلب مراجعة الشهادة","Request certificate review");submit.hidden=true;
   refresh.textContent=lx("تحديث الاستحقاق","Refresh eligibility");box.append(header,summaryText,refresh,submit);body.prepend(box);
   summaryText.setAttribute("role","status");
   const args={p_course:enrollment.course_id};let seq=0,wasReady=false;
   async function statusCheck(){
    const serial=++seq;
    try{const {data,error}=await db.rpc("nabd_watch_course_status",args);if(!valid()||serial!==seq)return;
     if(error||!data)throw error;
     if(data.configured){
      const watcher=Boolean(data.watch_ready);
      const gate=watcher?
       (data.final_linked?(data.passed?lx("الاختبار مجتاز","Assessment passed"):lx("تستطيع دخول الاختبار عند فتحه","You can take the assessment when open")):
        lx("المشاهدة مكتملة. يظهر الاختبار عند نشره.","Viewing complete. The assessment will appear once published.")):
       lx("الاختبار مقفل إلى أن تكمّل الفيديوهات المطلوبة.","Assessment locked until all required lectures are complete.");
      summaryText.textContent=lx("المحاضرات المطلوبة: ","Required lectures: ")+data.completed+"/"+data.required+" · "+gate;
      if(watcher&&!wasReady)card.dispatchEvent(new Event("nabd:exam-unlocked",{bubbles:true}));
      wasReady=watcher;
     }
     else summaryText.textContent=lx("مشاهدة مكتملة: ","Recorded lectures completed: ")+data.completed+(data.tracked?"/"+data.tracked:"")+" · "+lx("شروط الشهادة لم يحددها المدير بعد.","Certificate requirements have not been configured.");
     submit.hidden=!data.ready;
    }catch{if(valid()&&serial===seq){submit.hidden=true;summaryText.textContent=lx("تعذّر التحقق الآن.","Could not verify status now.");}}
   }
   node.addEventListener("toggle",()=>{if(node.open)void statusCheck();});
   // Course-card refresh listens via an abortable handler removed when the card is disposed.
   watchObserver=new AbortController();
   card.addEventListener("nabd:watch-change",statusCheck,{signal:watchObserver.signal});
   refresh.addEventListener("click",statusCheck);
   submit.addEventListener("click",async()=>{
    submit.disabled=true;
    try{const r=await db.rpc("nabd_watch_request_review",args);if(r.error||!r.data?.request_id)throw r.error;if(valid()){submit.hidden=true;summaryText.textContent=lx("تم تسجيل طلب المراجعة. لم تُصدر شهادة.","Review request recorded. No certificate has been issued.");}}
    catch{if(valid())summaryText.textContent=lx("تعذّر إرسال طلب المراجعة. حدّث الاستحقاق ثم حاول ثانية.","Could not request review. Refresh eligibility and try again.");}
    finally{submit.disabled=false;}
   });
  }
  const studyNotes=new Map();
  function stop(restore=false){
   if(!active)return;
   const old=active;active=null;
   old.cleanup?.();old.watch?.dispose();
   old.viewer.remove();old.mediaStop?.();
   old.button.setAttribute("aria-expanded","false");
   if(restore){
    if(old.returnFocus?.isConnected&&old.returnFocus.getClientRects().length)old.returnFocus.focus();
    else summary.focus();
   }
  }
  function dispose(){watchObserver?.abort();request++;busy=false;stop();studyNotes.clear();list.replaceChildren();more.hidden=true;seen.clear();offset=0;hasLoaded=false;node.open=false;}
  mounted.add({node,dispose});
  const t=(a,e)=>document.documentElement.lang==="ar"?a:e;
  function begin(button,title,returnFocus){
   if(!valid()||!node.open||!button.isConnected)return null;
   const chapter=button.closest(".nsc-study-chapter");if(chapter)chapter.open=true;
   stop();for(const other of mounted)if(other.node!==node)other.stop?.();
   const host=viewerHost||body;
   const viewer=el("section","nsc-study-viewer"),header=el("header","nsc-study-header"),brand=el("div","nsc-study-brand","NABD · "+t("عارض المحاضرة","Lecture player")),tools=el("div","nsc-study-toolbar");
   const expand=action(t("تكبير داخل الصفحة","Expand in page")),close=action(t("الرجوع للقائمة","Back to list"));
   expand.classList.add("nsc-study-close");close.classList.add("nsc-study-close");
   expand.setAttribute("aria-pressed","false");tools.append(expand,close);header.append(brand,tools);
   const main=el("div","nsc-study-main"),info=el("div","nsc-study-info"),label=el("h3","nsc-study-title",title),stage=el("div","nsc-study-stage");
   label.tabIndex=-1;
   info.append(label);main.append(info,stage);viewer.append(header,main);
   viewer.dir=document.documentElement.dir||"ltr";viewer.setAttribute("aria-label",title);
   let cinema;
   if(document.body?.hasAttribute("data-moodle-root")){
    cinema=action(t("قاعة السينما","Cinema view"));cinema.hidden=true;
    cinema.classList.add("nsc-study-close","mdl-cinema-toggle");
    cinema.setAttribute("aria-pressed","true");
    cinema.addEventListener("click",()=>{
     const simple=stage.classList.toggle("mdl-cinema-simple");
     cinema.setAttribute("aria-pressed",String(!simple));
    });
    tools.prepend(cinema);
   }
   const item={viewer,main,info,stage,label,button,cinema,returnFocus:returnFocus||button,cleanup:null};active=item;
   if(viewerHost)host.append(viewer);else host.prepend(viewer);
   button.setAttribute("aria-expanded","true");
   expand.addEventListener("click",()=>{
    const big=viewer.classList.toggle("nsc-study-expanded");
    expand.setAttribute("aria-pressed",String(big));
    expand.textContent=big?t("تصغير","Reduce size"):t("تكبير داخل الصفحة","Expand in page");
   });
   close.addEventListener("click",()=>stop(true));
   viewer.addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();stop(true);}});
   return item;
  }
  function position(current){
   current.viewer.scrollIntoView({block:"start"});
   current.label.focus({preventScroll:true});
  }
  function directLink(url,caption){
   const a=el("a","nsc-study-original",caption);a.href=url;
   a.target="_blank";a.rel="noopener noreferrer";return a;
  }
  function showMedia(current,media,title,preferStandard=false){
   const {stage}=current;stage.replaceChildren();current.mediaStop?.();current.mediaStop=null;stage.classList.remove("nsc-study-unavailable","nsc-study-document");
   const cinematic=Boolean(current.cinema&&(media?.kind==="video"||media?.kind==="embed"&&root.navigator?.onLine!==false));
   if(current.cinema){stage.classList.toggle("mdl-cinema",cinematic);current.cinema.hidden=!cinematic;}
   if(media?.kind==="embed"){
    if(root.navigator?.onLine===false){
     stage.classList.add("nsc-study-unavailable");
     const notice=el("p","nsc-study-media-message",t("لا يوجد اتصال. أعد محاولة تشغيل المحاضرة عند عودة الإنترنت.","You are offline. Retry playing the lecture when your connection returns."));
     notice.setAttribute("role","status");
     const retry=action(t("إعادة المحاولة","Retry"));
     retry.addEventListener("click",()=>{
      if(active!==current||!valid()||root.navigator?.onLine===false)return;
      showMedia(current,media,title,preferStandard);
      stage.querySelector("iframe")?.focus();
     });
     stage.append(notice,retry);
     return;
    }
    const frame=el("iframe","nsc-study-video");frame.title=title;
    frame.referrerPolicy="strict-origin-when-cross-origin";
    frame.setAttribute("sandbox","allow-scripts allow-same-origin allow-presentation");
    frame.allow="autoplay; fullscreen; encrypted-media; picture-in-picture";frame.allowFullscreen=true;
    const youtube=root.NABDYoutubePlayer;
    const isYoutube=Boolean(youtube?.playerUrl(media.src));
    const embed=(isYoutube&&youtube?.configure(frame,media.src,preferStandard))||
      (preferStandard&&youtubeStandardEmbed(media))||media.src;
    const status=el("p","nsc-study-media-message");status.setAttribute("role","status");status.hidden=true;
    const validFrame=()=>active===current&&valid()&&frame.isConnected;
    const error=code=>{
     if(!validFrame())return;
     status.textContent=youtube.status(code,t);status.hidden=false;
     if([100,101,150].includes(code))current.suggest?.();
    };
    const ready=()=>{if(validFrame())status.hidden=true;};
    frame.src=current.watch?.src(embed)||embed;stage.append(frame);
    if(isYoutube&&youtube){
     stage.after(status);
     const tracked=current.watch?.onFrame(frame,{onError:error,onReady:ready});
     const stop=tracked?null:youtube.watch(frame,{valid:validFrame,onError:error,onReady:ready});
     current.mediaStop=()=>{status.remove();stop?.();};
    }else current.watch?.onFrame(frame);

   }else if(media?.kind==="video"){
    const video=el("video","nsc-study-video");video.setAttribute("aria-label",title);video.controls=true;video.preload="metadata";video.playsInline=true;video.src=media.src;
    video.addEventListener("error",()=>{
     if(active!==current||!valid())return;
     const notice=el("p","nsc-study-media-message",t("الفيديو لم يبدأ. أعد المحاولة داخل الصفحة.","The video did not start. Retry without leaving this page."));
     notice.setAttribute("role","status");
     const retry=action(t("إعادة تشغيل الفيديو","Retry video"));
     retry.addEventListener("click",()=>{if(active===current&&valid()){if(media.refresh)media.refresh();else showMedia(current,media,title);}});
     stage.after(notice,retry);current.mediaStop=()=>{notice.remove();retry.remove();};
    },{once:true});
    stage.append(video);
   }else if(media?.kind==="pdf"){
    stage.classList.add("nsc-study-document");
    const frame=el("iframe","nsc-study-video");frame.title=title;frame.setAttribute("sandbox","");frame.referrerPolicy="no-referrer";
    stage.append(frame);
    if(root.NABDClassroomPdf){
     // The native frame is only the fallback. PDF bytes are fetched in this browser
     // and are never handed to a third-party document viewer.
     const canvasHost=el("div","nsc-pdf-host");
     stage.prepend(canvasHost);
     frame.hidden=true;
     current.cleanup=root.NABDClassroomPdf.mount(canvasHost,media.src,()=>valid()&&active===current,t,()=>{
      if(active!==current)return;
      canvasHost.remove();frame.src=media.src;frame.hidden=false;
     });
    }else frame.src=media.src;
   }else{
    stage.classList.add("nsc-study-unavailable");
    stage.append(el("p","",media?.kind==="external"?t("هذا المرجع لم يُتحقّق من تشغيله داخل نبض. اضغط «فتح المصدر الأصلي» لمشاهدته.","In-page playback is not verified for this source. Choose Open original source to watch."):t("هذا المصدر فهرس أو ملف للقراءة من مصدره. استخدم الرابط الموجود في العارض.","This source is an index or a file to open from its original link.")));
   }
  }
  function addSourceControls(current,media,title){
   const original=directLink(media.url,t("فتح المصدر الأصلي ↗","Open original source ↗"));
   if(!youtubeStandardEmbed(media)){current.main.append(original);return;}
   const tools=el("div","nsc-player-options"),row=el("div","nsc-study-toolbar");
   const tip=el("p","nsc-study-meta",t("إذا ظهر «الفيديو غير متوفر»، جرّب المشغّل الآخر هنا. اختيارك ينطبق على بقية المحاضرات في عرضك الحالي.","If the video says it is unavailable, try the other player here. Your choice applies to the other lectures in this view."));
   const note=el("p","nsc-study-meta");note.setAttribute("role","status");
   const swap=action(""),retry=action(t("إعادة تحميل الفيديو","Reload video"));
   function label(){
    swap.textContent=standardYouTube?t("العودة إلى مشغّل الخصوصية","Use privacy-enhanced player"):t("جرّب مشغّل يوتيوب العادي هنا","Try the standard YouTube player here");
   }
   label();
   function reload(){
    if(active!==current||!valid())return;
    showMedia(current,media,title,standardYouTube);
    note.textContent=root.navigator?.onLine===false?t("بانتظار عودة الاتصال.","Waiting for the connection to return."):standardYouTube?t("أُعيد تحميل الفيديو بمشغّل يوتيوب العادي، داخل الصفحة.","Reloaded in the standard YouTube player, inside this page."):t("أُعيد تحميل الفيديو بمشغّل الخصوصية، داخل الصفحة.","Reloaded in the privacy-enhanced player, inside this page.");
   }
   swap.addEventListener("click",()=>{
    if(active!==current||!valid())return;
    standardYouTube=!standardYouTube;label();reload();
   });
   retry.addEventListener("click",reload);
   row.append(swap,retry,original);tools.append(tip,row,note);current.main.append(tools);
  }
  function studyViewer(item,path,trigger,track,index,returnFocus){
   const sourceMedia=classify(item.url),media=item.embedAllowed===false&&sourceMedia?{kind:"external",url:sourceMedia.url}:sourceMedia;
   const viewer=begin(trigger,item.title,returnFocus);
   if(!viewer)return false;
   const {main,stage,info}=viewer;
   const ar=document.documentElement.lang==="ar";
   const teacher=el("p","nsc-study-teacher",item.teacher||path.teacher);
   const meta=el("p","nsc-study-meta",item.kind==="series"?t("قائمة تشغيل متعددة المحاضرات","Multi-lecture playlist"):item.kind==="directory"?t("فهرس المصدر","Source directory"):item.durationSeconds?durationLabel(item.durationSeconds):t("المدة غير موثقة","Duration not verified"));
   info.append(teacher,meta);
   if(item.watchEvidence===false){
    main.append(el("p","nsc-study-meta",t("محاضرة للدراسة. لا تغيّر سجل المشاهدة أو شروط الامتحان والشهادة.","Study lecture. It does not change recorded viewing or exam and certificate requirements.")));
   }else if(root.NABDWatchEvidence&&db.rpc){
    const key=item.kind==="video"&&item.metadataVerified&&item.embedAllowed!==false&&youtubeStandardEmbed(media)?new URL(media.url).searchParams.get("v"):null;
    if(/^[A-Za-z0-9_-]{11}$/.test(key||"")&&item.durationSeconds>0){
     const watch=el("section","");
     viewer.watch=root.NABDWatchEvidence.mount({host:watch,db,course:enrollment.course_id,video:key,t,valid:()=>valid()&&active===viewer,
      refreshPlayer:()=>showMedia(viewer,media,item.title,standardYouTube),
      onChange:()=>card.dispatchEvent(new Event("nabd:watch-change"))});
     main.append(watch);
    }else if(item.kind==="series"||item.embedAllowed===false){
     main.append(el("p","nsc-study-meta",t("قوائم التشغيل والروابط الخارجية لا تُحسب ضمن المشاهدة المسجلة. اختر فيديو فرديًا مدرجًا.","Playlists and external links do not count as recorded viewing. Choose a registered individual video.")));
    }
   }
   const unit=item.unit?.en||item.reference;
   viewer.suggest=()=>{
    if(!unit||viewer.alternatives)return;
    const matches=track.filter(entry=>entry.item!==item&&(entry.item.unit?.en||entry.item.reference)===unit&&entry.item.embedAllowed!==false&&entry.item.kind!=="directory"&&(item.watchEvidence!==false||entry.item.kind==="video")&&["embed","video"].includes(classify(entry.item.url)?.kind)).slice(0,3);
    if(!matches.length)return;
    const section=el("section","nsc-player-options"),row=el("div","nsc-study-toolbar");
    section.append(el("strong","",t("مواد بديلة عن نفس المحور داخل نبض","Alternative materials on the same topic in NABD")),row);
    for(const entry of matches){
     const b=action(entry.item.title);b.addEventListener("click",()=>entry.open(viewer.returnFocus));row.append(b);
    }
    viewer.alternatives=section;main.append(section);
   };
   showMedia(viewer,media,item.title,standardYouTube);
   if(media)addSourceControls(viewer,media,item.title);
   if(item.embedAllowed===false||item.kind==="series"&&item.watchEvidence===false)viewer.suggest();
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
    const b=action(label),next=track[index+delta];b.disabled=!next;
    b.addEventListener("click",()=>{if(next)next.open(viewer.returnFocus);});
    nav.append(b);
   }
   main.append(panel,nav);position(viewer);
   return true;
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
    const attachment=el("div","nsc-attachment"),label=el("p","nsc-reference","Private course attachment"),name=el("strong","",row.attachment_name||"Learning material"),actions=el("div","nsc-actions"),button=action("Open attachment");
    button.setAttribute("aria-expanded","false");actions.append(button);attachment.append(label,name,actions);article.append(attachment);
    button.addEventListener("click",async()=>{
     const title=row.attachment_name||row.title||t("ملف المساق","Course file");
     const current=begin(button,title);if(!current)return;
     current.stage.classList.add("nsc-study-unavailable");
     current.stage.append(el("p","nsc-reference","Preparing private attachment…"));
     position(current);
     try{
      const ext=row.attachment_path.split(".").pop();
      const url=await files.signed(db,row.attachment_path,ext==="pptx");
      if(!valid()||active!==current||!button.isConnected)return;
      current.main.append(directLink(url,t("فتح الملف الأصلي ↗","Open original file ↗")));
      if(ext==="pdf"||ext==="mp4"||ext==="webm")showMedia(current,{kind:ext==="pdf"?"pdf":"video",src:url,refresh:()=>button.click()},title);
      else{
       current.stage.replaceChildren(el("p","",t("هذا مرفق PowerPoint. اضغط «فتح الملف الأصلي» لتنزيله.","This is a PowerPoint attachment. Use Open original file to download it.")));
      }
     }catch{
      if(valid()&&active===current){
       const retry=action(t("حاول مجددًا","Try again"));
       retry.addEventListener("click",()=>button.click());
       current.stage.replaceChildren(el("p","nsc-reference",t("لم يتم تحميل المرفق. أعد المحاولة من هنا.","The attachment did not load. Try again here.")),retry);
      }
     }
    });
   }
   if(study){
    const actions=el("div","nsc-actions"),trigger=action(study.item.embedAllowed===false?t("خيارات المصدر","Source options"):"Open lecture");trigger.setAttribute("aria-expanded","false");
    const titleButton=el("button","nsc-study-title-button",row.title);titleButton.type="button";title.replaceChildren(titleButton);
    const open=prior=>studyViewer(study.item,study.path,trigger,study.track,study.index,prior||trigger);
    study.track[study.index]={open,item:study.item};
    trigger.addEventListener("click",()=>open(trigger));titleButton.addEventListener("click",()=>open(titleButton));
    titleButton.addEventListener("nabd:open-lecture",e=>{if(open(e.detail?.returnFocus))e.preventDefault()});
    actions.append(trigger);article.append(actions);return article;
   }
   const media=classify(row.resource_url);
   if(!media){if(!files?.validPath(row.attachment_path))article.append(el("p","nsc-reference","No preview link has been published."));return article}
   const actions=el("div","nsc-actions"),link=el("a","nsc-link","Open original resource ↗");link.href=media.url;link.target="_blank";link.rel="noopener noreferrer";actions.append(link);
   if(media.kind!=="link"){
    const button=action("Preview");button.setAttribute("aria-expanded","false");actions.prepend(button);
    button.addEventListener("click",()=>{
     const current=begin(button,row.title||t("مادة تعليمية","Learning material"));if(!current)return;
     showMedia(current,media,row.title||t("مادة تعليمية","Learning material"),standardYouTube);
     addSourceControls(current,media,row.title||t("مادة تعليمية","Learning material"));
     position(current);
    });
   }
   article.append(actions);return article;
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
    let number=0;const track=[],chapters=new Map();
    for(const [index,item] of path.items.entries()){
     const lesson=render({kind:"resource",title:item.title,objective:item.reference,reference:item.teacher||path.teacher,resource_url:item.url},{item,path,track,index});
     lesson.dataset.nscCourse=String(course.id);lesson.dataset.nscLanguage=lang;lesson.dataset.nscIndex=String(index);
     if(item.kind==="video"&&item.metadataVerified===true){
      const detail=el("div","nsc-lecture-number");detail.append(el("span","","Lecture"),el("strong","",String(++number)));
      if(item.durationSeconds)detail.append(el("span","",durationLabel(item.durationSeconds)));else detail.append(el("span","","Duration not verified"));
      lesson.prepend(detail);
     }
     lesson.append(el("p","nsc-reference",item.kind==="directory"?"Series directory — open original index":item.kind==="series"?"Playlist — multiple lessons":item.metadataVerified===true?"Documented individual lecture":"Individual link — metadata needs review"));
     const source=el("a","nsc-link","Source reference ↗");source.href=item.source;source.target="_blank";source.rel="noopener noreferrer";lesson.append(source);
     let host=group;
     if(item.unit?.ar&&item.unit?.en){
      let chapter=chapters.get(item.unit.en);
      if(!chapter){
       chapter=el("details","nsc-study-chapter");
       chapter.append(el("summary","nsc-summary",t(item.unit.ar,item.unit.en)));
       chapters.set(item.unit.en,chapter);group.append(chapter);
      }
      host=chapter;
     }
     host.append(lesson);
    }
    group.addEventListener("toggle",()=>{if(!group.open&&active&&group.contains(active.button))stop()});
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
const api={eligible,classify,readPage,mount,clear,trackStats,durationLabel,youtubeStandardEmbed};
if(typeof module==="object"&&module.exports)module.exports=api;else root.NABDClassroom=Object.freeze(api);
})(typeof window!=="undefined"?window:globalThis);
