/* Existing course RLS limits reads to the verified student's specialty. */
(function(root){
"use strict";
const slugs=new Set(["psych-research-foundations","psych-learning-memory","vet-animal-welfare","vet-comparative-digestion","biostatistics-data-analysis","psych-lifespan-development","vet-comparative-locomotor","dental-anatomy-morphology","physio-kinesiology","nursing-patient-safety-quality","med-evidence-reading","med-cell-tissue-foundations","science-general-chemistry","science-life-physics","science-ecology-data","science-inheritance-foundations","dental-oral-tissues-development","dental-material-properties","physio-function-participation","psych-cognition-attention","vet-general-physiology","nursing-team-communication","physio-evidence-rehabilitation","psych-social-behavior","vet-domestic-behavior","dental-community-oral-health","dental-imaging-diagram-reading","nursing-person-centred-foundations","nursing-documentation-literacy","physio-biomechanics-gait","physio-exercise-adaptation","psych-measurement-foundations","psych-professional-ethics","vet-animal-nutrition-foundations","vet-imaging-documentation"]);
const has=slug=>slugs.has(slug);
const companions=new Map([
 ["physiology",{rpc:"nabd_moodle_physiology_study_plan",minutes:480,units:4}],
 ["general-anatomy",{rpc:"nabd_moodle_anatomy_study_plan",minutes:1800,units:10}],
 ["medical-terminology",{rpc:"nabd_moodle_terminology_study_plan",minutes:1620,units:9}],
 ["pathology",{rpc:"nabd_moodle_pathology_study_plan",minutes:1440,units:8}]
]);
const hasCompanion=slug=>companions.has(slug);
const tidy=(list,lang)=>Array.isArray(list)&&list.length===2&&list.every(s=>typeof s==="string"&&s.trim())?list[lang==="en"?1:0]:null;
function lessons(modules,lang){
 if(!Array.isArray(modules))return [];
 return modules.filter(m=>["nabd-short-lesson-v1","nabd-guided-lesson-v1"].includes(m?.kind)).map(m=>{
  const guided=m.kind==="nabd-guided-lesson-v1";
  const work=guided&&Array.isArray(m.work)?m.work.map(w=>({label:tidy(w?.label,lang),task:tidy(w?.task,lang),minutes:w?.minutes})):null;
  const title=tidy(m.title,lang),practice=tidy(m.practice,lang),answer=tidy(m.answer,lang);
  const body=Array.isArray(m.body)&&m.body.length===4&&m.body.every(s=>typeof s==="string"&&s.trim())?m.body.slice(lang==="en"?2:0,lang==="en"?4:2):[];
  let source="";
  try{const u=new URL(m.source);if(u.protocol==="https:"&&!u.username&&!u.password)source=u.href;}catch{}
  return {title,body,practice,answer,source,guided,work};
 }).filter(l=>l.title&&l.body.length&&l.practice&&l.answer&&l.source&&(!l.guided||
   l.work?.length>=2&&l.work.every(w=>w.label&&w.task&&Number.isInteger(w.minutes)&&w.minutes>0)));
}
function workMinutes(items){
 return items.reduce((total,item)=>total+(item.work||[]).reduce((sum,w)=>sum+w.minutes,0),0);
}
function mount(parent,{course,enrollment,db,lang,isCurrent,showPlan}){
 const companion=companions.get(course?.slug);
 const planned=Number(course?.hours)>=30;
 if((!has(course?.slug)&&!companion)||enrollment?.course_id!==course.id||!["active","enrolled","completed"].includes(enrollment?.status)||!db)return;
 const t=(a,b)=>lang==="en"?b:a;
 const format=value=>new Intl.NumberFormat(lang==="en"?"en":"ar",{maximumFractionDigits:2}).format(value);
 const practiceHours=companion?format(companion.minutes/60):null;
 const n=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el;};
 const box=n("details");box.className="mdl-short-lessons";
 const summary=n("summary",companion?t("افتح وحدات التطبيق · "+practiceHours+" ساعة","Open applied units · "+practiceHours+" hours"):planned?t("افتح وحدات المساق","Open course units"):t("افتح الدروس المكتوبة","Open written lessons"));
 const feedback=n("p");feedback.setAttribute("role","status");
 const retry=n("button",t("أعد المحاولة","Try again"));retry.type="button";retry.hidden=true;
 const list=n("ol");box.append(summary,feedback,retry,list);parent.append(box);
 let busy=false,loaded=false;
 async function open(){
  if(busy||loaded||!box.open||!isCurrent())return;
  busy=true;retry.hidden=true;feedback.textContent=t("جارٍ تحميل الدروس…","Loading lessons…");
  try{
   const {data,error}=companion?await db.rpc(companion.rpc,{p_course:course.id}):
    await db.from("courses").select("modules").eq("id",course.id).eq("status","active").maybeSingle();
   if(error||!data)throw Error("LESSONS_UNAVAILABLE");
   if(!box.isConnected||!isCurrent())return;
   const items=lessons(data.modules,lang);
   const minutes=workMinutes(items);
   if(!items.length||(companion||planned)&&(items.some(l=>!l.guided)||minutes!==(companion?companion.minutes:Number(course.hours)*60)))throw Error("LESSONS_UNAVAILABLE");
   if(companion){
    const secs=data.required_video_seconds;
    if(!Number.isSafeInteger(secs)||secs<0||items.length!==companion.units)throw Error("LESSONS_UNAVAILABLE");
    const videoFmt=format(secs/3600);
    feedback.textContent=t("مدة الفيديوهات المطلوبة المسجّلة: "+videoFmt+" ساعة تقريبًا، إضافة إلى "+practiceHours+" ساعة تطبيق تقديرية. تمارين للمراجعة، ليست اختبارًا رسميًا أو إثبات حضور.",
      "Tracked required videos: approximately "+videoFmt+" hours, plus "+practiceHours+" estimated applied study hours. Practice only, not a formal exam or proof of attendance.");
    if(secs+minutes*60>=108000)showPlan?.(t("خطة دراسة تبلغ ٣٠ ساعة أو أكثر","Study plan of 30 hours or more"));
   }else feedback.textContent=planned?
    t("الوقت تقديري للقراءة والتطبيق والمراجعة، وليس حضورًا موثقًا. اشتغل على بيانات اصطناعية فقط.","Times are estimated for reading, application and review, not verified attendance. Use synthetic data only."):
    t("دروس وتمارين ذاتية للمراجعة، وليست اختبارًا رسميًا.","Lessons and self-checks for practice, not a formal assessment.");
   for(const item of items){
    const li=n("li"),details=n("details"),heading=n("summary",item.title);
    const goal=n("p",item.practice),task=n("details"),reveal=n("summary",t("قارن إجابتك","Compare your answer"));
    const source=n("a",t("اقرأ المرجع","Read the source"));source.href=item.source;source.target="_blank";source.rel="noopener noreferrer";
    task.append(reveal,n("p",item.answer));
    details.append(heading,...item.body.map(p=>n("p",p)));
    if(item.guided){
     const schedule=n("ul");schedule.className="mdl-unit-work";
     for(const work of item.work){
      const step=n("li");
      step.append(n("strong",work.label+" · "+work.minutes+t(" دقيقة"," min")),n("p",work.task));schedule.append(step);
     }
     details.append(n("h4",t("خطة العمل لهذه الوحدة","Work plan for this unit")),schedule);
    }
    details.append(n("strong",t("جرّب بنفسك","Try it yourself")),goal,task,source);
    li.append(details);list.append(li);
   }
   loaded=true;
  }catch{
   if(box.isConnected&&isCurrent()){feedback.textContent=t("تعذر تحميل الدروس. تحقق من الاتصال.","Could not load the lessons. Check your connection.");retry.hidden=false;}
  }finally{busy=false;}
 }
 box.addEventListener("toggle",open);retry.addEventListener("click",open);
}
const api=Object.freeze({has,hasCompanion,lessons,workMinutes,mount});
if(typeof module!=="undefined"&&module.exports)module.exports=api;
root.NABDShortCourses=api;
})(typeof window!=="undefined"?window:globalThis);
