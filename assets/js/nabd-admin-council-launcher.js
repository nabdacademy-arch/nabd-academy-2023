/* Mount the same authorized pilot inside the manager page, only while requested. */
(()=>{
 "use strict";
 const root=document.getElementById("app"),panel=document.getElementById("councilRelayAdmin"),slot=document.getElementById("councilRelayFrameSlot");
 if(!root||!panel||!slot)return;
 let frame,resize;
 function unmount(){resize?.disconnect();resize=null;frame?.remove();frame=null;}
 function permitted(){return !root.hidden&&!root.classList.contains("hidden");}
 function sync(){
  if(!panel.open||!permitted()){unmount();if(!permitted())panel.open=false;return;}
  if(frame)return;
  const el=document.createElement("iframe");frame=el;
  el.title="تشغيل وإيقاف مختبر تكامل المجالس";
  el.src="council-ai-pilot.html?embed=director";
  el.referrerPolicy="no-referrer";
  el.style.cssText="display:block;width:100%;height:720px;border:0;background:#f4f2e9;border-radius:8px";
  el.addEventListener("load",()=>{
   if(frame!==el)return;
   resize?.disconnect();
   try{
    const body=el.contentDocument?.body;if(!body)return;
    const fit=()=>{if(frame===el){const h=Math.max(420,Math.min(4200,Math.ceil(body.getBoundingClientRect().height)+12));if(el.style.height!==h+"px")el.style.height=h+"px";}};
    if(typeof ResizeObserver==="function"){resize=new ResizeObserver(fit);resize.observe(body);}fit();
   }catch{/* Keep a scrollable iframe when resizing is not available. */}
  });
  slot.append(el);
 }
 panel.addEventListener("toggle",sync);
 new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:["class","hidden"]});
 window.addEventListener("pagehide",()=>{panel.open=false;unmount();});
 sync();
})();
