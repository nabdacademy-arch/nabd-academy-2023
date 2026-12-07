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
  issueDate:$('ecDate').value,certificateId:$('ecId').value.trim().toUpperCase()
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
  issue_date:$('ecDate').value,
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

// Premium bilingual certificate renderer: all variable text is drawn at runtime.
// No fixed PNG template, pre-baked recipient name, sample QR, or overlapping labels.
function ecFit(ctx,text,max,start,min=18){
 let size=start;
 while(size>min){ctx.font='700 '+size+'px Georgia, "Noto Naskh Arabic", serif';if(ctx.measureText(text).width<=max)break;size-=2;}
 return size;
}
function ecRound(ctx,x,y,w,h,r,fill,stroke,line=2){
 ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke();}
}
function ecText(ctx,text,x,y,size,color,weight='400',align='center',dir='ltr',maxWidth){
 ctx.save();ctx.fillStyle=color;ctx.font=weight+' '+size+'px Georgia, "Noto Naskh Arabic", serif';ctx.textAlign=align;ctx.textBaseline='middle';
 if('direction' in ctx)ctx.direction=dir;
 if(maxWidth)ctx.fillText(String(text),x,y,maxWidth);else ctx.fillText(String(text),x,y);
 ctx.restore();
}
function ecLine(ctx,x1,y1,x2,y2,color,width=2){
 ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
async function ecQR(text){
 const box=document.createElement('div');box.style.cssText='position:fixed;left:-99999px;top:0';document.body.appendChild(box);
 new QRCode(box,{text,width:320,height:320,correctLevel:QRCode.CorrectLevel.H});
 await new Promise(r=>setTimeout(r,100));
 const im=box.querySelector('img'),cv=box.querySelector('canvas');
 let src=im?.src||cv?.toDataURL('image/png');box.remove();
 if(!src)throw new Error('تعذر إنشاء رمز QR');
 const image=new Image();image.src=src;await image.decode();return image;
}
window.generateCertificate=async function(d){
 const W=2400,H=1600,navy='#082844',navy2='#123b5b',gold='#bd8b2f',gold2='#e3c57b',ink='#102b45',muted='#526477',paper='#fbfaf6';
 const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
 // Paper and restrained institutional frame
 x.fillStyle=paper;x.fillRect(0,0,W,H);
 const bg=x.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#ffffff');bg.addColorStop(1,'#f3f0e7');x.fillStyle=bg;x.fillRect(30,30,W-60,H-60);
 x.fillStyle=navy;x.fillRect(0,0,W,34);x.fillRect(0,H-34,W,34);x.fillRect(0,0,34,H);x.fillRect(W-34,0,34,H);
 x.strokeStyle=gold;x.lineWidth=8;x.strokeRect(58,58,W-116,H-116);x.strokeStyle=gold2;x.lineWidth=2;x.strokeRect(78,78,W-156,H-156);
 // Corner ornaments
 for(const [cx,cy,sx,sy] of [[88,88,1,1],[W-88,88,-1,1],[88,H-88,1,-1],[W-88,H-88,-1,-1]]){
  x.save();x.translate(cx,cy);x.scale(sx,sy);x.strokeStyle=gold;x.lineWidth=5;x.beginPath();x.moveTo(0,75);x.lineTo(0,0);x.lineTo(75,0);x.moveTo(12,55);x.lineTo(55,12);x.stroke();x.restore();
 }
 // Soft watermark arcs, deliberately subtle
 x.save();x.globalAlpha=.08;x.strokeStyle=navy2;x.lineWidth=3;
 for(let i=0;i<8;i++){x.beginPath();x.arc(2060,340,170+i*28,Math.PI*.25,Math.PI*1.45);x.stroke();}
 x.restore();
 // Header seal
 const g=x.createRadialGradient(245,245,30,245,245,148);g.addColorStop(0,'#fff');g.addColorStop(.78,'#f3e8c9');g.addColorStop(1,'#c99b42');
 x.beginPath();x.arc(245,245,148,0,Math.PI*2);x.fillStyle=g;x.fill();x.strokeStyle=gold;x.lineWidth=10;x.stroke();
 x.beginPath();x.arc(245,245,126,0,Math.PI*2);x.strokeStyle=navy;x.lineWidth=4;x.stroke();
 ecText(x,'NABD',245,185,47,navy,'700');ecText(x,'✚',245,240,60,gold,'700');
 ecText(x,'ACADEMY',245,300,34,navy,'700');ecText(x,'MEDICAL SCIENCES',245,340,19,navy,'700');
 // Brand header
 ecText(x,'أكاديمية نبض للعلوم الطبية',1320,150,76,navy,'700','center','rtl');
 ecText(x,'NABD ACADEMY FOR MEDICAL SCIENCES',1320,225,48,navy,'700');
 ecText(x,'Medical Education for a Brighter Tomorrow',1320,280,28,muted,'400');
 ecLine(x,500,330,2110,330,gold,4);
 ecText(x,'تعلم • ابتكر • أحدث فرقًا',1970,150,31,navy,'700','center','rtl');
 ecText(x,'LEARN • INNOVATE • MAKE A DIFFERENCE',1970,198,19,muted,'700');
 // Main title plaque
 const plaque=x.createLinearGradient(450,370,1950,500);plaque.addColorStop(0,navy);plaque.addColorStop(.5,navy2);plaque.addColorStop(1,navy);
 ecRound(x,420,370,1560,170,32,plaque,gold,8);ecRound(x,440,390,1520,130,24,null,gold2,2);
 ecText(x,'شهادة إتمام دورة',1200,430,62,'#fff','700','center','rtl');
 ecText(x,'COURSE COMPLETION CERTIFICATE',1200,490,39,'#f6e7bf','700');
 // Intro and recipient
 ecText(x,'تشهد أكاديمية نبض للعلوم الطبية بأن',1200,610,34,ink,'700','center','rtl');
 ecText(x,'NABD Academy for Medical Sciences certifies that',1200,660,29,muted,'400');
 const name=String(d.publicName||'').trim();const ns=ecFit(x,name,1700,88,38);
 ecText(x,name,1200,775,ns,navy,'700','center','ltr',1700);
 ecLine(x,360,850,2040,850,gold,3);
 ecText(x,'قد أتم بنجاح البرنامج التدريبي التالي',1200,910,34,ink,'700','center','rtl');
 ecText(x,'has successfully completed the following training programme',1200,955,27,muted);
 // Course title panel
 const courseBg=x.createLinearGradient(390,1000,2010,1110);courseBg.addColorStop(0,'#f0dfb4');courseBg.addColorStop(.5,'#fff8e7');courseBg.addColorStop(1,'#ead39d');
 ecRound(x,390,990,1620,132,20,courseBg,gold,5);
 const cs=ecFit(x,String(d.courseTitle||''),1450,55,28);
 ecText(x,String(d.courseTitle||''),1200,1057,cs,navy,'700','center','ltr',1450);
 // Three aligned metadata columns
 const colY=1190,cols=[560,1200,1840];
 ecLine(x,850,1148,850,1340,gold,2);ecLine(x,1550,1148,1550,1340,gold,2);
 ecText(x,'عدد الساعات التدريبية',560,1168,26,ink,'700','center','rtl');
 ecText(x,'TOTAL TRAINING HOURS',560,1205,20,muted,'700');
 ecText(x,String(d.hours)+' ساعة  |  '+String(d.hours)+' Hours',560,1265,35,navy,'700');
 ecText(x,'فترة التدريب',1200,1168,26,ink,'700','center','rtl');
 ecText(x,'TRAINING PERIOD',1200,1205,20,muted,'700');
 ecText(x,fmtDate(d.startDate)+'  —  '+fmtDate(d.endDate),1200,1265,30,navy,'700');
 ecText(x,'تاريخ الإصدار',1840,1168,26,ink,'700','center','rtl');
 ecText(x,'DATE OF ISSUE',1840,1205,20,muted,'700');
 ecText(x,fmtDate(d.issueDate),1840,1265,33,navy,'700');
 // Authorized director signature: retain Mohammed Khaled Al Arja only.
 ecLine(x,250,1390,820,1390,navy,3);
 ecText(x,'محمد خالد العرجا',535,1430,34,navy,'700','center','rtl');
 ecText(x,'Mohammed Khaled Al Arja',535,1472,27,navy,'700');
 ecText(x,'Founder & General Director',535,1512,22,muted,'700');
 // Official academy seal
 const sg=x.createRadialGradient(1200,1415,20,1200,1415,112);sg.addColorStop(0,'#f7e8b8');sg.addColorStop(.75,'#d6ad55');sg.addColorStop(1,'#9c6d1e');
 x.beginPath();x.arc(1200,1415,108,0,Math.PI*2);x.fillStyle=sg;x.fill();x.strokeStyle=gold;x.lineWidth=8;x.stroke();
 x.beginPath();x.arc(1200,1415,88,0,Math.PI*2);x.strokeStyle=navy;x.lineWidth=3;x.stroke();
 ecText(x,'NABD',1200,1380,31,navy,'700');ecText(x,'✚',1200,1420,43,navy,'700');ecText(x,'NABD ACADEMY',1200,1460,16,navy,'700');
 // QR is generated from the real verification route, never a decorative placeholder.
 const verify=location.origin+location.pathname+'?cert='+encodeURIComponent(d.certificateId)+'#verify';
 const qr=await ecQR(verify);ecRound(x,1830,1350,300,220,'#fff',gold,5);x.drawImage(qr,1850,1368,170,170);
 ecText(x,'رمز التحقق',2060,1395,22,navy,'700','center','rtl');ecText(x,'VERIFY',2060,1435,22,navy,'700');
 ecText(x,String(d.certificateId),1980,1530,23,navy,'700');
 ecText(x,'NABD ACADEMY FOR MEDICAL SCIENCES',1200,1560,19,muted,'700');
 return c;
};

window.nabdExceptionalCertificatesInit=init;
document.addEventListener('DOMContentLoaded',init);
const observer=new MutationObserver(()=>{if(!$('exceptionalCertificates')?.classList.contains('hidden'))init();});
document.addEventListener('DOMContentLoaded',()=>{const panel=$('exceptionalCertificates');if(panel)observer.observe(panel,{attributes:true,attributeFilter:['class']});});
})();