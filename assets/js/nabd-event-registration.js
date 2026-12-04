(function(){
"use strict";
const $=id=>document.getElementById(id);
const uuid=value=>typeof value==="string"&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const majors={medicine:"الطب البشري",dentistry:"طب الأسنان",nursing:"التمريض",physiotherapy:"العلاج الطبيعي",psychology:"علم النفس والصحة النفسية",veterinary:"الطب البيطري","natural-sciences":"العلوم الطبيعية",other:"أخرى / غير منطبق"};
const states={draft:"مسودة",published:"منشور",closed:"مغلق",archived:"محذوف · السجل محفوظ"};
const num=n=>new Intl.NumberFormat("ar").format(n);
const time=value=>{const d=new Date(value);return Number.isNaN(d.valueOf())?"":new Intl.DateTimeFormat("ar",{dateStyle:"medium",timeStyle:"short"}).format(d);};
const messages={
 DIRECTOR_REQUIRED:"هذه الأداة تتطلب تسجيل الدخول بحساب المدير.",
 INVALID_EVENT:"تحقّق من العنوان والحد الأقصى. النشر يحتاج ملخّصًا من ثمانية أحرف على الأقل.",
 CLOSE_FIRST:"أوقف التسجيل أولًا إذا أردت إرجاع اللقاء إلى مسودة.",
 BELOW_REGISTERED:"لا يمكن أن يكون الحد الأقصى أقل من عدد المسجّلين الحالي.",
 EVENT_CHANGED:"عُدّل هذا اللقاء من مكان آخر. حدّث القائمة وافتحه من جديد.",
 EVENT_NOT_AVAILABLE:"هذا السجل غير متاح لحسابك.",
 INVALID_EVENT_ACTION:"الإجراء غير متاح في حالة هذا الرابط.",
 REGISTRATION_FULL:"اكتمل العدد المتاح لهذا اللقاء.",
 REGISTRATION_CLOSED:"رابط التسجيل غير متاح أو التسجيل مغلق.",
 REGISTRATION_BUSY:"عدد محاولات التسجيل مرتفع الآن. انتظر قليلًا وحاول مجددًا.",
 INVALID_SIGNUP:"تحقّق من الاسمين والتخصص والسنة الدراسية ثم أعد الإرسال."
};
function status(id,message,error=false){
 const n=$(id);n.textContent=message;n.hidden=!message;n.dataset.error=String(error);
}
function errorText(e,backup){
 const key=Object.keys(messages).find(k=>String(e?.message||"").includes(k));
 return key?messages[key]:backup;
}
async function call(client,name,params){
 if(!client)throw Error("SERVICE_UNAVAILABLE");
 const {data,error}=await client.rpc(name,params);
 if(error)throw error;
 return data;
}
function button(text,action,cls="nre-light"){
 const b=make("button",text,"nre-btn "+cls);b.type="button";b.addEventListener("click",action);return b;
}
function admin(root){
 const client=typeof db!=="undefined"?db:window.nabdSupabase;
 const form=$("nre-editor"), linkBox=$("nre-share"), people=$("nre-people");
 const refresh=$("nre-list-reload"),target=$("nre-list"),tab=$("eventRegistrationTab");
 let selected=null,offset=0,busy=false,listEpoch=0,personEpoch=0,sessionEpoch=0,rosterEvent=null,personCursor=null,shown=false;
 const notice=(msg,e=false)=>status("nre-status",msg,e);
 const publicLink=token=>new URL("event-registration.html?t="+encodeURIComponent(token),location.href).href;
 function showLink(event){
   if(event.state!=="published"||!uuid(event.token)){linkBox.hidden=true;return;}
   $("nre-link").value=publicLink(event.token);$("nre-open").href=$("nre-link").value;
   linkBox.hidden=false;
 }
 function syncNews(){
   const show=form.elements.show_in_moodle,urgent=form.elements.urgent_in_moodle;
   urgent.disabled=!show.checked;
   if(!show.checked)urgent.checked=false;
 }
 form.elements.show_in_moodle?.addEventListener("change",syncNews);
 function resetEditor(event=null,shouldFocus=true){
   selected=event;
   form.reset();
   for(const name of ["title","speaker","purpose","summary","capacity","schedule"]){
     if(event)form.elements[name].value=event[name==="schedule"?"schedule_note":name]??"";
   }
   form.elements.show_in_moodle.checked=event?event.show_in_moodle===true:true;
   form.elements.urgent_in_moodle.checked=event?.urgent_in_moodle===true;
   syncNews();
   $("nre-editor-title").textContent=event?"تعديل اللقاء":"لقاء جديد";
   $("nre-publish").textContent=event?.state==="closed"?"حفظ وإعادة فتح التسجيل":event?.state==="published"?"حفظ التعديلات المنشورة":"نشر وتفعيل التسجيل";
   $("nre-draft").hidden=event?.state==="published";
   $("nre-draft").disabled=busy||$("nre-draft").hidden;
   $("nre-editor-delete").hidden=!event;
   form.hidden=false;
   event?showLink(event):linkBox.hidden=true;
   if(shouldFocus)$("nre-editor-title").focus();
 }
 function clearRoster(){
   personEpoch++;rosterEvent=null;personCursor=null;people.hidden=true;$("nre-roster").replaceChildren();$("nre-more").hidden=true;
 }
 function clearPrivate(){
   sessionEpoch++;listEpoch++;clearRoster();target.replaceChildren();selected=null;offset=0;shown=false;
   form.reset();form.hidden=true;linkBox.hidden=true;$("nre-link").value="";$("nre-open").removeAttribute("href");
   $("nre-prev").hidden=true;$("nre-next").hidden=true;notice("");
 }
 async function roster(event,append=false){
   if(!append){
     clearRoster();rosterEvent=event;
     $("nre-people-title").textContent="المسجّلون · "+event.title;people.hidden=false;
     $("nre-people-title").focus();
   }
   if(rosterEvent?.id!==event.id)return;
   const current=++personEpoch, box=$("nre-roster"),more=$("nre-more");
   more.disabled=true;
   if(!append)box.append(make("p","جارٍ تحميل المسجّلين…"));
   try{
     const rows=await call(client,"nabd_event_director_signups",{p_id:event.id,p_before:append?personCursor:null});
     if(current!==personEpoch)return;
     if(!Array.isArray(rows))throw Error();
     if(!append)box.replaceChildren();
     if(!rows.length&&!append)box.append(make("p","لا يوجد مسجّلون لهذا اللقاء حتى الآن."));
     for(const item of rows.slice(0,50)){
       const card=make("article",undefined,"nre-record");
       card.append(make("strong",item.full_name_ar));
       const en=make("small",item.full_name_en);en.dir="ltr";en.lang="en";card.append(en);
       card.append(make("p",(majors[item.major]||"أخرى")+" · "+(item.study_year?("السنة "+num(item.study_year)):"غير طالب")+" · "+time(item.created_at)));
       const details=make("details");details.append(make("summary","إجابات التسجيل"));
       const answers=make("dl",undefined,"nre-answers");
       for(const [key,title] of [["expected_benefit","الفائدة المتوقعة"],["academy_feedback","رأيه في نبض"],["founder_knowledge","ماذا يعرف عن المؤسس"]])
         answers.append(make("dt",title),make("dd",item[key]||"لم يُجب"));
       details.append(answers);card.append(details);box.append(card);
     }
     personCursor=rows[49]?.id??null;more.hidden=rows.length<=50;
   }catch(e){
     if(current!==personEpoch)return;
     if(!append)box.replaceChildren();
     box.append(make("p",errorText(e,"تعذّر تحميل القائمة. أغلقها وافتحها مجددًا.")));
   }finally{if(current===personEpoch)more.disabled=false;}
 }
 async function load(requested=offset){
   const revision=++listEpoch;
   refresh.disabled=true;
   try{
     const rows=await call(client,"nabd_event_director_list",{p_offset:requested});
     if(revision!==listEpoch)return;
     if(!Array.isArray(rows))throw Error();
     offset=requested;
     target.replaceChildren();
     if(!rows.length)target.append(make("p","ما في لقاءات بهذه الصفحة. ابدأ بـ«إنشاء رابط جديد»."));
     for(const event of rows.slice(0,20)){
       if(!uuid(event.id)||!states[event.state])continue;
       const card=make("article",undefined,"nre-record");
       const tag=make("span",states[event.state],"nre-tag");tag.dataset.state=event.state;
       card.append(make("strong",event.title),tag,make("p",num(event.signup_count)+" / "+num(event.capacity)+" مسجّل"));
       if(event.state==="published"&&event.show_in_moodle)card.append(make("small",event.urgent_in_moodle?"في أخبار المودل · عاجل":"في أخبار المودل"));
       const actions=make("div",undefined,"nre-actions");actions.append(button("المسجّلون",()=>roster(event)));
       if(event.state!=="archived")actions.append(button("تعديل",()=>{notice("");resetEditor(event);}));
       if(event.state==="published")actions.append(button("الرابط",()=>{showLink(event);$("nre-link").focus();}),button("أوقف التسجيل",()=>change(event,"close")));
       if(event.state!=="archived")actions.append(button("حذف الرابط",()=>change(event,"archive"),"nre-danger"));
       card.append(actions);target.append(card);
     }
     $("nre-prev").hidden=requested===0;$("nre-next").hidden=rows.length<=20;
   }catch(e){if(revision===listEpoch)notice(errorText(e,"تعذّر جلب اللقاءات. أعد المحاولة."),true);}
   finally{if(revision===listEpoch)refresh.disabled=false;}
 }
 function lock(set){
   busy=set;
   ["nre-new","nre-publish","nre-draft","nre-editor-delete"].forEach(id=>$(id).disabled=set||id==="nre-draft"&&$("nre-draft").hidden);
 }
 async function change(event,action){
   if(busy)return;
   if(action==="archive"&&!window.confirm("حذف رابط «"+event.title+"»؟ سيتوقف نهائيًا، وسيبقى سجل المسجّلين محفوظًا لك."))return;
   if(action==="close"&&!window.confirm("إيقاف التسجيل مؤقتًا لهذا اللقاء؟"))return;
   const rev=sessionEpoch;lock(true);
   try{
     const updated=await call(client,"nabd_event_director_change",{p_id:event.id,p_revision:event.revision,p_action:action});
     if(rev!==sessionEpoch)return;
     if(!updated||updated.id!==event.id)throw Error();
     if(selected?.id===event.id){form.hidden=true;selected=null;}
     if($("nre-link").value===publicLink(event.token)){linkBox.hidden=true;$("nre-link").value="";}
     notice(action==="archive"?"تم حذف الرابط من التداول. سجل المسجّلين ما زال محفوظًا.":"توقّف التسجيل. يمكنك إعادة فتح الرابط من «تعديل».");
     await load();
   }catch(e){if(rev===sessionEpoch)notice(errorText(e,"تعذر تأكيد الإجراء. حدّث القائمة قبل المحاولة مجددًا."),true);}
   finally{lock(false);}
 }
 $("nre-new").addEventListener("click",()=>{if(!busy){notice("");resetEditor();}});
 $("nre-editor-delete").addEventListener("click",()=>{if(selected)change(selected,"archive");});
 $("nre-copy").addEventListener("click",async()=>{
   try{await navigator.clipboard.writeText($("nre-link").value);notice("تم نسخ رابط التسجيل.");}
   catch{$("nre-link").focus();$("nre-link").select();notice("حدّد الرابط وانسخه يدويًا من الحقل.");}
 });
 form.addEventListener("submit",async event=>{
   event.preventDefault();if(busy)return;
   const action=event.submitter?.value==="published"?"published":"draft", current=selected, rev=sessionEpoch;
   const f=new FormData(form),str=k=>String(f.get(k)||"").trim();
   if(action==="published"&&str("summary").length<8){notice(messages.INVALID_EVENT,true);form.elements.summary.focus();return;}
   lock(true);notice("جارٍ حفظ اللقاء…");
   try{
     const saved=await call(client,"nabd_event_director_save_v2",{
       p_id:current?.id??null,p_revision:current?.revision??null,p_title:str("title"),p_speaker:str("speaker"),
       p_purpose:str("purpose"),p_summary:str("summary"),p_schedule:str("schedule"),p_capacity:Number(f.get("capacity")),p_action:action,
       p_show_in_moodle:f.has("show_in_moodle"),p_urgent_in_moodle:f.has("urgent_in_moodle")
     });
     if(rev!==sessionEpoch)return;
     if(!uuid(saved?.id))throw Error();
     resetEditor(saved,false);
     notice(action==="published"?(saved.show_in_moodle?"نُشر الرابط وسيظهر الإعلان في أخبار المودل.":"نُشر الرابط للدعوات فقط، ولن يظهر في أخبار المودل."):"حفظت المسودة. لا يستطيع أحد التسجيل قبل النشر.");
     await load(0);
   }catch(e){if(rev===sessionEpoch)notice(errorText(e,"تعذّر تأكيد الحفظ. مدخلاتك ما زالت هنا. حدّث القائمة قبل إعادة الإرسال."),true);}
   finally{lock(false);}
 });
 refresh.addEventListener("click",()=>load());
 $("nre-prev").addEventListener("click",()=>load(Math.max(0,offset-20)));
 $("nre-next").addEventListener("click",()=>load(offset+20));
 $("nre-more").addEventListener("click",()=>{if(rosterEvent&&personCursor!==null)roster(rosterEvent,true);});
 $("nre-people-close").addEventListener("click",clearRoster);
 const app=$("app");
 function enter(){if(!app.classList.contains("hidden")&&!root.classList.contains("hidden")&&!shown){shown=true;load(0);}}
 tab.addEventListener("click",()=>{shown=false;enter();});
 new MutationObserver(()=>{if(app.classList.contains("hidden"))clearPrivate();else enter();}).observe(app,{attributes:true,attributeFilter:["class"]});
 client?.auth?.onAuthStateChange?.((event)=>{if(event==="SIGNED_OUT")clearPrivate();});
 if(location.hash==="#eventRegistrations")tab.click();
 enter();
}
function publicPage(){
 const token=new URLSearchParams(location.search).get("t");
 const client=window.nabdSupabase,form=$("nre-signup"),submit=$("nre-submit"),retry=$("nre-public-retry");
 let request=null;
 const notice=(msg,e=false)=>status("nre-public-status",msg,e);
 async function details(){
   form.hidden=true;retry.hidden=true;
   if(!uuid(token)){notice("رابط التسجيل غير مكتمل. اطلب الرابط الكامل من منظم اللقاء.",true);return;}
   notice("جارٍ تحميل تفاصيل اللقاء…");
   try{
     const result=await call(client,"nabd_event_public_details",{p_token:token});
     if(!result?.title){notice(messages.REGISTRATION_CLOSED,true);return;}
     $("nre-event-title").textContent=result.title;
     for(const [id,value] of [["nre-event-meta",[result.speaker,result.schedule_note].filter(Boolean).join(" · ")],["nre-event-summary",result.summary],["nre-event-purpose",result.purpose]]){
       const n=$(id);n.textContent=value||"";n.hidden=!value;
     }
     if(result.available!==true){notice(messages.REGISTRATION_FULL,true);return;}
     form.hidden=false;notice("");
   }catch(e){notice(errorText(e,"تعذّر تحميل اللقاء. افحص الاتصال ثم أعد المحاولة."),true);retry.hidden=false;}
 }
 retry.addEventListener("click",details);
 form.addEventListener("submit",async event=>{
   event.preventDefault();if(submit.disabled||form.hidden)return;
   const f=new FormData(form),str=k=>String(f.get(k)||"").trim();
   submit.disabled=true;notice("جارٍ حفظ التسجيل…");
   try{
     if(!request)request=crypto.randomUUID();
     const saved=await call(client,"nabd_event_public_signup",{
       p_token:token,p_request:request,p_name_ar:str("name_ar"),p_name_en:str("name_en"),
       p_major:str("major"),p_year:Number(f.get("year")),p_academy:str("academy"),p_founder:str("founder"),p_benefit:str("benefit")
     });
     if(saved!==true)throw Error();
     form.reset();form.hidden=true;notice("");$("nre-receipt").hidden=false;$("nre-receipt").focus();
   }catch(e){
     notice(errorText(e,"ما قدرنا نؤكد التسجيل. بياناتك ما زالت في النموذج، حاول الإرسال مرة أخرى."),true);
     if(/REGISTRATION_(FULL|CLOSED)/.test(String(e?.message)))form.hidden=true;
   }finally{submit.disabled=false;}
 });
 details();
}
if($("eventRegistrations"))admin($("eventRegistrations"));
if($("nre-public-root"))publicPage();
})();
