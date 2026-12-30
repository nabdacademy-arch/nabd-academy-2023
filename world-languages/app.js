(function(){
"use strict";
const $=id=>document.getElementById(id),D=window.NABDWorldCurriculum,A=window.NABDWorldDirectory;
if(!D||!A)return;
const allowed=new Set(D.courses.map(x=>x.code)),deep=new Map(D.deep.map(x=>[x[0],x]));
const key="nabd-world-language-campus-v1";let storageOk=true;
function read(){try{const x=JSON.parse(localStorage.getItem(key)||"{}");return x&&typeof x==="object"&&!Array.isArray(x)?x:{}}catch{storageOk=false;return {}}}
let state=read();
let lang=state.ui==="en"?"en":"ar";
const obj=v=>v&&typeof v==="object"&&!Array.isArray(v)?v:{};
state.records=obj(state.records);state.interests=obj(state.interests);
let course=D.courses.find(x=>x.code===state.active)||D.courses.find(x=>x.code==="zh");
let unit=Number.isInteger(state.unit)&&state.unit>=0&&state.unit<4?state.unit:0;
let mode="study",queue=[],at=0,answered=false,selectedAnswer="",correct=false,sessionScore=0,revealed=false,done=false,atlasPage=0;
const pageSize=24;
let localNames;try{localNames=new Intl.DisplayNames(["ar"],{type:"language",fallback:"none"})}catch{}
const localized=(code,name)=>{try{return localNames?.of(code)||name}catch{return name}};
const atlas=A.rows.map(([code,en])=>({code,en,ar:localized(code,en)}));
const atlasMap=new Map(atlas.map(x=>[x.code,x]));
const t=(ar,en)=>lang==="ar"?ar:en;
const n=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e};
const button=(txt,callback,cls="btn ghost")=>{const b=n("button",txt,cls);b.type="button";b.addEventListener("click",callback);return b};
const link=(txt,href,cls="btn primary")=>{const a=n("a",txt,cls);a.href=href;return a};
const title=c=>lang==="ar"?c.ar:c.en;
const meaning=p=>lang==="ar"&&course.code!=="ar"?p.ar:p.en;
const core=code=>deep.has(code);
const route=code=> "../language-department.html?course="+encodeURIComponent(code)+"#lingua-campus";
function save(){state.active=course.code;state.unit=unit;state.ui=lang;try{localStorage.setItem(key,JSON.stringify(state));storageOk=true}catch{storageOk=false}}
function record(c=course){const r=obj(state.records[c.code]);r.words=obj(r.words);state.records[c.code]=r;return r}
function rec(p){return obj(record().words[p.key])}
function norm(x){return String(x).normalize("NFC").toLocaleLowerCase().replace(/[\p{P}\p{Z}\s]+/gu,"").trim();}
function searchNorm(x){return String(x||"").normalize("NFKD").replace(/\p{M}/gu,"").toLocaleLowerCase().trim()}
function matches(p,text){return norm(text)===norm(p.text)}
function scoreCount(c){return c.phrases.filter(p=>Number(record(c).words[p.key]?.streak)>0).length}
function dueCount(c){return c.phrases.filter(p=>record(c).words[p.key]&&Number(record(c).words[p.key].due)<=Date.now()).length}
function reviewList(){return course.phrases.filter(p=>{const r=record().words[p.key];return r&&(r.wrong||Number(r.due)<=Date.now())})}
function mark(p,ok){const r=rec(p);const streak=ok?Math.min(5,Math.max(0,Number(r.streak)||0)+1):0;const days=[0,1,3,7,14,30];record().words[p.key]={streak,wrong:!ok,due:Date.now()+(ok?days[streak]*86400000:600000),attempts:Math.max(0,Number(r.attempts)||0)+1};save()}
function shuffle(xs){const a=[...xs];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
let options=[];
function current(){return queue[at]}
function setOptions(){const p=current();if(!p){options=[];return}options=shuffle([meaning(p),...shuffle(course.phrases.filter(x=>meaning(x)!==meaning(p))).slice(0,3).map(meaning)]);}
function init(next){mode=next;queue=next==="review"?reviewList():course.phrases.slice(unit*4,unit*4+4);at=0;sessionScore=0;answered=false;correct=false;selectedAnswer="";revealed=false;done=false;setOptions();renderStudio()}
function selectCourse(code,scroll=true){const next=D.courses.find(x=>x.code===code);if(!next)return;course=next;unit=0;save();init("study");renderProgress();if(scroll){$("practice").scrollIntoView({block:"start"});$("studio").querySelector("select")?.focus({preventScroll:true})}}
function updateLocale(){
 document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";
 document.querySelectorAll("[data-ar][data-en]").forEach(e=>{const txt=e.dataset[lang];if(txt.includes("<br>")){e.replaceChildren();txt.split("<br>").forEach((v,i)=>{if(i)e.append(document.createElement("br"));e.append(document.createTextNode(v))})}else e.textContent=txt});
 $("switch").textContent=t("English","العربية");$("switch").setAttribute("aria-label",t("Switch to English","التبديل للعربية"));
 $("course-search").placeholder=t("ابحث عن لغة…","Find a language…");$("course-search").setAttribute("aria-label",t("ابحث عن مسار","Search courses"));
 $("atlas-search").placeholder=t("اسم اللغة أو رمزها…","Language name or code…");$("atlas-search").setAttribute("aria-label",t("بحث في أطلس اللغات","Search language atlas"));
 [["course-filter",[["all","كل المسارات","All tracks"],["starter","المسارات التمهيدية","Starter tracks"],["deep","مركز نبض الحالي","Existing NABD centre"]]],["atlas-filter",[["all","كل اللغات","All languages"],["available","لها مسار متاح","Course available"],["future","غير متاحة للتعلّم حاليًا","No course yet"]]]].forEach(([id,rows])=>{const s=$(id),v=s.value;s.replaceChildren(...rows.map(([key,ar,en])=>{const o=n("option",t(ar,en));o.value=key;return o}));s.value=v||"all";s.setAttribute("aria-label",id==="course-filter"?t("نوع المسار","Track type"):t("إتاحة المسار","Course availability"))});
 $("count-tracks").textContent=D.deep.length+D.courses.length;$("count-phrases").textContent=D.courses.reduce((a,x)=>a+x.phrases.length,0);
 $("count-directory").textContent=A.rows.length.toLocaleString(lang);$("atlas-version").textContent=A.date;
}
function renderTracks(){
 const root=$("track-grid"),q=searchNorm($("course-search").value),f=$("course-filter").value;
 const list=[...D.deep.map(([code,native,ar,locale])=>({code,native,ar,en:localized(code,native)===native?native:atlasMap.get(code)?.en||native,locale,deep:true})),...D.courses];
 root.replaceChildren();
 const shown=list.filter(c=>(f==="all"||f==="deep"&&c.deep||f==="starter"&&!c.deep)&&(!q||searchNorm([c.code,c.native,c.ar,c.en].join(" ")).includes(q)));
 for(const c of shown){
 const card=n("article",undefined,"course"+(c.deep?" deep":""));const tag=n("span",c.code.toUpperCase(),"code");const h=n("h3",c.native);h.dir="auto";h.lang=c.code;const name=n("p",title(c));const status=n("span",c.deep?t("مسار قائم · مركز نبض","Existing · NABD centre"):t("تمهيدي · 4 وحدات","Starter · 4 units"),"tag"+(c.deep?" deep":""));
 const act=c.deep?link(t("افتح المسار الكامل","Open existing track"),route(c.code)):button(t("ابدأ التعلّم","Start learning"),()=>selectCourse(c.code),"btn primary");
 const art=n("div",undefined,"track-art");art.setAttribute("aria-hidden","true");art.append(n("span",c.native));card.append(art,tag,h,name,status,act);root.append(card);
 }
 if(!shown.length)root.append(n("p",t("لا توجد مسارات مطابقة. ابحث في الأطلس أدناه.","No matching tracks. Search the atlas below."),"empty"));
}
function meter(c){const el=n("div",undefined,"meter");const bar=n("span");bar.style.width=scoreCount(c)/c.phrases.length*100+"%";el.append(bar);return el}
function renderProgress(){const root=$("progress-grid");root.replaceChildren();for(const c of D.courses){const card=n("div",undefined,"progress-card");card.append(n("strong",title(c)),meter(c),n("small",scoreCount(c)+"/"+c.phrases.length+" · "+dueCount(c)+" "+t("للمراجعة","due")));root.append(card)}}
function statusLine(){const p=$("progress-pill");p.textContent=title(course)+" · "+scoreCount(course)+"/"+course.phrases.length+" "+t("صحيحة مؤخرًا","recently correct");if(!storageOk)p.textContent+=" · "+t("التخزين غير متاح","Storage unavailable")}
function speak(p,slow,feedback){if(!("speechSynthesis" in window)||typeof SpeechSynthesisUtterance==="undefined"){feedback.textContent=t("النطق الصوتي غير متاح على جهازك.","Audio is unavailable on your device.");return}const voices=speechSynthesis.getVoices(),code=course.locale.toLowerCase(),voice=voices.find(v=>v.lang.toLowerCase()===code)||voices.find(v=>v.lang.toLowerCase().split("-")[0]===course.code);if(!voice){feedback.textContent=t("لا يتوفر صوت لهذه اللغة على جهازك. يمكنك قراءة العبارة أو النطق المكتوب إن توفر.","No voice for this language on your device. Use text or romanization if available.");return}try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(p.text);u.lang=course.locale;u.voice=voice;u.rate=slow?.65:.9;u.onerror=()=>{feedback.textContent=t("تعذّر تشغيل الصوت.","Audio could not be played.")};speechSynthesis.speak(u);feedback.textContent=voice.localService?t("النطق من صوت جهازك.","Playing a device voice."):t("صوت المتصفح قد يحتاج إلى الإنترنت.","The browser voice may require internet.")}catch{feedback.textContent=t("تعذّر تشغيل الصوت.","Audio could not be played.")}}
function answer(value,ok){if(answered||!current())return;selectedAnswer=value;answered=true;correct=ok;if(ok)sessionScore++;mark(current(),ok);renderStudio();renderProgress();$("next-card")?.focus()}
function next(){if(at+1>=queue.length){done=true;renderStudio();return}at++;answered=false;revealed=false;selectedAnswer="";correct=false;setOptions();renderStudio();$("card-title")?.focus()}
function renderStudio(){
 const root=$("studio");root.replaceChildren();statusLine();
 const top=n("div",undefined,"studio-top"),sel=n("select");sel.setAttribute("aria-label",t("لغة التدريب","Practice language"));for(const c of D.courses){const o=n("option",title(c)+" · "+c.native);o.value=c.code;sel.append(o)}sel.value=course.code;sel.addEventListener("change",()=>selectCourse(sel.value,false));top.append(n("h3",title(course)+" · "+course.native),sel);root.append(top,n("p",course.notes[lang==="ar"?0:1],"muted"));
 const units=n("div",undefined,"tabs");units.setAttribute("role","group");units.setAttribute("aria-label",t("الوحدات","Units"));D.units.forEach((v,i)=>{const b=button(v[lang==="ar"?1:2],()=>{unit=i;save();init("study")},"tab");b.setAttribute("aria-pressed",String(i===unit));units.append(b)});root.append(units);
 const modes=n("div",undefined,"tabs");modes.setAttribute("role","group");modes.setAttribute("aria-label",t("طريقة التعلّم","Learning mode"));
 for(const [k,txt] of [["study",t("بطاقات + استماع","Cards + listening")],["quiz",t("اختبار فهم","Comprehension quiz")],["write",t("كتابة","Writing")],["review",t("المراجعة المتباعدة","Spaced review")+" ("+reviewList().length+")"]]){const b=button(txt,()=>init(k),"tab");b.setAttribute("aria-pressed",String(k===mode));modes.append(b)}root.append(modes);
 const card=n("div",undefined,"card"),feedback=n("p","","feedback");feedback.setAttribute("role","status");
 if(!queue.length){card.append(n("h3",t("لا توجد كلمات مستحقة للمراجعة.","No phrases due for review.")),button(t("ابدأ وحدة","Start a unit"),()=>init("study"),"btn primary"));root.append(card);return}
 if(done){card.append(n("h3",mode==="study"?t("أكملت بطاقات الوحدة!","Flashcards completed!"):t("أنهيت التدريب!","Practice complete!")),n("p",mode==="study"?t("اختبر نفسك لتسجيل التقدم.","Test yourself to record progress."):sessionScore+"/"+queue.length+" "+t("إجابات صحيحة","correct answers")),button(mode==="study"?t("ابدأ اختبار الفهم","Start quiz"):t("أعد التدريب","Practise again"),()=>init(mode==="study"?"quiz":mode),"btn primary"));root.append(card);return}
 const p=current(),label=n("div",(at+1)+" / "+queue.length,"muted");label.id="card-title";label.tabIndex=-1;card.append(label);
 const phrase=n("p",mode==="write"?meaning(p):p.text,"phrase");phrase.dir="auto";phrase.lang=mode==="write"?(lang==="ar"&&course.code!=="ar"?"ar":"en"):course.code;card.append(phrase);
 if(mode==="study"){
 if(p.roman){const r=n("div",p.roman,"roman");card.append(r)}
 if(revealed)card.append(n("p",meaning(p),"phrase-meaning"));else card.append(button(t("اكشف المعنى","Reveal meaning"),()=>{revealed=true;renderStudio()}));
 const audio=n("div",undefined,"actions");audio.append(button(t("🔊 استمع","🔊 Listen"),()=>speak(p,false,feedback)),button(t("استمع ببطء","Slow audio"),()=>speak(p,true,feedback)));card.append(audio);
 }else if(mode==="write"){
 card.append(n("p",t("اكتب العبارة باللغة المطلوبة. التقييم على الصيغة المقدّمة، وقد توجد صيغ صحيحة أخرى.","Type the taught phrase in the target language. Other correct variants may exist."),"muted"));
 if(!answered){const input=n("input",undefined,"writing");input.type="text";input.lang=course.code;input.dir="auto";input.autocomplete="off";input.setAttribute("aria-label",t("اكتب العبارة","Type the phrase"));const submit=button(t("تحقق","Check"),()=>{if(input.value.trim())answer(input.value,matches(p,input.value));else input.focus()},"btn primary");input.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();submit.click()}});card.append(input,submit);}
 else{card.append(n("p",selectedAnswer),n("p",p.text,"phrase"));if(p.roman)card.append(n("div",p.roman,"roman"));}
 }else{
 card.append(n("p",t("اختر المعنى الصحيح.","Choose the correct meaning."),"muted"));const choices=n("div",undefined,"answer-choices");for(const opt of options){const b=button(opt,()=>answer(opt,opt===meaning(p)),"");if(answered){b.disabled=true;b.className=opt===meaning(p)?"good":opt===selectedAnswer?"bad":""}choices.append(b)}card.append(choices);
 if(answered&&p.roman)card.append(n("div",p.roman,"roman"));
 }
 if(answered){feedback.textContent=correct?(storageOk?t("✓ صحيح! حُفظ تقدّمك.","✓ Correct! Progress saved."):t("✓ صحيح! التقدّم مؤقت لأن التخزين غير متاح.","✓ Correct! Progress is temporary because storage is unavailable.")):t("الصيغة أو المعنى الصحيح: ","The taught answer is: ")+(mode==="write"?p.text:meaning(p))}
 root.append(card,feedback);
 const bottom=n("div",undefined,"study-bottom");const back=button(t("السابق","Previous"),()=>{if(at>0){at--;answered=false;revealed=false;setOptions();renderStudio()}});back.disabled=mode!=="study"||at===0;const forward=button(at+1===queue.length?t("إنهاء","Finish"):t("التالي","Next"),next,"btn primary");forward.id="next-card";forward.disabled=mode!=="study"&&!answered;bottom.append(back,n("small",mode==="study"?t("وتيرة ذاتية","Self-paced"):sessionScore+" "+t("صحيحة","correct"),"muted"),forward);root.append(bottom);
}
function isAvailable(code){return allowed.has(code)||core(code)}
function interestToggle(code){if(!atlasMap.has(code))return;if(state.interests[code])delete state.interests[code];else state.interests[code]=true;save();renderAtlas()}
function renderAtlas(){
 const q=searchNorm($("atlas-search").value),f=$("atlas-filter").value;
 const results=atlas.filter(x=>(f==="all"||f==="available"&&isAvailable(x.code)||f==="future"&&!isAvailable(x.code))&&(!q||searchNorm(x.code+" "+x.en+" "+x.ar).includes(q)));
 const max=Math.max(1,Math.ceil(results.length/pageSize));atlasPage=Math.max(0,Math.min(max-1,atlasPage));
 $("atlas-result").textContent=results.length.toLocaleString(lang)+" "+t("نتيجة","results");$("atlas-count").textContent=A.rows.length.toLocaleString(lang)+" "+t("معرّفًا","identifiers");$("page").textContent=(atlasPage+1)+" / "+max;$("prev").disabled=atlasPage===0;$("next").disabled=atlasPage+1>=max;
 const list=$("atlas-list");list.replaceChildren();
 for(const x of results.slice(atlasPage*pageSize,(atlasPage+1)*pageSize)){
 const row=n("div",undefined,"atlas-row"),labels=n("div");labels.append(n("strong",lang==="ar"?x.ar:x.en),n("small",x.en+" · "+x.code+" · "+(isAvailable(x.code)?t("متاح","Available"):t("دليل فقط","Directory only"))));let b;if(core(x.code))b=link(t("تعلّم","Learn"),route(x.code));else if(allowed.has(x.code))b=button(t("تعلّم","Learn"),()=>selectCourse(x.code),"btn primary");else b=button(state.interests[x.code]?t("★ محفوظ","★ Saved"):t("☆ احفظ الاهتمام","☆ Save interest"),()=>interestToggle(x.code));row.append(labels,b);list.append(row)}
 if(!results.length)list.append(n("p",t("لا نتائج مطابقة.","No matching entries."),"empty"));
 const interests=$("interests");interests.replaceChildren();const saved=Object.keys(state.interests).filter(c=>state.interests[c]&&atlasMap.has(c)&&!isAvailable(c));if(!saved.length)interests.append(n("span",t("لم تحفظ لغات بعد.","No interests saved."),"muted"));for(const code of saved){const x=atlasMap.get(code);interests.append(button((lang==="ar"?x.ar:x.en)+" ×",()=>interestToggle(code),"interest"))}
}
$("switch").addEventListener("click",()=>{lang=lang==="ar"?"en":"ar";save();updateLocale();init(mode);renderTracks();renderAtlas();renderProgress()});
$("course-search").addEventListener("input",renderTracks);$("course-filter").addEventListener("change",renderTracks);
$("atlas-search").addEventListener("input",()=>{atlasPage=0;renderAtlas()});$("atlas-filter").addEventListener("change",()=>{atlasPage=0;renderAtlas()});
$("prev").addEventListener("click",()=>{atlasPage--;renderAtlas();$("page").scrollIntoView({block:"nearest"})});$("next").addEventListener("click",()=>{atlasPage++;renderAtlas();$("page").scrollIntoView({block:"nearest"})});
$("export").addEventListener("click",()=>{const body={type:"NABD introductory practice record",credential:false,localOnly:true,exportedAt:new Date().toISOString(),tracks:D.courses.map(c=>({code:c.code,correct:scoreCount(c),total:c.phrases.length,records:record(c).words}))};const url=URL.createObjectURL(new Blob([JSON.stringify(body,null,2)],{type:"application/json"}));const a=n("a");a.href=url;a.download="nabd-world-language-progress.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)});
$("offline").addEventListener("click",async()=>{const msg=$("offline-status");try{if(!("serviceWorker" in navigator)||!window.isSecureContext)throw Error("unsupported");msg.textContent=t("جارٍ حفظ المسارات والمواد…","Saving tracks and materials…");await navigator.serviceWorker.register("./sw.js");const reg=await navigator.serviceWorker.ready;if(!reg.active)throw Error("not active");const cache=await caches.open("nabd-world-languages-v3");if(!(await cache.match("./app.js"))||!(await cache.match("./directory.js"))||!(await cache.match("./curriculum.js")))throw Error("incomplete");msg.textContent=t("تم حفظ هذا الحرم للدراسة دون اتصال. المسارات الخارجية والأصوات الشبكية قد تحتاج إلى الإنترنت.","This campus is saved for offline study. External tracks and network voices may still need internet.")}catch{msg.textContent=t("تعذر الحفظ دون اتصال على هذا المتصفح. أعد المحاولة عبر HTTPS.","Offline saving failed in this browser. Try again over HTTPS.")}});
updateLocale();renderTracks();renderAtlas();renderProgress();init("study");
})();
