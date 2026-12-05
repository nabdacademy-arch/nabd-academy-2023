/* NABD Examinations & Quality — Director dashboard. No auto-publication. */
(function(){
"use strict";
const root=document.querySelector("[data-quality-director]");if(!root)return;
const $=id=>document.getElementById(id);
const client=window.nabdSupabase;
const kinds={mcq:"اختيار من متعدد",true_false:"صح أو خطأ",essay:"مقالي",matching:"توصيل ومطابقة",fill_blank:"أكمل الفراغ"};
const bucket="nabd-quality-lecture-pdfs";
let director=null,questions=[],exams=[],editingId=null,editingSourcePath=null,editingSourceFilename="",selectedCourse=null;
let importedFile=null;
let exitStarted=false,exitPending=false;
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n;}
function status(id,msg,kind){const x=$(id);if(!x)return;x.hidden=!msg;x.textContent=msg||"";x.className="ql-status"+(kind?" "+kind:"");}
function btn(label,fn,extra=""){const b=el("button","ql-mini "+extra,label);b.type="button";b.addEventListener("click",fn);return b;}
function field(name,value,onchange,tag="input"){const label=el("label","",name);const input=el(tag);if(tag==="input")input.type="text";input.value=value||"";input.addEventListener("input",()=>onchange(input.value));label.append(input);return label;}
function isoDate(x){try{return new Intl.DateTimeFormat("ar-PS",{dateStyle:"medium",timeStyle:"short"}).format(new Date(x))}catch{return ""}}
function freshQuestion(type){
 const q={id:crypto.randomUUID(),type,prompt:"",source_excerpt:"",rubric:"",answer_key:null};
 if(type==="mcq"){q.options=["","","",""];q.answer_key=null;}
 if(type==="true_false")q.answer_key=null;
 if(type==="matching"){q.left_items=["","",""];q.right_items=["","",""];q.answer_key=[null,null,null];}
 if(type==="fill_blank")q.answer_key="";
 if(type==="essay")q.answer_key="";
 return q;
}
function validateQuestions(){
 if(!questions.length||questions.length>40)throw Error("يجب أن يحتوي الامتحان على 1 إلى 40 سؤالًا.");
 const ids=new Set();
 for(const [i,q] of questions.entries()){
   if(ids.has(q.id))throw Error("معرّف سؤال مكرر.");ids.add(q.id);
   if(!kinds[q.type]||typeof q.prompt!=="string"||q.prompt.trim().length<5)throw Error("راجع نص السؤال رقم "+(i+1));
   if(q.type==="mcq"&&(!Array.isArray(q.options)||q.options.length<2||q.options.length>6||q.options.some(v=>!String(v).trim())))throw Error("راجع خيارات السؤال "+(i+1));
   if(q.type==="mcq"&&(!Number.isInteger(q.answer_key)||q.answer_key<0||q.answer_key>=q.options.length))throw Error("حدد الإجابة الصحيحة للاختيار المتعدد في السؤال "+(i+1));
   if(q.type==="true_false"&&typeof q.answer_key!=="boolean")throw Error("حدد إجابة صح أو خطأ في السؤال "+(i+1));
   if(q.type==="fill_blank"&&!(typeof q.answer_key==="string"&&q.answer_key.trim()))throw Error("أدخل مفتاح إجابة إكمال الفراغ في السؤال "+(i+1));
   if(q.type==="matching"&&(!Array.isArray(q.answer_key)||q.answer_key.length!==q.left_items.length||
     q.answer_key.some(v=>!Number.isInteger(v)||v<0||v>=q.right_items.length)))throw Error("حدد المطابقة الصحيحة لكل عنصر في السؤال "+(i+1));
   if(q.type==="matching"&&(!Array.isArray(q.left_items)||!Array.isArray(q.right_items)||q.left_items.length<2||q.left_items.length!==q.right_items.length||[...q.left_items,...q.right_items].some(v=>!String(v).trim())))throw Error("راجع عناصر التوصيل في السؤال "+(i+1));
 }
}
// Review controls for imported exams; never infer an answer from the question.
function missingKey(q){
 if(q.type==="mcq")return !Number.isInteger(q.answer_key)||q.answer_key<0||q.answer_key>=q.options.length;
 if(q.type==="true_false")return typeof q.answer_key!=="boolean";
 if(q.type==="fill_blank")return typeof q.answer_key!=="string"||!q.answer_key.trim();
 if(q.type==="matching")return !Array.isArray(q.answer_key)||q.answer_key.length!==q.left_items.length||q.answer_key.some(v=>!Number.isInteger(v)||v<0||v>=q.right_items.length);
 return false;
}
function refreshKeySummary(){
 const summary=$("ql-key-summary");if(!summary)return;
 const missing=questions.flatMap((q,i)=>missingKey(q)?[i+1]:[]);
 summary.textContent=missing.length?"مفاتيح إجابة ناقصة: "+missing.join("، ")+" ("+missing.length+")":"لا توجد مفاتيح إجابة موضوعية ناقصة.";
 const jump=$("ql-jump-missing");if(jump)jump.disabled=!missing.length;
}
function jumpToMissing(){
 const i=questions.findIndex(missingKey);if(i<0)return;
 const card=$("ql-question-editor").children[i];
 card?.scrollIntoView({behavior:"smooth",block:"center"});const key=card?.querySelector("select")||card?.querySelectorAll("textarea")[1];key?.focus({preventScroll:true});
}
function parseBulkKeys(input,items){
 const parts=input.trim().split(/[\s,;،]+/).filter(Boolean);
 if(!parts.length)throw Error("ألصق مفاتيح الإجابات أولًا.");
 const updates=[],seen=new Set();
 for(const part of parts){
   const match=/^(\d+)[.:=\-]?([A-F]|TRUE|FALSE|T|F|صح|خطأ)$/i.exec(part);
   if(!match)throw Error("صيغة غير صحيحة: "+part+" (مثال: 1B, 2C, 26T).");
   const n=Number(match[1]),q=items[n-1],v=match[2].toUpperCase();
   if(!q||seen.has(n))throw Error("رقم سؤال غير موجود أو مكرر: "+n);
   let value;
   if(q.type==="mcq"&&/^[A-F]$/.test(v)&&v.charCodeAt(0)-65<q.options.length)value=v.charCodeAt(0)-65;
   else if(q.type==="true_false"&&["T","TRUE","F","FALSE","صح","خطأ"].includes(v))value=["T","TRUE","صح"].includes(v);
   else throw Error("مفتاح غير مناسب لنوع السؤال "+n);
   seen.add(n);updates.push([n-1,value]);
 }
 return updates;
}
function syncPreviewMetadata(){
 for(const [main,preview] of [["ql-title","ql-review-title"],["ql-duration","ql-review-duration"]]){
   if($(preview))$(preview).value=$(main).value;
 }
}
for(const [main,preview] of [["ql-title","ql-review-title"],["ql-duration","ql-review-duration"]]){
 $(main)?.addEventListener("input",()=>{if($(preview))$(preview).value=$(main).value;});
 $(preview)?.addEventListener("input",()=>{$(main).value=$(preview).value;});
}
$("ql-jump-missing")?.addEventListener("click",jumpToMissing);
$("ql-apply-keys")?.addEventListener("click",()=>{
 try{
   const changes=parseBulkKeys($("ql-bulk-keys").value,questions);
   if(!window.confirm("اعتماد وتطبيق "+changes.length+" مفتاح تصحيح على الأسئلة الحالية؟ راجع ترتيب الأسئلة والخيارات أولًا."))return;
   for(const [i,value] of changes)questions[i].answer_key=value;
   renderEditor();$("ql-bulk-keys").value="";
   status("ql-bulk-status","تم تطبيق "+changes.length+" مفتاحًا. راجعها قبل الحفظ.","success");
 }catch(e){status("ql-bulk-status",e.message,"error");}
});
$("ql-question-editor")?.addEventListener("change",refreshKeySummary);
$("ql-question-editor")?.addEventListener("input",refreshKeySummary);
function renderEditor(){
 const container=$("ql-question-editor");container.replaceChildren();
 syncPreviewMetadata();refreshKeySummary();
 $("ql-question-counter").textContent=questions.length+" سؤال";
 if(!questions.length){container.append(el("p","ql-empty","لا توجد أسئلة بعد. ارفع المحاضرة وولّد الأسئلة، أو أضف سؤالًا يدويًا."));return;}
 questions.forEach((q,index)=>{
   const card=el("article","ql-question"),top=el("div","ql-question-top"),meta=el("div");
   meta.append(el("span","ql-type-label",String(index+1).padStart(2,"0")+" · "+kinds[q.type]));
   top.append(meta,btn("حذف السؤال",()=>{questions.splice(index,1);renderEditor()},"danger"));
   card.append(top,field("نص السؤال",q.prompt,v=>q.prompt=v,"textarea"));
   if(q.type==="mcq"){
     q.options.forEach((option,i)=>card.append(field("الخيار "+String.fromCharCode(65+i),option,v=>q.options[i]=v)));
     const label=el("label","","مفتاح التصحيح للمدير فقط");
     const select=el("select");
     const unknown=el("option","","— اختر الإجابة الصحيحة —");unknown.value="";select.append(unknown);
     for(let i=0;i<q.options.length;i++){const opt=el("option","",String.fromCharCode(65+i));opt.value=String(i);select.append(opt);}
     select.value=Number.isInteger(q.answer_key)?String(q.answer_key):"";
     select.addEventListener("change",()=>q.answer_key=select.value===""?null:Number(select.value));label.append(select);card.append(label);
   }else if(q.type==="true_false"){
     const label=el("label","","الجواب الصحيح (خاص بالمدير)");
     const select=el("select");
     for(const [val,txt] of [["","— اختر الإجابة الصحيحة —"],["true","صحيح"],["false","خطأ"]]){const opt=el("option","",txt);opt.value=val;select.append(opt);}
     select.value=typeof q.answer_key==="boolean"?String(q.answer_key):"";
     select.addEventListener("change",()=>q.answer_key=select.value===""?null:select.value==="true");
     label.append(select);card.append(label);
   }else if(q.type==="matching"){
     card.append(el("p","ql-muted","اربط كل عنصر في العمود الأول برقم الاختيار الصحيح من العمود الثاني. مفاتيح التوصيل تبقى للمدير فقط."));
     q.left_items.forEach((value,i)=>{
       card.append(field("العنصر الأيسر "+(i+1),value,v=>q.left_items[i]=v));
     });
     q.right_items.forEach((value,i)=>{
       card.append(field("الخيار الأيمن "+(i+1),value,v=>q.right_items[i]=v));
     });
     q.left_items.forEach((_,i)=>{
       const label=el("label","","إجابة العنصر "+(i+1));
       const select=el("select");
       const unknown=el("option","","— اختر —");unknown.value="";select.append(unknown);
       for(let j=0;j<q.right_items.length;j++){const opt=el("option","",String(j+1));opt.value=String(j);select.append(opt);}
       select.value=Number.isInteger(q.answer_key?.[i])?String(q.answer_key[i]):"";
       select.addEventListener("change",()=>{if(!Array.isArray(q.answer_key))q.answer_key=q.left_items.map(()=>null);q.answer_key[i]=select.value===""?null:Number(select.value)});
       label.append(select);card.append(label);
     });
   }else{
     card.append(field("إجابة مقترحة للمدير فقط",String(q.answer_key||""),v=>q.answer_key=v,"textarea"));
     if(q.type==="essay")card.append(field("معايير التصحيح (اختياري)",q.rubric||"",v=>q.rubric=v,"textarea"));
   }
   if(q.source_excerpt)card.append(el("p","ql-question-source","مقتطف داعم من المحاضرة: "+q.source_excerpt));
   container.append(card);
 });
}
function resetBuilder(){
 const preferredLanguage=$("ql-language").value;
 $("ql-config").reset();$("ql-count").value="10";$("ql-duration").value="60";
 $("ql-language").value=preferredLanguage;
 $("ql-file-label").textContent="لم يتم اختيار ملف بعد";
 $("ql-import-file").value="";$("ql-import-file-label").textContent="لم يتم اختيار امتحان بعد";
 importedFile=null;
 questions=[];editingId=null;editingSourcePath=null;editingSourceFilename="";
 $("ql-save-draft").textContent="حفظ الامتحان كمسودة";
 renderEditor();status("ql-save-status","");status("ql-generate-status","");status("ql-import-status","");
}
async function authenticate(){
 if(!client){status("ql-login-status","اتصال Supabase غير متاح.","error");return;}
 const {data:{user},error}=await client.auth.getUser();
 if(exitStarted)return;
 if(error||!user){$("ql-login-panel").hidden=false;$("ql-workspace").hidden=true;return;}
 const {data:owner,error:roleError}=await client.from("nabd_exam_owner").select("user_id").eq("user_id",user.id).maybeSingle();
 if(exitStarted)return;
 if(roleError||owner?.user_id!==user.id){
   director=null;$("ql-login-panel").hidden=false;$("ql-workspace").hidden=true;
   status("ql-login-status","هذا الحساب ليس حساب المدير المخوّل. بوابة الامتحانات والجودة للمدير العام فقط.","error");
   return;
 }
 director=user;$("ql-login-panel").hidden=true;$("ql-workspace").hidden=false;
 $("ql-director-email").textContent=user.email||"";
 await Promise.all([loadCourses(),loadExams(),loadGraderStatus(),loadSmartCourses()]);
}
// Persistent server-side AI grading agent. Only the logged-in director may toggle it.
let graderEnabled=null,graderBusy=false;
let graderStatusRequest=0;
const graderReadError="تعذّر قراءة حالة بوت التصحيح. تحقق من اتصال قاعدة البيانات.";
function graderButtons(){
 $("ql-bot-start").disabled=graderBusy||graderEnabled!==false;
 $("ql-bot-stop").disabled=graderEnabled===false;
 $("ql-bot-run").disabled=graderBusy||!graderEnabled;
 $("ql-bot-refresh").disabled=graderBusy;
}
async function loadGraderStatus(){
 const owner=director;
 if(!owner)return;
 const request=++graderStatusRequest;
 let reply;
 try{reply=await client.rpc("nabd_gradebot_status");}catch{reply=null;}
 if(owner!==director||request!==graderStatusRequest)return;
 const data=reply?.data;
 if(reply?.error||typeof data?.enabled!=="boolean"){
   graderEnabled=null;
   $("ql-bot-state").textContent="غير معروف";
   $("ql-bot-state").className="ql-tag";
   $("ql-bot-summary").textContent="إحصاءات التصحيح غير متاحة.";
   graderButtons();
   status("ql-bot-status",graderReadError,"error");
   return;
 }
 if($("ql-bot-status").textContent===graderReadError)status("ql-bot-status","");
 graderEnabled=data.enabled;
 const count=value=>Number.isSafeInteger(value)&&value>=0?String(value):"غير متاح";
 const state=$("ql-bot-state");
 state.textContent=graderEnabled?"يعمل تلقائيًا":"متوقف";
 state.className="ql-tag"+(graderEnabled?" ql-tag-green":"");
 const last=data.last_run?isoDate(data.last_run):"لم يبدأ بعد";
 $("ql-bot-summary").textContent=
   "بانتظار التصحيح الآلي: "+count(data.pending)+
   " · تتطلب مراجعة: "+count(data.needs_review)+
   " · مرات التصحيح: "+count(data.total_graded)+
   " · آخر تشغيل: "+last;
 if(data.last_error)status("ql-bot-status","آخر مشكلة تشغيل: "+String(data.last_error).slice(0,200),"error");
 graderButtons();
}
async function setGrader(enabled){
 if(!director||(enabled&&(graderBusy||graderEnabled!==false)))return;
 if(enabled&&!window.confirm("تشغيل بوت التصحيح الذكي؟ سيصحح جميع الإجابات المعلّقة تدريجيًا، ويعرض درجات أولية وملاحظات للطلاب. ستظل درجات الأسئلة المقالية قابلة لمراجعتك واعتمادك."))return;
 if(!enabled&&!window.confirm("إيقاف بوت التصحيح؟ سيتوقف التقييم الآلي الجديد على الخادم، وستبقى النتائج المحفوظة كما هي."))return;
 graderBusy=true;graderButtons();
 status("ql-bot-status",enabled?"جارٍ تشغيل بوت التصحيح على الخادم…":"جارٍ إيقاف بوت التصحيح…");
 try{
   const {data,error}=await client.rpc("nabd_gradebot_toggle",{p_enabled:enabled});
   if(error||data?.enabled!==enabled)throw Error(error?.message||"لم يؤكد الخادم تحديث حالة البوت.");
   graderEnabled=enabled;
   await loadGraderStatus();
   status("ql-bot-status",enabled?"تم تشغيل البوت على الخادم؛ سيصحح الإجابات المعلّقة تلقائيًا كل دقيقة.":"تم إيقاف البوت. لن تُعتمد نتائج آلية جديدة حتى تعيد تشغيله.","success");
   if(enabled)await runGraderNow(true);
 }catch(e){status("ql-bot-status","تعذّر تغيير حالة البوت: "+String(e?.message||e).slice(0,190),"error");}
 finally{graderBusy=false;graderButtons();}
}
async function runGraderNow(fromStart=false){
 if(!director||!graderEnabled||(!fromStart&&graderBusy))return;
 if(!fromStart){graderBusy=true;graderButtons();}
 status("ql-bot-status","جارٍ فحص طابور الإجابات وتصحيح الدفعة الأولى…");
 try{
   const {data,error}=await client.functions.invoke("nabd-quality-autograde",{body:{action:"run"}});
   let details=data;
   if(error?.context?.clone){try{details=await error.context.clone().json()}catch{}}
   if(error||!details?.ok)throw Error(details?.error||error?.message||"لم يستجب خادم التصحيح.");
   status("ql-bot-status",details.enabled?
     "اكتمل فحص الدفعة: "+details.graded+" درجة أولية، "+details.review+" تتطلب مراجعة، "+details.errors+" أخطاء. يتابع البوت بقية الإجابات تلقائيًا.":
     "البوت متوقف. لم يتم إجراء أي تصحيح.","success");
   await Promise.all([loadExams(),loadGraderStatus()]);
 }catch(e){status("ql-bot-status","تعذّر تصحيح الدفعة: "+String(e?.message||e).slice(0,190),"error");}
 finally{if(!fromStart){graderBusy=false;graderButtons();}}
}
$("ql-bot-start").addEventListener("click",()=>setGrader(true));
$("ql-bot-stop").addEventListener("click",()=>setGrader(false));
$("ql-bot-run").addEventListener("click",()=>runGraderNow());
$("ql-bot-refresh").addEventListener("click",loadGraderStatus);
graderButtons();
$("ql-login-form").addEventListener("submit",async e=>{
 e.preventDefault();if(!client||exitStarted)return;
 const email=$("ql-email").value.trim(),password=$("ql-password").value;
 const b=$("ql-login-btn");b.disabled=true;status("ql-login-status","جارٍ التحقق…");
 const {error}=await client.auth.signInWithPassword({email,password});
 if(exitStarted)return;
 $("ql-password").value="";b.disabled=false;
 if(error)return status("ql-login-status","فشل تسجيل الدخول. راجع البريد وكلمة المرور.","error");
 await authenticate();
});
async function signOutDirector(){
 if(exitPending)return;
 exitStarted=true;
 exitPending=true;
 director=null;
 $("ql-workspace").hidden=true;
 $("ql-login-panel").hidden=false;
 $("ql-login-form").hidden=true;
 $("ql-password").value="";
 const retry=$("ql-logout-retry");
 retry.hidden=true;
 status("ql-login-status","جارٍ إنهاء جلسة المدير…");
 try{
   const {error}=await client.auth.signOut();
   if(error)throw error;
   window.location.reload();
 }catch{
   status("ql-login-status","تعذّر تأكيد تسجيل الخروج. أعد المحاولة عند عودة الاتصال قبل ترك الجهاز.","error");
   retry.hidden=false;
   exitPending=false;
 }
}
$("ql-logout").addEventListener("click",signOutDirector);
$("ql-logout-retry")?.addEventListener("click",signOutDirector);
$("ql-pdf").addEventListener("change",()=>{
 const f=$("ql-pdf").files[0];
 $("ql-file-label").textContent=f?f.name+" · "+(f.size/1048576).toFixed(2)+" MB":"لم يتم اختيار ملف بعد";
});
$("ql-new").addEventListener("click",resetBuilder);
$("ql-language").addEventListener("change",()=>{
 if(questions.length){
   status("ql-generate-status","تغيير اللغة لا يترجم الأسئلة الموجودة تلقائيًا. اضغط «توليد الأسئلة من PDF» لتوليد نسخة كاملة باللغة المختارة.");
 }
});
function generatedLanguageMatches(items,lang){
 const arabic=/[\u0600-\u06FF]/u;
 return items.every(q=>{
   const texts=[q.prompt,q.source_excerpt,q.rubric,q.answer_key,
     ...(q.options||[]),...(q.left_items||[]),...(q.right_items||[])]
     .filter(x=>typeof x==="string"&&x.length);
   return lang==="en"?texts.every(x=>!arabic.test(x)):
     arabic.test(q.prompt||"");
 });
}
$("ql-add-question").addEventListener("click",()=>{
 questions.push(freshQuestion($("ql-manual-type").value));renderEditor();
 $("ql-preview").scrollIntoView({behavior:"smooth"});
});
// Isolated director-only course exam studio. The existing PDF and manual flows remain unchanged.
let smartCourses=[],smartBusy=false,smartPending=null;
async function loadSmartCourses(){
 if(!director||!$("ql-smart-course"))return;
 const {data,error}=await client.from("courses").select("id,title_ar,title_en,modules").eq("status","active").order("title_ar").limit(150);
 if(error){status("ql-smart-status","تعذر تحميل الدورات النشطة.","error");return;}
 smartCourses=data||[];const sel=$("ql-smart-course");sel.replaceChildren(new Option("اختر الدورة",""));
 smartCourses.forEach(c=>sel.append(new Option([c.title_ar,c.title_en].filter(Boolean).join(" — ")||"مقرر",c.id)));
 if(!smartCourses.length)status("ql-smart-status","لا توجد دورات نشطة.","error");
}
function smartOutline(){
 const course=smartCourses.find(c=>c.id===$("ql-smart-course").value);
 $("ql-smart-outline").textContent=course&&Array.isArray(course.modules)?"محاور الدورة: "+course.modules.filter(x=>typeof x==="string").join(" · "):"";
}
async function runSmartExam(publish){
 if(!director||smartBusy||!$("ql-smart-form").reportValidity())return;
 const course=smartCourses.find(c=>c.id===$("ql-smart-course").value);
 if(!course)return status("ql-smart-status","اختر دورة نشطة.","error");
 const count=Number($("ql-smart-count").value),duration=Number($("ql-smart-duration").value);
 if(!Number.isInteger(count)||count<1||count>30||!Number.isInteger(duration)||duration<5||duration>180)return status("ql-smart-status","العدد من 1 إلى 30 والمدة من 5 إلى 180 دقيقة.","error");
 const settings={course_id:course.id,level:$("ql-smart-level").value,language:$("ql-smart-language").value,count,duration,publish};
 const signature=JSON.stringify(settings);
 if(publish&&!confirm("توليد ونشر "+count+" سؤالًا الآن لدورة "+(course.title_ar||course.title_en)+"؟ سيبدأ المؤقت عند النشر، ولن تُراجع دقة الأسئلة علميًا بصورة بشرية قبل الإتاحة للطلاب."))return;
 if(!smartPending||smartPending.signature!==signature)smartPending={signature,id:crypto.randomUUID()};
 const requestId=smartPending.id;
 smartBusy=true;const controls=[...$("ql-smart-form").querySelectorAll("button,input,select")];controls.forEach(x=>x.disabled=true);
 status("ql-smart-status","جارٍ توليد الأسئلة والتحقق من العدد ومفاتيح الإجابات… لا تغلق الصفحة.");
 try{
  let data,error;try{({data,error}=await client.functions.invoke("nabd-quality-smart-exam",{body:{...settings,request_id:requestId}}));}catch(e){error=e;}
  if(error||!data?.ok){
   let detail=data;try{if(error?.context?.clone)detail=await error.context.clone().json()}catch{}
   // Recover a committed exam after a dropped response without publishing a duplicate.
   const check=await client.from("nabd_quality_exams").select("id,status,opens_at,closes_at").eq("id",requestId).maybeSingle();
   if(!check.error&&check.data?.id)data={ok:true,...check.data,existing:true};
   else{const messages={AI_RATE_LIMITED:"بلغ المزود حد الاستخدام.",AI_GENERATION_FAILED:"لم ينجح التوليد أو التحقق من الأسئلة.",COURSE_OUTLINE_MISSING:"محاور الدورة غير متوفرة.",COURSE_NOT_ACTIVE:"الدورة غير نشطة.",AI_NOT_CONFIGURED:"مزود الذكاء الاصطناعي غير مهيأ.",INVALID_SETTINGS:"راجع إعدادات الامتحان.",SAVE_NOT_CONFIRMED:"تعذر تأكيد الحفظ."};throw Error((messages[detail?.error]||"تعذر تأكيد العملية.")+" أعد المحاولة بالإعدادات نفسها للتحقق من الطلب السابق.");}
  }
  smartPending=null;
  status("ql-smart-status",data.status==="published"?"تم توليد ونشر الامتحان بنجاح. يغلق: "+isoDate(data.closes_at)+(data.provider?" · "+data.provider:""):data.status==="draft"?"تم حفظ الامتحان كمسودة. راجعه في قسم التحكم بالنشر.":"الطلب موجود بحالة: "+data.status,"success");
  await loadExams();
  $("ql-manage").scrollIntoView({behavior:"smooth",block:"start"});
 }catch(e){status("ql-smart-status",e.message||"تعذر تأكيد العملية؛ أعد المحاولة بالإعدادات نفسها.","error");}
 finally{smartBusy=false;controls.forEach(x=>x.disabled=false);}
}
$("ql-smart-course")?.addEventListener("change",smartOutline);
$("ql-smart-form")?.addEventListener("submit",e=>{e.preventDefault();runSmartExam(true);});
$("ql-smart-draft")?.addEventListener("click",()=>runSmartExam(false));
async function loadCourses(){
 const {data,error}=await client.from("courses").select("id,title_ar,title_en").order("title_ar").limit(150);
 if(error)return;
 const sel=$("ql-course");sel.replaceChildren(new Option("جميع طلاب الأكاديمية",""));
 (data||[]).forEach(c=>sel.append(new Option(c.title_ar||c.title_en||"مقرر",c.id)));
}
// Scanned PDFs are first-class inputs. Text PDFs use the fast route; image PDFs
// use native PDF vision (Gemini) or sampled page images (Groq vision fallback).
function encodeBase64(bytes){
 const parts=[];
 for(let i=0;i<bytes.length;i+=16384){
   const block=bytes.subarray(i,i+16384);
   let str="";
   for(let j=0;j<block.length;j++)str+=String.fromCharCode(block[j]);
   parts.push(str);
 }
 return btoa(parts.join(""));
}
async function renderPageAsJpeg(page){
 // Keep image uploads small enough for low-bandwidth networks and Groq Vision.
 const base=page.getViewport({scale:1});
 const scale=Math.min(1.5,1100/Math.max(base.width,base.height));
 const viewport=page.getViewport({scale:Math.max(.8,scale)});
 let canvas=document.createElement("canvas");
 canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
 const ctx=canvas.getContext("2d",{alpha:false});
 if(!ctx)throw Error("لا يدعم هذا المتصفح معالجة صفحات PDF المصوّرة.");
 ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);
 await page.render({canvasContext:ctx,viewport}).promise;
 let url="";
 for(let attempt=0;attempt<5;attempt++){
   url=canvas.toDataURL("image/jpeg",Math.max(.4,.69-attempt*.06));
   if(url.length<=210000)break;
   const factor=Math.max(.65,Math.min(.87,Math.sqrt(200000/url.length)));
   const smaller=document.createElement("canvas");
   smaller.width=Math.max(480,Math.floor(canvas.width*factor));
   smaller.height=Math.max(480,Math.floor(canvas.height*factor));
   if(smaller.width===canvas.width&&smaller.height===canvas.height)break;
   const cx=smaller.getContext("2d",{alpha:false});
   if(!cx)break;
   cx.fillStyle="#ffffff";cx.fillRect(0,0,smaller.width,smaller.height);
   cx.drawImage(canvas,0,0,smaller.width,smaller.height);
   canvas.width=0;canvas.height=0;canvas=smaller;
 }
 canvas.width=0;canvas.height=0;
 if(url.length>280000)throw Error("تعذّر ضغط صورة المحاضرة. جرّب PDF أقل دقة.");
 return url.slice(url.indexOf(",")+1);
}
async function extractPDF(file){
 if(!file||file.size<100||file.size>15728640||!/\.pdf$/i.test(file.name))throw Error("يرجى اختيار PDF حجمه لا يتجاوز 15 ميغابايت.");
 if(await file.slice(0,5).text()!=="%PDF-")throw Error("الملف ليس PDF صالحًا.");
 const pdfjs=await import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs");
 pdfjs.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";
 const buffer=await file.arrayBuffer();
 const pdf=await pdfjs.getDocument({data:new Uint8Array(buffer.slice(0)),isEvalSupported:false}).promise;
 const chunks=[],pagesWithText=[];
 const maxPages=Math.min(pdf.numPages,60);
 let chars=0;
 for(let p=1;p<=maxPages;p++){
   const page=await pdf.getPage(p),items=await page.getTextContent();
   const line=items.items.map(i=>typeof i.str==="string"?i.str:"").join(" ").trim();
   if(line.length>=55)pagesWithText.push(p);
   if(line&&chars<32000){const segment=("صفحة "+p+": "+line+"\n").slice(0,32000-chars);
     chunks.push(segment);chars+=segment.length;}
 }
 const content=chunks.join("").slice(0,32000);
 // Also detects mixed PDFs where most material is scanned but an introduction
 // or decorative page contains enough selectable text to fool basic detection.
 const scanned=content.length<200 || pagesWithText.length<Math.ceil(maxPages*.50);
 if(!scanned)return {mode:"text",text:content,page_count:pdf.numPages};
 status("ql-generate-status","تعرّفت على PDF مصوّر. جارٍ تجهيز صور الصفحات لقراءتها بالذكاء الاصطناعي…");
 // Up to nine evenly spread pages for the Groq vision fallback. Gemini receives
 // the full PDF (<=5 MB), not just these samples.
 const samples=Math.min(maxPages,9),numbers=[];
 for(let i=0;i<samples;i++){
   const p=samples===1?1:Math.min(maxPages,1+Math.round(i*(maxPages-1)/(samples-1)));
   if(!numbers.includes(p))numbers.push(p);
 }
 const images=[];
 for(const p of numbers){
   status("ql-generate-status","PDF مصوّر: تجهيز الصفحة "+p+" من "+pdf.numPages+"…");
   const page=await pdf.getPage(p);
   images.push({page:p,mime_type:"image/jpeg",data:await renderPageAsJpeg(page)});
 }
 let pdfBase64=(file.size<=5*1024*1024 && pdf.numPages<=5) ? encodeBase64(new Uint8Array(buffer)) : null;
 const imagePayloadSize=images.reduce((total,p)=>total+p.data.length,0);
 // Keep the complete request below the Edge Function body guard; when too large,
 // vision falls back to carefully selected image pages rather than failing.
 if(pdfBase64&&pdfBase64.length+imagePayloadSize>8500000)pdfBase64=null;
 return {mode:"vision",source_text:content.slice(0,16000),page_images:images,
   pdf_base64:pdfBase64,page_count:pdf.numPages};
}
$("ql-generate").addEventListener("click",async()=>{
 if(!director)return;
 const file=$("ql-pdf").files[0],title=$("ql-title").value.trim();
 const chosenLanguage=$("ql-language").value;
 const count=Number($("ql-count").value),types=Array.from($("ql-config").querySelectorAll(".ql-types input:checked")).map(x=>x.value);
 if(!file)return status("ql-generate-status","ارفع المحاضرة بصيغة PDF أولًا.","error");
 if(title.length<3)return status("ql-generate-status","اكتب عنوان الامتحان أولًا.","error");
 if(!types.length||!Number.isInteger(count)||count<1||count>30)return status("ql-generate-status","اختر نوعًا واحدًا على الأقل، وعددًا بين 1 و30.","error");
 const b=$("ql-generate");b.disabled=true;status("ql-generate-status","جارٍ قراءة PDF واستخراج نص المحاضرة…");
 try{
   const extracted=await extractPDF(file);
   status("ql-generate-status",extracted.mode==="vision"?
      "الملف مصوّر. يجري تحليل الصفحات بصريًا واستنباط الأسئلة من محتواها…":
      "تم استخراج نص المحاضرة. يجري توليد الأسئلة المطلوبة…");
   const body={title,types,count,language:chosenLanguage,
     source_text:extracted.mode==="text"?extracted.text:extracted.source_text||"",
     page_count:extracted.page_count};
   if(extracted.mode==="vision"){body.page_images=extracted.page_images;body.pdf_base64=extracted.pdf_base64;}
   const {data,error}=await client.functions.invoke("nabd-quality-generate",{body});
   if(error||!data?.ok||!Array.isArray(data.questions)){
     let detail=data;
     if(error?.context && typeof error.context.json==="function"){
       try{detail=await error.context.clone().json();}catch{}
     }
     const code=detail?.error,network=!navigator.onLine;
     const messages={
       AI_PROVIDER_NOT_CONFIGURED:"مفاتيح الذكاء الاصطناعي غير مُعَدّة في الخادم.",
       AI_PROVIDER_AUTH_FAILED:"مفتاح خدمة الذكاء الاصطناعي غير مقبول؛ يحتاج إلى تحديث.",
       AI_RATE_LIMITED:"جرّب النظام مزوّدي الذكاء المتصلين، لكنهم جميعًا مشغولون أو استُنفدت حصتهم المتاحة حاليًا. يمكنك محاولة ملف أصغر أو تجربة الخدمة لاحقًا.",
       VISION_REQUEST_TOO_LARGE:"الصور المرسلة كبيرة جدًا. جرّب ملفًا أقصر أو أقل دقة.",
       AI_PROVIDER_UNAVAILABLE:"خدمة الذكاء الاصطناعي مشغولة مؤقتًا. حاول مجددًا بعد قليل.",
       AUTH_EXPIRED:"انتهت جلسة تسجيل الدخول. سجل الدخول مجددًا.",
       DIRECTOR_ONLY:"هذا الحساب غير مخوّل بتوليد أسئلة الامتحانات.",
       INVALID_PDF_IMAGES:"حدث خطأ في تجهيز صفحات PDF. جرّب ملفًا آخر.",
       AI_LANGUAGE_MISMATCH:"لم تلتزم خدمة التوليد بلغة الامتحان المختارة. يرجى إعادة المحاولة."
     };
     throw Error(detail?.message||messages[code]||(network?
       "يبدو أن اتصال الإنترنت انقطع أثناء التوليد.":
       "تعذّر توليد الأسئلة. تحقق من اتصال الإنترنت أو حاول تقليل عدد الأسئلة."));
   }
   if($("ql-language").value!==chosenLanguage){
     throw Error("تغيّرت لغة الامتحان أثناء توليد الأسئلة. أعد التوليد باللغة التي تريدها.");
   }
   if(data.language!==chosenLanguage||!generatedLanguageMatches(data.questions,chosenLanguage)){
     throw Error("تم رفض النتيجة لأن لغة الأسئلة لا تطابق اللغة المختارة. حاول التوليد مجددًا.");
   }
   if(questions.length && !window.confirm("يوجد بنك أسئلة غير محفوظ. هل تريد استبداله بالأسئلة الجديدة؟"))return;
   importedFile=null;$("ql-import-file").value="";
   $("ql-import-file-label").textContent="لم يتم اختيار امتحان بعد";
   questions=data.questions;renderEditor();
   // Display the actual responding model, rather than implying an AI succeeded
   // when every configured free-tier provider has failed.
   const servingModel=typeof data.provider==="string"&&data.provider.length<120?
      " · المزوّد المستخدم: "+data.provider:"";
   const coverage=data.source_mode==="sampled_images"?
      " جرى تحليل صفحات ممثّلة من الملف؛ لم تُحلَّل كل صفحاته، فراجع تغطية المحاضرة.":
      " راجع دقة الأسئلة ومفاتيحها مقارنة بالمحاضرة.";
   status("ql-generate-status","تم توليد "+questions.length+" سؤالًا باللغة "+(chosenLanguage==="en"?"الإنجليزية":"العربية")+" من "+(extracted.mode==="vision"?"الصفحات المصوّرة":"نص المحاضرة")+"."+coverage+servingModel,"success");
   $("ql-preview").scrollIntoView({behavior:"smooth",block:"start"});
 }catch(e){status("ql-generate-status",e.message||"تعذر إنشاء الأسئلة من هذا الملف.","error")}
 finally{b.disabled=false;}
});

