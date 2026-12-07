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
 const W=2400,H=1600,navy='#09243d',navy2='#153d59',gold='#b58a43',gold2='#d9bd80',ink='#172f43',muted='#667787',paper='#fbfaf6';
 const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
 const line=(x1,y1,x2,y2,color,width=2)=>{x.beginPath();x.moveTo(x1,y1);x.lineTo(x2,y2);x.strokeStyle=color;x.lineWidth=width;x.stroke();};
 const ring=(cx,cy,r,color,width=2)=>{x.beginPath();x.arc(cx,cy,r,0,Math.PI*2);x.strokeStyle=color;x.lineWidth=width;x.stroke();};
 const seal=(cx,cy,r,large=false)=>{
  x.save();
  const metal=x.createLinearGradient(cx-r,cy-r,cx+r,cy+r);
  metal.addColorStop(0,'#f7edcf');metal.addColorStop(.32,'#d7b66e');metal.addColorStop(.58,'#fff4d8');metal.addColorStop(1,'#a9792f');
  x.beginPath();x.arc(cx,cy,r,0,Math.PI*2);x.fillStyle=navy;x.fill();
  ring(cx,cy,r-2,metal,large?9:6);ring(cx,cy,r-14,metal,2);ring(cx,cy,r-23,'#e7d5aa',1.5);
  // Engraved radial ticks and four-point stars
  for(let i=0;i<48;i++){const q=i*Math.PI/24,ri=r-19,ro=r-(i%4===0?31:25);
   line(cx+Math.cos(q)*ri,cy+Math.sin(q)*ri,cx+Math.cos(q)*ro,cy+Math.sin(q)*ro,'#d8bd83',i%4===0?2.4:1);}
  for(let i=0;i<8;i++){const q=i*Math.PI/4,rr=r*.69,px=cx+Math.cos(q)*rr,py=cy+Math.sin(q)*rr;
   x.save();x.translate(px,py);x.rotate(q);x.fillStyle=metal;x.beginPath();x.moveTo(0,-5);x.lineTo(3,0);x.lineTo(0,5);x.lineTo(-3,0);x.closePath();x.fill();x.restore();}
  // Central shield and original NABD medical identity mark
  const sw=r*.76,sh=r*.88,sx=cx-sw/2,sy=cy-sh/2;
  x.beginPath();x.moveTo(cx,sy);x.quadraticCurveTo(cx+sw*.52,sy+sh*.05,cx+sw*.48,sy+sh*.42);
  x.quadraticCurveTo(cx+sw*.38,sy+sh*.76,cx,sy+sh);x.quadraticCurveTo(cx-sw*.38,sy+sh*.76,cx-sw*.48,sy+sh*.42);
  x.quadraticCurveTo(cx-sw*.52,sy+sh*.05,cx,sy);x.closePath();x.fillStyle='#f5edda';x.fill();x.strokeStyle=metal;x.lineWidth=3;x.stroke();
  // Pulse line + medical cross, drawn as vector geometry (no emoji glyphs)
  x.beginPath();x.moveTo(cx-sw*.31,cy+2);x.lineTo(cx-sw*.17,cy+2);x.lineTo(cx-sw*.08,cy- sh*.16);
  x.lineTo(cx+sw*.02,cy+sh*.17);x.lineTo(cx+sw*.12,cy-sh*.04);x.lineTo(cx+sw*.31,cy-sh*.04);
  x.strokeStyle=navy;x.lineWidth=large?6:4;x.lineCap='round';x.lineJoin='round';x.stroke();
  x.fillStyle=gold;x.fillRect(cx-3,cy-sh*.37,6,sh*.20);x.fillRect(cx-sh*.10,cy-sh*.29,sh*.20,6);
  x.restore();
 };
 // Warm archival paper with a restrained, finely printed security texture
 x.fillStyle=paper;x.fillRect(0,0,W,H);
 const wash=x.createLinearGradient(0,0,W,H);wash.addColorStop(0,'#fffefa');wash.addColorStop(.52,'#f8f6ef');wash.addColorStop(1,'#f0ede3');
 x.fillStyle=wash;x.fillRect(32,32,W-64,H-64);
 x.save();x.globalAlpha=.11;x.strokeStyle='#b9a77e';x.lineWidth=1;
 for(let yy=105;yy<H-90;yy+=24){x.beginPath();x.moveTo(100,yy);x.lineTo(W-100,yy);x.stroke();}
 x.restore();
 // Formal double frame with tailored corner filigree
 x.strokeStyle=navy;x.lineWidth=12;x.strokeRect(26,26,W-52,H-52);
 x.strokeStyle=gold;x.lineWidth=4;x.strokeRect(54,54,W-108,H-108);
 x.strokeStyle='#d9c79e';x.lineWidth=1.5;x.strokeRect(72,72,W-144,H-144);
 for(const [cx,cy,sx,sy] of [[90,90,1,1],[W-90,90,-1,1],[90,H-90,1,-1],[W-90,H-90,-1,-1]]){
  x.save();x.translate(cx,cy);x.scale(sx,sy);x.strokeStyle=gold;x.lineWidth=3;
  x.beginPath();x.moveTo(0,105);x.bezierCurveTo(0,48,48,0,105,0);x.moveTo(16,76);x.bezierCurveTo(16,44,44,16,76,16);
  x.moveTo(0,48);x.quadraticCurveTo(24,24,48,0);x.stroke();
  x.beginPath();x.moveTo(12,12);x.lineTo(24,24);x.lineTo(12,36);x.lineTo(0,24);x.closePath();x.stroke();x.restore();
 }
 // Subtle oversized watermark emblem behind the content
 x.save();x.globalAlpha=.045;seal(2040,760,330,true);x.restore();
 // Header identity seal
 seal(245,235,137,true);
 // Wordmark and institutional descriptor
 ecText(x,'أكاديمية نبض للعلوم الطبية',1320,145,74,navy,'700','center','rtl');
 ecText(x,'NABD ACADEMY FOR MEDICAL SCIENCES',1320,220,46,navy,'700');
 ecText(x,'MEDICAL EDUCATION • RESEARCH • HUMANITY',1320,273,22,muted,'700');
 ecText(x,'تعلم • ابتكر • أحدث فرقًا',1980,145,28,navy,'700','center','rtl');
 ecText(x,'LEARN • INNOVATE • MAKE A DIFFERENCE',1980,190,17,muted,'700');
 // Fine divider with central lozenge
 line(470,330,2130,330,gold,3);x.save();x.translate(1300,330);x.rotate(Math.PI/4);x.fillStyle=gold;x.fillRect(-8,-8,16,16);x.restore();
 // Premium title cartouche
 const plaque=x.createLinearGradient(420,370,1980,540);plaque.addColorStop(0,'#071f35');plaque.addColorStop(.5,'#173e5a');plaque.addColorStop(1,'#071f35');
 ecRound(x,420,370,1560,170,18,plaque,gold,7);ecRound(x,440,390,1520,130,12,null,'#d9bd80',1.5);
 ecText(x,'شهادة إتمام دورة',1200,430,62,'#fff','700','center','rtl');
 ecText(x,'COURSE COMPLETION CERTIFICATE',1200,490,39,'#f1dfb7','700');
 // Recipient and completion statement — original text geometry preserved
 ecText(x,'تشهد أكاديمية نبض للعلوم الطبية بأن',1200,610,34,ink,'700','center','rtl');
 ecText(x,'NABD Academy for Medical Sciences certifies that',1200,660,29,muted,'400');
 const name=String(d.publicName||'').trim(),ns=ecFit(x,name,1700,88,38);
 ecText(x,name,1200,775,ns,navy,'700','center','ltr',1700);
 line(360,850,2040,850,gold,3);
 ecText(x,'قد أتم بنجاح البرنامج التدريبي التالي',1200,910,34,ink,'700','center','rtl');
 ecText(x,'has successfully completed the following training programme',1200,955,27,muted);
 // Course name panel with restrained metallic edging
 const courseBg=x.createLinearGradient(390,990,2010,1122);courseBg.addColorStop(0,'#eee1c2');courseBg.addColorStop(.5,'#fffdf6');courseBg.addColorStop(1,'#e8d8b4');
 ecRound(x,390,990,1620,132,14,courseBg,gold,4);ecRound(x,405,1005,1590,102,9,null,'#e3d2a9',1);
 const cs=ecFit(x,String(d.courseTitle||''),1450,55,28);
 ecText(x,String(d.courseTitle||''),1200,1057,cs,navy,'700','center','ltr',1450);
 // Three information columns: keep existing positions and text baselines
 line(850,1148,850,1340,'#c7b58d',2);line(1550,1148,1550,1340,'#c7b58d',2);
 ecText(x,'عدد الساعات التدريبية',560,1168,26,ink,'700','center','rtl');
 ecText(x,'TOTAL TRAINING HOURS',560,1205,20,muted,'700');
 ecText(x,String(d.hours)+' ساعة  |  '+String(d.hours)+' Hours',560,1265,35,navy,'700');
 ecText(x,'فترة التدريب',1200,1168,26,ink,'700','center','rtl');
 ecText(x,'TRAINING PERIOD',1200,1205,20,muted,'700');
 ecText(x,fmtDate(d.startDate)+'  —  '+fmtDate(d.endDate),1200,1265,30,navy,'700');
 ecText(x,'تاريخ الإصدار',1840,1168,26,ink,'700','center','rtl');
 ecText(x,'DATE OF ISSUE',1840,1205,20,muted,'700');
 ecText(x,fmtDate(d.issueDate),1840,1265,33,navy,'700');
 // Authorized director signature: name and placement are intentionally unchanged.
 line(250,1390,820,1390,navy,3);
 ecText(x,'محمد خالد العرجا',535,1430,34,navy,'700','center','rtl');
 ecText(x,'Mohammed Khaled Al Arja',535,1472,27,navy,'700');
 ecText(x,'Founder & General Director',535,1512,22,muted,'700');
 // Distinctive official embossed-style institutional seal (not a generic gradient disc)
 seal(1200,1415,108,false);
 // Per-certificate QR and machine-readable CODE128 barcode. Both encode this record's unique ID/link.
 const verifyUrl=new URL('verify-certificate.html',location.href);verifyUrl.searchParams.set('certificate',String(d.certificateId));
 const verify=verifyUrl.href+'#verify';
 const qr=await ecQR(verify);ecRound(x,1830,1350,300,220,'#fff',gold,4);x.drawImage(qr,1850,1368,170,170);
 ecText(x,'رمز التحقق',2060,1395,22,navy,'700','center','rtl');ecText(x,'VERIFY',2060,1435,22,navy,'700');
 ecText(x,String(d.certificateId),1980,1530,23,navy,'700');
 if(typeof JsBarcode!=='function')throw new Error('محرك الباركود CODE128 غير متاح. حدّث الصفحة وحاول مجددًا.');
 const barcodeSvg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 JsBarcode(barcodeSvg,String(d.certificateId),{format:'CODE128',width:1.15,height:34,displayValue:false,margin:0,background:'#fbfaf6',lineColor:'#09243d'});
 const barcodeMarkup=new XMLSerializer().serializeToString(barcodeSvg);
 const barcodeUrl=URL.createObjectURL(new Blob([barcodeMarkup],{type:'image/svg+xml;charset=utf-8'}));
 try{const barcodeImage=new Image();barcodeImage.src=barcodeUrl;await barcodeImage.decode();
  ecText(x,'CODE 128',535,1517,14,muted,'700');x.drawImage(barcodeImage,275,1525,520,39);
 }finally{URL.revokeObjectURL(barcodeUrl);}
 ecText(x,'NABD ACADEMY FOR MEDICAL SCIENCES',1200,1560,19,muted,'700');
 return c;
};

window.nabdExceptionalCertificatesInit=init;
document.addEventListener('DOMContentLoaded',init);
const observer=new MutationObserver(()=>{if(!$('exceptionalCertificates')?.classList.contains('hidden'))init();});
document.addEventListener('DOMContentLoaded',()=>{const panel=$('exceptionalCertificates');if(panel)observer.observe(panel,{attributes:true,attributeFilter:['class']});});
})();