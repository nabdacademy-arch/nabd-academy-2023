/* Public language practice. No accounts, submissions or microphone access. */
(function(){
"use strict";
function normal(value,locale){
 return String(value||"").replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15)).toLocaleLowerCase(locale).normalize("NFKD").replace(/\p{M}/gu,"")
  .replace(/[’‘']/g,"").replace(/ß/g,"ss").replace(/ı/g,"i")
  .replace(/[^\p{L}\p{N}]+/gu," ").trim();
}
function choices(correct,available,offset){
 const others=[...new Set(available)].filter(x=>x!==correct).slice(0,2);
 others.splice(offset%(others.length+1),0,correct);return others;
}
if(typeof module==="object"&&module.exports){module.exports={normal,choices};return;}
const root=document.getElementById("lingua-campus"),data=window.NABDLinguaCurriculum;
if(!root||!data)return;
const {locales,lessons,chapters,index}=data, key="nabd-lingua-general-v2",oldKey="nabd-lingua-local-v1";
const validCode=value=>locales.some(language=>language[0]===value);
let state={},legacy={},storageOK=true;
function load(k){
 try{const value=JSON.parse(localStorage.getItem(k)||"{}");return value&&typeof value==="object"&&!Array.isArray(value)?value:{};}
 catch{storageOK=false;return {};}
}
state=load(key);legacy=load(oldKey);
const params=new URLSearchParams(location.search),requested=params.get("course");
let code=validCode(requested)?requested:validCode(state.language)?state.language:"en";
const pageSize=10;
let chapter="",catalogPage=0,searchTerm="",savedOnly=false;
let unit=0,mode="study",pos=0,direction="meaning",attempt=null,finished=false,score=0,queue=[],feedback;
const en=()=>document.documentElement.lang==="en";
const t=(ar,english)=>en()?english:ar;
const course=()=>locales.find(l=>l[0]===code);
function record(c=code){
 if(!state.records||typeof state.records!=="object"||Array.isArray(state.records))state.records={};
 const current=state.records[c];
 if(!current||typeof current!=="object"||Array.isArray(current))state.records[c]={};
 const item=state.records[c];
 if(!item.units||typeof item.units!=="object"||Array.isArray(item.units))item.units={};
 if(!item.saved||typeof item.saved!=="object"||Array.isArray(item.saved))item.saved={};
 if(!item.mistakes||typeof item.mistakes!=="object"||Array.isArray(item.mistakes))item.mistakes={};
 return item;
}
function selected(){
 return index.get(record().unit)??0;
}
unit=index.get(params.get("unit"))??selected();
function restoreCatalog(){
 const info=lessons[unit][6];
 chapter=info.chapter;catalogPage=Math.floor(((info.serial-1)%50)/pageSize);searchTerm="";
}
restoreCatalog();
function save(){
 state.language=code;record().unit=lessons[unit][0];
 try{localStorage.setItem(key,JSON.stringify(state));}catch{storageOK=false;}
}
const node=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;};
function button(txt,run,cls){const b=node("button",txt,cls||"lingua-btn");b.type="button";b.addEventListener("click",run);return b;}
function group(label,cls){const g=node("div",undefined,cls);g.setAttribute("role","group");g.setAttribute("aria-label",label);return g;}
function pressed(b,active){b.setAttribute("aria-pressed",String(active));return b;}
function path(c){
 const r=record(c);return Object.entries(r.units).filter(([id,value])=>index.has(id)&&(value?.quiz===4||value?.write===4)).length;
}
function earlier(c){
 const done=legacy[c]?.done||{};return [6,4,2].filter((n,i)=>Number(done[i])===n).length;
}
const lesson=()=>lessons[unit];
const items=()=>lesson()[5].map((row,i)=>({row,id:lesson()[0]+"-"+i}));
const mistakes=()=>Object.entries(record().mistakes).flatMap(([id,flag])=>{
 if(flag!==true)return [];
 const match=id.match(/^(.+)-([0-3])$/), lesson=match&&lessons[index.get(match[1])];
 const row=lesson?.[5][Number(match[2])];
 return row?[{row,id}]:[];
});
const englishMeaning=()=>en()&&code!=="en";
const meaning=item=>item.row[englishMeaning()?1:0];
const target=item=>item.row[1+locales.findIndex(l=>l[0]===code)];
function phrase(text,language,cls="lingua-phrase"){
 const n=node("p",text,cls);n.lang=language;n.dir=language==="ar"?"rtl":"ltr";return n;
}
function jump(selector){
 const el=root.querySelector(selector);if(!el)return;
 el.focus({preventScroll:true});
}
function updateURL(){
 try{
  const url=new URL(location.href);url.searchParams.set("course",code);url.searchParams.set("unit",lessons[unit][0]);
  history.replaceState(null,"",url);
 }catch{}
}
function setTopic(next,showLocation=false){
 unit=next;direction="meaning";
 if(showLocation)restoreCatalog();
 save();updateURL();start("study");
}
function selectLanguage(next){
 code=next;savedOnly=false;unit=selected();direction="meaning";restoreCatalog();save();updateURL();start("study");
}
function start(next,focus=true){
 mode=next;pos=0;score=0;attempt=null;finished=false;queue=next==="review"?mistakes():items();render();
 if(focus){jump(".lingua-stage-title");root.querySelector(".lingua-stage")?.scrollIntoView({block:"nearest"});}
}
function speak(text,slow){
 const missing=()=>{if(feedback?.isConnected)feedback.textContent=t("صوت هذه اللغة غير متاح على جهازك.","Audio for this language isn't available on this device.");};
 if(!("speechSynthesis" in window)||typeof SpeechSynthesisUtterance==="undefined"){missing();return;}
 try{
  speechSynthesis.cancel();const speech=new SpeechSynthesisUtterance(text);
  speech.lang=course()[3];speech.rate=slow ? .65 : .9;speech.onerror=e=>{if(e.error!=="interrupted"&&e.error!=="canceled")missing();};
  speechSynthesis.speak(speech);
 }catch{missing();}
}
function exportProgress(){
 const body={type:"NABD Lingua practice record",notCredential:true,localOnly:true,courses:locales.map(([c,name])=>({language:name,completed:path(c),total:lessons.length,olderUnitsCompleted:earlier(c),units:Object.entries(record(c).units).filter(([id])=>index.has(id)).map(([id,u])=>({id,quiz:Number(u?.quiz)||0,writing:Number(u?.write)||0}))}))};
 const url=URL.createObjectURL(new Blob([JSON.stringify(body,null,2)],{type:"application/json"}));
 const a=node("a");a.href=url;a.download="nabd-lingua-progress.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function mark(value,isCorrect){
 if(attempt!==null)return;
 const item=queue[pos];
 attempt={value,correct:isCorrect};
 if(isCorrect){score++;delete record().mistakes[item.id];}
 else record().mistakes[item.id]=true;
 save();render();jump(".lingua-answer");
}
function advance(){
 if(pos+1===queue.length){
  finished=true;
  if(mode!=="review"){
   const current=record().units[lesson()[0]];
   const saved=current&&typeof current==="object"&&!Array.isArray(current)?current:{};
   saved[mode]=Math.max(Number(saved[mode])||0,score);record().units[lesson()[0]]=saved;
  }
  save();
 }else{pos++;attempt=null;}
 render();jump(mode==="write"&&!finished?".lingua-text-input":".lingua-stage-title");
}
function stageTitle(text){const h=node("h4",text,"lingua-stage-title");h.tabIndex=-1;return h;}
function render(){
 if("speechSynthesis" in window)try{speechSynthesis.cancel();}catch{}
 root.replaceChildren();
 root.append(node("span","NABD LINGUA GLOBAL · PRACTICE STUDIO","lang-eyebrow"),node("h2",t("استوديو نبض للغات العامة","NABD General Languages Studio")),
  node("p",t("ابدأ بموقف يهمّك، واستمع، ثم اختبر فهمك وجرّب الكتابة. مناسب للمبتدئين ودون حساب.","Start with a real situation, listen, check your understanding and try writing. For beginners, with no account required."),"lingua-lead"));
 const grid=group(t("اختر لغة","Choose a language"),"lingua-grid");
 locales.forEach(([c,name,ar])=>grid.append(pressed(button((en()?name:ar+" · "+name)+" — "+path(c)+"/"+lessons.length,()=>selectLanguage(c),"lingua-course"),code===c)));
 const dialogue=node("a",t("محادثة صوتية أو كتابية ←","Practise conversation →"),"dialogue-studio-link");
 dialogue.href="#lingua-dialogue";dialogue.setAttribute("data-dialogue-entry",code);
 root.append(grid,dialogue);
 const panel=node("section",undefined,"lingua-panel");
 panel.append(node("h3",course()[1]+" · "+t("مواقف الحياة اليومية","Everyday situations")));
 const catalog=node("details",undefined,"lingua-library");catalog.open=true;
 catalog.append(node("summary",t("دليل الوحدات · ١٠٠٠ وحدة في هذه اللغة","Unit directory · 1,000 units in this language")));
 const filters=group(t("تصفية الوحدات","Filter units"),"lingua-filters"), select=node("select"), search=node("input");
 select.setAttribute("aria-label",t("الموضوع","Topic"));search.setAttribute("aria-label",t("ابحث عن وحدة","Find a unit"));
 search.type="search";search.placeholder=t("ابحث بالعنوان أو الرقم…","Search title or unit number…");search.maxLength=100;search.value=searchTerm;
 for(const topic of [ {id:"",ar:"جميع المواضيع",en:"All topics"}, ...chapters]){
  const option=node("option",en()?topic.en:topic.ar);option.value=topic.id;select.append(option);
 }
 select.value=chapter;filters.append(select,search);
 const savedActions=node("div",undefined,"lingua-saved-actions");
 function bookmarkLabel(){
  return record().saved[lesson()[0]]===true?t("إزالة من المحفوظات","Remove from saved"):t("احفظ هذه الوحدة","Save this unit");
 }
 const bookmark=button(bookmarkLabel(),()=>{
  const id=lesson()[0], table=record().saved;
  if(table[id]===true)delete table[id];else table[id]=true;
  save();bookmark.textContent=bookmarkLabel();pressed(bookmark,table[id]===true);
  if(savedOnly)drawUnits();
 });
 pressed(bookmark,record().saved[lesson()[0]]===true);
 const showSaved=pressed(button(t("الوحدات المحفوظة","Saved units"),()=>{
  savedOnly=!savedOnly;catalogPage=0;
  if(savedOnly){chapter="";select.value="";searchTerm="";search.value="";}
  pressed(showSaved,savedOnly);catalog.open=true;drawUnits();
 }),savedOnly);
 savedActions.append(bookmark,showSaved);panel.append(savedActions);
 const results=group(t("نتائج الوحدات","Unit results"),"lingua-topics"), footer=group(t("صفحات الوحدات","Unit pages"),"lingua-pagination");
 catalog.append(filters,results,footer);panel.append(catalog);
 function drawUnits(){
  const q=normal(searchTerm,course()[3]);const targetColumn=1+locales.findIndex(l=>l[0]===code);
  const scoped=chapter&&!q?chapters.find(x=>x.id===chapter).units:lessons;
  const pool=savedOnly?scoped.filter(l=>record().saved[l[0]]===true):scoped;
  const found=q?pool.filter(l=>{
   const m=l[6];return [l[1],l[2],m.chapterAr,m.chapterEn,m.actions[targetColumn],String(m.serial)].some(x=>normal(x,course()[3]).includes(q));
  }):pool;
  const pageCount=Math.max(1,Math.ceil(found.length/pageSize));catalogPage=Math.min(pageCount-1,Math.max(0,catalogPage));
  results.replaceChildren();footer.replaceChildren();
  for(const l of found.slice(catalogPage*pageSize,(catalogPage+1)*pageSize)){
   const meta=l[6],complete=record().units[l[0]]?.quiz===4||record().units[l[0]]?.write===4;
   const b=button(l[en()?2:1],()=>setTopic(index.get(l[0])),"lingua-topic");
   b.prepend(node("span",String(meta.serial).padStart(4,"0"),"lingua-topic-no"));
   b.dataset.topic=l[0];if(complete)b.append(node("span",t(" مكتمل"," Complete"),"lingua-topic-done"));
   results.append(pressed(b,index.get(l[0])===unit));
  }
  if(!found.length)results.append(node("p",savedOnly&&!q?t("ما في وحدات محفوظة ضمن هذا العرض.","No saved units in this view."):t("لم نجد وحدة بهذا البحث.","No units match this search.")));
  const prev=button(t("الصفحة السابقة","Previous page"),()=>{catalogPage--;drawUnits();root.querySelector(".lingua-pagination button:not([disabled])")?.focus();});
  const next=button(t("الصفحة التالية","Next page"),()=>{catalogPage++;drawUnits();[...root.querySelectorAll(".lingua-pagination button:not([disabled])")].at(-1)?.focus();});
  prev.disabled=catalogPage===0;next.disabled=catalogPage+1>=pageCount;
  const count=node("span",(catalogPage+1)+" / "+pageCount+" · "+found.length+" "+t("وحدة","units"));count.setAttribute("role","status");
  footer.append(prev,count,next);
 }
 search.addEventListener("input",()=>{searchTerm=search.value;catalogPage=0;if(searchTerm.trim()){chapter="";select.value="";}drawUnits();});
 select.addEventListener("change",()=>{chapter=select.value;catalogPage=0;searchTerm="";search.value="";drawUnits();});
 drawUnits();
 const activeUnit=group(t("الوحدة الحالية","Current unit"),"lingua-unit-nav");
 const previous=button(t("الوحدة السابقة","Previous unit"),()=>setTopic(unit-1,true));previous.disabled=unit===0;
 const following=button(t("الوحدة التالية","Next unit"),()=>setTopic(unit+1,true));following.disabled=unit+1===lessons.length;
 activeUnit.append(previous,node("span",t("الوحدة ","Unit ")+lesson()[6].serial+" / "+lessons.length),following);
 panel.append(activeUnit);
 const modes=group(t("طريقة التدريب","Practice mode"),"lingua-tabs lingua-modes");
 for(const [m,a,b] of [["study","البطاقات والاستماع","Cards & listening"],["quiz","اختبار الفهم","Understanding quiz"],["write","تدريب الكتابة","Writing practice"],["review","راجع أخطاءك","Review mistakes"]]){
  modes.append(pressed(button(t(a,b)+(m==="review"?" ("+mistakes().length+")":""),()=>start(m)),mode===m));
 }
 panel.append(modes);
 const stage=node("div",undefined,"lingua-stage");
 if(!queue.length&&mode!=="review")queue=items();
 if(mode==="study"){
  const item=queue[pos];
  stage.append(stageTitle(lesson()[en()?2:1]),node("p",lesson()[en()?4:3],"lingua-situation"),node("p",(pos+1)+" / "+queue.length,"lingua-counter"),
   phrase(target(item),course()[3]),phrase(meaning(item),englishMeaning()?"en":"ar","lingua-meaning"));
  const audio=group(t("النطق","Pronunciation"),"lingua-tabs");
  audio.append(button(t("استمع","Listen"),()=>speak(target(item),false)),button(t("استمع ببطء","Listen slowly"),()=>speak(target(item),true)));stage.append(audio);
  feedback=node("p","","lingua-audio-status");feedback.setAttribute("role","status");stage.append(feedback);
  const nav=group(t("التنقل بين البطاقات","Card navigation"),"lingua-tabs");
  const prev=button(t("السابق","Previous"),()=>{pos--;render();jump(".lingua-stage-title");});prev.disabled=pos===0;
  nav.append(prev,button(pos===queue.length-1?t("ابدأ الاختبار","Start quiz"):t("التالي","Next"),()=>{if(pos===queue.length-1)start("quiz");else{pos++;render();jump(".lingua-stage-title");}}));
  stage.append(nav);
 }else if(finished||!queue.length){
  stage.append(stageTitle(t("نتيجة التدريب","Practice result")));
  if(queue.length)stage.append(node("p",score+" / "+queue.length,"lingua-phrase"),node("p",score===queue.length?t("أحسنت! أجبت عن كل الأسئلة.","All answers correct. Well done."):t("أضفنا الإجابات الخاطئة إلى مراجعة الأخطاء.","Missed answers were saved for review.")));
  else stage.append(node("p",t("لا توجد أخطاء للمراجعة الآن. جرّب اختبار الفهم أو الكتابة.","No mistakes to review yet. Try a quiz or writing practice.")));
  if(queue.length)stage.append(button(t("أعد المحاولة","Try again"),()=>start(mode)));
  stage.append(button(t("ارجع إلى البطاقات","Back to cards"),()=>start("study")));
 }else{
  const item=queue[pos],toTarget=mode==="quiz"&&direction==="phrase";
  const prompt=toTarget||mode==="write"?meaning(item):target(item);
  const answer=toTarget||mode==="write"?target(item):meaning(item);
  if(mode==="quiz"){
   const dirs=group(t("اتجاه الاختبار","Quiz direction"),"lingua-tabs");
   dirs.append(pressed(button(t("اختر المعنى","Choose meaning"),()=>{direction="meaning";start("quiz")}),!toTarget),
    pressed(button(t("اختر العبارة","Choose phrase"),()=>{direction="phrase";start("quiz")}),toTarget));stage.append(dirs);
  }
  const meaningLanguage=englishMeaning()?"en":"ar";
  stage.append(stageTitle(mode==="write"?t("اكتب العبارة باللغة التي تتعلّمها","Write the phrase in the language you're learning"):toTarget?t("اختر العبارة المطابقة","Choose the matching phrase"):t("اختر المعنى الصحيح","Choose the correct meaning")),
   node("p",(pos+1)+" / "+queue.length,"lingua-counter"),phrase(prompt,toTarget||mode==="write"?meaningLanguage:course()[3]));
  if(mode==="write"){
   const form=node("form",undefined,"lingua-writing"),input=node("input",undefined,"lingua-text-input");
   input.type="text";input.required=true;input.maxLength=180;input.autocomplete="off";input.spellcheck=false;input.lang=course()[3];input.dir="ltr";
   input.setAttribute("aria-label",t("اكتب إجابتك","Write your answer"));input.placeholder=t("اكتب هنا…","Type here…");
   if(attempt){input.value=attempt.value;input.readOnly=true;}
   const submit=button(t("تحقق من الإجابة","Check answer"),()=>{});submit.type="submit";submit.disabled=attempt!==null;
   form.addEventListener("submit",e=>{e.preventDefault();const text=input.value.trim();if(text)mark(text,normal(text,course()[3])===normal(answer,course()[3]));});
   form.append(input,submit);stage.append(form,node("small",t("نقارن بالصيغة التي تدربت عليها؛ قد توجد صيغ أخرى صحيحة.","Matched to the phrase taught here. Other wording can also be correct.")));
  }else{
   const possible=[...items(),...queue,...lessons[0][5].map(row=>({row}))].map(toTarget?target:meaning);
   const list=group(t("خيارات الإجابة","Answer options"),"lingua-options");
   for(const value of choices(answer,possible,pos+unit+1)){
    const b=button(value,()=>mark(value,value===answer),"lingua-option");b.lang=toTarget?course()[3]:meaningLanguage;b.dir=b.lang==="ar"?"rtl":"ltr";
    b.disabled=attempt!==null;
    if(attempt!==null&&value===answer)b.classList.add("right");
    if(attempt!==null&&value===attempt.value&&!attempt.correct)b.classList.add("wrong");
    list.append(b);
   }
   stage.append(list);
  }
  if(attempt!==null){
   const result=node("div",undefined,"lingua-answer");result.tabIndex=-1;result.setAttribute("role","status");
   result.append(node("strong",attempt.correct?t("إجابة صحيحة","Correct"):t("الصيغة التي نتدرّب عليها:","The phrase we are practising:")),phrase(answer,toTarget||mode==="write"?course()[3]:meaningLanguage,"lingua-expected"));
   stage.append(result,button(t("متابعة","Continue"),advance));
  }
 }
 const foot=node("div",undefined,"lingua-practice-foot");
 foot.append(node("p",storageOK?t("التقدّم محفوظ على هذا المتصفح فقط.","Progress is saved only in this browser."):t("الحفظ غير متاح؛ التقدّم لهذه الجلسة فقط.","Storage unavailable. Progress lasts for this session only."),"lingua-status"),
  button(t("تصدير سجل التدريب","Export practice record"),exportProgress));
 if(earlier(code))foot.append(node("p",t("وحدات مكتملة من النسخة السابقة: ","Completed units from the previous version: ")+earlier(code),"lingua-status"));
 panel.append(stage,foot);root.append(panel);
}
document.querySelectorAll("a[data-lingua-start]").forEach(link=>link.addEventListener("click",event=>{
 if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;
 const next=link.dataset.linguaStart;if(!validCode(next))return;
 event.preventDefault();selectLanguage(next);
 try{const url=new URL(location.href);url.hash="lingua-campus";history.replaceState(null,"",url);}catch{}
 root.focus({preventScroll:true});root.scrollIntoView({block:"start"});
}));
new MutationObserver(()=>{attempt=null;pos=0;score=0;finished=false;queue=mode==="review"?mistakes():items();render();}).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
start("study",false);
})();