$("ql-import-file").addEventListener("change",()=>{
 const file=$("ql-import-file").files[0];
 $("ql-import-file-label").textContent=file?file.name+" · "+(file.size/1048576).toFixed(2)+" MB":"لم يتم اختيار امتحان بعد";
 status("ql-import-status","");
});
async function convertImageToJpeg(file){
 const url=URL.createObjectURL(file);
 try{
   const img=new Image();
   await new Promise((resolve,reject)=>{
     img.onload=resolve;img.onerror=()=>reject(Error("تعذّر فتح الصورة."));img.src=url;
   });
   const max=1600,scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
   const canvas=document.createElement("canvas");
   canvas.width=Math.round(img.naturalWidth*scale);
   canvas.height=Math.round(img.naturalHeight*scale);
   const context=canvas.getContext("2d",{alpha:false});
   if(!context)throw Error("تعذّر تجهيز الصورة.");
   context.fillStyle="#fff";context.fillRect(0,0,canvas.width,canvas.height);
   context.drawImage(img,0,0,canvas.width,canvas.height);
   let data=canvas.toDataURL("image/jpeg",.75).split(",")[1];
   if(data.length>420000){
     const smaller=document.createElement("canvas"),ratio=Math.sqrt(390000/data.length);
     smaller.width=Math.max(360,Math.floor(canvas.width*ratio));
     smaller.height=Math.max(360,Math.floor(canvas.height*ratio));
     const cx=smaller.getContext("2d",{alpha:false});
     if(!cx)throw Error("تعذّر تصغير الصورة.");
     cx.fillStyle="#fff";cx.fillRect(0,0,smaller.width,smaller.height);
     cx.drawImage(canvas,0,0,smaller.width,smaller.height);
     data=smaller.toDataURL("image/jpeg",.62).split(",")[1];
   }
   canvas.width=0;canvas.height=0;
   if(data.length>420000)throw Error("حجم الصورة كبير. استخدم صورة أوضح وأقل دقة.");
   return data;
 }finally{URL.revokeObjectURL(url);}
}
async function readWordExam(file){
 if(await file.slice(0,2).text()!=="PK")throw Error("ملف Word غير صالح. استخدم DOCX.");
 if(!window.mammoth){
   await new Promise((resolve,reject)=>{
     const script=document.createElement("script");
     script.src="https://cdn.jsdelivr.net/npm/mammoth@1.9.1/mammoth.browser.min.js";
     script.onload=resolve;script.onerror=()=>reject(Error("تعذّر تحميل قارئ Word. تحقق من اتصال الإنترنت."));
     document.head.append(script);
   });
 }
 if(!window.mammoth)throw Error("قارئ Word غير متاح.");
 const result=await window.mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()});
 return result.value||"";
}
async function readReadyExam(file){
 if(!file||file.size<50||file.size>15728640)throw Error("اختر امتحانًا صالحًا لا يتجاوز 15 ميغابايت.");
 const extension=file.name.split(".").pop().toLowerCase();
 if(!["pdf","docx","txt","jpg","jpeg","png"].includes(extension))
   throw Error("الصيغ المدعومة: PDF أو DOCX أو TXT أو JPG أو PNG فقط.");
 if(extension==="txt"){
   const text=await file.text();
   if(text.length>50000)throw Error("الامتحان النصي أطول من الحد المدعوم. قسّمه إلى ملفين.");
   return {source_text:text,page_images:[],page_count:0};
 }
 if(extension==="docx"){
   const text=await readWordExam(file);
   if(text.length>50000)throw Error("ملف Word طويل جدًا. قسّمه إلى امتحانين.");
   return {source_text:text,page_images:[],page_count:0};
 }
 if(["jpg","jpeg","png"].includes(extension)){
   if(!file.type.startsWith("image/"))throw Error("الملف المختار ليس صورة صالحة.");
   return {source_text:"",page_images:[{page:1,mime_type:"image/jpeg",data:await convertImageToJpeg(file)}],page_count:1};
 }
 if(await file.slice(0,5).text()!=="%PDF-")throw Error("ملف PDF غير صالح.");
 const pdfjs=await import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs");
 pdfjs.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";
 const pdf=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise;
 if(pdf.numPages>20)throw Error("هذا الملف أكثر من 20 صفحة. يرجى تقسيم الامتحان إلى ملفات أصغر.");
 const lines=[];let hasScannedPage=false;
 for(let i=1;i<=pdf.numPages;i++){
   status("ql-import-status","جارٍ قراءة الصفحة "+i+" من "+pdf.numPages+"…");
   const items=(await(await pdf.getPage(i)).getTextContent()).items;
   let lastY=null,out="";
   for(const item of items){
     if(typeof item.str!=="string")continue;
     const y=item.transform?.[5];
     if(lastY!==null&&typeof y==="number"&&Math.abs(y-lastY)>3)out+="\n";
     out+=item.str+(item.hasEOL?"\n":" ");
     if(typeof y==="number")lastY=y;
   }
   if(out.trim().length<30)hasScannedPage=true;
   lines.push("PAGE "+i+"\n"+out.trim());
 }
 const text=lines.join("\n\n");
 if(text.length>50000)throw Error("نص الامتحان طويل جدًا. قسّمه إلى ملفات أصغر.");
 if(!hasScannedPage)return {source_text:text,page_images:[],page_count:pdf.numPages};
 if(pdf.numPages>10)throw Error("الامتحان يحتوي صفحات مصوّرة وأكثر من 10 صفحات؛ قسّمه إلى ملفات أقصر حتى لا تُهمل أي صفحة.");
 const images=[];
 for(let i=1;i<=pdf.numPages;i++){
   status("ql-import-status","جارٍ تجهيز الصفحة المصوّرة "+i+" من "+pdf.numPages+"…");
   images.push({page:i,mime_type:"image/jpeg",data:await renderPageAsJpeg(await pdf.getPage(i))});
 }
 return {source_text:"",page_images:images,page_count:pdf.numPages};
}
$("ql-import-exam").addEventListener("click",async()=>{
 if(!director)return;
 const file=$("ql-import-file").files[0],button=$("ql-import-exam");
 if(!file)return status("ql-import-status","اختر ملف الامتحان الجاهز أولًا.","error");
 if(questions.length&&!window.confirm("يوجد امتحان قيد التحرير. هل تريد استبدال أسئلته بما في الملف الجديد؟"))return;
 const title=$("ql-title").value.trim()||file.name.replace(/\.[^.]+$/,"").slice(0,220);
 if(title.length<3)return status("ql-import-status","اكتب عنوان الامتحان أولًا.","error");
 button.disabled=true;status("ql-import-status","جارٍ استخراج الأسئلة الموجودة دون توليد أسئلة جديدة…");
 try{
   const input=await readReadyExam(file);
   if(input.source_text.length<30&&!input.page_images.length)throw Error("لم أجد نص امتحان قابلًا للقراءة في هذا الملف.");
   status("ql-import-status","جارٍ تحويل الأسئلة الأصلية وخياراتها إلى حقول إلكترونية، من دون تأليف أسئلة…");
   const {data,error}=await client.functions.invoke("nabd-quality-import",{
     body:{title,...input}
   });
   if(error||!data?.ok||!Array.isArray(data.questions)){
     let detail=data;
     if(error?.context?.json)try{detail=await error.context.clone().json();}catch{}
     const errors={
       NO_VALID_QUESTIONS:"لم يتمكن القارئ من تحويل كل الأسئلة بموثوقية؛ راجع وضوح الملف أو قسّمه.",
       IMPORT_FAILED:"لم يكتمل تحويل الامتحان. جرّب ملفًا أقصر أو أوضح.",
       SOURCE_TOO_LARGE:"الملف كبير على خدمة القراءة. قسّمه إلى صفحات أقل.",
       AI_RATE_LIMITED:"وصلت خدمة القراءة إلى الحد المؤقت من الاستخدام.",
       VISION_UNAVAILABLE:"قراءة الامتحانات المصوّرة غير متاحة على الخادم حاليًا.",
       AUTH_EXPIRED:"انتهت جلسة الدخول؛ سجل الدخول مجددًا.",
       DIRECTOR_ONLY:"هذه الميزة مخصّصة للمدير فقط."
     };
     throw Error(detail?.message||errors[detail?.error]||"تعذّر تحويل الملف، أو خدمة الاستيراد لم تُنشر بعد.");
   }
   if(data.questions.length>40)throw Error("الحد الأعلى 40 سؤالًا. قسّم الامتحان.");
   questions=data.questions;importedFile=file;
   $("ql-title").value=title;$("ql-pdf").value="";
   $("ql-file-label").textContent="لم يتم اختيار محاضرة";
   renderEditor();
   const warnings=(data.warnings||[]).map(w=>String(w).slice(0,200));
   const needKeys=questions.filter(q=>q.answer_key===null||
     q.type==="matching"&&q.answer_key?.some(v=>v===null)).length;
   status("ql-import-status","تم استيراد "+questions.length+" سؤالًا من الامتحان الأصلي. "+
     (needKeys?needKeys+" سؤالًا تحتاج تحديد مفتاح تصحيح. ":"")+
     "راجع الأسئلة والخيارات مقابل الملف الأصلي قبل الحفظ. "+
     (warnings.length?"ملاحظات القراءة: "+warnings.join("؛ "):""),"success");
   $("ql-preview").scrollIntoView({behavior:"smooth",block:"start"});
 }catch(error){status("ql-import-status",String(error?.message||error),"error");}
 finally{button.disabled=false;}
});

