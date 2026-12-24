/* Read-only external research summaries, not the academy's author archive. */
(function(){
"use strict";
const root=document.getElementById("research-radar");if(!root)return;
const $=id=>document.getElementById(id);
const kinds=["opportunity","study"];
const tabs=kinds.map(k=>$("rr-tab-"+k));
let active="opportunity", rows={opportunity:[],study:[]}, errors={}, pending=true, request=0;
const normalize=s=>String(s??"").normalize("NFKC").toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/\s+/g," ").trim();
function element(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
function safeSource(value){try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password?u.href:null;}catch{return null;}}
function date(value,withTime=false){try{return new Intl.DateTimeFormat("ar-PS",{dateStyle:"medium",...(withTime?{timeStyle:"short",timeZone:"Asia/Gaza"}:{timeZone:"UTC"})}).format(new Date(value));}catch{return "غير محدد";}}
function card(r){const a=element("article","rr-card");a.append(element("span","rr-type",r.evidence_type),element("h3","",r.title),element("p","rr-meta",r.source_name),element("p","",r.summary),element("p","rr-limit","حدود وشروط: "+r.limitations));
a.append(element("p","rr-meta",r.kind==="opportunity"?"آخر موعد حسب توقيت غزة (قد يكون تحفظيًا): "+date(r.deadline_at,true):"تاريخ نشر الورقة: "+date(r.published_on)),element("p","rr-meta","رصد آلي · آخر تحقق: "+date(r.verified_at,true)));
const url=safeSource(r.source_url);if(url){const link=element("a","sch-btn sch-btn--gold",r.kind==="opportunity"?"المصدر وطريقة التقديم ↗":"الورقة الأصلية / DOI ↗");link.href=url;link.target="_blank";link.rel="noopener noreferrer";a.append(link);}return a;}
function render(){const now=Date.now(),query=normalize($("rr-search").value),target=$("rr-list-"+active);
target.replaceChildren();$("rr-retry").hidden=!errors[active];let visible=rows[active].filter(r=>r.kind===active && r.status==="published" && new Date(r.verified_at).getTime()<=now && new Date(r.verified_at).getTime()> now-(active==="opportunity"?7:30)*86400000 && (active!=="opportunity"||new Date(r.deadline_at).getTime()>now) && (!query||query.split(" ").every(w=>normalize([r.title,r.summary,r.source_name,r.evidence_type,r.limitations].join(" ")).includes(w))));
if(pending){target.append(element("p","sch-alert","جارٍ تحميل المحتوى الموثق…"));$("rr-count").textContent="";return;}
if(errors[active]){target.append(element("p","sch-alert","تعذر تحديث هذا التبويب. تحقق من الاتصال ثم أعد المحاولة."));$("rr-count").textContent="";return;}
if(!visible.length)target.append(element("p","sch-alert",query?"لا توجد نتائج مطابقة.":"لا توجد محتويات متاحة حاليًا."));
else visible.forEach(r=>target.append(card(r)));
$("rr-count").textContent=visible.length+" "+(active==="opportunity"?"فرصة":"دراسة");}
function select(k,focus=false){active=k;kinds.forEach((key,i)=>{tabs[i].setAttribute("aria-selected",String(key===k));tabs[i].tabIndex=key===k?0:-1;$("rr-panel-"+key).hidden=key!==k;});if(focus)$("rr-tab-"+k).focus();render();}
tabs.forEach((tab,i)=>{tab.addEventListener("click",()=>select(kinds[i]));tab.addEventListener("keydown",e=>{let n;if(e.key==="ArrowRight"||e.key==="ArrowLeft")n=1-i;else if(e.key==="Home")n=0;else if(e.key==="End")n=1;else return;e.preventDefault();select(kinds[n],true);});});
$("rr-search").addEventListener("input",render);
async function load(){const stamp=++request;pending=true;errors={};render();let db=window.nabdSupabase;
await Promise.all(kinds.map(async k=>{try{if(!db)throw Error("offline");const req=db.from("nabd_research_radar").select("kind,title,source_name,source_url,summary,limitations,evidence_type,published_on,deadline_at,verified_at,status").eq("kind",k).eq("status","published").order(k==="study"?"published_on":"deadline_at",{ascending:k==="opportunity"}).limit(100);let timer;let result;try{result=await Promise.race([req,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("timeout")),15000);})]);}finally{clearTimeout(timer);}if(result.error||!Array.isArray(result.data))throw Error("load");if(stamp===request)rows[k]=result.data;}catch{if(stamp===request){rows[k]=[];errors[k]=true;}}}));if(stamp!==request)return;pending=false;render();}
$("rr-retry").addEventListener("click",load);select(active);load();document.addEventListener("visibilitychange",()=>{if(!document.hidden)load();});setInterval(()=>{if(!document.hidden)load();},120000);
})();