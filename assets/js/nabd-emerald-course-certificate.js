/* Emerald institutional course certificate v1. No credentials or authorization changes. */
(function(){
"use strict";
const W=1500,H=1061;
const green="#073e31",deep="#04291f",gold="#b78b42",cream="#fff9ed";
function newId(date){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Choose an issue date.");
  const bytes=crypto.getRandomValues(new Uint8Array(16));
  return "NABD-CC-"+date.slice(0,4)+"-"+Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("").toUpperCase();
}
function url(id,page){
  if(!/^(?:NABD-CC-\d{4}-[A-F0-9]{32}|NABD-EX-\d{4}-[A-Z0-9]{8})$/.test(id)) throw new Error("Invalid certificate number");
  const u=new URL("verify-certificate.html",page);u.searchParams.set("certificate",id);return u.href;
}
function paint(c,d,qr,bar){
  const x=c.getContext("2d");x.scale(c.width/W,c.height/H);
  const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,"#fffdf5");g.addColorStop(.55,cream);g.addColorStop(1,"#eee4d1");x.fillStyle=g;x.fillRect(0,0,W,H);
  function path(fn,fill,stroke,width=1){x.beginPath();fn(x);if(fill){x.fillStyle=fill;x.fill()}if(stroke){x.strokeStyle=stroke;x.lineWidth=width;x.stroke()}}
  function rule(x1,y1,x2,y2,color=gold,width=1){path(p=>{p.moveTo(x1,y1);p.lineTo(x2,y2)},null,color,width)}
  function text(s,px,py,size,color=deep,family="Georgia",weight="400",max=1000,min=14){
    s=String(s??"");x.textAlign="center";x.textBaseline="middle";x.direction="inherit";
    let n=size;do{x.font=weight+" "+n+"px "+family;if(x.measureText(s).width<=max)break;n-=1}while(n>=min);
    if(x.measureText(s).width>max)throw new Error("Certificate field too long: "+s.slice(0,20));
    x.fillStyle=color;x.fillText(s,px,py);
  }
  // Engraved frame and layered emerald ribbon.
  x.strokeStyle=gold;x.lineWidth=5;x.strokeRect(17,17,W-34,H-34);x.lineWidth=1.3;x.strokeRect(28,28,W-56,H-56);
  const ribbon=x.createLinearGradient(0,0,410,900);ribbon.addColorStop(0,deep);ribbon.addColorStop(.45,"#12624e");ribbon.addColorStop(1,deep);
  path(p=>{p.moveTo(0,0);p.lineTo(410,0);p.bezierCurveTo(325,165,265,290,318,492);p.bezierCurveTo(378,725,250,889,0,1010);p.closePath()},ribbon,gold,9);
  path(p=>{p.moveTo(0,12);p.lineTo(385,12);p.bezierCurveTo(304,192,260,317,304,494);p.bezierCurveTo(356,730,221,880,0,978)},null,"#f3d79b",2);
  // Fine guilloche, a stylized book and pulse emblem; no third-party accreditation marks.
  x.save();x.globalAlpha=.16;
  for(let i=0;i<18;i++){path(p=>{p.moveTo(0,320+i*14);p.bezierCurveTo(155,390+i*13,103,690+i*9,278,715+i*5)},null,"#d9c08c",1)}
  x.restore();
  function emblem(cx,cy,r){
    path(p=>p.arc(cx,cy,r,0,Math.PI*2),deep,gold,4);
    path(p=>p.arc(cx,cy,r-10,0,Math.PI*2),null,"#efd6a2",1.8);
    path(p=>{p.moveTo(cx-r*.55,cy+8);p.quadraticCurveTo(cx-r*.3,cy-8,cx,cy+18);p.quadraticCurveTo(cx+r*.3,cy-8,cx+r*.55,cy+8);p.lineTo(cx+r*.55,cy+r*.35);p.quadraticCurveTo(cx+r*.3,cy+r*.16,cx,cy+r*.43);p.quadraticCurveTo(cx-r*.3,cy+r*.16,cx-r*.55,cy+r*.35);p.closePath()},null,"#f2d390",3);
    path(p=>{p.moveTo(cx-r*.63,cy-r*.24);p.lineTo(cx-r*.25,cy-r*.24);p.lineTo(cx-r*.12,cy-r*.5);p.lineTo(cx+r*.04,cy-r*.02);p.lineTo(cx+r*.16,cy-r*.35);p.lineTo(cx+r*.29,cy-r*.24);p.lineTo(cx+r*.63,cy-r*.24)},null,"#f2d390",3);
  }
  emblem(166,150,79);text("NABD",166,254,56,"#f5d99f","Georgia","700",225);
  text("MEDICAL SCIENCES",166,296,15,"#fff4d8","Arial","700",250);
  // Founder attribution is distinct from the scientific council's signature.
  rule(45,403,247,403,"#c9a769",1.4);
  text("MOHAMMED.K.S.ALRJA",146,437,22,"#fff1cf","Georgia","700",250,14);
  text("Founder & General Director",146,472,16,"#f5d99f","Arial","700",250,12);
  text("المؤسس والمدير العام",146,503,20,"#fff1cf","Arial","700",245,14);
  rule(45,537,247,537,"#c9a769",1.4);
  text("EDUCATION",146,760,17,"#f5d99f","Arial","700",225);
  text("RESEARCH",146,798,17,"#f5d99f","Arial","700",225);
  text("INNOVATION",146,836,17,"#f5d99f","Arial","700",225);
  // Central content, with ample room for Arabic or English names.
  const cx=878;
  text("أكاديمية نبض للعلوم الطبية",cx,91,40,deep,"Arial","700",920);
  text("NABD Academy for Medical Sciences",cx,137,32,deep,"Georgia","700",920);
  rule(492,172,1264,172);text("EDUCATION  •  RESEARCH  •  INNOVATION",cx,199,15,"#80602d","Arial","700",900);
  text("Certificate of Completion",cx,276,64,green,"Georgia","700",1030,34);
  text("شهادة إتمام دورة تدريبية",cx,333,32,green,"Arial","700",1000);
  rule(474,365,1282,365);text("This is to certify that  |  تشهد الأكاديمية بأن",cx,405,23,deep,"Arial","400",990);
  text(d.publicName,cx,473,62,"#8a6527","Arial","700",1050,22);
  rule(502,519,1254,519);
  text("has successfully completed the course",cx,552,24,deep,"Georgia","400",970);
  path(p=>{p.moveTo(429,590);p.lineTo(1327,590);p.lineTo(1352,626);p.lineTo(1327,662);p.lineTo(429,662);p.lineTo(404,626);p.closePath()},green,gold,3);
  text(d.courseTitle,cx,626,39,"#fff1cf","Arial","700",890,18);
  text(String(d.hours)+" training hours  •  ساعة تدريبية",cx,705,25,deep,"Arial","700",900);
  text("Training period: "+d.startDate+" — "+d.endDate,cx,746,21,deep,"Arial","400",900);
  rule(430,778,1325,778);
  // QR and optional linear barcode, generated for the unique record.
  x.fillStyle="#fff";x.fillRect(363,798,146,146);x.imageSmoothingEnabled=false;x.drawImage(qr,374,809,124,124);x.imageSmoothingEnabled=true;
  text("Verify certificate",436,963,15,deep,"Arial","700",156);
  rule(545,881,863,881);text("President of the Scientific Academic Council",704,907,16,deep,"Arial","700",320,12);
  text("رئيس المجلس العلمي الأكاديمي",704,932,18,deep,"Arial","400",320);
  text("Authorized signature",704,955,13,"#80602d","Arial","400",320);
  text("Certificate ID",1165,809,16,deep,"Arial","700",510);
  text(d.certificateId,1165,839,16,deep,"Arial","700",510,12);
  x.fillStyle="#fff";x.fillRect(904,857,522,58);x.imageSmoothingEnabled=false;x.drawImage(bar,904,857,522,58);x.imageSmoothingEnabled=true;
  text("Issued: "+d.issueDate,1165,950,20,deep,"Arial","700",510);
  x.fillStyle=deep;x.fillRect(0,1000,W,61);rule(0,1000,W,1000,gold,5);
  text("NABD ACADEMY  •  EDUCATION  •  RESEARCH  •  HEALTHCARE  •  INNOVATION",750,1031,18,"#f6dca8","Arial","700",1430);
}
async function render(d,qrFactory,page=location.href){
  if(!Number.isInteger(d.hours)||d.hours<1||d.hours>10000)throw new Error("Invalid training hours");
  if(!d.publicName||!d.courseTitle||!/^\d{4}-\d{2}-\d{2}$/.test(d.startDate)||!/^\d{4}-\d{2}-\d{2}$/.test(d.endDate)||!/^\d{4}-\d{2}-\d{2}$/.test(d.issueDate)||d.startDate>d.endDate||d.endDate>d.issueDate)throw new Error("Invalid course certificate data");
  const verify=url(d.certificateId,page);
  const qr=await qrFactory(d.preview?"NABD PREVIEW - NOT ISSUED":verify);const bar=document.createElement("canvas");
  if(typeof window.JsBarcode!=="function")throw new Error("Barcode library unavailable");
  window.JsBarcode(bar,d.preview?"PREVIEW":d.certificateId,{format:"CODE128",displayValue:false,width:3,height:88,margin:24,background:"#ffffff",lineColor:"#000000"});
  const c=document.createElement("canvas");c.width=3508;c.height=2480;paint(c,d,qr,bar);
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
