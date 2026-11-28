/* Only load the external player after an explicit disclosure action. */
(()=>{"use strict";
const items=[...document.querySelectorAll("details.video-reference[data-video]")];
for(const item of items){
 const host=item.querySelector(".video-player"),id=item.dataset.video;
 if(!host||!/^[A-Za-z0-9_-]{11}$/.test(id))continue;
 item.addEventListener("toggle",()=>{
  if(!item.open){host.replaceChildren();return;}
  for(const other of items)if(other!==item){other.open=false;other.querySelector(".video-player")?.replaceChildren();}
  if(host.firstElementChild)return;
  const frame=document.createElement("iframe");
  frame.title="فيديو توعوي خارجي "+(item.dataset.language==="ar"?"بالعربية: ":"بالإنجليزية: ")+(item.closest(".topic")?.querySelector("h3")?.textContent??"Med Minute");
  frame.src="https://www.youtube-nocookie.com/embed/"+id+"?playsinline=1";
  frame.referrerPolicy="strict-origin-when-cross-origin";
  frame.allow="encrypted-media; fullscreen; picture-in-picture";
  frame.allowFullscreen=true;
  host.append(frame);
 });
}
})();