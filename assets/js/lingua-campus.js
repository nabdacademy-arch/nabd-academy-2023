(() => {
"use strict";
const root=document.getElementById("lingua-campus"); if(!root)return;
const courses=[
["en","English","الإنجليزية","en-US",["Hello","Thank you","Please","Good morning","I am a student","Where is the library?","I have an appointment","I need help","How are you?","See you tomorrow","research","health"]],
["ru","Русский","الروسية","ru-RU",["Здравствуйте","Спасибо","Пожалуйста","Доброе утро","Я студент","Где библиотека?","У меня назначена встреча","Мне нужна помощь","Как дела?","До завтра","исследование","здоровье"]],
["de","Deutsch","الألمانية","de-DE",["Hallo","Danke","Bitte","Guten Morgen","Ich studiere","Wo ist die Bibliothek?","Ich habe einen Termin","Ich brauche Hilfe","Wie geht es dir?","Bis morgen","Forschung","Gesundheit"]],
["fr","Français","الفرنسية","fr-FR",["Salut","Merci","S'il vous plaît","Bonjour","Je suis étudiant","Où est la bibliothèque ?","J'ai un rendez-vous","J'ai besoin d'aide","Comment vas-tu ?","À demain","recherche","santé"]],
["es","Español","الإسبانية","es-ES",["Hola","Gracias","Por favor","Buenos días","Soy estudiante","¿Dónde está la biblioteca?","Tengo una cita","Necesito ayuda","¿Cómo estás?","Hasta mañana","investigación","salud"]],
["tr","Türkçe","التركية","tr-TR",["Merhaba","Teşekkür ederim","Lütfen","Günaydın","Ben öğrenciyim","Kütüphane nerede?","Randevum var","Yardıma ihtiyacım var","Nasılsın?","Yarın görüşürüz","araştırma","sağlık"]]
];
const ar=["مرحبًا","شكرًا","من فضلك","صباح الخير","أنا طالب","أين المكتبة؟","لدي موعد","أحتاج إلى مساعدة","كيف حالك؟","أراك غدًا","بحث","صحة"];
const en=["Hello","Thank you","Please","Good morning","I am a student","Where is the library?","I have an appointment","I need help","How are you?","See you tomorrow","Research","Health"];
const modules=[["البدايات والتحية","Greetings and essentials",[0,1,2,3,8,9]],["الجامعة والحياة اليومية","Campus and everyday life",[4,5,6,7]],["المدخل العلمي والصحي","Science and health starter",[10,11]]];
let storageOK=true;const key="nabd-lingua-local-v1";let state={};try{state=JSON.parse(localStorage.getItem(key)||"{}")||{};if(typeof state!=="object"||Array.isArray(state))state={};}catch(e){storageOK=false;}
const requested=new URLSearchParams(location.search).get("course");
let code=courses.some(c=>c[0]===requested)?requested:"en",unit=0,mode="study",pos=0,correct=0,answered=false,finished=false,chosen=-1,queue=[];
const isEn=()=>document.documentElement.lang==="en";const t=(a,b)=>isEn()?b:a;
const course=()=>courses.find(c=>c[0]===code)||courses[0];
function record(){const old=state[code];if(!old||typeof old!=="object"||!old.done||typeof old.done!=="object"||Array.isArray(old.done))state[code]={done:{}};return state[code];}
function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch(e){storageOK=false;}}
function node(tag,txt,cls){const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;if(cls)el.className=cls;return el;}
function button(txt,fn,cls){const b=node("button",txt,cls||"lingua-btn");b.type="button";b.addEventListener("click",fn);return b;}
function speak(text){if(!("speechSynthesis" in window)||typeof SpeechSynthesisUtterance==="undefined"){status.textContent=t("النطق غير مدعوم في هذا المتصفح.","Speech is not supported in this browser.");return;}try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=course()[3];u.rate=.85;u.onerror=()=>{status.textContent=t("الصوت غير متاح على جهازك لهذه اللغة.","Audio is unavailable for this language on your device.");};speechSynthesis.speak(u);}catch(e){status.textContent=t("تعذر تشغيل النطق.","Unable to play speech.");}}
let status=node("p","","lingua-status");
function restart(next){mode=next;pos=0;correct=0;answered=false;finished=false;chosen=-1;queue=modules[unit][2].slice();render();}
function meaning(i){return (isEn()&&code!=="en"?en:ar)[i];}
function progress(c){const d=state[c[0]]?.done||{};return modules.filter((m,i)=>Number(d[i])===m[2].length).length;}
function exportProgress(){const data={type:"NABD Lingua local practice record",notCredential:true,generated:new Date().toISOString(),courses:courses.map(c=>({language:c[1],completed:progress(c),total:modules.length}))};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));const a=node("a");a.href=url;a.download="nabd-lingua-progress.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function render(){root.replaceChildren();root.append(node("span","NABD LINGUA GLOBAL · LEARNING STUDIO","lang-eyebrow"),node("h2",t("حرمك اللغوي الرقمي","Your digital language campus")),node("p",t("ست لغات، 18 وحدة تدريبية قصيرة، وتمارين مجانية دون تسجيل. هذه وحدات تمهيدية وليست منهجًا كاملاً أو اختبار كفاءة رسميًا.","Six languages, 18 short practice units, and free exercises without registration. These are introductory units, not full curricula or formal proficiency assessments."),"lingua-lead"));
const grid=node("div",undefined,"lingua-grid");courses.forEach(c=>{const b=button((isEn()?c[1]:c[2]+" · "+c[1])+" — "+progress(c)+"/3",()=>{code=c[0];unit=0;restart("study");},"lingua-course");b.setAttribute("aria-pressed",String(code===c[0]));grid.append(b);});root.append(grid);
const panel=node("section",undefined,"lingua-panel");panel.append(node("h3",course()[1]+" · "+t("المسار التمهيدي","Introductory pathway")));
const units=node("div",undefined,"lingua-tabs");modules.forEach((m,i)=>{const b=button(m[isEn()?1:0],()=>{unit=i;restart("study");});b.setAttribute("aria-pressed",String(i===unit));units.append(b);});panel.append(units);
const modes=node("div",undefined,"lingua-tabs");[["study","الدروس والبطاقات","Lessons & cards"],["quiz","اختبار قصير","Quick quiz"]].forEach(m=>{const b=button(t(m[1],m[2]),()=>restart(m[0]));b.setAttribute("aria-pressed",String(mode===m[0]));modes.append(b);});panel.append(modes);
if(!queue.length)queue=modules[unit][2].slice();
const stage=node("div",undefined,"lingua-stage");
if(mode==="study"){const i=queue[pos];stage.append(node("p",(pos+1)+" / "+queue.length,"lingua-counter"));const phrase=node("h3",course()[4][i],"lingua-phrase");phrase.lang=course()[3];phrase.dir="auto";stage.append(phrase,node("p",meaning(i),"lingua-meaning"),button(t("استمع إلى النطق","Listen"),()=>speak(course()[4][i])));const nav=node("div",undefined,"lingua-tabs");const prev=button(t("السابق","Previous"),()=>{pos--;render();});prev.disabled=pos===0;nav.append(prev,button(pos===queue.length-1?t("انتقل إلى الاختبار","Start quiz"):t("التالي","Next"),()=>{if(pos===queue.length-1)restart("quiz");else{pos++;render();}}));stage.append(nav);}
else if(finished){stage.append(node("h3",t("نتيجة التدريب","Practice result")),node("p",correct+" / "+queue.length,"lingua-phrase"),node("p",correct===queue.length?t("أتممت الوحدة التدريبية بنجاح.","Practice unit completed."):t("راجع البطاقات وأعد المحاولة.","Review the cards and try again.")),button(t("إعادة الاختبار","Retry"),()=>restart("quiz")),button(t("العودة إلى الدرس","Review lesson"),()=>restart("study")));}
else {const i=queue[pos];stage.append(node("p",(pos+1)+" / "+queue.length,"lingua-counter"),node("h3",t("اختر المعنى الصحيح","Choose the correct meaning")));const phrase=node("p",course()[4][i],"lingua-phrase");phrase.lang=course()[3];phrase.dir="auto";stage.append(phrase);const opts=[i,(i+3)%ar.length,(i+7)%ar.length].sort((a,b)=>((a+pos*5)%13)-((b+pos*5)%13));opts.forEach(j=>{const b=button(meaning(j),()=>{if(answered)return;answered=true;chosen=j;if(j===i)correct++;render();},"lingua-option");b.disabled=answered;if(answered&&j===i)b.classList.add("right");if(answered&&chosen===j&&j!==i)b.classList.add("wrong");stage.append(b);});if(answered){const feedback=node("p",chosen===i?t("إجابة صحيحة","Correct"):t("الإجابة الصحيحة: ","Correct answer: ")+meaning(i));feedback.setAttribute("role","status");stage.append(feedback,button(t("متابعة","Continue"),()=>{if(pos+1===queue.length){finished=true;const d=record().done;d[unit]=Math.max(Number(d[unit])||0,correct);save();}else{pos++;answered=false;chosen=-1;}render();}));}}
panel.append(stage);status=node("p",storageOK?t("التقدم محفوظ محليًا في هذا المتصفح فقط.","Progress is stored only in this browser."):t("الحفظ غير متاح؛ ستبقى النتائج لهذه الجلسة فقط.","Storage unavailable; results last for this session only."),"lingua-status");status.setAttribute("role","status");panel.append(status,button(t("تصدير سجل التدريب","Export practice record"),exportProgress));root.append(panel);
}
document.querySelectorAll("a[data-lingua-start]").forEach(link=>link.addEventListener("click",event=>{
 if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;
 const next=link.dataset.linguaStart;if(!courses.some(c=>c[0]===next))return;
 event.preventDefault();code=next;unit=0;restart("study");
 try{history.replaceState(null,"",link.href);}catch{}
 root.focus({preventScroll:true});root.scrollIntoView({block:"start"});
}));
new MutationObserver(()=>render()).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});render();
})();