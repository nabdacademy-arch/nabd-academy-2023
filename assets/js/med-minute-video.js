/* Video source is fixed by curated HTML. No third-party player until the visitor opens a card. */
(()=>{"use strict";
 const items=[...document.querySelectorAll("details.video-reference[data-video]")];
 const privacyHost="https://www.youtube-nocookie.com",standardHost="https://www.youtube.com";
 for(const item of items){
  const host=item.querySelector(".video-player"),id=item.dataset.video;
  if(!host||!/^[A-Za-z0-9_-]{11}$/.test(id))continue;
  const retry=document.createElement("button");retry.type="button";retry.className="video-retry";retry.hidden=true;host.after(retry);
  function load(domain){
   const frame=document.createElement("iframe");
   frame.title="فيديو توعوي خارجي "+(item.dataset.language==="ar"?"بالعربية: ":"بالإنجليزية: ")+(item.closest(".topic")?.querySelector("h3")?.textContent??"Med Minute");
   frame.src=domain+"/embed/"+id+"?playsinline=1";
   frame.referrerPolicy="strict-origin-when-cross-origin";frame.allow="encrypted-media; fullscreen; picture-in-picture";frame.allowFullscreen=true;
   host.replaceChildren(frame);
   retry.dataset.domain=domain;retry.textContent=domain===privacyHost?"جرّب المشغّل العادي (قد يتيح ملفات تعريف الارتباط)":"العودة إلى المشغّل المحسّن للخصوصية";
   retry.hidden=false;
  }
  function clear(){host.replaceChildren();retry.hidden=true;}
  retry.addEventListener("click",()=>{if(item.open)load(retry.dataset.domain===privacyHost?standardHost:privacyHost);});
  item.addEventListener("toggle",()=>{
   if(!item.open){clear();return;}
   for(const other of items)if(other!==item)other.open=false;
   if(!host.firstElementChild)load(privacyHost);
  });
 }
})();