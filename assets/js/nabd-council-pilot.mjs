import {stages,fixtures,makePilot,step,replay,available,cortexRequest} from "./nabd-council-pilot-core.mjs?v=1";
import {autoBlocker,createAutoRunner} from "./nabd-council-auto.mjs?v=1";
if(window.parent!==window&&new URLSearchParams(location.search).get("embed")==="director")document.documentElement.dataset.directorEmbed="";
const $=id=>document.getElementById(id),db=window.nabdSupabase,key="nabd-council-relay-sim-v1";
const names={academic:"المجلس العلمي والأكاديمي",research:"مجلس البحث العلمي",quality:"مجلس الجودة",digital:"التحول الرقمي",human:"المسؤول البشري",complete:"اكتملت المحاكاة",operator:"مشغّل التجربة",coordinator:"منسّق المسار",backup:"البديل المخوّل"};
const deliverables={
 academic:"مسودة أهداف وحدة علم الأنسجة، مخطط درس، وأسئلة تقييم تجريبية.",
 research:"مراجعة حزمة الدليل الاصطناعية. اكتملت المتطلبات المحددة للتجربة، ولم تُنسب مصادر فعلية.",
 quality:"قائمة مطابقة بين أهداف الدرس وأسئلة التقييم. نتيجة فحص تجريبية فقط.",
 digital:"حزمة مسودة للمراجعة وخطة فحص الهاتف. لم يُنشأ محتوى في مودل."
};
const labels={advance:"أنجز الخطوة وسلّمها",outage:"حاكِ تعطل المسؤول",restore:"أعد المسؤول الأساسي",attach:"أرفق الدليل التجريبي الناقص",human:"اعتماد تجريبي فقط"};
let pilot=makePilot("missing"),allowed=false,epoch=0,actor=null,ownerStamp=null,request=null,auto;
const num=value=>new Intl.NumberFormat("ar").format(value);
function node(tag,text){const n=document.createElement(tag);n.textContent=text;return n;}
function setGate(message){
 allowed=false;request=null;auto?.stop("unavailable");
 $("pilot-workspace").hidden=true;$("pilot-gate").hidden=false;$("gate-status").textContent=message;
}
function saved(){
 try{
  const s=JSON.parse(sessionStorage.getItem(key)||"null");
  if(s&&ownerStamp&&s.ownerStamp===ownerStamp&&fixtures.includes(s.scenario))return replay(s.scenario,s.commands);
 }catch{}
 return makePilot("missing");
}
function persist(){
 try{if(ownerStamp)sessionStorage.setItem(key,JSON.stringify({ownerStamp,scenario:pilot.scenario,commands:pilot.commands}));}
 catch{}
}
function forget(){try{sessionStorage.removeItem(key);}catch{}}
async function checkAccess(){
 const version=++epoch;setGate("جارٍ التحقّق من الحساب والصلاحية الإدارية…");
 if(!db){setGate("اتصال الدخول غير متاح. حاول لاحقًا.");return;}
 try{
  const {data,error}=await db.auth.getUser();
  if(version!==epoch)return;
  if(error||!data?.user?.id){actor=null;setGate("سجّل الدخول بحساب الإدارة أولًا.");return;}
  const access=await db.rpc("nabd_agent_admin_info");
  if(version!==epoch)return;
  if(access.error||access.data?.authorized!==true){actor=null;setGate("هذا المختبر متاح فقط لإدارة نبض المخوّلة.");return;}
  const input=new TextEncoder().encode(key+":"+data.user.id);
  const stamp=crypto.subtle?new Uint8Array(await crypto.subtle.digest("SHA-256",input)):null;
  if(version!==epoch)return;
  actor=data.user.id;ownerStamp=stamp?Array.from(stamp,x=>x.toString(16).padStart(2,"0")).join(""):null;
  pilot=saved();allowed=true;
  $("pilot-scenario").value=pilot.scenario;$("pilot-gate").hidden=true;$("pilot-workspace").hidden=false;render();
 }catch{if(version===epoch)setGate("تعذّر تأكيد الصلاحية. لم يبدأ المختبر.");}
}
function reason(){
 if(pilot.state==="complete")return "أُغلق التمرين. لم تُنشر وحدة ولم يُعدّل أي سجل حقيقي.";
 if(pilot.state==="approval")return "المسودة في انتظار الاعتماد البشري. زر الاعتماد هنا يحاكي القرار فقط.";
 if(pilot.state==="blocked")return "توقّف المسار؛ لا يوجد بديل مخوّل لهذه المراجعة. أعد المسؤول الأساسي للاستئناف.";
 if(pilot.stage==="academic"&&pilot.roundTrips&&!pilot.evidence)return "رجع الملف من البحث العلمي لأن الدليل ناقص. أرفق الدليل التجريبي ليبدأ فحص النسخة المصحّحة.";
 if(pilot.outage)return "البديل المخوّل يكمل هذه الخطوة فقط من النسخة الموثّقة، دون تخطي المجلس التالي.";
 return ({academic:"جهّز مسودة أهداف الوحدة ومعها التقييم المقترح.",research:"راجع اكتمال حزمة الدليل قبل نقل المهمة إلى الجودة.",quality:"تحقّق من اتساق الأهداف والتقييم في نفس نسخة الملف.",digital:"جهّز المسودة وخطة فحص الهاتف، ثم سلّمها إلى المسؤول البشري."})[pilot.stage]||"";
}
function auditLabel(e){
 const from=names[e.from],to=names[e.to];
 if(e.kind==="handoff")return from+" ← سلّم الملف إلى "+to+(e.actor==="backup"?" · عبر البديل المخوّل":"");
 if(e.kind==="return")return "إرجاع من "+from+" إلى "+to+" · حزمة الدليل ناقصة";
 if(e.kind==="backup_ready")return "البديل المخوّل جاهز لاستئناف خطوة "+from;
 if(e.kind==="blocked")return "توقّف عند "+from+" · لا بديل للمراجعة";
 if(e.kind==="restored")return "استؤنفت الخطوة عند "+from;
 if(e.kind==="evidence")return "أُرفق الدليل وبدأت مراجعة نسخة جديدة";
 return "اعتماد بشري داخل المحاكاة، من دون نشر";
}
function render(){
 if(!allowed)return;
 $("pilot-owner").textContent=pilot.state==="complete"?names.complete:names[pilot.stage];
 $("pilot-revision").textContent=num(pilot.revision);
 $("pilot-action-title").textContent=$("pilot-owner").textContent;
 $("pilot-message").textContent=reason();
 const rail=$("pilot-rail");rail.replaceChildren();
 for(const [i,s] of [...stages,"human"].entries()){
  const li=node("li",""),done=s==="human"?pilot.state==="complete":pilot.artifacts[s]?.revision===pilot.revision;
  if(pilot.stage===s&&pilot.state!=="complete")li.setAttribute("aria-current","step");
  li.append(node("strong",num(i+1)+" · "+names[s]),node("small",done?"تمّت":s===pilot.stage?"الآن":"بانتظار دوره"));rail.append(li);
 }
 const approve=$("pilot-actions");approve.replaceChildren();
 const shownVersion=pilot.version;
 for(const action of available(pilot)){
  const b=node("button",labels[action]);b.type="button";b.dataset.pilotAction=action;
  if(action==="outage"||action==="restore")b.className="secondary";
  b.disabled=auto.running;b.addEventListener("click",()=>{if(!auto.running)run(action,shownVersion);},{once:true});approve.append(b);
 }
 const out=$("pilot-artifacts");out.replaceChildren();
 if(!Object.keys(pilot.artifacts).length)out.append(node("li","لا توجد مخرجات موثقة لهذه النسخة بعد."));
 for(const s of stages){
  const a=pilot.artifacts[s];if(!a||a.revision!==pilot.revision)continue;
  out.append(node("li",names[s]+" · "+deliverables[s]+(a.actor==="backup"?" (جهّزه البديل)":"")));
 }
 const audit=$("pilot-audit");audit.replaceChildren();
 if(!pilot.audit.length)audit.append(node("li","ابدأ الخطوة الأولى لعرض أثر التسليم هنا."));
 for(const e of [...pilot.audit].reverse())audit.append(node("li","سجل "+num(e.seq)+" · نسخة "+num(e.revision)+" · "+auditLabel(e)));
 $("pilot-start").disabled=auto.running;$("pilot-scenario").disabled=auto.running;
 $("pilot-auto-start").disabled=auto.running||Boolean(request)||Boolean(autoBlocker(pilot));
 $("pilot-auto-stop").disabled=!auto.running;
 $("pilot-advisor").disabled=auto.running||Boolean(request)||!cortexRequest(pilot.stage,pilot.scenario,pilot.evidence)||pilot.state!=="running";
}
function run(action,version){
 if(!allowed)return false;
 const result=step(pilot,action,version);
 if(!result.ok){$("pilot-feedback").textContent="لم تتغير المهمة. أعد المحاولة من آخر خطوة معروضة.";render();return false;}
 pilot=result.pilot;persist();
 request=null;$("pilot-advice").textContent="";$("pilot-feedback").textContent="تم تسجيل خطوة المحاكاة.";
 render();return true;
}
const autoLabels={running:"قيد التشغيل: تُسلّم الخطوات التجريبية تلقائيًا.",manual:"تم الإيقاف. آخر خطوة محفوظة ويمكن استئنافها.",evidence:"توقّف تلقائيًا: أرفق الدليل الناقص يدويًا.",reviewer:"توقّف تلقائيًا: المراجع المخوّل غير متاح.",approval:"توقّف تلقائيًا: بانتظار اعتماد بشري تجريبي.",complete:"انتهت المحاكاة.",unavailable:"أُوقف التشغيل عند انتهاء الجلسة أو مغادرة التبويب.",invalid:"أُوقف التشغيل لأن الخطوة لم تعد قابلة للمتابعة.",limit:"بلغ التشغيل الحدّ الآمن لهذه الدفعة."};
auto=createAutoRunner({read:()=>pilot,advance:version=>run("advance",version),allowed:()=>allowed&&!document.hidden&&!request,onChange:({reason})=>{const status=$("pilot-auto-status");status.dataset.state=reason;status.textContent=autoLabels[reason];render();}});
$("pilot-auto-start").addEventListener("click",()=>auto.start());
$("pilot-auto-stop").addEventListener("click",()=>auto.stop("manual"));
document.addEventListener("visibilitychange",()=>{if(document.hidden)auto.stop("unavailable");});
window.addEventListener("pagehide",()=>auto.stop("unavailable"));
$("pilot-start").addEventListener("click",()=>{
 if(!allowed||auto.running||!fixtures.includes($("pilot-scenario").value))return;
 $("pilot-auto-status").dataset.state="idle";$("pilot-auto-status").textContent="التشغيل التلقائي متوقف.";
 request=null;pilot=makePilot($("pilot-scenario").value);
 $("pilot-advice").textContent="";$("pilot-feedback").textContent="بدأت مهمة اصطناعية جديدة.";persist();render();
});
$("pilot-advisor").addEventListener("click",async()=>{
 if(!allowed||auto.running||request||pilot.state!=="running")return;
 const body=cortexRequest(pilot.stage,pilot.scenario,pilot.evidence);if(!body)return;
 const token={};request=token;$("pilot-advice").textContent="جارٍ طلب توصية للتمرين…";render();
 try{
  const {data,error}=await db.functions.invoke("nabd-cortex",{body});
  if(request!==token||!allowed)return;
  if(error||data?.ok!==true||data.executed_external_action!==false||data.dispatch_requested!==false)throw new Error("Unavailable");
  if(data.engine!=="llm_assisted"){$("pilot-advice").textContent="استجاب CORTEX بقواعده فقط، ولم يُستخدم نموذج ذكاء اصطناعي. المحاكاة تتابع عملها بشكل مستقل.";return;}
  const answer=typeof data.answer==="string"?data.answer.trim().slice(0,1200):"";
  const steps=Array.isArray(data.steps)?data.steps.filter(s=>typeof s==="string").slice(0,5).map(s=>s.slice(0,220)):[];
  $("pilot-advice").textContent=["توصية نموذجية غير معتمدة · لا تغيّر المهمة",answer,...steps.map(s=>"• "+s)].filter(Boolean).join("\n");
 }catch{if(request===token&&allowed)$("pilot-advice").textContent="توصية CORTEX غير متاحة الآن. لم تتأثر المحاكاة، ويمكنك متابعة المهمة دونها.";}
 finally{if(request===token){request=null;render();}}
});
if(db?.auth?.onAuthStateChange)db.auth.onAuthStateChange((event,session)=>{
 if(event==="SIGNED_OUT"&&!session){++epoch;actor=null;ownerStamp=null;forget();setGate("انتهت الجلسة. سجّل الدخول من جديد.");}
 else if(event==="SIGNED_IN"&&session?.user?.id!==actor)queueMicrotask(()=>void checkAccess());
});
void checkAccess();