async function uploadFile(f){
 if(!f)return null;
 if(f.size<100||f.size>15728640||!/\.pdf$/i.test(f.name)||await f.slice(0,5).text()!=="%PDF-")
   throw Error("ملف PDF غير صالح أو أكبر من 15 ميغابايت.");
 const path=director.id+"/"+crypto.randomUUID()+".pdf";
 const {error}=await client.storage.from(bucket).upload(path,f,{contentType:"application/pdf",upsert:false});
 if(error)throw Error("تعذر رفع المحاضرة إلى التخزين الخاص. تحقق من الاتصال وصلاحيات الحساب.");
 return path;
}
$("ql-save-draft").addEventListener("click",async()=>{
 if(!director||$("ql-save-draft").disabled)return;
 try{validateQuestions()}catch(e){refreshKeySummary();status("ql-save-status",e.message,"error");jumpToMissing();return;}
 const title=$("ql-title").value.trim(),mins=Number($("ql-duration").value),course=$("ql-course").value||null;
 if(title.length<3||title.length>220||!Number.isInteger(mins)||mins<5||mins>180)return status("ql-save-status","تحقق من عنوان الامتحان والمدة من 5 إلى 180 دقيقة.","error");
 const b=$("ql-save-draft");b.disabled=true;status("ql-save-status","جارٍ حفظ المسودة…");
 let uploaded=null;
 try{
   const file=importedFile||$("ql-pdf").files[0];
   if(file&&/\.pdf$/i.test(file.name))uploaded=await uploadFile(file);
   const sourcePath=uploaded||(importedFile?null:editingSourcePath)||null;
   const values={title,course_id:course,source_filename:file?.name||editingSourceFilename||"",
     source_path:sourcePath,questions,duration_minutes:mins,updated_at:new Date().toISOString()};
   const previousPath=editingSourcePath;
   const examId=editingId,ownerId=director.id;
   let result;
   try{
     result=examId
       ? await client.from("nabd_quality_exams").update(values).eq("id",examId).eq("status","draft").select("id").maybeSingle()
       : await client.from("nabd_quality_exams").insert({...values,status:"draft",created_by:ownerId}).select("id").maybeSingle();
   }catch{result=null;}
   if(result&&!result.error&&!result.data){
     if(uploaded)await client.storage.from(bucket).remove([uploaded]);
     throw Error("تعذر حفظ المسودة. تحقق من الصلاحيات أو حدّث الصفحة.");
   }
   if(!result?.data?.id||result.error){
     const uncertain="تعذّر تأكيد حفظ المسودة. راجع قائمة الامتحانات قبل إعادة الحفظ.";
     if(!uploaded)throw Error(uncertain);
     // Each upload has a new UUID. Its presence on the owner's row confirms this write.
     try{
       let lookup=client.from("nabd_quality_exams").select("id").eq("created_by",ownerId).eq("source_path",uploaded);
       if(examId)lookup=lookup.eq("id",examId);
       const confirmation=await lookup.maybeSingle();
       if(confirmation.error||!confirmation.data?.id)throw Error();
     }catch{throw Error(uncertain);}
   }
   resetBuilder();
   status("ql-save-status","تم حفظ المسودة. لا تظهر للطلاب حتى تضغط «اعتماد ونشر الآن» من قسم التحكم.","success");
   try{
     if(previousPath&&previousPath!==sourcePath){
       const cleanup=await client.storage.from(bucket).remove([previousPath]);
       if(cleanup.error)throw cleanup.error;
     }
   }catch{status("ql-save-status","تم حفظ المسودة والمرفق الحالي. تعذّر تنظيف المرفق السابق.","success");}
   try{await loadExams();status("ql-list-status","تم حفظ المسودة. اضغط «اعتماد ونشر الآن» على بطاقتها عندما تصبح جاهزًا.","success");$("ql-manage").scrollIntoView({behavior:"smooth",block:"start"});}catch{status("ql-list-status","تعذّر تحديث قائمة الامتحانات. حدّث الصفحة لعرض المسودة.","error");}
 }catch(e){status("ql-save-status",e.message||"تعذر حفظ المسودة.","error")}
 finally{b.disabled=false}
});
let examListRequest=0;
async function loadExams(){
 const owner=director;
 if(!owner)return;
 const request=++examListRequest;
 let response;
 try{
   response=await client.from("nabd_quality_exams")
   .select("id,title,source_filename,source_path,questions,course_id,duration_minutes,status,opens_at,closes_at,created_at")
   .eq("created_by",owner.id).order("created_at",{ascending:false}).limit(100);
 }catch(error){
   if(director===owner && request===examListRequest)throw error;
   return;
 }
 if(director!==owner || request!==examListRequest)return;
 if(response?.error || !Array.isArray(response?.data)){status("ql-list-status","تعذر تحميل الامتحانات.","error");return;}
 exams=response.data;
 $("ql-draft-count").textContent=exams.filter(x=>x.status==="draft").length;
 $("ql-active-count").textContent=exams.filter(x=>x.status==="published"&&new Date(x.closes_at)>new Date()).length;
 renderExams();
 await countPending();
}
let pendingCountRequest=0;
async function countPending(){
 const owner=director;
 if(!owner)return;
 const request=++pendingCountRequest;
 let label;
 try{
   const {count,error}=await client.from("nabd_quality_submissions")
     .select("id,nabd_quality_exams!inner(id)",{count:"exact",head:true})
     .eq("nabd_quality_exams.created_by",owner.id)
     .neq("nabd_quality_exams.status","draft")
     .is("human_score",null);
   if(error||!Number.isSafeInteger(count)||count<0)throw Error("Count unavailable");
   label=String(count);
 }catch{
   label="غير متاح";
 }
 if(director===owner&&request===pendingCountRequest)$("ql-pending-count").textContent=label;
}
// Director-controlled permanent deletion of ANY exam, including one with
// student submissions. The server RPC owns all cascading deletes in one
// transaction. A cancellation or DB failure must leave everything intact.
async function cleanExamSource(path){
 const retained=" تم الاحتفاظ بملف PDF لتعذّر التحقق من مراجع التخزين.";
 let lookup;
 try{
   lookup=await client.from("nabd_quality_exams").select("id").eq("source_path",path).limit(1);
 }catch{return retained;}
 if(!lookup||lookup.error||!Array.isArray(lookup.data))return retained;
 if(lookup.data.length)return "";
 const unconfirmed=" تعذّر تأكيد تنظيف ملف PDF المرتبط.";
 try{
   const result=await client.storage.from(bucket).remove([path]);
   return result && result.error===null ? "" : unconfirmed;
 }catch{return unconfirmed;}
}
async function deleteExam(x,trigger){
 if(!director||!x?.id)return;
 const label="«"+x.title+"»";
 const active=x.status==="published"&&new Date(x.closes_at)>new Date();
 const caution=active?
   "تنبيه: هذا الامتحان ما زال مفتوحًا؛ سيُغلق فور حذفه وسيفقد الطلاب إمكانية تسليمه.\n":"";
 const first="هل تريد حذف الامتحان "+label+" نهائيًا؟\n\n"+caution+
   "سيُحذف الامتحان مع جميع إجابات الطلاب، ودرجاتهم، وملاحظات التصحيح، وسجلات المراقبة المرتبطة به.\n\n"+
   "هذا الحذف لا يمكن التراجع عنه.";
 if(!window.confirm(first))return;
 if(!window.confirm("تأكيد نهائي للحذف الكامل:\n"+label+
   "\n\nسيتم حذف النتائج المحفوظة حتى لو قدّم الطلاب إجاباتهم. هل أنت متأكد تمامًا؟"))return;
 trigger.disabled=true;
 status("ql-list-status","جارٍ حذف الامتحان وجميع نتائجه المرتبطة بشكل آمن…");
 try{
   const {data,error}=await client.rpc("nabd_quality_delete_exam",{p_exam:x.id});
   if(error||!data?.ok||data.exam_id!==x.id||data.deleted_exams!==1){
     const raw=String(error?.message||"");
     if(/DIRECTOR_ONLY/.test(raw))throw Error("ليس لديك صلاحية حذف الامتحانات من هذا الحساب.");
     if(/EXAM_NOT_FOUND/.test(raw))throw Error("الامتحان غير موجود أو تم حذفه مسبقًا. حدّث القائمة.");
     throw Error("تعذّر الحذف من الخادم. لم يتم تأكيد حذف الامتحان. "+raw.slice(0,160));
   }
   if(editingId===x.id)resetBuilder();
   let fileNotice=x.source_path ? await cleanExamSource(x.source_path) : "";
   try{await loadExams();}catch{fileNotice+=" تعذّر تحديث قائمة الامتحانات.";}
   status("ql-list-status","تم حذف الامتحان "+label+" نهائيًا، مع "+
     Number(data.deleted_submissions||0)+" تسليم/نتيجة و"+
     Number(data.deleted_proctor_events||0)+" حدث مراقبة."+fileNotice,"success");
 }catch(e){
   status("ql-list-status",String(e?.message||"تعذّر حذف الامتحان."),"error");
 }finally{trigger.disabled=false;}
}

