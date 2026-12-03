/* Old academy pages hosted the public verifier. Keep previously printed QR links working. */
(()=>{
 "use strict";
 function openVerifier(id){
  const target=new URL("verify-certificate.html",location.href);
  const value=String(id??"").trim();
  if(value && value.length<=80)target.searchParams.set("certificate",value);
  location.replace(target.href);
 }
 function readLegacyLink(){
  const params=new URLSearchParams(location.search);
  const id=params.get("certificate")||params.get("cert");
  if(location.hash==="#verify"||(!location.hash&&id))openVerifier(id);
 }
 readLegacyLink();
 window.addEventListener("hashchange",readLegacyLink);
 document.addEventListener("submit",event=>{
  if(event.target?.id!=="verifyForm")return;
  event.preventDefault();event.stopImmediatePropagation();
  openVerifier(document.getElementById("certificateId")?.value);
 },true);
})();
