/* Scripted practice; no account, transcript storage, or academy audio uploads. */
(function(){
"use strict";
const host=document.getElementById("lingua-dialogue-app"), data=window.NABDLinguaDialogues;
const locales=window.NABDLinguaCurriculum?.locales;
if(!host||!data||!locales)return;
const {scenes,scripts}=data;
const preferred=()=>new URLSearchParams(location.search).get("course");
let code=Object.hasOwn(scripts,preferred())?preferred():"en", scene=0, replies=[], draft="", modelOpen=false, recognition=null, timer=null, statusCode="";
let input, hint, mic, send, status, log, closing;
const t=(ar,en)=>document.documentElement.lang==="en"?en:ar;
const current=()=>scenes[scene], script=()=>scripts[code][scene], locale=()=>locales.find(l=>l[0]===code)[3];
const messages={
 listening:["عم بسمعك… تكلّم الآن.","Listening… speak now."],
 captured:["راجع النص وعدّله إذا لزم، ثم اضغط إرسال.","Check or edit the transcript, then press Send."],
 denied:["لم يُسمح بالمايك. يمكنك متابعة الحوار كتابة.","Microphone access was not granted. You can keep chatting by typing."],
 noSpeech:["لم يصل كلام واضح. جرّب مجددًا أو استخدم الكتابة.","No clear speech was detected. Try again or keep typing."],
 micError:["تعذّر تحويل الصوت إلى نص. جرّب الكتابة.","Speech could not be transcribed. Try typing instead."],
 unsupported:["المايك غير متاح في هذا المتصفح. المحادثة الكتابية متاحة.","Microphone transcription is unavailable in this browser. Text chat still works."],
 canceled:["توقّف الاستماع.","Stopped listening."],
 audio:["لم تتوفر قراءة الصوت لهذه اللغة على جهازك.","Audio playback was unavailable for this language on this device."],
 complete:["أنهيت هذا الموقف. أعده أو انتقل لموقف آخر.","Scenario complete. Repeat it or choose another."]
};
function el(tag,value,klass){
 const n=document.createElement(tag);if(value!==undefined)n.textContent=value;if(klass)n.className=klass;return n;
}
function btn(label,action,klass="dialogue-btn"){
 const n=el("button",label,klass);n.type="button";n.addEventListener("click",action);return n;
}
function setStatus(key){
 statusCode=key;
 if(status)status.textContent=key?t(...messages[key]):"";
}
function updateControls(){
 const busy=Boolean(recognition);
 if(input)input.readOnly=busy;
 if(send)send.disabled=busy;
 if(mic){
  mic.textContent=busy?t("إلغاء الاستماع","Cancel listening"):t("تكلّم بالمايك","Use microphone");
 }
}
function stopListening(){
 const old=recognition;recognition=null;clearTimeout(timer);timer=null;
 if(old)try{old.abort();}catch{}
 updateControls();
}
function stopAudio(){try{window.speechSynthesis?.cancel();}catch{}}
function speak(value){
 stopListening();stopAudio();setStatus("");
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){setStatus("audio");return;}
 try{
  const speech=new SpeechSynthesisUtterance(value), currentLocale=locale();
  speech.lang=currentLocale;speech.rate=.86;
  const voices=window.speechSynthesis.getVoices?.()||[];
  const voice=voices.find(v=>v.lang.toLowerCase()===currentLocale.toLowerCase())||
   voices.find(v=>v.lang.toLowerCase().split("-")[0]===code);
  if(voice)speech.voice=voice;
  speech.onerror=e=>{if(e.error!=="interrupted"&&e.error!=="canceled")setStatus("audio");};
  window.speechSynthesis.speak(speech);
 }catch{setStatus("audio");}
}
function microphone(){
 if(recognition){stopListening();setStatus("canceled");return;}
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Speech){setStatus("unsupported");return;}
 stopAudio();
 let r;
 try{r=new Speech();}catch{setStatus("micError");return;}
 recognition=r;
 const finish=key=>{if(recognition!==r)return;stopListening();setStatus(key);};
 r.lang=locale();r.continuous=false;r.interimResults=false;r.maxAlternatives=1;
 r.onresult=e=>{
  if(recognition!==r)return;
  const reading=String(e.results[e.resultIndex||0]?.[0]?.transcript||"").trim().slice(0,320);
  if(!reading){finish("noSpeech");return;}
  draft=reading;input.value=draft;finish("captured");input.focus({preventScroll:true});
 };
 r.onnomatch=()=>finish("noSpeech");
 r.onerror=e=>finish(e.error==="not-allowed"||e.error==="service-not-allowed"?"denied":e.error==="no-speech"?"noSpeech":"micError");
 r.onend=()=>finish("noSpeech");
 try{
  r.start();setStatus("listening");updateControls();
  timer=setTimeout(()=>finish("noSpeech"),15000);
 }catch{finish("micError");}
}
function phrase(tag,value,kind){
 const n=el(tag,value,kind);n.lang=code;n.dir="auto";return n;
}
function bubble(kind,value){
 const n=el("li",undefined,"dialogue-message dialogue-"+kind);
 const label=kind==="partner"?t("شريك التدريب","Practice partner"):kind==="learner"?t("أنت","You"):t("مثال على الرد","Example reply");
 n.append(el("strong",label,"dialogue-speaker"),phrase("p",value));
 if(kind!=="learner")n.append(btn(t("استمع","Listen"),()=>speak(value),"dialogue-btn dialogue-audio"));
 return n;
}
function reset(nextCode=code,nextScene=scene){
 stopListening();stopAudio();code=nextCode;scene=nextScene;replies=[];modelOpen=false;draft="";statusCode="";render();
}
function selectField(label,entries,value,change){
 const box=el("label",label), select=el("select");
 for(const [key,name] of entries){const option=el("option",name);option.value=key;select.append(option);}
 select.value=value;select.addEventListener("change",()=>{change(select.value);host.querySelectorAll("select")[label===t("اللغة","Language")?0:1]?.focus();});
 box.append(select);return box;
}
function render(){
 const turns=script(), max=turns.length-1, done=replies.length===max;
 const controls=el("div",undefined,"dialogue-controls");
 controls.append(selectField(t("اللغة","Language"),locales.map(([key,name])=>[key,name]),code,next=>reset(next,scene)),
  selectField(t("الموقف","Scenario"),scenes.map((s,i)=>[String(i),t(...s.label)]),String(scene),next=>reset(code,Number(next))));
 controls.append(btn(t("ابدأ من جديد","Restart"),()=>{reset();input?.focus();}));
 log=el("ol",undefined,"dialogue-log");
 log.tabIndex=0;log.setAttribute("aria-label",t("سجل المحادثة","Conversation transcript"));
 for(let i=0;i<=replies.length;i++){
  log.append(bubble("partner",i===max?turns[max]:turns[i][0]));
  if(i<replies.length)log.append(bubble("learner",replies[i]),bubble("model",turns[i][1]));
 }
 const contents=el("div",undefined,"dialogue-body"), feedback=el("div",undefined,"dialogue-composer");
 feedback.append(el("p",t(...current().role),"dialogue-role"));
 input=null;mic=null;send=null;hint=null;closing=null;
 if(done){
  closing=el("p",t(...messages.complete),"dialogue-task");closing.tabIndex=-1;
  feedback.append(closing,btn(t("الموقف التالي","Next scenario"),()=>{reset(code,(scene+1)%scenes.length);input.focus();}));
 }else{
  const step=replies.length;
  const task=el("p",t(...current().steps[step]),"dialogue-task");task.id="dialogue-task";
  feedback.append(el("p",t("الدور","Turn")+" "+(step+1)+" / "+max,"dialogue-turn"),task);
  hint=el("details",undefined,"dialogue-hint");hint.open=modelOpen;
  const disclosure=hint;
  disclosure.addEventListener("toggle",()=>{if(hint===disclosure)modelOpen=disclosure.open;});
  const sample=turns[step][1];
  hint.append(el("summary",t("أحتاج مثالًا","Show an example")),phrase("p",sample),btn(t("استمع للمثال","Listen to example"),()=>speak(sample)));
  feedback.append(hint);
  const form=el("form",undefined,"dialogue-form"), label=el("label",t("ردّك","Your reply"));
  input=el("input");input.type="text";input.maxLength=320;input.required=true;input.autocomplete="off";
  input.lang=code;input.dir="auto";input.value=draft;input.setAttribute("aria-describedby","dialogue-task");
  input.addEventListener("input",()=>{draft=input.value;});
  label.append(input);
  const actions=el("div",undefined,"dialogue-actions");
  mic=btn(t("تكلّم بالمايك","Use microphone"),microphone);
  mic.setAttribute("aria-describedby","dialogue-privacy");
  if(!window.SpeechRecognition&&!window.webkitSpeechRecognition)mic.disabled=true;
  send=el("button",t("إرسال","Send"),"dialogue-btn dialogue-send");send.type="submit";
  actions.append(send,mic);form.append(label,actions);
  form.addEventListener("submit",e=>{
   e.preventDefault();const value=input.value.trim();if(!value||recognition)return;
   stopAudio();replies.push(value);draft="";modelOpen=false;statusCode="";render();
   log.scrollTop=log.scrollHeight;(input||closing).focus({preventScroll:true});
   live.textContent=log.lastElementChild.querySelector("p").textContent;
   live.lang=code;
  });
  feedback.append(form);
 }
 status=el("p",undefined,"dialogue-status");status.setAttribute("role","status");feedback.append(status);
 const privacy=el("p",t("هذا حوار تدريبي بردود معدّة مسبقًا. نبض لا يحفظ محادثتك أو تسجيلاتك. عند تشغيل المايك قد يرسل متصفحك الصوت إلى خدمة التعرّف على الكلام لتحويله إلى نص.",
 "This is a scripted practice conversation. NABD does not save your chats or recordings. If you turn on the microphone, your browser may send audio to its speech service for transcription."),"dialogue-privacy");
 privacy.id="dialogue-privacy";
 if(!window.SpeechRecognition&&!window.webkitSpeechRecognition&&!done){
  const note=el("p",t(...messages.unsupported),"dialogue-privacy dialogue-mic-note");feedback.append(note);
 }
 contents.append(log,feedback);host.replaceChildren(controls,contents,privacy,live);setStatus(statusCode);updateControls();
}
const live=el("span",undefined,"dialogue-sr");live.setAttribute("aria-live","polite");live.setAttribute("aria-atomic","true");
document.addEventListener("click",e=>{
 if(!e.target.closest("[data-dialogue-entry]"))return;
 const next=e.target.closest("[data-dialogue-entry]").dataset.dialogueEntry||preferred();
 if(Object.hasOwn(scripts,next)&&next!==code)reset(next,scene);
});
window.addEventListener("pagehide",()=>{stopListening();stopAudio();setStatus("");});
new MutationObserver(()=>{stopListening();setStatus("");render();}).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
render();
})();
