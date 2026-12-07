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
 $('ecId').dataset.reservedCode='';
 $('ecHours').value='30';$('ecDate').value=dateNow();
}
async function reserveCode(){
 if(busy)return;
 const db=getDb();if(!db){message('قاعدة البيانات غير متاحة.',true);return;}
 const button=$('ecReserve');button.disabled=true;button.textContent='جارٍ حجز الكود…';
 try{
  const requested=$('ecId').value.trim()||null;
  const {data,error}=await db.rpc('nabd_exceptional_certificate_reserve_code',{p_requested_code:requested});
  if(error)throw error;
  $('ecId').value=data;$('ecId').dataset.reservedCode=data;
  message('تم توليد وحجز الكود في قاعدة البيانات فورًا: '+data);
 }catch(e){message('تعذر حجز الكود: '+(e?.message||String(e)),true);}
 finally{button.disabled=false;button.textContent='توليد / حجز الكود فورًا';}
}
function collectPreviewRecord(){
 return {
  publicName:$('ecName').value.trim(),courseTitle:$('ecCourse').value.trim(),
  hours:Number($('ecHours').value),startDate:$('ecStart').value,endDate:$('ecEnd').value,
  issueDate:dateNow(),certificateId:$('ecId').value.trim().toUpperCase()
 };
}
async function previewCertificate(){
 if(busy)return;
 const d=collectPreviewRecord();
 if(!d.publicName||!d.courseTitle||!d.startDate||!d.endDate||!d.issueDate||!Number.isInteger(d.hours)||d.hours<1){
  message('أكمل الاسم واسم الدورة والساعات وتواريخ التدريب والإصدار أولًا.',true);return;
 }
 if(d.startDate>d.endDate){message('تاريخ بداية التدريب يجب ألا يتجاوز تاريخ نهايته.',true);return;}
 if(typeof window.generateCertificate!=='function'||typeof window.showGenerated!=='function'){
  message('محرك المعاينة غير متاح. حدّث الصفحة وحاول مجددًا.',true);return;
 }
 const button=$('ecPreview');button.disabled=true;button.textContent='جارٍ تجهيز المعاينة…';
 try{
  if(!/^NABD-EX-[0-9]{4}-[A-Z0-9]{8}$/.test(d.certificateId)){
   d.certificateId='NABD-EX-PREVIEW-ONLY';
  }
  const canvas=await window.generateCertificate(d);
  window.showGenerated(canvas,'PREVIEW-'+(d.certificateId||'CERTIFICATE'));
  message('هذه معاينة فقط؛ لم يتم إصدار الشهادة أو تسجيلها.');
 }catch(e){message('تعذرت معاينة الشهادة: '+(e?.message||String(e)),true);}
 finally{button.disabled=false;button.textContent='معاينة الشهادة';}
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
  issue_date:dateNow(),
  certificate_id:$('ecId').value.trim().toUpperCase(),
  administrative_note:$('ecNote').value.trim()
 };
 if(!record.public_name||!record.course_title||!record.training_start_date||!record.training_end_date||!record.issue_date||!record.certificate_id||!record.administrative_note||!Number.isInteger(record.hours)||record.hours<1){
  message('يرجى إكمال جميع الحقول، بما فيها سبب/ملاحظة الإصدار الإداري.',true);return;
 }
 if(!/^NABD-EX-[0-9]{4}-[A-Z0-9]{8}$/.test(record.certificate_id)){message('صيغة الكود غير صحيحة. استخدم زر توليد / حجز الكود فورًا.',true);return;}
 if($('ecId').dataset.reservedCode!==record.certificate_id){message('يجب حجز الكود في قاعدة البيانات أولًا باستخدام زر توليد / حجز الكود فورًا.',true);return;}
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
 $('ecReserve').addEventListener('click',reserveCode);
 $('ecPreview').addEventListener('click',previewCertificate);
 $('ecStudent').addEventListener('change',()=>{const p=(getState().p||[]).find(x=>x.id===$('ecStudent').value);if(p&&p.full_name&&!$('ecName').value)$('ecName').value=p.full_name;});
 form.addEventListener('submit',e=>{e.preventDefault();issue();});
 $('ecRefresh').addEventListener('click',loadRows);
 $('ecReset').addEventListener('click',resetForm);
 loadRows();
}

