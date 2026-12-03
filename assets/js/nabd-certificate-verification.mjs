import {loadCertificatePdf} from "./nabd-certificate-pdf.mjs?v=1";
const arDigits="٠١٢٣٤٥٦٧٨٩", faDigits="۰۱۲۳۴۵۶۷۸۹";
export function normalizeId(value){
 const id=String(value??"").trim().replace(/[٠-٩]/g,c=>String(arDigits.indexOf(c)))
  .replace(/[۰-۹]/g,c=>String(faDigits.indexOf(c))).replace(/[‐‑‒–—−]/g,"-");
 return /^[A-Za-z0-9][A-Za-z0-9_-]{2,79}$/.test(id)?id.toUpperCase():"";
}
const routes=new Set(["","index.html","academy-full.html","verify-certificate.html"]);
export function readVerificationInput(raw,pageUrl){
 const direct=normalizeId(raw);
 if(direct)return direct;
 try{
  const page=new URL(pageUrl),target=new URL(String(raw).trim());
  const directory=new URL("./",page).pathname;
  if(target.protocol!==page.protocol||target.origin!==page.origin||target.username||target.password||
      !target.pathname.startsWith(directory)||!routes.has(target.pathname.slice(directory.length)))return "";
  return normalizeId(target.searchParams.get("certificate")||target.searchParams.get("cert"));
 }catch{return ""}
}
export function classifyRecord(data,id){
 if(!Array.isArray(data))return {state:"unavailable"};
 if(!data.length)return {state:"not_found"};
 if(data.length!==1||!data[0]||normalizeId(data[0].certificate_id)!==id)return {state:"unconfirmed"};
 const row=data[0], status=String(row.status??"").trim().toLowerCase();
 if(status==="expired")return {state:"expired"};
 if(["revoked","cancelled","canceled","void","invalidated"].includes(status))return {state:"revoked"};
 if(status!=="valid")return {state:"unconfirmed"};
 const clean=v=>typeof v==="string"?v.trim().slice(0,200):"";
 const hrs=row.hours!==null&&row.hours!==""?Number(row.hours):NaN;
 return {state:"valid",record:{id,publicName:clean(row.public_name),course:clean(row.course_title||row.course),
   issue:clean(row.issue_date).slice(0,10),hours:Number.isFinite(hrs)&&hrs>=0&&hrs<=10000?hrs:null}};
}
export async function verifyFromRegister(config,id,{signal,fetcher=fetch}={}){
 if(!normalizeId(id)||normalizeId(id)!==id||!config?.supabaseUrl||!config?.supabaseAnonKey)return {state:"unavailable"};
 const endpoint=new URL("/rest/v1/rpc/verify_certificate",config.supabaseUrl);
 const response=await fetcher(endpoint,{
  method:"POST",headers:{"Content-Type":"application/json",apikey:config.supabaseAnonKey},
  credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",redirect:"error",signal,
  body:JSON.stringify({input_certificate_id:id})
 });
 if(!response.ok)return {state:"unavailable"};
 return classifyRecord(await response.json(),id);
}
const messages={
 ar:{
  idle:["","ستظهر نتيجة التحقّق هنا."],pending:["جارٍ التحقّق","يتم الاستعلام من سجل الأكاديمية."],
  invalid:["الرقم غير واضح","أدخل الرقم كما هو مطبوع، أو الصق رابط تحقق صادرًا عن موقع نبض."],
  valid:["شهادة صالحة بحسب سجل نبض","طابق التفاصيل التالية مع الشهادة التي بحوزتك."],
  revoked:["الشهادة ملغاة","السجل لا يعتبر هذه الشهادة صالحة حاليًا."],
  expired:["انتهت صلاحية الشهادة","السجل لا يعتبر هذه الشهادة صالحة حاليًا."],
  not_found:["الشهادة غير موجودة في السجل","تأكد من الرقم وأعد المحاولة. إذا استمرّت النتيجة، راجع الأكاديمية."],
  unconfirmed:["لا يمكن تأكيد الحالة","السجل لم يرجع حالة صالحة قابلة للتأكيد. تواصل مع الأكاديمية."],
  unavailable:["تعذّر الاتصال بسجل الشهادات","هذا لا يعني أن الشهادة مرفوضة. جرّب مجددًا عند توفر الاتصال."],
  id:"رقم الشهادة",name:"الاسم المنشور",course:"المساق",issue:"تاريخ الإصدار",hours:"الساعات",copied:"نُسخ رابط التحقّق.",pdfBusy:"جارٍ تجهيز الشهادة…",pdfMissing:"لا توجد نسخة قابلة للتنزيل لهذا الرقم. تواصل مع الأكاديمية للحصول عليها.",pdfError:"تعذّر تنزيل الشهادة. حاول مرة أخرى.",pdfDone:"تم تجهيز ملف الشهادة للتنزيل."
 },
 en:{
  idle:["","Your verification result will appear here."],pending:["Checking","Looking up the academy’s certificate register."],
  invalid:["Check the certificate ID","Enter the printed ID or paste a verification link from the NABD website."],
  valid:["Valid in the NABD register","Compare these details with the certificate you received."],
  revoked:["Certificate revoked","The register no longer treats this certificate as valid."],
  expired:["Certificate expired","The register no longer treats this certificate as valid."],
  not_found:["Certificate not found","Check the ID and try again. Contact NABD if this result persists."],
  unconfirmed:["Status could not be confirmed","The register did not return a confirmed valid status. Contact NABD."],
  unavailable:["Register unavailable","This does not mean the certificate is invalid. Try again when the connection is available."],
  id:"Certificate ID",name:"Published name",course:"Course",issue:"Issue date",hours:"Study hours",copied:"Verification link copied.",pdfBusy:"Preparing the certificate…",pdfMissing:"No downloadable copy is available for this ID. Contact the academy for a copy.",pdfError:"Could not download the certificate. Please try again.",pdfDone:"The certificate file is ready to download."
 }
};
function boot(){
 const $=id=>document.getElementById(id),form=$("verifyForm"),input=$("certificateId"),button=$("cv-verify");
 const box=$("verifyResult"),share=$("cv-share"),urlInput=$("cv-share-url"),copyStatus=$("cv-copy-status"),shareLabel=$("cv-share-label");
 const pdfButton=$("cv-pdf"),pdfStatus=$("cv-pdf-status");
 let lang="ar",current={state:"idle"},active,downloading,pdfMessage;
 function renderPdfStatus(){pdfButton.disabled=Boolean(downloading);pdfStatus.textContent=messages[lang][pdfMessage]||"";}
 function clearDownload(){downloading?.abort();downloading=undefined;pdfMessage=undefined;renderPdfStatus();}
 try{if(localStorage.getItem("nabd_lang")==="en")lang="en"}catch{}
 function el(tag,value){const item=document.createElement(tag);item.textContent=value;return item;}
 function formatDate(value){if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return "";
  const d=new Date(value+"T00:00:00Z");return Number.isNaN(+d)?"":
   new Intl.DateTimeFormat(lang,{year:"numeric",month:"short",day:"numeric",timeZone:"UTC",calendar:"gregory"}).format(d);
 }
 function render(){
  const strings=messages[lang], [headline,description]=strings[current.state];
  box.dataset.state=current.state;box.replaceChildren();
  if(headline)box.append(el("strong",headline));
  box.append(el("p",description));share.hidden=true;
  if(current.state!=="valid"){urlInput.hidden=true;shareLabel.hidden=true;copyStatus.textContent="";return;}
  const hit=current.record,details=document.createElement("dl");
  for(const [key,val] of [["id",hit.id],["name",hit.publicName],["course",hit.course],["issue",formatDate(hit.issue)],["hours",hit.hours===null?"":new Intl.NumberFormat(lang).format(hit.hours)]]){
   if(!val)continue;
   const line=document.createElement("div"),value=el("dd",val);
   value.dir=key==="id"?"ltr":"auto";line.append(el("dt",strings[key]),value);details.append(line);
  }
  box.append(details);share.hidden=false;
  const link=new URL("verify-certificate.html",location.href);
  link.searchParams.set("certificate",hit.id);urlInput.value=link.href;
 }
 function applyLanguage(){
  document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";
  document.title=lang==="ar"?"التحقق من الشهادات | أكاديمية نبض":"Certificate Verification | NABD Academy";
  document.querySelectorAll("[data-ar][data-en]").forEach(n=>n.textContent=n.dataset[lang]);
  const toggle=$("cv-lang");toggle.textContent=lang==="ar"?"EN":"ع";toggle.lang=lang==="ar"?"en":"ar";
  toggle.setAttribute("aria-label",lang==="ar"?"English":"العربية");copyStatus.textContent="";render();renderPdfStatus();
 }
 $("cv-lang").addEventListener("click",()=>{
  lang=lang==="ar"?"en":"ar";try{localStorage.setItem("nabd_lang",lang);const h=localStorage.getItem("nabdCompactHomeLanguage");
   if(!h||h==="ar"||h==="en")localStorage.setItem("nabdCompactHomeLanguage",lang);}catch{}applyLanguage();
 });
 async function run(raw){
  clearDownload();active?.abort();
  const id=readVerificationInput(raw,location.href);
  if(!id){active=undefined;current={state:"invalid"};render();return;}
  input.value=id;
  const controller=new AbortController();active=controller;current={state:"pending"};render();
  const timer=setTimeout(()=>controller.abort(),10000);
  try{
   const result=await verifyFromRegister(window.NABD_CONFIG,id,{signal:controller.signal});
   if(active===controller)current=result;
  }catch{if(active===controller)current={state:"unavailable"};}
  finally{clearTimeout(timer);if(active===controller){active=undefined;render();}}
 }
 form.addEventListener("submit",e=>{e.preventDefault();void run(input.value)});
 input.addEventListener("input",()=>{clearDownload();active?.abort();active=undefined;current={state:"idle"};render();});
 $("cv-copy").addEventListener("click",async()=>{
  if(current.state!=="valid")return;
  const url=urlInput.value;
  try{await navigator.clipboard.writeText(url);if(current.state==="valid"&&urlInput.value===url)copyStatus.textContent=messages[lang].copied;}
  catch{if(current.state==="valid"&&urlInput.value===url){urlInput.hidden=false;shareLabel.hidden=false;urlInput.focus();urlInput.select();}}
 });
 pdfButton.addEventListener("click",async()=>{
  if(current.state!=="valid"||downloading)return;
  const id=current.record.id,controller=new AbortController();downloading=controller;
  const isCurrent=()=>downloading===controller&&current.state==="valid"&&current.record.id===id;
  pdfMessage="pdfBusy";renderPdfStatus();
  const timer=setTimeout(()=>controller.abort(),15000);
  try{
   const fresh=await verifyFromRegister(window.NABD_CONFIG,id,{signal:controller.signal});
   if(!isCurrent())return;
   if(fresh.state==="unavailable")throw new Error("Register unavailable");
   if(fresh.state!=="valid"){current=fresh;pdfMessage=undefined;render();return;}
   const pdf=await loadCertificatePdf(id,location.href,{signal:controller.signal});
   if(!isCurrent())return;
   if(!pdf){pdfMessage="pdfMissing";return;}
   const url=URL.createObjectURL(pdf),link=document.createElement("a");
   link.href=url;link.download=id+".pdf";link.hidden=true;document.body.append(link);
   link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);pdfMessage="pdfDone";
  }catch{if(isCurrent())pdfMessage="pdfError";}
  finally{clearTimeout(timer);if(downloading===controller){downloading=undefined;renderPdfStatus();}}
 });
 applyLanguage();
 button.disabled=false;
 const params=new URLSearchParams(location.search);
 const id=params.get("certificate")||params.get("cert");if(id)void run(id);
}
if(typeof document!=="undefined")boot();
