(function(root){
"use strict";
const majors=Object.freeze({
 "medicine":["الطب البشري","Human Medicine"],"dentistry":["طب الأسنان","Dentistry"],
 "pharmacy":["الصيدلة","Pharmacy"],"pharmd":["دكتور صيدلة (PharmD)","Doctor of Pharmacy (PharmD)"],
 "nursing":["التمريض","Nursing"],"physiotherapy":["العلاج الطبيعي","Physiotherapy"],
 "psychology":["علم النفس والصحة النفسية","Psychology and Mental Health"],
 "veterinary":["الطب البيطري","Veterinary Medicine"],"natural-sciences":["العلوم الطبيعية","Natural Sciences"]
});
function validate(major,year){
 if(!Object.hasOwn(majors,major)||!(/^[1-8]$/).test(String(year)))return null;
 return {major_code:major,academic_year:Number(year)};
}
const tr=(ar,en,lang)=>lang==="en"?en:ar;
function label(path,lang){
 const v=validate(path?.major_code,path?.academic_year);
 if(!v)return "";
 const l=lang==="en"?1:0;
 return majors[v.major_code][l]+" · "+tr("السنة "+v.academic_year,"Year "+v.academic_year,lang);
}
async function get(db,user){
 if(!db||!user?.id)throw new Error("ACADEMIC_PATH_UNAVAILABLE");
 const {data,error}=await db.from("nabd_student_academic_paths")
  .select("major_code,academic_year").eq("student_id",user.id).maybeSingle();
 if(error||data&&!validate(data.major_code,data.academic_year))throw new Error("ACADEMIC_PATH_UNAVAILABLE");
 return data?validate(data.major_code,data.academic_year):null;
}
async function choose(db,major,year){
 const v=validate(major,year);
 if(!v)throw new Error("INVALID_ACADEMIC_PATH");
 const {data,error}=await db.rpc("nabd_choose_student_academic_path",{p_major:v.major_code,p_year:v.academic_year});
 const saved=Array.isArray(data)&&data.length===1&&validate(data[0]?.major_code,data[0]?.academic_year);
 if(error||!saved)throw new Error("ACADEMIC_PATH_UNAVAILABLE");
 return saved;
}
const stagedMajors=new Set(["pharmacy","pharmd"]);
async function isAvailable(db,major){
 if(!Object.hasOwn(majors,major))return false;
 if(!stagedMajors.has(major))return true;
 try{
  const {data,error}=await db.from("nabd_academic_majors").select("code").eq("code",major).maybeSingle();
  return !error&&data?.code===major;
 }catch{return false;}
}
async function refreshOptions(db){
 if(typeof document==="undefined")return;
 await Promise.all([...stagedMajors].map(async major=>{
  const ready=await isAvailable(db,major);
  document.querySelectorAll('#signUpMajor option[value="'+major+'"],#existingMajor option[value="'+major+'"]').forEach(option=>{option.disabled=!ready;});
 }));
}
function localize(){
 const lang=document.documentElement.lang==="ar"?"ar":"en";
 document.querySelectorAll("[data-academic-en]").forEach(n=>{
   const s=tr(n.dataset.academicAr,n.dataset.academicEn,lang);
   if(n.textContent!==s)n.textContent=s;
 });
}
if(typeof document!=="undefined"){
 localize();
 new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
}
const api=Object.freeze({validate,label,get,choose,isAvailable,refreshOptions});
if(typeof module!=="undefined"&&module.exports)module.exports=api;
root.NABDAcademicPath=api;
})(typeof window!=="undefined"?window:globalThis);