// Render on the academy's approved master artwork. Never redraw or approximate the design.
function ecFit(ctx,text,max,start,min=12){
 let size=start;
 while(size>min){ctx.font='700 '+size+'px Georgia';if(ctx.measureText(String(text)).width<=max)break;size-=1;}
 return size;
}
function ecDate(value){
 if(!value)return '—';
 const [y,m,d]=String(value).split('-');
 return y&&m&&d ? d+'/'+m+'/'+y : String(value);
}
async function ecQR(text){
 const box=document.createElement('div');box.style.cssText='position:fixed;left:-99999px;top:0';document.body.appendChild(box);
 new QRCode(box,{text,width:320,height:320,correctLevel:QRCode.CorrectLevel.H});
 await new Promise(r=>setTimeout(r,100));
 const im=box.querySelector('img'),cv=box.querySelector('canvas');
 const src=im?.src||cv?.toDataURL('image/png');box.remove();
 if(!src)throw new Error('تعذر إنشاء رمز QR');
 const image=new Image();image.src=src;await image.decode();return image;
}
window.generateCertificate=async function(d){
 const template=new Image();
 template.src='assets/certificates/certificate-template.png?v=20261207-approved';
 await template.decode();
 const W=template.naturalWidth,H=template.naturalHeight;
 const c=document.createElement('canvas');c.width=W;c.height=H;
 const x=c.getContext('2d');x.drawImage(template,0,0,W,H);
 const sx=W/1536,sy=H/1024;
 x.textAlign='center';x.textBaseline='middle';x.fillStyle='#102f4b';

 // Only fill the pre-existing blank fields of the approved certificate artwork.
 let fs=ecFit(x,d.publicName,790*sx,34*sx,19*sx);
 x.font='700 '+fs+'px Georgia';x.fillText(d.publicName,768*sx,334*sy);

 fs=ecFit(x,d.courseTitle,350*sx,23*sx,14*sx);
 x.font='700 '+fs+'px Georgia';x.fillText(d.courseTitle,675*sx,477*sy);

 x.fillStyle='#18384f';x.font='600 '+(14*sx)+'px Arial';
 x.fillText(ecDate(d.startDate),455*sx,759*sy);
 x.fillText(ecDate(d.endDate),785*sx,759*sy);
 x.font='700 '+(17*sx)+'px Arial';x.fillText(String(d.hours),1122*sx,758*sy);

 // Replace the artwork's sample verification graphic with this certificate's live QR,
 // unique CODE128 barcode, issue date and identifier, confined to the existing QR panel.
 const verifyUrl=new URL('verify-certificate.html',location.href);
 verifyUrl.searchParams.set('certificate',String(d.certificateId));
 const qr=await ecQR(verifyUrl.href+'#verify');
 x.save();
 x.fillStyle='#fff';x.fillRect(1286*sx,748*sy,180*sx,224*sy);
 x.drawImage(qr,1325*sx,758*sy,100*sx,100*sy);
 if(typeof JsBarcode!=='function')throw new Error('محرك الباركود CODE128 غير متاح');
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 JsBarcode(svg,String(d.certificateId),{format:'CODE128',width:1.05,height:30,displayValue:false,margin:0,background:'#ffffff',lineColor:'#102f4b'});
 const blobUrl=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));
 try{
  const bar=new Image();bar.src=blobUrl;await bar.decode();
  x.drawImage(bar,1300*sx,862*sy,150*sx,27*sy);
 }finally{URL.revokeObjectURL(blobUrl);}
 x.fillStyle='#102f4b';x.textAlign='center';
 x.font='700 '+(10*sx)+'px Arial';x.fillText(String(d.certificateId),1376*sx,907*sy);
 x.font='600 '+(8*sx)+'px Arial';x.fillText('ISSUED '+ecDate(d.issueDate||dateNow()),1376*sx,925*sy);
 x.restore();
 return c;
};

window.nabdExceptionalCertificatesInit=init;
document.addEventListener('DOMContentLoaded',init);
const observer=new MutationObserver(()=>{if(!$('exceptionalCertificates')?.classList.contains('hidden'))init();});
document.addEventListener('DOMContentLoaded',()=>{const panel=$('exceptionalCertificates');if(panel)observer.observe(panel,{attributes:true,attributeFilter:['class']});});
})();