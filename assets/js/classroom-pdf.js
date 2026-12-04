/* Load PDF.js only when selected. PDF bytes stay in the student's browser;
   private signed URLs are not sent to a remote document viewer. */
(function(root){
"use strict";
const pkg="https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/legacy/build/";
const maxBytes=16*1024*1024;
function loadEngine(){return import(pkg+"pdf.min.mjs");}
function mount(host,url,valid,t,fallback){
 const controller=new AbortController();
 let disposed=false,loadingTask=null,pdf=null,paintTask=null,renderNumber=0,page=1;
 const alive=()=>!disposed&&valid();
 const make=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
 const notice=make("p",t("جارٍ تجهيز الملف للقراءة هنا…","Preparing the file for inline reading…"));notice.setAttribute("role","status");
 const tools=make("div");tools.className="nsc-pdf-tools";tools.hidden=true;
 const prev=make("button",t("السابقة","Previous")),next=make("button",t("التالية","Next")),counter=make("span");
 prev.type=next.type="button";prev.className=next.className="nsc-button";prev.disabled=next.disabled=true;
 tools.append(prev,counter,next);
 const canvas=make("canvas");canvas.setAttribute("aria-label",t("صفحة من المرفق","Page from the attachment"));canvas.hidden=true;
 host.append(notice,tools,canvas);
 function fail(){
  if(!alive())return;
  notice.textContent=t("تعذّر الرسم داخل الصفحة. يمكنك فتح الملف الأصلي من العارض.","Inline drawing was unavailable. The original file remains available in the viewer.");
  release();fallback();
 }
 async function paint(target){
  if(!alive()||!pdf)return;
  const version=++renderNumber;
  prev.disabled=next.disabled=true;
  if(paintTask){
   paintTask.cancel();
   try{await paintTask.promise;}catch{}
  }
  try{
   const sheet=await pdf.getPage(target);
   if(!alive()||version!==renderNumber)return;
   const original=sheet.getViewport({scale:1});
   const scale=Math.min(1.8,Math.max(0.25,(host.clientWidth-18)/original.width));
   const viewport=sheet.getViewport({scale});
   const dpi=Math.min(1.75,root.devicePixelRatio||1);
   canvas.width=Math.ceil(viewport.width*dpi);canvas.height=Math.ceil(viewport.height*dpi);
   canvas.style.width=viewport.width+"px";canvas.style.height=viewport.height+"px";
   if(!canvas.getContext("2d"))throw Error("NO_CANVAS");
   paintTask=sheet.render({canvas,viewport,transform:[dpi,0,0,dpi,0,0]});
   await paintTask.promise;
   if(!alive()||version!==renderNumber)return;
   page=target;canvas.hidden=false;tools.hidden=false;notice.hidden=true;
   counter.textContent=page+" / "+pdf.numPages;
   prev.disabled=page<=1;next.disabled=page>=pdf.numPages;
  }catch{
   if(alive()&&version===renderNumber)fail();
  }
 }
 prev.addEventListener("click",()=>paint(page-1));
 next.addEventListener("click",()=>paint(page+1));
 async function start(){
  try{
   const raw=new URL(url);
   if(raw.protocol!=="https:"||raw.username||raw.password)throw Error("INVALID_FILE_URL");
   // Load the viewer before fetching protected bytes. Fetch is cancellable and capped.
   const js=await loadEngine();
   if(!alive())return;
   js.GlobalWorkerOptions.workerSrc=pkg+"pdf.worker.min.mjs";
   const res=await fetch(raw.href,{credentials:"omit",referrerPolicy:"no-referrer",signal:controller.signal});
   if(!res.ok||Number(res.headers.get("content-length"))>maxBytes)throw Error("FILE_NOT_AVAILABLE");
   const reader=res.body?.getReader();
   if(!reader)throw Error("NO_BYTE_STREAM");
   let total=0;const chunks=[];
   try{
    while(true){
     const chunk=await reader.read();
     if(chunk.done)break;
     total+=chunk.value.byteLength;
     if(total>maxBytes){await reader.cancel();throw Error("FILE_TOO_LARGE");}
     chunks.push(chunk.value);
    }
   }finally{reader.releaseLock();}
   if(!alive())return;
   const bytes=new Uint8Array(total);
   let pos=0;
   for(const piece of chunks){bytes.set(piece,pos);pos+=piece.length;}
   loadingTask=js.getDocument({data:bytes,isEvalSupported:false,useWasm:false,enableXfa:false,verbosity:0});
   pdf=await loadingTask.promise;
   if(alive())await paint(1);
  }catch{if(alive())fail();}
 }
 function release(){
  if(disposed)return;
  disposed=true;controller.abort();paintTask?.cancel();
  if(loadingTask)Promise.resolve(loadingTask.destroy()).catch(()=>{});
 }
 start();return release;
}
root.NABDClassroomPdf=Object.freeze({mount});
})(typeof window!=="undefined"?window:globalThis);
