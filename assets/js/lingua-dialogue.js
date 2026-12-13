/* Scripted practice; no account, transcript storage, or academy audio uploads. */
(function(){
"use strict";
const host=document.getElementById("lingua-dialogue-app"), data=window.NABDLinguaDialogueCatalog;
if(!host||!data)return;
const {scenes,locales,lookup,chapters,dialogue,find}=data;
const urlParams=()=>new URLSearchParams(location.search);
const preferred=()=>urlParams().get("course");
const known=value=>locales.some(l=>l[0]===value);
const requested=urlParams().get("chatLang");
let code=known(requested)?requested:known(preferred())?preferred():"en";
let scene=lookup.get(urlParams().get("scenario"))??lookup.get("cafe");
let replies=[], draft="", modelOpen=false, recognition=null, timer=null, statusCode="";
let catalogOpen=false, term="", chapter="", page=0;
const perPage=8;
let input, hint, mic, send, status, log, closing;
const t=(ar,en)=>document.documentElement.lang==="en"?en:ar;
const current=()=>scenes[scene], script=()=>dialogue(current(),code), locale=()=>locales.find(l=>l[0]===code)[3];
const number=value=>new Intl.NumberFormat(t("ar-u-nu-arab","en"),{useGrouping:false}).format(value);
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
function rememberRoute(){
 try{
  const url=new URL(location.href);url.searchParams.set("scenario",current().id);url.searchParams.set("chatLang",code);
  history.replaceState(null,"",url);
 }catch{}
}
function reset(nextCode=code,nextScene=scene){
 stopListening();stopAudio();code=nextCode;scene=nextScene;replies=[];modelOpen=false;draft="";statusCode="";
 live.textContent="";rememberRoute();render();
}
function openScene(index){
 if(index!==scene)reset(code,index);
 const title=host.querySelector(".dialogue-current");
 title?.focus({preventScroll:true});title?.scrollIntoView({block:"nearest"});
}
function selectField(label,entries,value,change){
 const box=el("label",label), select=el("select");
 for(const [key,name] of entries){const option=el("option",name);option.value=key;select.append(option);}
 select.value=value;select.addEventListener("change",()=>change(select.value));
 box.append(select);return box;
}
function directory(){
 const panel=el("details",undefined,"dialogue-directory");panel.open=catalogOpen;
 panel.addEventListener("toggle",()=>{if(panel.isConnected)catalogOpen=panel.open;});
 panel.append(el("summary",t("دليل المواقف · ","Scenario directory · ")+number(scenes.length)));
 const filters=el("div",undefined,"dialogue-controls");
 const label=el("label",t("ابحث بالاسم أو الرقم","Search by name or number")), box=el("input");
 box.type="search";box.value=term;box.maxLength=100;label.append(box);
 filters.append(label,selectField(t("الموضوع","Topic"),[["",t("كل المواضيع","All topics")],...chapters.map(c=>[c.id,t(c.ar,c.en)])],chapter,value=>{chapter=value;page=0;draw();}));
 const count=el("p",undefined,"dialogue-result-count");count.setAttribute("role","status");
 const rows=el("div",undefined,"dialogue-results"), nav=el("div",undefined,"dialogue-page-nav");
 panel.append(filters,count,rows,nav);
 function draw(focus){
  const results=find(term,chapter,code);
  const last=Math.max(0,Math.ceil(results.length/perPage)-1);page=Math.min(page,last);
  rows.replaceChildren();nav.replaceChildren();
  count.textContent=results.length?t("عدد النتائج: ","Results: ")+number(results.length):t("لا نتائج. جرّب كلمة أخرى أو أزل تصفية الموضوع.","No results. Try another search or clear the topic.");
  for(const item of results.slice(page*perPage,(page+1)*perPage)){
   const action=btn(t(...item.label),()=>openScene(lookup.get(item.id)));
   action.prepend(el("span",number(item.serial),"dialogue-number"));
   if(item.id===current().id)action.setAttribute("aria-current","true");
   rows.append(action);
  }
  if(last>0){
   const prev=btn(t("الصفحة السابقة","Previous page"),()=>{page--;draw("prev");});
   const next=btn(t("الصفحة التالية","Next page"),()=>{page++;draw("next");});
   prev.disabled=page===0;next.disabled=page===last;
   nav.append(prev,el("span",number(page+1)+" / "+number(last+1)),next);
   if(focus)(focus==="prev"&&!prev.disabled||next.disabled?prev:next).focus();
  }
 }
 box.addEventListener("input",()=>{term=box.value;page=0;draw();});
 draw();
 return panel;
}
function render(){
 const turns=script(), max=turns.length-1, done=replies.length===max;
 const controls=el("div",undefined,"dialogue-controls");
 controls.append(selectField(t("اللغة","Language"),locales.map(([key,name])=>[key,name]),code,next=>{
  page=0;reset(next,scene);host.querySelector("select")?.focus();
 }),btn(t("ابدأ من جديد","Restart"),()=>{reset();input?.focus();}));
 const title=el("h3",number(current().serial)+" · "+t(...current().label),"dialogue-current");title.tabIndex=-1;
 const nav=el("div",undefined,"dialogue-scene-nav");
 const prev=btn(t("الموقف السابق","Previous scenario"),()=>openScene(scene-1));
 const next=btn(t("الموقف التالي","Next scenario"),()=>openScene(scene+1));
 prev.disabled=scene===0;next.disabled=scene===scenes.length-1;nav.append(prev,next);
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
  feedback.append(closing);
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
 contents.append(log,feedback);host.replaceChildren(controls,directory(),title,nav,contents,privacy,live);setStatus(statusCode);updateControls();
}
const live=el("span",undefined,"dialogue-sr");live.setAttribute("aria-live","polite");live.setAttribute("aria-atomic","true");
document.addEventListener("click",e=>{
 if(!e.target.closest("[data-dialogue-entry]"))return;
 const next=e.target.closest("[data-dialogue-entry]").dataset.dialogueEntry||preferred();
 if(known(next)&&next!==code)reset(next,scene);
});
window.addEventListener("pagehide",()=>{stopListening();stopAudio();setStatus("");});
new MutationObserver(()=>{stopListening();setStatus("");render();}).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
render();
})();
