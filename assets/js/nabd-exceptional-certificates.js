/* NABD Exceptional Certificates — isolated director-only workflow.
   Does not read from or write to the legacy certificates/enrollment/assessment flow. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateNow=()=>new Date().toISOString().slice(0,10);
let busy=false, rows=[];
function message(text,error=false){const el=$('ecMessage');if(!el)return;el.textContent=text;el.className='status'+(error?' error':'');el.classList.remove('hidden');}
function getDb(){return window.nabdAdminDb;}
function getState(){return window.nabdAdminState||{p:[]};}
function render(){
 const body=$('ecRows');if(!body)return;
 if(!rows.length){body.innerHTML='<tr><td colspan="7">لا توجد شهادات استثنائية مسجلة حتى الآن.</td></tr>';return;}
 body.innerHTML=rows.map(r=>'<tr><td><b>'+safe(r.certificate_id)+'</b></td><td>'+safe(r.public_name)+'</td><td>'+safe(r.course_title)+'</td><td>'+safe(r.hours)+'</td><td>'+safe(r.issue_date)+'</td><td>'+safe(r.student_id||'غير مرتبط بحساب')+'</td><td>'+safe(new Date(r.issued_at).toLocaleString())+'</td></tr>').join('');
}
async function loadRows(){
 const db=getDb();if(!db)return;
 const {data,error}=await db.rpc('nabd_exceptional_certificate_list');
 if(error){message('تعذر تحميل سجل الشهادات الاستثنائية: '+error.message,true);return;}
 rows=Array.isArray(data)?data:[];
 render();
}
function fillStudents(){
 const select=$('ecStudent');if(!select)return;
 const students=(getState().p||[]).filter(p=>p.role==='student');
 select.innerHTML='<option value="">بدون ربط بحساب طالب (تسجيل مستقل)</option>'+students.map(p=>'<option value="'+safe(p.id)+'">'+safe(p.full_name||p.email||p.id)+'</option>').join('');
}
function resetForm(){
 ['ecStudent','ecName','ecCourse','ecHours','ecStart','ecEnd','ecDate','ecId','ecNote'].forEach(id=>{const el=$(id);if(el)el.value='';});
 $('ecHours').value='30';$('ecDate').value=dateNow();
}
async function issue(){
 if(busy)return;
 const db=getDb();
 const record={
  student_id:$('ecStudent').value||null,
  public_name:$('ecName').value.trim(),
  course_title:$('ecCourse').value.trim(),
  hours:Number($('ecHours').value),
  training_start_date:$('ecStart').value,
  training_end_date:$('ecEnd').value,
  issue_date:$('ecDate').value,
  certificate_id:$('ecId').value.trim().toUpperCase(),
  administrative_note:$('ecNote').value.trim()
 };
 if(!record.public_name||!record.course_title||!record.training_start_date||!record.training_end_date||!record.issue_date||!record.certificate_id||!record.administrative_note||!Number.isInteger(record.hours)||record.hours<1){
  message('يرجى إكمال جميع الحقول، بما فيها سبب/ملاحظة الإصدار الإداري.',true);return;
 }
 if(!/^NABD-[A-Z0-9-]{4,80}$/.test(record.certificate_id)){message('رقم الشهادة يجب أن يبدأ بـ NABD- ويحتوي على أحرف وأرقام وشرطات فقط.',true);return;}
 if(record.training_start_date>record.training_end_date){message('تاريخ بداية التدريب يجب ألا يتجاوز تاريخ نهايته.',true);return;}
 if(typeof window.generateCertificate!=='function'||typeof window.showGenerated!=='function'){message('تعذر تحميل محرك قالب الشهادة. حدّث الصفحة وحاول مجددًا.',true);return;}
 const button=$('ecIssue');busy=true;button.disabled=true;button.textContent='جارٍ الحفظ وإصدار الشهادة…';
 try{
  // Build the visual first; no database record is created if the template cannot render.
  const canvas=await window.generateCertificate({
   publicName:record.public_name,courseTitle:record.course_title,hours:record.hours,
   startDate:record.training_start_date,endDate:record.training_end_date,
   issueDate:record.issue_date,certificateId:record.certificate_id
  });
  const {data,error}=await db.rpc('nabd_exceptional_certificate_create',{p_record:record});
  if(error)throw error;
  await loadRows();
  message('تم تسجيل الشهادة الاستثنائية في سجلها المستقل بنجاح. رقم الشهادة: '+record.certificate_id);
  window.showGenerated(canvas,record.certificate_id);
  resetForm();
 }catch(e){message('لم يتم تسجيل الشهادة: '+(e?.message||String(e)),true);}
 finally{busy=false;button.disabled=false;button.textContent='إصدار الشهادة الاستثنائية وتسجيلها';}
}
function init(){
 const form=$('ecForm');if(!form||form.dataset.ready)return;form.dataset.ready='1';
 $('ecDate').value=dateNow();fillStudents();
 $('ecStudent').addEventListener('change',()=>{const p=(getState().p||[]).find(x=>x.id===$('ecStudent').value);if(p&&p.full_name&&!$('ecName').value)$('ecName').value=p.full_name;});
 form.addEventListener('submit',e=>{e.preventDefault();issue();});
 $('ecRefresh').addEventListener('click',loadRows);
 $('ecReset').addEventListener('click',resetForm);
 loadRows();
}
window.nabdExceptionalCertificatesInit=init;
document.addEventListener('DOMContentLoaded',init);
const observer=new MutationObserver(()=>{if(!$('exceptionalCertificates')?.classList.contains('hidden'))init();});
document.addEventListener('DOMContentLoaded',()=>{const panel=$('exceptionalCertificates');if(panel)observer.observe(panel,{attributes:true,attributeFilter:['class']});});
})();