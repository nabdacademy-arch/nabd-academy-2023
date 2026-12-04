(function(){
"use strict";
const $=id=>document.getElementById(id);
const root=$("mdl-event-news");
if(!root)return;
const nav=$("mdl-news-nav"), navDot=$("mdl-news-nav-dot"), navLabel=$("mdl-news-nav-label");
const cards=$("mdl-news-cards"),count=$("mdl-news-count"),note=$("mdl-news-note");
const all=$("mdl-news-mark-all"),retry=$("mdl-news-retry");
const validId=v=>typeof v==="string"&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);
const interval=45000;
let owner=null, client=null, lang="ar", epoch=0, data=[], seen={}, phase="loading", signature="", pending=false, authSubscription=null;
const tr=(ar,en)=>lang==="en"?en:ar;
function create(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function saved(){return "nabd:moodle:event-news:v1:"+owner;}
function loadSeen(){
 try{
  const value=JSON.parse(localStorage.getItem(saved())||"{}");
  return Object.fromEntries(Object.entries(value).filter(([id,version])=>validId(id)&&typeof version==="string").slice(-60));
 }catch{return {};}
}
function version(e){return e.revision+":"+e.status;}
function unread(e){return seen[e.id]!==version(e);}
function mark(rows,now=true){
 for(const e of rows){delete seen[e.id];seen[e.id]=version(e);}
 seen=Object.fromEntries(Object.entries(seen).slice(-60));
 try{localStorage.setItem(saved(),JSON.stringify(seen));}catch{}
 if(now)render();
}
function textOf(state){
 if(state==="full")return tr("اكتمل التسجيل","Registration full");
 if(state==="closed")return tr("أُغلق التسجيل","Registration closed");
 return tr("التسجيل مفتوح","Registration open");
}
function focusCard(id){
 const heading=Array.from(cards.children).find(x=>x.dataset.eventId===id)?.querySelector("h3");
 heading?.focus({preventScroll:true});
}
function card(e){
 const article=create("article",undefined,"mnews-card");
 article.dataset.eventId=e.id;
 if(e.urgent&&e.status==="open")article.classList.add("mnews-urgent");
 const tags=create("div",undefined,"mnews-tags");
 if(e.urgent&&e.status==="open")tags.append(create("span",tr("عاجل","Urgent"),"mnews-tag mnews-tag-urgent"));
 if(unread(e)){
   const fresh=create("span",undefined,"mnews-tag mnews-fresh");
   const dot=create("span",undefined,"mnews-dot");dot.setAttribute("aria-hidden","true");
   fresh.append(dot,document.createTextNode(seen[e.id]?tr("تحديث جديد","Updated"):tr("جديد","New")));tags.append(fresh);
 }
 tags.append(create("span",textOf(e.status),"mnews-tag"));
 const title=create("h3",e.title);title.dir="auto";title.tabIndex=-1;
 article.append(tags,title);
 const meta=[e.speaker,e.schedule_note].filter(Boolean).join(" · ");
 if(meta){const p=create("p",meta,"mnews-meta");p.dir="auto";article.append(p);}
 if(e.summary){const p=create("p",e.summary,"mnews-summary");p.dir="auto";article.append(p);}
 const acts=create("div",undefined,"mnews-tools");
 if(e.status==="open"&&validId(e.token)){
   const link=create("a",tr("سجّل الآن","Register now"),"mnews-action");
   link.href="event-registration.html?t="+encodeURIComponent(e.token);
   link.addEventListener("click",()=>{mark([e],false);setTimeout(render,0);});
   acts.append(link);
 }
 if(unread(e)){
   const b=create("button",tr("تمت القراءة","Mark as read"),"mnews-action mnews-light");
   b.type="button";b.addEventListener("click",()=>{mark([e]);focusCard(e.id);});
   acts.append(b);
 }
 article.append(acts);
 return article;
}
function render(){
 if(!owner)return;
 const next=JSON.stringify([lang,phase,data,data.map(unread)]);
 if(next===signature)return;
 signature=next;
 const active=document.activeElement;
 const hadFocus=active&&cards.contains(active);
 const lastFocusedId=hadFocus?active.closest("[data-event-id]")?.dataset.eventId:null;
 const n=data.filter(unread).length;
 const label=n?tr(n+" أخبار غير مقروءة",n+(n===1?" unread announcement":" unread announcements")):"";
 count.textContent=label;count.hidden=!n;
 navDot.hidden=!n;navLabel.textContent=label;
 all.hidden=!n;retry.hidden=phase!=="error";
 note.textContent=phase==="loading"?tr("جارٍ تحميل أخبار اللقاءات…","Loading event news…")
  :phase==="error"?tr("تعذّر تحديث الأخبار الآن. أعد المحاولة.","Event news could not be refreshed. Try again.")
  :data.length?"":tr("ما في إعلانات لقاءات حاليًا. بتظهر هون تلقائيًا لما تننشر.","No event announcements yet. Published events appear here automatically.");
 note.hidden=!note.textContent;
 cards.replaceChildren(...data.map(card));
 if(lastFocusedId)focusCard(lastFocusedId);
}
async function refresh(){
 if(!client||!owner||pending||document.visibilityState==="hidden")return;
 const rev=epoch;
 pending=true;
 try{
   const {data:rows,error}=await client.rpc("nabd_moodle_event_news");
   if(rev!==epoch)return;
   if(error||!Array.isArray(rows))throw Error("NEWS_UNAVAILABLE");
   data=rows.filter(e=>e&&validId(e.id)&&Number.isInteger(e.revision)&&typeof e.title==="string"&&["open","full","closed"].includes(e.status)).slice(0,12);
   phase="ready";
 }catch{if(rev===epoch)phase="error";}
 finally{if(rev===epoch){pending=false;render();}}
}
function stop(){
 authSubscription?.unsubscribe();authSubscription=null;
 epoch++;owner=null;client=null;data=[];seen={};signature="";pending=false;phase="loading";
 root.hidden=true;nav.hidden=true;navDot.hidden=true;navLabel.textContent="";
 cards.replaceChildren();count.textContent="";count.hidden=true;all.hidden=true;retry.hidden=true;note.textContent="";
}
function start(db,id,l){
 if(owner===id&&client===db){language(l);return refresh();}
 stop();client=db;owner=id;lang=l==="en"?"en":"ar";seen=loadSeen();
 authSubscription=db.auth?.onAuthStateChange?.((event,session)=>{
   if(event==="SIGNED_OUT"||(event==="SIGNED_IN"&&session?.user?.id!==owner))stop();
 })?.data?.subscription??null;
 root.hidden=false;nav.hidden=false;render();return refresh();
}
function language(l){lang=l==="en"?"en":"ar";render();}
all.addEventListener("click",()=>{mark(data);$("mdl-news-title").focus({preventScroll:true});});
retry.addEventListener("click",refresh);
document.addEventListener("visibilitychange",refresh);
window.addEventListener("online",refresh);
window.addEventListener("storage",event=>{if(owner&&event.key===saved()){seen=loadSeen();render();}});
setInterval(refresh,interval);
window.NABDMoodleNews=Object.freeze({start,stop,language});
})();
