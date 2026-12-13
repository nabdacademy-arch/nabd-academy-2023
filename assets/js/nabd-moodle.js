/* NABD Moodle · Integrated student learning hub.
   Uses the existing academy Supabase session and strict per-user database policies.
   No fabricated grades, courses, enrollment records or exam access. */
(function(){
"use strict";
if(!document.querySelector("[data-moodle-root]"))return;
const $=id=>document.getElementById(id);
const db=window.nabdSupabase;
const state={user:null,profile:null,academicPath:null,courses:null,enrollments:null,exams:null,grades:null,language:"ar",loading:false};
const symbols={"medical-terminology":"ABC","general-anatomy":"♧",physiology:"♥",biochemistry:"⬡",pathology:"✚"};
const t=(ar,en)=>state.language==="ar"?ar:en;
const classroomLabels=new Map([["Lessons & lectures","الدروس والمحاضرات"],["Open lecture","فتح المحاضرة"],["External study paths","مسارات تعليمية خارجية"],["Private course attachment","مرفق خاص بالدورة"],["Open attachment","فتح المرفق"],["Open attachment ↗","فتح المرفق ↗"],["Preparing private attachment…","جارٍ تجهيز المرفق الخاص…"],["Private link expires after 10 minutes. Reopen to refresh.","الرابط الخاص ينتهي بعد 10 دقائق. أغلق المعاينة وأعد فتحها لتجديده."],["Could not open attachment. Close and try again.","تعذر فتح المرفق. أغلقه وحاول مرة أخرى."],["Individually documented videos","فيديوهات موثقة فرديًا"],["Sources still to enumerate","مصادر لم تُفهرس بعد"],["Known video duration","إجمالي المدد المعروفة"],["Videos with known duration","فيديوهات معلومة المدة"],["Published index count","عدد المحاضرات في الفهرس المنشور"],["Published index duration","مدة الفهرس المنشور"],["Published index ↗","الفهرس المنشور ↗"],["Index figures are separate from verified individual links.","أرقام الفهرس مستقلة عن الروابط الفردية الموثقة."],["Uncounted playlists are not counted as single lectures.","قوائم التشغيل غير المحصاة لا تُحسب كمحاضرة واحدة."],["Duration not verified","المدة غير متحققة"],["Documented individual lecture","محاضرة فردية موثقة"],["Individual link — metadata needs review","رابط فردي — بياناته تحتاج مراجعة"],["Suggested external materials, not NABD recordings or approved 30-hour courses. Coverage and playback need review.","مواد خارجية مقترحة، وليست تسجيلات نبض أو دورات معتمدة لمدة 30 ساعة. تحتاج التغطية والتشغيل إلى مراجعة."],["Arabic study path","المسار العربي"],["English study path","المسار الإنجليزي"],["Series directory — open original index","فهرس سلسلة المحاضرات — افتح المصدر الأصلي"],["Playlist — multiple lessons","قائمة تشغيل — عدة محاضرات"],["Selected lecture","محاضرة مختارة"],["Source reference ↗","مرجع الرابط ↗"],["Open to load published lessons.","افتح لتحميل الدروس المنشورة."],["Load more lessons","عرض المزيد من الدروس"],["Lecture","محاضرة"],["Learning resource","مورد تعليمي"],["Learning material","مادة تعليمية"],["No preview link has been published.","لم يُنشر رابط معاينة بعد."],["Open original resource ↗","فتح المورد الأصلي ↗"],["Preview","معاينة"],["Close preview","إغلاق المعاينة"],["If preview is unavailable, use the original resource link.","إذا تعذرت المعاينة، استخدم رابط المورد الأصلي."],["Loading lessons…","جارٍ تحميل الدروس…"],["Published lessons","الدروس المنشورة"],["No published lessons yet. New materials appear here when your lecturer publishes them.","لا توجد دروس منشورة بعد. تظهر المواد الجديدة هنا بمجرد نشرها من المحاضر."],["Could not load lessons. Check your connection and try again.","تعذر تحميل الدروس. تحقق من الاتصال وأعد المحاولة."],["Retry","إعادة المحاولة"],["Open lecture","فتح المحاضرة"]]);
let lectureSignature=null;
function clearLectureArea(){
 lectureSignature=null;window.NABDStructuredStudy?.clear();window.NABDLectureSignature?.clear();window.NABDClassroom?.clear();$("mdl-lecture-courses")?.replaceChildren();
 window.NABDArabicSeries?.clear();
 const nav=$("mdl-lectures-nav");if(nav)nav.hidden=true;
}
function lectureId(course){return "mdl-lecture-"+String(course.id);}
function renderLectures(){
 const box=$("mdl-lecture-courses"),api=window.NABDClassroom;
 if(!box)return;
 if(!state.user||!state.profile){clearLectureArea();return}
 const nav=$("mdl-lectures-nav");if(nav)nav.hidden=false;
 const available=state.courses!==null&&state.enrollments!==null;
 const byId=new Map((state.enrollments||[]).filter(e=>api?.eligible(e)).map(e=>[String(e.course_id),e]));
 const courses=(state.courses||[]).filter(c=>byId.has(String(c.id)));
 const signature=JSON.stringify([state.user.id,state.language,available,!!api,courses.map(c=>[c.id,c.slug,c.title_ar,c.title_en,byId.get(String(c.id)).status])]);
 if(signature===lectureSignature)return;
 window.NABDStructuredStudy?.clear();window.NABDLectureSignature?.clear();api?.clear();box.replaceChildren();lectureSignature=signature;
 if(!available||!api){box.append(node("p","mdl-empty",t("تعذر تحميل المحاضرات. حدّث البيانات وأعد المحاولة.","Could not load lectures. Refresh and try again.")));return}
 if(!courses.length){box.append(node("p","mdl-empty",t("سجّل في دورة متاحة لتظهر محاضراتها هنا.","Enroll in an available course to see its lectures here.")));return}
 for(const course of courses){
  const card=node("article","student-course-card mdl-lecture-course");card.id=lectureId(course);
  const head=node("div","mdl-lecture-course-head");head.append(node("span","mdl-lecture-icon",symbols[course.slug]||"▷"),node("h3","",t(course.title_ar||course.title_en,course.title_en||course.title_ar)));card.append(head);box.append(card);
 }
 const owner=state.user;
 api.mount(box,courses.map(c=>byId.get(String(c.id))),owner,()=>state.user===owner&&!$("mdl-app").hidden,db,courses,value=>state.language==="ar"?(classroomLabels.get(value)||value):value,$("mdl-lecture-player"));
 window.NABDLectureSignature?.mount($("mdl-lecture-signature"),box,courses,()=>state.user===owner&&!$("mdl-app").hidden,state.language);
 window.NABDStructuredStudy?.mount($("mdl-structured-study"),courses,owner,db,()=>state.user===owner&&!$("mdl-app").hidden,state.language);
}
function focusLecture(course){
 if(window.NABDLectureSignature?.focusCourse(course.id))return true;
 const target=$(lectureId(course));if(!target)return;
 const details=target.querySelector?.(".nsc-classroom");
 if(details){const group=target.closest(".nls-materials");if(group)group.open=true;details.open=true;}
 target.scrollIntoView({block:"start"});return true;
}
function node(tag,className,value){
 const element=document.createElement(tag);
 if(className)element.className=className;
 if(value!==undefined)element.textContent=String(value);
 return element;
}
function notice(id,msg,kind){
 const box=$(id);if(!box)return;
 box.hidden=!msg;box.textContent=msg||"";
 box.className="mdl-alert"+(kind?" "+kind:"");
}
function dateStr(value,withTime=false){
 if(!value)return "—";
 try{return new Intl.DateTimeFormat(state.language==="ar"?"ar-PS":"en-GB",
   withTime?{dateStyle:"medium",timeStyle:"short"}:{dateStyle:"medium"}).format(new Date(value));}
 catch{return "—"}
}
function applyLanguage(l){
 state.language=l==="en"?"en":"ar";
 document.documentElement.lang=state.language;
 document.documentElement.dir=state.language==="ar"?"rtl":"ltr";
 $("mdl-language").textContent=state.language==="ar"?"EN":"عربي";
 document.querySelectorAll("[data-ar][data-en]").forEach(el=>{
   const text=el.getAttribute("data-"+state.language);
   if(text!==null)el.textContent=text;
 });
 try{localStorage.setItem("nabdMoodleLanguage",state.language);localStorage.setItem("nabd_lang",state.language);const homeLocale=localStorage.getItem("nabdCompactHomeLanguage");if(!homeLocale||homeLocale==="ar"||homeLocale==="en")localStorage.setItem("nabdCompactHomeLanguage",state.language)}catch(_){}
 render();
 window.NABDMoodleNews?.language(state.language);
}
function showLogin(message=""){$("mdl-path-setup").hidden=true;
 resetCourseFilters();
 window.NABDMoodleNews?.stop();
 clearLectureArea();renderRecommendations(null);
 $("mdl-app").hidden=true;$("mdl-denied").hidden=true;$("mdl-login").hidden=false;
 notice("mdl-login-message",message,message?"error":"");
}
function showDenied(){$("mdl-path-setup").hidden=true;
 resetCourseFilters();
 window.NABDMoodleNews?.stop();
 clearLectureArea();renderRecommendations(null);
 $("mdl-app").hidden=true;$("mdl-denied").hidden=false;$("mdl-login").hidden=true;
}
function showApp(){
 $("mdl-app").hidden=false;$("mdl-denied").hidden=true;$("mdl-login").hidden=true;
}
async function authenticate(){
 if(!db)return showLogin(t("الاتصال بنظام الحسابات غير متاح حاليًا.","Account service is unavailable."));
 const {data,error}=await db.auth.getUser();
 const user=data?.user;
 if(error||!user){state.user=null;state.profile=null;return showLogin();}
 const profileResult=await db.from("profiles").select("id,full_name,email,role").eq("id",user.id).maybeSingle();
 if(profileResult.error||!profileResult.data){
   return showLogin(t("تعذر التحقق من ملف الطالب. راجع حسابك في بوابة الطلاب.","Could not verify your student profile."));
 }
 if(profileResult.data.role!=="student")return showDenied();
 let path;
 try{path=await window.NABDAcademicPath.get(db,user);}catch{path=undefined;}
 if(!path){
   window.NABDMoodleNews?.stop();
   enrolling.clear();state.user=null;state.profile=null;state.academicPath=null;clearLectureArea();renderRecommendations(null);
   $("mdl-app").hidden=true;$("mdl-denied").hidden=true;$("mdl-login").hidden=true;
   $("mdl-path-setup").hidden=false;
   resetCourseFilters();
   $("mdl-path-message").textContent=path===null
     ?t("ثبّت التخصص والسنة الدراسية من بوابة الطالب أولًا.","Choose your specialty and academic year in Student Portal first.")
     :t("تعذر التحقق من المسار الدراسي. أعد المحاولة.","Could not verify your study path. Try again.");
   return;
 }
 $("mdl-path-setup").hidden=true;
 state.user=user;state.profile=profileResult.data;state.academicPath=path;render();showApp();
 window.NABDMoodleNews?.start(db,user.id,state.language);
 await refreshAll();
}
$("mdl-login-form").addEventListener("submit",async e=>{
 e.preventDefault();if(!db)return;
 const email=$("mdl-email").value.trim(),password=$("mdl-password").value;
 if(!email||!password)return;
 const button=$("mdl-sign-in");
 if(button.disabled)return;
 button.disabled=true;
 notice("mdl-login-message",t("جارٍ تسجيل الدخول والتحقق من الحساب…","Signing in and verifying your account…"));
 try{
   const {error}=await db.auth.signInWithPassword({email,password});
   if(error){
     const unavailable=error.name==="AuthRetryableFetchError"||error.status===0||error.status>=500;
     notice("mdl-login-message",unavailable
       ?t("تعذر الاتصال بخدمة الحسابات. أعد المحاولة.","Could not reach the account service. Try again.")
       :t("فشل تسجيل الدخول. تحقق من البريد وكلمة المرور.","Sign-in failed. Check your email and password."),"error");
     return;
   }
   await authenticate();
 }catch{
   const message=t("تعذر إكمال الطلب. تحقق من الاتصال وحاول مجددًا.","Could not complete the request. Check your connection and try again.");
   notice($("mdl-app").hidden?"mdl-login-message":"mdl-load-message",message,"error");
 }finally{
   $("mdl-password").value="";
   button.disabled=false;
 }
});
async function signOut(){
 const retry=$("mdl-retry-sign-out");
 if(retry.disabled)return;
 retry.disabled=true;
 window.NABDMoodleNews?.stop();
 $("mdl-path-setup").hidden=true;
 state.user=null;state.profile=null;state.academicPath=null;state.courses=null;state.enrollments=null;state.exams=null;state.grades=null;
 state.loading=false;$("mdl-refresh").disabled=false;clearLectureArea();renderRecommendations(null);
 courseRenderSignature=null;$("mdl-courses").replaceChildren();resetCourseFilters();
 $("mdl-app").hidden=true;$("mdl-denied").hidden=true;$("mdl-login").hidden=true;
 $("mdl-exit").hidden=false;retry.hidden=true;
 notice("mdl-load-message","");notice("mdl-course-message","");
 notice("mdl-exit-message",t("جارٍ تسجيل الخروج…","Signing out…"));
 try{
   const {error}=await db.auth.signOut();
   if(error)throw error;
   $("mdl-exit").hidden=true;
   showLogin();
 }catch{
   notice("mdl-exit-message",t("تعذر تأكيد تسجيل الخروج. تحقق من الاتصال وأعد المحاولة.","Sign-out could not be confirmed. Check your connection and try again."),"error");
   retry.hidden=false;
 }finally{
   retry.disabled=false;
 }
}
$("mdl-retry-sign-out").addEventListener("click",signOut);
$("mdl-sign-out").addEventListener("click",signOut);
$("mdl-change-account").addEventListener("click",signOut);
$("mdl-path-sign-out").addEventListener("click",signOut);
$("mdl-path-retry").addEventListener("click",()=>authenticate().catch(()=>{}));
$("mdl-refresh").addEventListener("click",()=>refreshAll(true));
$("mdl-language").addEventListener("click",()=>applyLanguage(state.language==="ar"?"en":"ar"));
let lastSuccessfulRefresh=null,unlockRefresh=false,enrollmentRevision=0;
const enrolling=new Map();
document.addEventListener("nabd:exam-unlocked",async()=>{
 const owner=state.user;
 if(!owner||unlockRefresh||$("mdl-app").hidden)return;
 unlockRefresh=true;
 try{
  const r=await db.rpc("nabd_quality_active_exams");
  if(state.user===owner&&!$("mdl-app").hidden&&!r.error&&Array.isArray(r.data)){
   state.exams=r.data;stat("mdl-live-count",r.data.length);renderExams();
  }
 }catch{}finally{unlockRefresh=false;}
});
async function refreshAll(manual=false){
 if(!state.user||state.loading)return;
 const owner=state.user;
 const startedRevision=enrollmentRevision;
 state.loading=true;$("mdl-refresh").disabled=true;
 if(manual)notice("mdl-load-message",t("جارٍ تحديث بيانات حسابك…","Refreshing your account data…"));
 try{
  const results=await Promise.allSettled([
   db.from("courses").select("id,slug,code,title_ar,title_en,description_ar,description_en,hours,status")
     .eq("status","active").order("title_ar").limit(50),
   db.from("enrollments").select("id,course_id,status,progress,enrolled_at")
     .eq("student_id",owner.id).limit(100),
   db.rpc("nabd_quality_active_exams"),
   db.rpc("nabd_quality_student_history_v2"),
   db.from("nabd_quality_submissions").select("exam_id,ai_score,ai_status,ai_review_required,ai_breakdown").eq("student_id",owner.id).limit(200)
  ]);
  if(state.user!==owner)return;
  const keys=["courses","enrollments","exams","grades"],labels=[
   t("الدورات","Courses"),t("التسجيلات","Enrollments"),
   t("الامتحانات","Exams"),t("الدرجات","Grades")
  ];
  const failures=[];
  results.slice(0,4).forEach((result,index)=>{
   if(keys[index]==="enrollments"&&startedRevision!==enrollmentRevision)return;
   const value=result.status==="fulfilled"?result.value:null;
   if(!value||value.error||!Array.isArray(value.data)){
    state[keys[index]]=null;failures.push(labels[index]);
   }else state[keys[index]]=value.data;
  });
  const auto=results[4]?.status==="fulfilled"?results[4].value:null;
  if(state.grades&&auto&&!auto.error&&Array.isArray(auto.data)){
   const byExam=new Map(auto.data.map(row=>[row.exam_id,row]));
   state.grades=state.grades.map(row=>({...row,...(byExam.get(row.exam_id)||{})}));
  }else if(state.grades){failures.push(t("الدرجات الآلية","Automated grades"));}
  lastSuccessfulRefresh=failures.length?null:Date.now();
  notice("mdl-load-message",failures.length?t("تعذر تحميل: ","Unable to load: ")+failures.join(state.language==="ar"?"، ":", ")+".":"",failures.length?"error":"");
  render();
 }finally{
  if(state.user===owner){
   state.loading=false;$("mdl-refresh").disabled=false;
   if(startedRevision!==enrollmentRevision)void refreshAll().catch(()=>{});
  }
 }
}
function stat(id,value){$(id).textContent=value===null?"—":String(value)}
function render(){
 if(!state.user||!state.profile)return;
 const name=state.profile.full_name?.trim()||state.user.email?.split("@")[0]||t("طالب الأكاديمية","Academy Student");
 $("mdl-student-name").textContent=name;
 $("mdl-student-email").textContent=state.user.email||"";
 $("mdl-academic-label").textContent=window.NABDAcademicPath.label(state.academicPath,state.language);
 $("mdl-avatar").textContent=name.trim().charAt(0)||"N";
 stat("mdl-live-count",state.exams===null?null:state.exams.length);
 stat("mdl-enrolled-count",state.enrollments===null?null:state.enrollments.length);
 stat("mdl-graded-count",state.grades===null?null:state.grades.filter(g=>["final","auto"].includes(gradeSummary(g).kind)).length);
 stat("mdl-pending-count",state.grades===null?null:state.grades.filter(g=>!["final","auto"].includes(gradeSummary(g).kind)).length);
 $("mdl-course-total").textContent=state.courses===null?"—":state.courses.length+" "+t("دورات","courses");
 const pathway=window.NABDMoodlePathways?.build(state.academicPath,state.courses,state.enrollments,state.language);
 const coursePath=$("mdl-course-path");
 coursePath.hidden=!pathway;
 coursePath.textContent=pathway?window.NABDAcademicPath.label(state.academicPath,state.language):"";
 renderExams();renderCourses(pathway);renderRecommendations(pathway);renderGrades();renderLectures();
}
function renderExams(){
 const box=$("mdl-exams");box.replaceChildren();
 if(state.exams===null){
   box.append(node("p","mdl-empty",t("تعذر تحميل الامتحانات. حاول تحديث الصفحة.","Could not load examinations.")));return;
 }
 if(state.exams.length===0){
   box.append(node("p","mdl-empty",t("لا توجد امتحانات مفتوحة حاليًا. اختبار المساق يظهر بعد إكمال محاضراته المطلوبة ونشره من الإدارة، ويختفي بعد انتهاء وقته.","No exams are open now. Course exams appear once required videos are complete and the assessment is published, during its active window.")));return;
 }
 const gradeIds=new Set((state.grades||[]).map(g=>g.exam_id));
 for(const exam of state.exams){
   const card=node("article","mdl-exam-card"),head=node("div","mdl-exam-head");
   head.append(node("span","mdl-pill",t("● متاح الآن","● Open now")));
   const timer=node("strong","mdl-exam-timer","--:--");timer.dataset.deadline=exam.closes_at||"";head.append(timer);card.append(head);
   card.append(node("h3","",exam.title||t("امتحان الأكاديمية","Academy exam")));
   const meta=node("div","mdl-exam-meta");
   meta.append(node("span","",String(exam.question_count??0)+" "+t("سؤال","questions")),
     node("span","",String(exam.duration_minutes||60)+" "+t("دقيقة","min")),
     node("span","",exam.course_title||t("جميع الدورات","All courses")));
   card.append(meta);
   if(state.grades===null){
     card.append(node("p","mdl-empty",t("تعذّر التحقق من التسليم السابق. حدّث البيانات.","Could not verify previous submissions. Refresh your data.")));
   }else if(gradeIds.has(exam.id)){
     card.append(node("p","mdl-pill pending",t("سبق تسليم هذا الامتحان — راجع درجاتي","Already submitted — see My grades")));
     const gradesLink=node("a","mdl-outline",t("عرض نتيجتي","View my result"));
     gradesLink.href="#mdl-grades-section";card.append(gradesLink);
   }else{
     const link=node("a","mdl-primary",t("بدء وحلّ الامتحان","Start examination"));
     link.href="student-exams.html?exam="+encodeURIComponent(exam.id);
     card.append(link);
   }
   box.append(card);
 }
 updateTimers();
}
function updateTimers(){
 document.querySelectorAll(".mdl-exam-timer[data-deadline]").forEach(elem=>{
   const end=Date.parse(elem.dataset.deadline||"");
   const remain=Number.isFinite(end)?end-Date.now():0;
   if(remain<=0){
     elem.textContent="00:00";elem.classList.add("urgent");
     const card=elem.closest(".mdl-exam-card"),start=card?.querySelector('a[href^="student-exams.html?exam="]');
     if(start){start.removeAttribute("href");start.textContent=t("انتهى وقت الامتحان","Exam closed");start.setAttribute("aria-disabled","true");}
   }else{
     const seconds=Math.ceil(remain/1000);
     const mins=Math.floor(seconds/60);
     elem.textContent=String(mins).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
     elem.classList.toggle("urgent",remain<60000);
   }
 });
}
function courseStatus(enrollment){
 if(!enrollment)return null;
 if(enrollment.status==="completed")return t("الدورة مكتملة","Completed");
 if(enrollment.status==="active"||enrollment.status==="enrolled")return t("مسجّل بالدورة","Enrolled");
 return t("حالة التسجيل: ","Enrollment: ")+String(enrollment.status||"—");
}
function resetCourseFilters(){
 const input=$("mdl-course-query"), scope=$("mdl-course-scope"), tools=$("mdl-course-filters"), count=$("mdl-course-filter-count");
 if(input)input.value="";
 if(scope)scope.value="all";
 if(tools)tools.hidden=true;
 if(count)count.textContent="";
}
function courseKey(value){
 return String(value??"").normalize("NFKC").toLowerCase().replace(/[\u064b-\u065f\u0670\u0640]/g,"")
   .replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").trim();
}
function filterCourses(){
 const box=$("mdl-courses"), input=$("mdl-course-query"), scope=$("mdl-course-scope"), count=$("mdl-course-filter-count"), tools=$("mdl-course-filters");
 if(!box||!input||!scope||!count||!tools)return;
 const cards=[...(box.querySelectorAll?.("[data-mdl-search]")||[])];
 tools.hidden=cards.length===0;
 const terms=courseKey(input.value).split(/\s+/).filter(Boolean);
 let hits=0;
 for(const card of cards){
   const allowed=scope.value==="all"||scope.value===card.dataset.mdlEnrollment;
   const match=allowed&&terms.every(word=>card.dataset.mdlSearch.includes(word));
   // Search alters only presentation and never recreates enrollment/course widgets.
   card.hidden=!match;
   if(match)hits++;
 }
 count.textContent=cards.length?(hits?t(hits+" من "+cards.length+" مساق",hits+" of "+cards.length+" courses"):
   t("لا توجد مساقات مطابقة. غيّر البحث أو حالة التسجيل.","No matching courses. Change the search or enrollment filter.")):"";
}
$("mdl-course-query")?.addEventListener("input",filterCourses);
$("mdl-course-scope")?.addEventListener("change",filterCourses);

function markWorkspaceLocation(){
 const hash=window.location?.hash;
 document.querySelectorAll(".mdl-sidebar a[href^='#']").forEach(link=>{
   if(link.hash===(hash||"#mdl-overview"))link.setAttribute("aria-current","location");
   else link.removeAttribute("aria-current");
 });
}
window.addEventListener?.("hashchange",markWorkspaceLocation);
if(document.querySelector(".mdl-sidebar"))markWorkspaceLocation();
let courseRenderSignature=null;
// Hours on legacy cards are catalog values, not a completed workload audit.
const pendingStudyHourAudit=new Set(["general-anatomy","medical-terminology","physiology","pathology"]);
function renderCourses(pathway){
 const signature=JSON.stringify([state.user.id,state.language,state.courses,state.enrollments?.map(e=>[e.course_id,e.status]),pathway?.firstSuggested]);
 if(signature===courseRenderSignature){filterCourses();return;}
 courseRenderSignature=signature;window.NABDArabicSeries?.clear();
 const box=$("mdl-courses");box.replaceChildren();
 if(state.courses===null||state.enrollments===null){
   box.append(node("p","mdl-empty",t("تعذر التحقق من الدورات أو تسجيلاتك. جرّب التحديث.","Unable to verify courses or your enrollments.")));filterCourses();return;
 }
 if(state.courses.length===0){
   const empty=t("لا توجد مساقات تسجيل مفتوحة لتخصصك حاليًا.","No courses are open for enrollment in your specialty yet.");
   const picks=pathway?.recommendations.length?t(" يمكنك البدء بالمختارات المفتوحة أدناه."," Explore the open picks below."):"";
   box.append(node("p","mdl-empty",empty+picks));filterCourses();return;
 }
 const byCourse=new Map(state.enrollments.map(e=>[String(e.course_id),e]));
 for(const course of pathway?.ordered||state.courses){
   const id=String(course.id),enrol=byCourse.get(id);
   const card=node("article","mdl-course");card.id="mdl-course-card-"+id;card.dataset.course=course.slug||"";
   card.dataset.mdlSearch=courseKey([course.title_ar,course.title_en,course.code,course.slug].filter(Boolean).join(" "));
   card.dataset.mdlEnrollment=enrol?"enrolled":"available";
   const banner=node("div","mdl-course-banner");
   banner.append(node("span","",course.code||"NABD COURSE"),
     node("strong","mdl-course-icon",symbols[course.slug]||"✦"));card.append(banner);
   const content=node("div","mdl-course-main");
   const title=node("h3","",state.language==="en"?(course.title_en||course.title_ar):(course.title_ar||course.title_en));
   title.append(node("small","",course.code||""));content.append(title);
   if(pathway?.firstSuggested===course.id)content.append(node("span","mdl-study-tag",t("مقترح لتخصصك وسنتك","Suggested for your specialty and year")));
   content.append(node("p","mdl-course-desc",
      state.language==="en"?(course.description_en||course.description_ar||""):
        (course.description_ar||course.description_en||"")));
   const short=window.NABDShortCourses?.has(course.slug);
   const hoursLabel=node("div","mdl-course-info",short?
      (Number(course.hours)>=30?String(course.hours)+t(" ساعة دراسة تقديرية"," planned study hours"):
       t("دروس إثرائية · لا تُحتسب ضمن مساقات 30 ساعة","Supplemental lessons · not a 30-hour course")):
      pendingStudyHourAudit.has(course.slug)?t("مدة المساق قيد التدقيق","Course hours under review"):
      String(course.hours||0)+" "+t("ساعة تعليمية","learning hours"));
   content.append(hoursLabel);
   const actions=node("div","mdl-course-actions");
   if(enrol){
     actions.append(node("span","mdl-pill "+(enrol.status==="completed"?"graded":""),courseStatus(enrol)));
     if(!short||window.NABDClassroom?.eligible(enrol)){
       const enter=node("a","",t("افتح مساحة التعلم","Open learning"));
       if(window.NABDClassroom?.eligible(enrol)){
         enter.href="#"+lectureId(course);enter.textContent=t("افتح محاضرات المساق","Open course lectures");enter.addEventListener("click",e=>{if(focusLecture(course))e.preventDefault()});
       }else{enter.href="learning/"}
       enter.classList.add("mdl-course-open");actions.append(enter);
     }
   }else{
     addEnrollmentControls(course,actions);
   }
   content.append(actions);
   if(short||window.NABDShortCourses?.hasCompanion?.(course.slug)){
     const owner=state.user;
     window.NABDShortCourses?.mount(content,{course,enrollment:enrol,db,lang:state.language,isCurrent:()=>state.user===owner&&!$("mdl-app").hidden,showPlan:text=>{hoursLabel.textContent=text;}});
   }
   const current=state.user;
   window.NABDArabicSeries?.mount(content,{course,enrollment:enrol,lang:state.language,player:$("mdl-ar-player"),isCurrent:()=>state.user===current&&!$("mdl-app").hidden});
   card.append(content);box.append(card);
 }
 filterCourses();
}
function renderRecommendations(pathway){
 const section=$("mdl-recommendations-section"),box=$("mdl-recommendations");
 section.hidden=!pathway?.recommendations.length;
 $("mdl-recommendations-nav").hidden=section.hidden;
 box.replaceChildren();
 for(const resource of pathway?.recommendations||[]){
   const card=node("article","mdl-study-pick");
   const link=node("a","mdl-study-link",t("افتح ","Open ")+resource.title);
   link.href=resource.href;
   card.append(node("span","mdl-study-tag",resource.kind),node("h3","",resource.title),
     node("p","",resource.description),link);
   box.append(card);
 }
}
function addEnrollmentControls(course,actions){
 const id=String(course.id),panel=node("div","mdl-enroll-confirm");
 const button=node("button","mdl-primary",t("التسجيل في الدورة","Enroll now"));
 const confirm=node("button","mdl-primary",t("تأكيد التسجيل","Confirm enrollment"));
 const cancel=node("button","mdl-secondary",t("إلغاء","Cancel"));
 const title=t(course.title_ar||course.title_en||course.code,course.title_en||course.title_ar||course.code);
 const prompt=node("p","",t("هل تريد التسجيل في «"+title+"»؟","Enroll in “"+title+"”?"));
 const status=node("p","mdl-enroll-status");status.setAttribute("role","status");
 for(const control of [button,confirm,cancel])control.type="button";
 panel.id="mdl-enroll-confirm-"+id;panel.hidden=true;
 button.setAttribute("aria-controls",panel.id);button.setAttribute("aria-expanded","false");
 confirm.setAttribute("aria-describedby",panel.id+"-title");prompt.id=panel.id+"-title";
 const controls=node("div","mdl-course-actions");controls.append(confirm,cancel);panel.append(prompt,controls,status);actions.append(button,panel);
 const close=()=>{if(enrolling.get(id)===state.user)return;panel.hidden=true;status.textContent="";button.setAttribute("aria-expanded","false");button.focus();};
 button.addEventListener("click",()=>{
  if(!state.user)return;
  if(!panel.hidden){close();return}
  panel.hidden=false;button.setAttribute("aria-expanded","true");confirm.focus();
 });
 cancel.addEventListener("click",close);
 panel.addEventListener("keydown",event=>{if(event.key==="Escape"&&!confirm.disabled){event.preventDefault();close();}});
 confirm.addEventListener("click",()=>enroll(course,{button,confirm,cancel,status,title}));
}
async function enroll(course,{button,confirm,cancel,status,title}){
 const owner=state.user,id=String(course.id);
 if(!owner||!db||confirm.disabled||enrolling.has(id))return;
 enrolling.set(id,owner);
 button.disabled=confirm.disabled=cancel.disabled=true;
 confirm.textContent=t("جارٍ التسجيل…","Enrolling…");status.textContent="";
 const report=(message,kind)=>{
  status.textContent=message;status.dataset.kind=kind;
  if(!status.isConnected)notice("mdl-course-message",message,kind);
 };
 let timeoutId=null;
 try{
   const result=await Promise.race([
     db.rpc("nabd_moodle_self_enroll",{p_course_id:course.id}),
     new Promise((_,reject)=>{timeoutId=setTimeout(()=>reject(new Error("ENROLLMENT_TIMEOUT")),15000);})
   ]);
   if(state.user!==owner)return;
   const {data,error}=result||{};
   const row=(Array.isArray(data)?data:[data]).find(x=>x&&String(x.course_id)===id);
   if(error||!row){
     const reason=String(error?.message||"");
     report(reason.includes("COURSE_NOT_OPEN")
       ?t("هذا المساق غير متاح للتسجيل لتخصصك أو سنتك حاليًا. حدّث قائمة الدورات وتحقق من مسارك الدراسي.","This course is not open for your specialty or year. Refresh the course list and check your academic path.")
       :reason.includes("STUDENT_ONLY")
       ?t("التسجيل متاح من حساب طالب. تحقق من الحساب الذي سجلت الدخول به.","A student account is required. Check which account you signed in with.")
       :t("لم يتأكد التسجيل. تحقق من اتصالك وحاول مجددًا.","Enrollment was not confirmed. Check your connection and try again."),"error");
     return;
   }
   const existing=(state.enrollments||[]).filter(e=>String(e.course_id)!==id);
   const enrollment={course_id:row.course_id,status:row.enrollment_status||"active",progress:0};
   state.enrollments=[...existing,enrollment];enrollmentRevision++;
   if($("mdl-course-scope")?.value==="available")$("mdl-course-scope").value="all";
   notice("mdl-course-message",t("دورة: ","Course: ")+title+" · "+courseStatus(enrollment),"success");
   render();
   $("mdl-course-card-"+id)?.querySelector(".mdl-course-open")?.focus();
   refreshAll().catch(()=>{});
 }catch(error){
   if(state.user!==owner)return;
   const timedOut=error?.message==="ENROLLMENT_TIMEOUT";
   report(timedOut
     ?t("لم يصل تأكيد التسجيل. حدّث المودل للتحقق قبل إعادة المحاولة.","No enrollment confirmation arrived. Refresh Moodle to check before retrying.")
     :t("تعذر الاتصال بخدمة التسجيل. تحقق من الإنترنت وحاول مجددًا.","Could not reach the enrollment service. Check your internet connection and try again."),"error");
 }finally{
   if(timeoutId!==null)clearTimeout(timeoutId);
   if(enrolling.get(id)===owner)enrolling.delete(id);
   if(state.user===owner&&confirm.isConnected){
     button.disabled=confirm.disabled=cancel.disabled=false;
     confirm.textContent=t("تأكيد التسجيل","Confirm enrollment");
   }
 }
}
function gradeSummary(item){
 const max=Number(item.question_count);
 const knownMax=Number.isInteger(max)&&max>0&&max<=40;
 const valid=v=>v!==null&&v!==undefined&&v!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&(!knownMax||Number(v)<=max);
 if(valid(item.human_score))return {kind:"final",score:Number(item.human_score),max:knownMax?max:null};
 if(valid(item.ai_score))return {kind:"auto",score:Number(item.ai_score),max:knownMax?max:null};
 if(knownMax&&item.ai_status==="needs_review"&&Array.isArray(item.ai_breakdown)&&item.ai_breakdown.length===max){
   const seen=new Set();let total=0,checked=0;
   for(const row of item.ai_breakdown){
     if(!row||!Number.isInteger(row.number)||row.number<1||row.number>max||seen.has(row.number)||row.maximum_points!==1)return {kind:"review"};
     seen.add(row.number);
     if(row.earned_points===null)continue;
     if(typeof row.earned_points!=="number"||!Number.isFinite(row.earned_points)||row.earned_points<0||row.earned_points>1)return {kind:"review"};
     checked++;total+=row.earned_points;
   }
   if(checked>0&&checked<max)return {kind:"partial",score:Math.round(total*100)/100,max:checked,pending:max-checked};
 }
 return {kind:item.ai_status==="needs_review"?"review":"pending"};
}
function renderGrades(){
 const tbody=$("mdl-grade-rows"),notes=$("mdl-grade-notes");tbody.replaceChildren();notes.replaceChildren();
 if(state.grades===null){
   const tr=node("tr");const td=node("td","",t("تعذر تحميل الدرجات. جرّب تحديث الصفحة.","Could not load grades."));td.colSpan=4;tr.append(td);tbody.append(tr);return;
 }
 if(!state.grades.length){
   const tr=node("tr");const td=node("td","",t("لم تسلّم أي امتحان بعد. عندما تسلّم امتحانًا ستظهر حالته ودرجته هنا بعد التصحيح.","No exam submissions yet. Your results appear here as grading progresses."));td.colSpan=4;tr.append(td);tbody.append(tr);return;
 }
 for(const item of state.grades){
   const result=gradeSummary(item),graded=result.kind==="final"||result.kind==="auto";
   const tr=node("tr"),title=node("td","",item.title||"—");
   const submitted=node("td","",dateStr(item.submitted_at,true));
   const score=node("td");
   score.append(node("strong","",result.score!==undefined?String(result.score)+(result.max?" / "+result.max:""):"—"));
   if(result.kind==="partial")score.append(node("small","",t(" للأسئلة المصححة"," for graded questions")));
   const status=node("td");
   status.append(node("span","mdl-pill "+(graded?"graded":"pending"),
     result.kind==="final"?t("درجة معتمدة","Final grade"):
     result.kind==="auto"?t("درجة آلية أولية","Preliminary automated grade"):
     result.kind==="partial"?t("نتيجة جزئية · متبقي "+result.pending,"Partial result · "+result.pending+" pending"):
     result.kind==="review"?t("تحتاج مراجعة بشرية","Needs human review"):t("بانتظار التصحيح","Awaiting grading")));
   tr.append(title,submitted,score,status);tbody.append(tr);
   if(item.grade_notes){
     const card=node("article");card.append(node("strong","",item.title||""));
     card.append(node("p","",t("ملاحظة المصحّح: ","Reviewer's note: ")+item.grade_notes));
     notes.append(card);
   }
 }
}
let startLang="ar";try{if((localStorage.getItem("nabd_lang")??localStorage.getItem("nabdMoodleLanguage"))==="en")startLang="en"}catch(_){}
state.language=startLang;
$("mdl-language").textContent=startLang==="ar"?"EN":"عربي";
applyLanguage(startLang);
authenticate();
setInterval(()=>{if(state.user&&document.visibilityState==="visible")updateTimers()},1000);
function refreshWhenVisible(){
 if(document.visibilityState!=="visible"||window.navigator?.onLine===false)return;
 if(lastSuccessfulRefresh!==null&&Date.now()-lastSuccessfulRefresh<30000)return;
 return refreshAll();
}
setInterval(refreshWhenVisible,60000);
// Poll only the small results view while an unresolved submission exists.
let resultPollBusy=false;
async function refreshPendingGrades(){
 const owner=state.user;
 if(!owner||state.loading||resultPollBusy||document.visibilityState!=="visible"||window.navigator?.onLine===false||
    !state.grades?.some(g=>["pending","partial","review"].includes(gradeSummary(g).kind)))return;
 resultPollBusy=true;
 try{
   const [history,auto]=await Promise.all([db.rpc("nabd_quality_student_history_v2"),
     db.from("nabd_quality_submissions").select("exam_id,ai_score,ai_status,ai_review_required,ai_breakdown").eq("student_id",owner.id).limit(200)]);
   if(state.user!==owner||state.loading||history.error||auto.error||!Array.isArray(history.data)||!Array.isArray(auto.data))return;
   const byExam=new Map(auto.data.map(row=>[row.exam_id,row]));
   state.grades=history.data.map(row=>({...row,...(byExam.get(row.exam_id)||{})}));
   render();
 }catch{}finally{resultPollBusy=false;}
}
setInterval(refreshPendingGrades,10000);
document.addEventListener("visibilitychange",refreshWhenVisible);
window.addEventListener("online",()=>{lastSuccessfulRefresh=null;refreshWhenVisible()});
})();