const closingExams=new Set();
async function closeExam(exam){
 const owner=director;
 if(!owner||closingExams.has(exam.id))return;
 if(!window.confirm("هل تريد إغلاق الامتحان الآن؟ سيُمنع تسليم إجابات جديدة."))return;
 closingExams.add(exam.id);
 status("ql-list-status","جارٍ التحقق من إغلاق الامتحان…");
 try{
   let confirmed=false;
   try{
     const {data,error}=await client.from("nabd_quality_exams")
       .update({status:"closed",updated_at:new Date().toISOString()})
       .eq("id",exam.id).eq("created_by",owner.id).eq("status","published")
       .select("status").maybeSingle();
     confirmed=!error&&data?.status==="closed";
   }catch{/* A dropped response may follow a committed update. */}
   if(owner!==director)return;
   if(!confirmed){
     const {data,error}=await client.from("nabd_quality_exams").select("status")
       .eq("id",exam.id).eq("created_by",owner.id).maybeSingle();
     if(owner!==director)return;
     if(error||!data)throw Error("Unconfirmed closure");
     if(data.status!=="closed"){
       status("ql-list-status","لم يُغلق الامتحان. حدّث القائمة قبل إعادة المحاولة.","error");
       return;
     }
   }
   status("ql-list-status","تأكّد إغلاق الامتحان.","success");
   try{await loadExams();}catch{
     if(owner===director)status("ql-list-status","تأكّد إغلاق الامتحان وتعذّر تحديث القائمة.","error");
   }
 }catch{
   if(owner===director)status("ql-list-status","تعذّر تأكيد حالة الامتحان. تحقق من الاتصال وحدّث القائمة.","error");
 }finally{closingExams.delete(exam.id);}
}
function renderExams(){
 const list=$("ql-exam-list");list.replaceChildren();
 if(!exams.length){list.append(el("p","ql-empty","لم تنشئ امتحانات بعد. ارفع محاضرة وابدأ أول مسودة."));return;}
 exams.forEach(x=>{
   const card=el("article","ql-list-item"),top=el("div","ql-list-heading");
   top.append(el("h3","",x.title));
   const isLive=x.status==="published"&&new Date(x.closes_at)>new Date();
   const phase=x.status==="draft"?"مسودة غير منشورة":isLive?"منشور الآن":x.status==="closed"?"مغلق يدويًا":"انتهت المدة تلقائيًا";
   top.append(el("span","ql-tag"+(isLive?" ql-tag-green":""),phase));card.append(top);
   const meta=el("div","ql-list-meta");
   for(const v of [(x.questions||[]).length+" سؤال",x.duration_minutes+" دقيقة",x.source_filename||"أسئلة يدوية",
     x.opens_at?"من "+isoDate(x.opens_at):"بانتظار الموافقة",
     x.closes_at?"إغلاق "+isoDate(x.closes_at):""]){if(v)meta.append(el("span","",v));}
   card.append(meta);
   const actions=el("div","ql-list-actions");
   if(x.status==="draft"){
     actions.append(btn("مراجعة وتعديل",()=>editExam(x)));
     const publish=btn("✓ اعتماد ونشر الآن",async()=>{
       if(!window.confirm("اعتماد مفاتيح التصحيح ونشر الامتحان «"+x.title+"» الآن لمدة "+x.duration_minutes+" دقيقة؟ سيتمكن طلاب الأكاديمية من دخوله فورًا ولا يمكن التراجع عن تسليماتهم."))return;
       publish.disabled=true;
       status("ql-list-status","جارٍ طلب الاعتماد والتحقق من حالة الامتحان…");
       try{
         // A successful HTTP response can be lost if the connection drops.
         // Verify the record before reporting failure or issuing another publish.
         const {data,error}=await client.rpc("nabd_quality_publish_exam",{p_exam:x.id});
         const returned=Array.isArray(data)?data[0]:data;
         if(!error && returned?.closes_at){
           status("ql-list-status","نُشر الامتحان الآن، وسيغلق تلقائيًا عند "+isoDate(returned.closes_at)+".","success");
           await loadExams();
           return;
         }
         const {data:current,error:readError}=await client.from("nabd_quality_exams")
           .select("status,opens_at,closes_at").eq("id",x.id).maybeSingle();
         if(!readError && current?.status==="published"){
           status("ql-list-status","تم تأكيد النشر بنجاح، ويغلق الامتحان عند "+isoDate(current.closes_at)+".","success");
           await loadExams();
           return;
         }
         const code=String(error?.code||"");
         const raw=String(error?.message||"");
         const friendly={
           PGRST202:"خدمة قاعدة البيانات لم تُحدّث تعريف دالة النشر. أعد تحديث الصفحة ثم المحاولة.",
           PGRST301:"انتهت جلسة الدخول؛ سجّل الدخول مجددًا.",
           "42501":"لا توجد صلاحية كافية لتنفيذ اعتماد الامتحان.",
           "23514":"بيانات المسودة لم تستوفِ شروط نشر الامتحان."
         };
         const msg=friendly[code]||
           (/EXAM_NOT_READY_OR_NOT_FOUND/.test(raw)?"لم تُعثر على مسودة جاهزة للنشر لهذا الحساب.":
           /DIRECTOR_ONLY/.test(raw)?"يجب الدخول بحساب مدير الامتحانات المخوّل.":
           /Failed to fetch|NetworkError/i.test(raw)?"تعذر الاتصال بالخادم؛ راجع اتصال الإنترنت وحاول من جديد.":
           (raw ? "تعذر النشر: "+raw.slice(0,220) : "تعذر النشر: لم تُرجع قاعدة البيانات نتيجة اعتماد."));
         console.warn("NABD exam publishing error",{code,message:raw,details:error?.details,hint:error?.hint});
         status("ql-list-status",msg+(code?" (رمز "+code+")":""),"error");
       }catch(err){
         status("ql-list-status","تعذر الاتصال أثناء النشر: "+String(err?.message||err).slice(0,180),"error");
       }finally{publish.disabled=false;}
     });publish.classList.add("ql-tag-green");actions.append(publish);
   } else {
     actions.append(btn("عرض إجابات الطلاب",()=>showGrading(x)));
     if(isLive)actions.append(btn("إغلاق الامتحان الآن",()=>closeExam(x),"danger"));
   }
   // Allow the director to delete any exam status, including active exams with
   // completed student submissions, after two irreversible-action confirmations.
   const remove=btn("حذف الامتحان",()=>deleteExam(x,remove),"danger");
   actions.append(remove);
   card.append(actions);list.append(card);
 });
}
function editExam(x){
 editingId=x.id;editingSourcePath=x.source_path;editingSourceFilename=x.source_filename;
 $("ql-title").value=x.title;$("ql-duration").value=x.duration_minutes;$("ql-course").value=x.course_id||"";
 $("ql-pdf").value="";$("ql-import-file").value="";importedFile=null;
 $("ql-import-file-label").textContent="لم يتم اختيار امتحان بعد";
 $("ql-file-label").textContent=x.source_filename?"الملف الحالي: "+x.source_filename+" (يمكن اختيار بديل)":"لم يُرفع PDF";
 questions=structuredClone(x.questions||[]);
 if(questions.length){
   const arabic=/[\u0600-\u06FF]/u;
   const arCount=questions.filter(q=>arabic.test(q.prompt||"")).length;
   $("ql-language").value=arCount>=questions.length/2?"ar":"en";
 }
 renderEditor();
 $("ql-save-draft").textContent="حفظ تعديلات المسودة";
 status("ql-save-status","أنت تعدّل مسودة. تغييراتك لا تُنشر إلا بعد موافقتك.");
 $("ql-builder").scrollIntoView({behavior:"smooth",block:"start"});
}
function displayChoice(value,options,asLetter){
 if(value==null||value==="")return "لم يُجب";
 const index=typeof value==="string"&&/^\d+$/.test(value)?Number(value):value;
 if(!Number.isInteger(index)||index<0||index>=options.length)return "قيمة غير معروفة";
 return asLetter?"الخيار "+String.fromCharCode(65+index):String(index+1);
}
async function showGrading(exam){
 const totalMarks=(exam.questions||[]).length;
 $("ql-grading").hidden=false;
 $("ql-grading-title").textContent="تصحيح "+exam.title+" · الدرجة الكاملة "+totalMarks+" (علامة لكل سؤال)";
 $("ql-submissions").replaceChildren(el("p","ql-muted","جارٍ جلب إجابات الطلاب…"));
 const {data,error}=await client.from("nabd_quality_submissions")
  .select("id,student_id,answers,submitted_at,human_score,grade_notes,graded_at,ai_score,ai_notes,ai_status,ai_review_required,ai_graded_at,ai_breakdown")
  .eq("exam_id",exam.id).order("submitted_at",{ascending:false}).limit(250);
 if(error)return status("ql-grade-status","تعذر تحميل الإجابات.","error");
 const list=data||[];$("ql-submissions").replaceChildren();
 if(!list.length){$("ql-submissions").append(el("p","ql-empty","لم تُسلَّم إجابات لهذا الامتحان بعد."));return;}
 const ids=[...new Set(list.map(x=>x.student_id))];
 const {data:profiles}=await client.from("profiles").select("id,full_name,email").in("id",ids);
 const names=new Map((profiles||[]).map(p=>[p.id,p.full_name||p.email||p.id]));
 list.forEach(a=>{
   const wrap=el("article","ql-grade");
   wrap.append(el("h3","",(names.get(a.student_id)||a.student_id)+" · "+isoDate(a.submitted_at)));
   const summary=a.human_score!==null?"الدرجة البشرية المعتمدة: "+a.human_score+" / "+totalMarks:
     a.ai_score!==null&&a.ai_score!==undefined?"الدرجة الآلية الأولية: "+a.ai_score+" / "+totalMarks+(a.ai_review_required?" — تحتاج مراجعة بشرية":""):
     a.ai_status==="needs_review"?"تعذّر حساب درجة آلية مؤكدة؛ يلزم تصحيح بشري.":
     a.ai_status==="processing"?"البوت يصحح هذه الإجابة الآن…":"بانتظار التصحيح";
   wrap.append(el("p","ql-muted",summary));
   if(a.ai_notes){
     const note=el("details","ql-muted");
     note.append(el("summary","","ملاحظات بوت التصحيح ومواطن الأخطاء"));
     note.append(el("p","",a.ai_notes));
     wrap.append(note);
   }
   const answer=el("div","ql-grade-answers");
   const aiById=new Map((Array.isArray(a.ai_breakdown)?a.ai_breakdown:[])
     .filter(part=>part&&typeof part.id==="string").map(part=>[part.id,part]));
   (exam.questions||[]).forEach((q,i)=>{
     const detail=el("div","ql-question-source",(i+1)+". "+q.prompt);
     const autoPart=aiById.get(q.id);
     if(autoPart){
       const earned=typeof autoPart.fraction==="number"?
         String(Math.round(autoPart.fraction*100)/100):"تحتاج مراجعة";
       detail.append(el("p","ql-muted","علامة السؤال: "+earned+
         (typeof autoPart.fraction==="number"?" / 1":"")));
     }
     const ans=a.answers?.[q.id];
     let val=ans;
     if(q.type==="mcq")val=displayChoice(ans,q.options||[],true);
     if(q.type==="matching"&&Array.isArray(ans)){
       val=(q.left_items||ans).map((_,j)=>
         "عنصر "+(j+1)+": "+displayChoice(ans[j],q.right_items||[],false)
       ).join("، ");
     }
     if(q.type==="true_false")val=ans==="true"?"صحيح":ans==="false"?"خطأ":ans;
     detail.append(el("p","",val===null||val===undefined||val===""?"لم يُجب":String(val)));
     answer.append(detail);
   });
   wrap.append(answer);
   const grade=el("div","ql-two");
   const score=field("الدرجة البشرية المعتمدة من "+totalMarks+" — علامة واحدة لكل سؤال",
     a.human_score!==null?String(a.human_score):a.ai_score!==null&&a.ai_score!==undefined?String(a.ai_score):"",()=>{});
   const input=score.querySelector("input");input.type="number";input.min="0";input.max=String(totalMarks);input.step="0.01";
   const notes=field("ملاحظات المصحّح (اختياري)",a.grade_notes||a.ai_notes||"",()=>{},"textarea");grade.append(score,notes);
   const saveGrade=btn("اعتماد أو تعديل التصحيح يدويًا",async()=>{
     if(saveGrade.disabled||!director)return;
     const n=Number(input.value);
     if(input.value===""||!Number.isFinite(n)||n<0||n>totalMarks)
       return status("ql-grade-status","أدخل درجة صحيحة بين 0 و"+totalMarks+" (عدد أسئلة الامتحان).","error");
     saveGrade.disabled=true;
     try{
       const previous=a.graded_at;
       const nextTime=Math.max(Date.now(),previous?Date.parse(previous)+1:0);
       let update=client.from("nabd_quality_submissions")
         .update({human_score:n,grade_notes:notes.querySelector("textarea").value.trim()||null,
           graded_at:new Date(nextTime).toISOString(),graded_by:director.id})
         .eq("id",a.id).eq("exam_id",exam.id);
       update=previous===null?update.is("graded_at",null):update.eq("graded_at",previous);
       const {data,error}=await update.select("id").maybeSingle();
       if(!wrap.isConnected||$("ql-grading").hidden)return;
       if(error){
         const message=/SCORE_EXCEEDS_QUESTION_COUNT/.test(error.message||"")?
           "لا يجوز أن تزيد الدرجة عن "+totalMarks+" علامة.":
           "تعذّر تأكيد حفظ الدرجة. افتح إجابات الامتحان مجددًا للتحقق.";
         return status("ql-grade-status",message,"error");
       }
       if(data?.id!==a.id)return status("ql-grade-status",
         "تعذّر اعتماد هذه النسخة من التصحيح. افتح إجابات الامتحان مجددًا وراجع آخر درجة قبل التعديل.","error");
       status("ql-grade-status","تم تسجيل تصحيح الطالب بنجاح.","success");
       await showGrading(exam);await countPending();
     }catch{
       if(wrap.isConnected&&!$("ql-grading").hidden)status("ql-grade-status",
         "تعذّر الاتصال. افتح إجابات الامتحان مجددًا للتحقق من الدرجة المحفوظة.","error");
     }finally{saveGrade.disabled=false;}
   });
   wrap.append(grade,saveGrade);
   $("ql-submissions").append(wrap);
 });
 $("ql-grading").scrollIntoView({behavior:"smooth",block:"start"});
}
$("ql-close-grading").addEventListener("click",()=>{$("ql-grading").hidden=true;});
document.addEventListener("visibilitychange",()=>{if(!document.hidden && director){loadExams();loadGraderStatus();}});
setInterval(()=>{if(director&&!document.hidden){loadExams();loadGraderStatus();}},60000);
renderEditor();authenticate();
})();