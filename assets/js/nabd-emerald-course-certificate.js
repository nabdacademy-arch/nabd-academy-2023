/* Emerald institutional course certificate v1. No credentials or authorization changes. */
(function(){
"use strict";
function newId(date){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Choose an issue date.");
  const bytes=crypto.getRandomValues(new Uint8Array(16));
  return "NABD-CC-"+date.slice(0,4)+"-"+Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("").toUpperCase();
}
function url(id,page){
  if(!/^(?:NABD-CC-\d{4}-[A-F0-9]{32}|NABD-EX-\d{4}-[A-Z0-9]{8})$/.test(id)) throw new Error("Invalid certificate number");
  const u=new URL("verify-certificate.html",page);u.searchParams.set("certificate",id);return u.href;
}
// Original approved artwork, with only sample fields cleared. Do not redraw.
let masterPromise;
function loadMaster(){
 if(!masterPromise)masterPromise=(async()=>{
  const image=new Image();
  image.src=new URL("assets/certificates/NABD-original-master.png",location.href).href;
  await image.decode();
  if(image.naturalWidth!==1536||image.naturalHeight!==1024)throw Error("Unexpected original artwork dimensions");
  return image;
 })().catch(e=>{masterPromise=null;throw e});
 return masterPromise;
}
function paint(c,d,qr,bar,master){
 const x=c.getContext("2d");x.scale(c.width/1536,c.height/1024);x.drawImage(master,0,0,1536,1024);
 function text(s,px,py,size,max,style="400",family="Georgia",color="#082b20",min=9){
  s=String(s??"");x.textAlign="center";x.textBaseline="middle";x.fillStyle=color;
  let n=size;for(;n>=min;n--){x.font=style+" "+n+"px "+family;if(x.measureText(s).width<=max)break;}
  if(n<min)throw Error("Certificate field exceeds original artwork space");
  x.fillText(s,px,py);
 }
 function rule(a,b,y){x.beginPath();x.moveTo(a,y);x.lineTo(b,y);x.strokeStyle="#967744";x.lineWidth=1;x.stroke();}
 text(d.publicName,821,435,62,466,"italic 700","Georgia, Arial","#805a19",21);
 text(d.courseTitle,817,574,42,548,"italic 700","Georgia, Arial","#fff0c9",16);
 text("with a total of "+d.hours+" training hours,",821,631,24,710,"400","Georgia, Arial");
 text("in accordance with the Academy’s course completion requirements.",821,657,21,710);
 text("Training period: "+d.startDate+" — "+d.endDate,821,683,18,710);
 // Real linear barcode. Place it in the cleared strip without obscuring the seal.
 x.fillStyle="#fff";x.fillRect(480,699,680,30);x.imageSmoothingEnabled=false;x.drawImage(bar,480,699,680,30);
 // Replace the sample QR with a real QR and white quiet zone.
 x.fillStyle="#fff";x.fillRect(331,741,128,128);x.drawImage(qr,343,753,104,104);x.imageSmoothingEnabled=true;
 text("Verify Certificate",395,883,15,132,"700","Arial");
 text("Scan the QR",395,903,12,132,"400","Arial");
 // Separate council approval field and founder's authorized typographic signature.
 if(d.preview)text("NABD Council",619,777,25,225,"italic 400","Georgia, Arial","#19394b");
 rule(507,731,799);
 text("رئيس المجلس العلمي الأكاديمي",619,821,16,225,"700","Arial");
 text("President of the Scientific",619,844,15,225,"700","Georgia, Arial");
 text("Academic Council",619,865,15,225,"700","Georgia, Arial");
 text(d.preview?"Sample signature":"Authorized signature",619,887,12,225,"400","Arial");
 text("M. K. S. Alrja",1107,777,30,224,"italic 400","Georgia, Arial","#19394b");
 rule(1013,1208,799);
 text("MOHAMMED K.S.ALRJA",1107,821,17,225,"700","Georgia, Arial");
 text("Founder & General Director",1107,846,15,225,"700","Georgia, Arial");
 text("المؤسس والمدير العام",1107,872,17,225,"700","Arial");
 const id=d.certificateId;
 if(id.length>27){text(id.slice(0,13),1358,781,10,190,"700","Arial");text(id.slice(13),1358,792,10,190,"700","Arial", "#082b20",7);}
 else text(id,1358,786,13,190,"700","Arial");
 text(d.issueDate,1358,858,17,172,"700","Georgia");
}
async function render(d,qrFactory,page=location.href){
  if(!Number.isInteger(d.hours)||d.hours<1||d.hours>10000)throw new Error("Invalid training hours");
  if(!d.publicName||!d.courseTitle||!/^\d{4}-\d{2}-\d{2}$/.test(d.startDate)||!/^\d{4}-\d{2}-\d{2}$/.test(d.endDate)||!/^\d{4}-\d{2}-\d{2}$/.test(d.issueDate)||d.startDate>d.endDate||d.endDate>d.issueDate)throw new Error("Invalid course certificate data");
  const verify=url(d.certificateId,page);
  const qr=await qrFactory(d.preview?"NABD PREVIEW - NOT ISSUED":verify);const bar=document.createElement("canvas");
  if(typeof window.JsBarcode!=="function")throw new Error("Barcode library unavailable");
  window.JsBarcode(bar,d.preview?"PREVIEW":d.certificateId,{format:"CODE128",displayValue:false,width:3,height:88,margin:24,background:"#ffffff",lineColor:"#000000"});
  const master=await loadMaster();
  const c=document.createElement("canvas");c.width=3072;c.height=2048;paint(c,d,qr,bar,master);
  if(d.preview){const ctx=c.getContext("2d");ctx.save();ctx.translate(900,530);ctx.rotate(-.28);ctx.fillStyle="rgba(150,20,20,.27)";ctx.textAlign="center";ctx.font="bold 92px Arial";ctx.fillText("PREVIEW — NOT ISSUED",0,0);ctx.font="bold 45px Arial";ctx.fillText("معاينة — غير صالحة",0,66);ctx.restore();}
  return c;
}
async function pdf(canvas){
  const {buildCertificatePdf}=await import("./nabd-certificate-pdf.mjs?v=1");
  const image=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("PDF conversion failed")),"image/jpeg",.95));
  return buildCertificatePdf(new Uint8Array(await image.arrayBuffer()));
}
window.NABD_EmeraldCertificate=Object.freeze({newId,url,render,pdf});
})();
