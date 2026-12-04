/* Existing course RLS limits reads to the verified student's specialty. */
(function(root){
"use strict";
const slugs=new Set(["psych-research-foundations","psych-learning-memory","vet-animal-welfare","vet-comparative-digestion"]);
const has=slug=>slugs.has(slug);
const tidy=(list,lang)=>Array.isArray(list)&&list.length===2&&list.every(s=>typeof s==="string"&&s.trim())?list[lang==="en"?1:0]:null;
function lessons(modules,lang){
 if(!Array.isArray(modules))return [];
 return modules.filter(m=>m?.kind==="nabd-short-lesson-v1").map(m=>{
  const title=tidy(m.title,lang),practice=tidy(m.practice,lang),answer=tidy(m.answer,lang);
  const body=Array.isArray(m.body)&&m.body.length===4&&m.body.every(s=>typeof s==="string"&&s.trim())?m.body.slice(lang==="en"?2:0,lang==="en"?4:2):[];
  let source="";
  try{const u=new URL(m.source);if(u.protocol==="https:"&&!u.username&&!u.password)source=u.href;}catch{}
  return {title,body,practice,answer,source};
 }).filter(l=>l.title&&l.body.length&&l.practice&&l.answer&&l.source);
}
function mount(parent,{course,enrollment,db,lang,isCurrent}){
 if(!has(course?.slug)||enrollment?.course_id!==course.id||!["active","enrolled","completed"].includes(enrollment?.status)||!db)return;
 const t=(a,b)=>lang==="en"?b:a;
 const n=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el;};
 const box=n("details");box.className="mdl-short-lessons";
 const summary=n("summary",t("افتح الدروس المكتوبة","Open written lessons"));
 const feedback=n("p");feedback.setAttribute("role","status");
 const retry=n("button",t("أعد المحاولة","Try again"));retry.type="button";retry.hidden=true;
 const list=n("ol");box.append(summary,feedback,retry,list);parent.append(box);
 let busy=false,loaded=false;
 async function open(){
  if(busy||loaded||!box.open||!isCurrent())return;
  busy=true;retry.hidden=true;feedback.textContent=t("جارٍ تحميل الدروس…","Loading lessons…");
  try{
   const {data,error}=await db.from("courses").select("modules").eq("id",course.id).eq("status","active").maybeSingle();
   if(error||!data)throw Error("LESSONS_UNAVAILABLE");
   if(!box.isConnected||!isCurrent())return;
   const items=lessons(data.modules,lang);
   if(!items.length)throw Error("LESSONS_UNAVAILABLE");
   feedback.textContent=t("دروس وتمارين ذاتية للمراجعة، وليست اختبارًا رسميًا.","Lessons and self-checks for practice, not a formal assessment.");
   for(const item of items){
    const li=n("li"),details=n("details"),heading=n("summary",item.title);
    const goal=n("p",item.practice),task=n("details"),reveal=n("summary",t("قارن إجابتك","Compare your answer"));
    const source=n("a",t("اقرأ المرجع","Read the source"));source.href=item.source;source.target="_blank";source.rel="noopener noreferrer";
    task.append(reveal,n("p",item.answer));
    details.append(heading,...item.body.map(p=>n("p",p)),n("strong",t("جرّب بنفسك","Try it yourself")),goal,task,source);
    li.append(details);list.append(li);
   }
   loaded=true;
  }catch{
   if(box.isConnected&&isCurrent()){feedback.textContent=t("تعذر تحميل الدروس. تحقق من الاتصال.","Could not load the lessons. Check your connection.");retry.hidden=false;}
  }finally{busy=false;}
 }
 box.addEventListener("toggle",open);retry.addEventListener("click",open);
}
const api=Object.freeze({has,lessons,mount});
if(typeof module!=="undefined"&&module.exports)module.exports=api;
root.NABDShortCourses=api;
})(typeof window!=="undefined"?window:globalThis);
