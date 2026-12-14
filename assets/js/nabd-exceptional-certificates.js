/* NABD Director Certificate Studio. Uses existing director-only RPCs. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const validId=id=>/^NABD-EX-[0-9]{4}-[A-Z0-9]{8}$/.test(id);
const today=()=>new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Gaza",year:"numeric",month:"2-digit",day:"2-digit"});
const db=()=>window.nabdAdminDb;
let busy=false,rows=[],allowed=false;
const fields=["ecStudent","ecName","ecCourse","ecHours","ecStart","ecEnd","ecDate","ecId","ecNote"];
function message(value,error=false){const el=$("ecMessage");el.textContent=value;el.className="status"+(error?" error":"");el.classList.remove("hidden");}
function cell(row,value){const td=document.createElement("td");td.textContent=String(value??"—");row.append(td);return td;}
function button(label,fn){const b=document.createElement("button");b.type="button";b.className="btn secondary";b.textContent=label;b.addEventListener("click",fn);return b;}
function toggle(){for(const el of $("ecForm").elements)el.disabled=busy||!allowed;$("ecRefresh").disabled=busy;}
function showRows(){const body=$("ecRows");body.replaceChildren();
 if(!rows.length){const tr=document.createElement("tr");const td=cell(tr,"لا توجد شهادات مسجلة.");td.colSpan=8;body.append(tr);return;}
 for(const r of rows){const tr=document.createElement("tr");for(const k of ["certificate_id","public_name","course_title","hours","issue_date","student_id","issued_at"])cell(tr,r[k]);const tools=cell(tr,"");tools.append(button("تنزيل PDF",()=>downloadRecord(r)),button("تحقق",()=>window.open(window.NABD_EmeraldCertificate.url(r.certificate_id,location.href),"_blank","noopener,noreferrer")));body.append(tr);}
}
async function loadRows(){
 allowed=false;toggle();rows=[];showRows();
 const {data,error}=await db().rpc("nabd_exceptional_certificate_list");
 if(error){message("تعذر فتح سجل المدير: "+error.message,true);return false;}
 if(!Array.isArray(data)){message("لم يؤكد الخادم صلاحية سجل المدير.",true);return false;}
 rows=data;allowed=true;toggle();showRows();return true;
}
function fillStudents(){
 const sel=$("ecStudent"),selected=sel.value;sel.replaceChildren(new Option("بدون حساب طالب (إصدار مستقل)",""));
 for(const p of (window.nabdAdminState?.p||[]).filter(p=>p.role==="student"))sel.add(new Option(p.full_name||p.email||p.id,p.id));
 sel.value=selected;
}
function reset(){for(const id of fields)$(id).value="";$("ecDate").value=today();$("ecId").dataset.reservedCode="";}
function values(){return {student_id:$("ecStudent").value||null,public_name:$("ecName").value.trim(),course_title:$("ecCourse").value.trim(),hours:Number($("ecHours").value),training_start_date:$("ecStart").value,training_end_date:$("ecEnd").value,issue_date:today(),certificate_id:$("ecId").value.trim(),administrative_note:$("ecNote").value.trim()};}
function validate(r,official){
 if(r.public_name.length<2||r.public_name.length>180||r.course_title.length<2||r.course_title.length>220||!Number.isInteger(r.hours)||r.hours<1||r.hours>10000||!r.training_start_date||!r.training_end_date||r.training_start_date>r.training_end_date||r.training_end_date>r.issue_date)throw Error("أكمل الاسم والدورة والساعات الفعلية والتواريخ الصحيحة.");
 if(official&&(!validId(r.certificate_id)||$("ecId").dataset.reservedCode!==r.certificate_id||r.administrative_note.length<5||r.administrative_note.length>1200||!$("ecConfirm").checked))throw Error("احجز الكود، وأدخل سبب الإصدار، وأكد استحقاق المستفيد.");
}
function visual(r,preview=false){return {publicName:r.public_name,courseTitle:r.course_title,hours:r.hours,startDate:r.training_start_date,endDate:r.training_end_date,issueDate:r.issue_date,certificateId:r.certificate_id,preview};}
async function qr(text){
 const el=document.createElement("div");el.style.cssText="position:fixed;left:-99999px;top:0";document.body.append(el);
 try{new QRCode(el,{text,width:600,height:600,correctLevel:QRCode.CorrectLevel.M});const canvas=el.querySelector("canvas");if(!canvas)throw Error("QR unavailable");const img=new Image();img.src=canvas.toDataURL("image/png");await img.decode();return img;}finally{el.remove();}
}
async function prepare(r,preview=false){const api=window.NABD_EmeraldCertificate;const canvas=await api.render(visual(r,preview),qr);return {canvas,pdf:await api.pdf(canvas)};}
function save(blob,name){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),10000);}
function display(r,art,preview=false){
 const host=$("ecArtwork");host.replaceChildren();
 const title=document.createElement("h3");title.textContent=preview?"معاينة غير صالحة للإصدار":"شهادة مسجلة: "+r.certificate_id;
 const img=document.createElement("img");img.alt=title.textContent;img.style.cssText="max-width:100%;height:auto;display:block;margin:12px auto";img.src=art.canvas.toDataURL("image/png");
 host.append(title,img);
 if(!preview){host.append(button("تنزيل PDF",()=>save(art.pdf,r.certificate_id+".pdf")),button("تنزيل PNG",()=>{const a=document.createElement("a");a.href=img.src;a.download=r.certificate_id+".png";a.click()}),button("فتح صفحة التحقق",()=>window.open(window.NABD_EmeraldCertificate.url(r.certificate_id,location.href),"_blank","noopener,noreferrer")));}
}
async function run(fn){if(busy||!allowed)return;busy=true;toggle();try{await fn()}catch(e){message(e?.message||String(e),true)}finally{busy=false;toggle();}}
async function reserve(){await run(async()=>{
 const {data,error}=await db().rpc("nabd_exceptional_certificate_reserve_code",{p_requested_code:null});
 if(error)throw error;if(!validId(data))throw Error("لم يُرجع السجل كودًا صالحًا.");
 $("ecId").value=data;$("ecId").dataset.reservedCode=data;message("تم حجز الرقم: "+data+" — لم تصدر الشهادة بعد.");
});}
async function preview(){await run(async()=>{const r=values();validate(r,false);r.certificate_id=validId(r.certificate_id)?r.certificate_id:"NABD-EX-"+r.issue_date.slice(0,4)+"-PREVIEW0";display(r,await prepare(r,true),true);message("معاينة فقط؛ لا تحمل رمز تحقق صالحًا.");});}
async function issue(){await run(async()=>{
 const r=values();validate(r,true);const art=await prepare(r);
 const {data,error}=await db().rpc("nabd_exceptional_certificate_create",{p_record:r});
 if(error)throw error;
 if(data?.certificate_id!==r.certificate_id||data?.status!=="valid"){allowed=false;throw Error("لم يؤكد الخادم نتيجة الإصدار. حدّث السجل قبل إعادة المحاولة.");}
 reset();$("ecConfirm").checked=false;display(r,art);message("تم إصدار الشهادة وحفظ رقمها: "+r.certificate_id);
 try{await loadRows()}catch(e){message("تم الإصدار؛ تعذر تحديث السجل. حمّل الشهادة ولا تكرر الإصدار.",true);}
});}
async function downloadRecord(r){await run(async()=>{if(!validId(r.certificate_id))throw Error("رقم السجل غير صالح.");const art=await prepare(r);display(r,art);save(art.pdf,r.certificate_id+".pdf");});}
function init(){
 const form=$("ecForm");if(!form||form.dataset.ready)return;form.dataset.ready="1";reset();fillStudents();toggle();
 $("ecReserve").addEventListener("click",reserve);$("ecPreview").addEventListener("click",preview);
 $("ecReset").addEventListener("click",()=>{if(!busy){reset();$("ecConfirm").checked=false;$("ecArtwork").replaceChildren();}});
 $("ecRefresh").addEventListener("click",async()=>{if(!busy)try{await loadRows()}catch(e){message(e.message,true);}});
 $("ecStudent").addEventListener("change",()=>{const p=(window.nabdAdminState?.p||[]).find(x=>x.id===$("ecStudent").value);if(p?.full_name)$("ecName").value=p.full_name;});
 form.addEventListener("submit",e=>{e.preventDefault();issue();});
}
async function activate(){init();if(busy)return;fillStudents();try{await loadRows()}catch(e){message(e?.message||String(e),true);}}
window.nabdExceptionalCertificatesInit=activate;
document.addEventListener("DOMContentLoaded",()=>{init();$("exceptionalCertificatesTab")?.addEventListener("click",activate);const p=$("exceptionalCertificates");if(p&&!p.classList.contains("hidden"))activate();});
})();
