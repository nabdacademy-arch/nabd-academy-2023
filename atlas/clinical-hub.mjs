import {recordedPlayer,mp3Path,hdImage} from "./visual-hd.mjs";
import {visualFor} from "./visual-data.mjs";
import {visualUrl} from "./visual-art.mjs";
import {narrator,speechText} from "./visual-audio.mjs";
import {clinicalCases,clinicalDepartments} from "./clinical-cases.mjs";
import {grade,isFinished,comparePath,validateCase,reviewPriorities,learningGaps,validDraft,alternativeScores,learningEvidence,explorationPath,crisisStudyPlan,documentationGaps,makePracticeRecord,checkPracticeRecord,comparePracticeRecords} from "./clinical-engine.mjs";

// NABD MEDVERSE: fully client-side fictional education simulation.
// This module does not access student accounts or real patient records.
const I18N={
  ar:{
    visualTitle:"كل تخصص... عالم جديد من الاكتشاف.",visualSubtitle:"استكشف أجنحة نبض، تعلّم بالمحاكاة، واصنع تجربة تعليمية مختلفة.",visual3d:"استكشف العالم ثلاثي الأبعاد",visualDepartments:"استعرض الأقسام",galleryTitle:"أجنحة تنبض بالحياة",gallerySubtitle:"اختر جناحًا لتبدأ التدريب، أو ادخل إلى عالم المحاكاة.",emergencyWing:"جناح الطوارئ",emergencyDesc:"التعرف إلى الحالات الحرجة",pediatricsWing:"جناح الأطفال",pediatricsDesc:"تعلم الرعاية المناسبة للأطفال",simulationWing:"مختبر المحاكاة",simulationDesc:"اكتشف أقسام المجمع ثلاثي الأبعاد",skip:"انتقل للمحتوى",view3d:"المستشفى 3D",pilot:"نسخة تعليمية تجريبية",title:"مستشفى نبض الافتراضي",
    lead:"اختر حالة سريرية خيالية، واتخذ قراراتك، ثم أعد أي قرار وقارن المسارات. تُحفظ محاولاتك على هذا الجهاز فقط.",
    attempts:"المحاولات المكتملة",storedLocal:"في هذا المتصفح فقط",casesCount:"حالات تدريبية",departmentsCount:"تخصصات متنوعة",
    selectCase:"اختر المهمة الطبية",disclaimer:"تدريب تعليمي غير معتمد، ولا يُستخدم لاتخاذ قرارات حول مرضى حقيقيين.",
    fictional:"حالة افتراضية",restart:"إعادة الحالة",completed:"أنهيت المهمة التدريبية.",
    downloadReport:"تنزيل تقرير المحاولة",tryAgain:"إعادة التجربة",history:"سجل التدريب على هذا الجهاز",
    historyNote:"هذا سجل تدريب محلي وليس شهادة رسمية، ويمكن فقدانه عند مسح بيانات المتصفح. لا توجد مزامنة مع حساب الطالب بعد.",
    medicalNotice:"تنبيه علمي: السيناريوهات مبسطة وغير معتمدة للاستخدام مع المرضى. يجب مراجعتها من مشرف طبي مختص قبل إتاحتها كتقييم رسمي.",
    online:"متصل",offline:"دون إنترنت",step:"القرار",of:"من",next:"القرار التالي",finish:"إنهاء المهمة",
    good:"قرار مناسب",partial:"قرار مناسب جزئيًا",review:"راجع هذا القرار",replay:"أعد هذا القرار",
    noHistory:"لم تكتمل أي محاولة على هذا الجهاز بعد.",score:"نتيجة تعليمية",compared:"قبل إعادة القرار",
    comparedNew:"بعد إعادة القرار",diff:"تغيّر النقاط",replayNotice:"هذه مقارنة لنقاط التعلّم وليست توقعًا لنتيجة المريض.",
    saveWarning:"تعذّر الحفظ في ذاكرة المتصفح؛ قد تفقد النتائج عند إغلاق الصفحة.",exportFailure:"تعذّر إعداد التقرير المحلي.",
    resume:"متابعة المحاولة",start:"ابدأ المهمة",searchLabel:"ابحث عن حالة",searchPlaceholder:"ابحث بالاسم أو التخصص",
    departmentLabel:"التخصص",levelLabel:"المستوى",allLevels:"جميع المستويات",introLevel:"مبتدئ",intermediateLevel:"متوسط",
    advancedLevel:"متقدم",noMatches:"لا توجد حالات مطابقة. جرّب تغيير البحث.",filtered:"الحالات الظاهرة",
    skillsTitle:"خريطة المهارات",decisionsTitle:"مراجعة القرارات",referenceTitle:"مراجع تعليمية ذات صلة",
    referenceNote:"روابط للقراءة العامة؛ لا تعني اعتماد السيناريو أو التحقق من دقته سريريًا.",
    clearHistory:"مسح سجل المحاولات المحلي",confirmClear:"هل تريد حذف سجل النتائج المحلي فقط؟ لا يمكن التراجع عن الحذف.",
    triage:"تمييز الخطورة",assessment:"جمع المعلومات",reasoning:"الاستدلال السريري",communication:"التسليم والتواصل",
    objective:"الهدف التعليمي",completeLabel:"تم الإنجاز",unreviewed:"مسودة غير معتمدة",noReferences:"لا توجد مراجع مضافة لهذه الحالة.",exploreWings:"استكشف أجنحة المستشفى الافتراضي",wingsHint:"اختر القسم",wingsNote:"خريطة تفاعلية للأقسام التعليمية، وليست مستشفى فعليًا أو مبنى ثلاثي الأبعاد.",wingCases:"حالة"
  },
  en:{
    visualTitle:"Discover a new world in every department.",visualSubtitle:"Explore NABD hospital wings, practice clinical simulations, and experience a new way to learn medicine.",visual3d:"Explore the 3D world",visualDepartments:"Browse departments",galleryTitle:"Hospital wings brought to life",gallerySubtitle:"Choose a wing to start training or enter the simulation campus.",emergencyWing:"Emergency wing",emergencyDesc:"Recognize urgent clinical presentations",pediatricsWing:"Pediatrics wing",pediatricsDesc:"Learn compassionate child care",simulationWing:"Simulation lab",simulationDesc:"Discover the 3D campus",skip:"Skip to content",view3d:"3D WORLD",pilot:"Educational pilot",title:"NABD Virtual Hospital",
    lead:"Choose a fictional clinical case, make decisions, then replay any choice and compare learning paths. Your attempts stay on this device.",
    attempts:"Completed attempts",storedLocal:"On this browser only",casesCount:"Learning cases",departmentsCount:"Across specialties",
    selectCase:"Choose a clinical mission",disclaimer:"Unvalidated educational training; not for making decisions about real patients.",
    fictional:"Fictional training case",restart:"Restart case",completed:"You have finished this training mission.",
    downloadReport:"Download attempt report",tryAgain:"Try again",history:"Training history on this device",
    historyNote:"This is a local training record, not an official certificate. Clearing browser data can remove it. Student account sync is not available yet.",
    medicalNotice:"Clinical review required: these are simplified and unvalidated scenarios, not for patient care or formal assessment.",
    online:"Online",offline:"Offline",step:"Decision",of:"of",next:"Next decision",finish:"Complete mission",
    good:"Appropriate decision",partial:"Partly appropriate",review:"Review this decision",replay:"Replay this decision",
    noHistory:"No completed attempt has been saved on this device yet.",score:"Educational score",compared:"Before replay",
    comparedNew:"After replay",diff:"Point difference",replayNotice:"This compares learning scores, not predicted patient outcomes.",
    saveWarning:"Browser storage is unavailable; results may disappear when you close this page.",exportFailure:"Could not prepare the local report.",
    resume:"Resume attempt",start:"Start mission",searchLabel:"Search cases",searchPlaceholder:"Search by name or specialty",
    departmentLabel:"Department",levelLabel:"Difficulty",allLevels:"All levels",introLevel:"Beginner",intermediateLevel:"Intermediate",
    advancedLevel:"Advanced",noMatches:"No matching cases. Try adjusting the filters.",filtered:"Cases shown",
    skillsTitle:"Learning competency map",decisionsTitle:"Review your decisions",referenceTitle:"Related educational reading",
    referenceNote:"Background links only; they do not validate or clinically endorse this scenario.",
    clearHistory:"Clear local attempt history",confirmClear:"Delete locally saved completion history only? This cannot be undone.",
    triage:"Recognize urgency",assessment:"Gather information",reasoning:"Clinical reasoning",communication:"Handover and communication",
    objective:"Learning goal",completeLabel:"Completed",unreviewed:"Unreviewed draft",noReferences:"No references listed for this case.",exploreWings:"Explore the virtual hospital wings",wingsHint:"Choose a department",wingsNote:"An interactive directory of educational departments, not a real hospital or 3D facility.",wingCases:"cases"
  }
};
const $=id=>document.getElementById(id);
const DRAFT_KEY="nabd_atlas_clinical_drafts_v1";
const HISTORY_KEY="nabd_atlas_clinical_history_v1";
const LANGUAGE_KEY="nabd_atlas_lang_v1";
const LAST_CASE_KEY="nabd_atlas_last_case_v1";
const SKILLS=["triage","assessment","reasoning","communication"];
const LINK_HOSTS=new Set(["www.who.int","www.cdc.gov","www.heart.org"]);
function safeRead(key,fallback){
  try{const item=localStorage.getItem(key);if(item===null)return fallback;const v=JSON.parse(item);return v??fallback;}catch{return fallback;}
}
function safeWrite(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
let lang=safeRead(LANGUAGE_KEY,"ar")==="en"?"en":"ar";
const requestedDepartment=new URLSearchParams(location.search).get("department");
let selectedDepartment=clinicalDepartments.some(d=>d.id===requestedDepartment&&d.id!=="all")?requestedDepartment:"all";
let selectedLevel="all",searchQuery="";
let current=(selectedDepartment!=="all"?clinicalCases.find(item=>item.department===selectedDepartment):null)??clinicalCases.find(item=>item.id===safeRead(LAST_CASE_KEY,null))??clinicalCases[0],picks=[],stepIndex=0,selectedAnswer=null;
let replayBefore=null,reportMode=false,lastRecorded=null,lastGrade=null;
const tr=key=>I18N[lang][key]??key;
const tx=pair=>pair?.[lang]??"";
function difficulty(item){return tr(item.level==="advanced"?"advancedLevel":item.level==="intermediate"?"intermediateLevel":"introLevel");}
function skill(index){return tr(SKILLS[index]??"reasoning");}
function caseDepartment(item){return item.department??"emergency";}
function readDraft(caseId){
  const record=safeRead(DRAFT_KEY,{});
  const item=clinicalCases.find(v=>v.id===caseId);
  const draft=record && typeof record==="object" && !Array.isArray(record)?record[caseId]:null;
  if(!item || !draft || typeof draft!=="object" || Array.isArray(draft))return null;
  // Drafts from the first release predate the revision field.
  const candidate=Object.hasOwn(draft,"revision") ? draft : {...draft,revision:1};
  return validDraft(item,candidate) ? candidate : null;
}
function warning(){
  $("storageWarning").textContent=tr("saveWarning");
}
function saveDraft(){
  const records=safeRead(DRAFT_KEY,{});
  const all=records && typeof records==="object"&&!Array.isArray(records)?records:{};
  all[current.id]={step:stepIndex,picks:[...picks],updatedAt:new Date().toISOString(),revision:current.revision??1};
  if(!safeWrite(DRAFT_KEY,all))warning();
}
function clearDraft(id){
  const records=safeRead(DRAFT_KEY,{});
  if(records && typeof records==="object"&&!Array.isArray(records)){delete records[id];safeWrite(DRAFT_KEY,records);}
}
function readHistory(){
  try{
    const raw=localStorage.getItem(HISTORY_KEY);
    if(raw===null)return [];
    const rows=JSON.parse(raw);
    return Array.isArray(rows)?rows:null;
  }catch{return null;}
}
function completionHistory(){
  return (readHistory()??[]).filter(item=>item&&typeof item.caseId==="string"&&Number.isFinite(item.score)).slice(-40);
}
function renderHistory(){
  const records=completionHistory();
  $("totalAttempts").textContent=records.length;
  const target=$("attemptHistory");target.replaceChildren();
  const suite=document.createElement("details");suite.className="history-item";
  const label=document.createElement("summary");label.textContent=lang==="ar"?"NABD CRISIS · أدوات الاستمرارية والأدلة":"NABD CRISIS · continuity and evidence tools";suite.append(label);
  const planLabel=document.createElement("label");planLabel.textContent=lang==="ar"?"ميزانية التدريب (عدد القرارات) ":"Study budget (decision count) ";
  const budget=document.createElement("select");for(const n of [4,8,12,20]){const o=document.createElement("option");o.value=String(n);o.textContent=String(n);budget.append(o);}planLabel.append(budget);suite.append(planLabel);
  const results=document.createElement("div");suite.append(results);
  const showPlan=()=>{results.replaceChildren();const plan=crisisStudyPlan(clinicalCases,records,Number(budget.value));for(const entry of plan.selected){const item=clinicalCases.find(c=>c.id===entry.caseId);const button=document.createElement("button");button.type="button";button.textContent=tx(item.title)+" · "+entry.decisions;button.addEventListener("click",()=>activateCase(item.id));results.append(button);}};budget.addEventListener("change",showPlan);showPlan();
  const audit=document.createElement("p");const catalogGaps=documentationGaps(clinicalCases);audit.textContent=(lang==="ar"?"DISCOVERY · حالات تحتاج استكمال التوثيق أو المراجعة الطبية: ":"DISCOVERY · cases needing documentation or clinical review: ")+catalogGaps.length+"/"+clinicalCases.length;suite.append(audit);
  const verifyLabel=document.createElement("label");verifyLabel.textContent=lang==="ar"?"PROOF / CONSENSUS · اختر تقريرًا أو تقريرين للمقارنة المحلية (لا شهادة ولا إثبات هوية) ":"PROOF / CONSENSUS · select one or two reports for local comparison (not identity proof or certification) ";
  const input=document.createElement("input");input.type="file";input.accept=".json,application/json";input.multiple=true;verifyLabel.append(input);suite.append(verifyLabel);
  const output=document.createElement("p");output.setAttribute("role","status");suite.append(output);
  input.addEventListener("change",async()=>{try{const files=[...input.files];if(files.length<1||files.length>2||files.some(f=>f.size>16384))throw Error("invalid files");const parsed=await Promise.all(files.map(async f=>JSON.parse(await f.text())));const checked=parsed.map(p=>checkPracticeRecord(clinicalCases,p));if(checked.some(x=>!x))throw Error("invalid record");if(checked.length===1){output.textContent=(lang==="ar"?"النتيجة قابلة لإعادة الحساب: ":"Score reproducible: ")+checked[0].score+"/"+checked[0].maxPoints;}else{const c=comparePracticeRecords(clinicalCases,...checked);if(!c)throw Error("different cases");output.textContent=(lang==="ar"?"اتفاق الاختيارات: ":"Choice agreement: ")+c.agreements+"/"+c.total;}}catch{output.textContent=lang==="ar"?"تعذر التحقق؛ يلزم تقرير متوافق مع الحالة والإصدار الحالي.":"Verification failed: compatible current-revision reports required.";}});target.append(suite);
  const suggestions=explorationPath(clinicalCases,records);
  if(suggestions.length){
    const panel=document.createElement("section");panel.className="history-item";
    const title=document.createElement("strong");title.textContent=lang==="ar"?"NABD SYNAPSE · استكشف تخصصات جديدة":"NABD SYNAPSE · Explore new specialties";panel.append(title);
    const note=document.createElement("p");note.textContent=lang==="ar"?"حالات غير مكتملة في تخصصات أقل تغطية، وليست مسار اعتماد سريري.":"Uncompleted cases in less explored specialties; not clinical prerequisites.";panel.append(note);
    for(const id of suggestions){const item=clinicalCases.find(c=>c.id===id);const button=document.createElement("button");button.type="button";button.className="hub-case-button";button.textContent=tx(item.title)+" · "+difficulty(item);button.addEventListener("click",()=>{activateCase(id);$("caseTitle").scrollIntoView({block:"start"});});panel.append(button);}
    target.append(panel);
  }
  if(!records.length){
    const empty=document.createElement("p");empty.className="history-empty";empty.textContent=tr("noHistory");
    target.append(empty);return;
  }
  const evidence=learningEvidence(clinicalCases,records);
  const metrics=document.createElement("section");metrics.className="history-item";
  const heading=document.createElement("strong");heading.textContent=lang==="ar"?"NABD INDEX · مؤشر التعلم المحلي":"NABD INDEX · Local learning evidence";metrics.append(heading);
  const coverage=document.createElement("p");coverage.textContent=(lang==="ar"?"تغطية الحالات (الإصدار الحالي): ":"Current-revision case coverage: ")+evidence.completed+"/"+evidence.available;metrics.append(coverage);
  if(evidence.pairedCases){const progress=document.createElement("p");progress.textContent=(lang==="ar"?"متوسط تغير النقاط بين أول وآخر محاولة (نقطة مئوية): ":"Mean first-to-last score change (percentage points): ")+Math.round(evidence.meanScoreChange*100)+" · "+evidence.pairedCases;metrics.append(progress);}
  for(const d of evidence.departments.filter(d=>d.completed)){
    const line=document.createElement("p");const dept=clinicalDepartments.find(x=>x.id===d.department);line.textContent=(dept?.[lang]??d.department)+" · "+d.completed+"/"+d.available+" · "+d.score+"/"+d.maxPoints;metrics.append(line);
  }
  const limitation=document.createElement("p");limitation.textContent=lang==="ar"?"وصف للمحاولات المحلية الأخيرة فقط، وليس قياسًا للكفاءة السريرية أو أثرًا بحثيًا مثبتًا.":"Describes recent local attempts only; not clinical competence or proven research impact.";metrics.append(limitation);
  const download=document.createElement("button");download.type="button";download.textContent=lang==="ar"?"تنزيل المؤشرات المجمعة":"Download aggregate indicators";download.addEventListener("click",()=>{
    try{const url=URL.createObjectURL(new Blob([JSON.stringify(evidence,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="nabd-local-learning-evidence.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),500);}catch{warning();}
  });metrics.append(download);target.append(metrics);
  const gaps=learningGaps(clinicalCases,records);
  if(gaps.length){
    const panel=document.createElement("section");panel.className="history-item";
    const heading=document.createElement("strong");heading.textContent=lang==="ar"?"مسار نبض الشخصي للمراجعة":"NABD personal review pathway";panel.append(heading);
    for(const gap of gaps.slice(0,3)){
      const item=clinicalCases.find(c=>c.id===gap.caseId);
      const button=document.createElement("button");button.type="button";button.className="hub-case-button";button.textContent=tx(item.title)+" · "+Math.round(gap.gap*100)+"% "+(lang==="ar"?"فجوة تعليمية":"learning gap");button.addEventListener("click",()=>activateCase(item.id));panel.append(button);
    }
    target.append(panel);
  }
  records.slice(-8).reverse().forEach(entry=>{
    const card=document.createElement("div");card.className="history-item";
    const match=clinicalCases.find(item=>item.id===entry.caseId);
    const title=document.createElement("strong");title.textContent=match?tx(match.title):entry.caseId;
    const score=document.createElement("span");score.textContent=tr("score")+": "+entry.score+"/"+entry.maxPoints;
    const date=document.createElement("span");
    const timestamp=new Date(entry.at);date.textContent=Number.isFinite(timestamp.getTime())?timestamp.toLocaleString(lang==="ar"?"ar":"en"):"—";
    card.append(title,score,date);target.append(card);
  });
}
function updateConnection(){
  const online=navigator.onLine;
  $("networkStatus").textContent=tr(online?"online":"offline");
  $("networkStatus").classList.toggle("off",!online);
}
function renderFilters(){
  const select=$("departmentFilter");select.replaceChildren();
  clinicalDepartments.forEach(dept=>{
    const opt=document.createElement("option");opt.value=dept.id;opt.textContent=dept[lang];select.append(opt);
  });
  select.value=selectedDepartment;
  $("levelFilter").value=selectedLevel;
  $("searchCases").placeholder=tr("searchPlaceholder");
  $("totalCases").textContent=clinicalCases.length;
}
function renderDepartments(){
  const host=$("departmentTiles");host.replaceChildren();
  const icons={cardiology:"♡",neurology:"◈",emergency:"✚",respiratory:"◉",endocrine:"◇",gastro:"◎",surgery:"⚕",pediatrics:"✿",obstetrics:"◌",renal:"♢",toxicology:"△",trauma:"✦",mentalhealth:"☼"};
  clinicalDepartments.filter(item=>item.id!=="all").forEach(department=>{
    const count=clinicalCases.filter(item=>caseDepartment(item)===department.id).length;
    const button=document.createElement("button");button.type="button";button.className="wing-tile";
    button.setAttribute("aria-label",department[lang]+" · "+count+" "+tr("wingCases"));
    const icon=document.createElement("span");icon.className="wing-icon";icon.textContent=icons[department.id]||"✚";
    const name=document.createElement("strong");name.textContent=department[lang];
    const number=document.createElement("small");number.textContent=count+" "+tr("wingCases");
    button.append(icon,name,number);
    button.addEventListener("click",()=>{
      selectedDepartment=department.id;selectedLevel="all";searchQuery="";
      $("searchCases").value="";
      renderFilters();renderCatalog();
      $("caseList").scrollIntoView({behavior:"smooth",block:"start"});
    });
    host.append(button);
  });
}
function renderCatalog(){
  const target=$("caseList");target.replaceChildren();
  const done=new Set(completionHistory().map(row=>row.caseId));
  const query=searchQuery.trim().toLocaleLowerCase();
  const filtered=clinicalCases.filter(item=>{
    if(selectedDepartment!=="all" && selectedDepartment!==caseDepartment(item))return false;
    if(selectedLevel!=="all" && selectedLevel!==item.level)return false;
    const dept=clinicalDepartments.find(d=>d.id===caseDepartment(item));
    const search=[item.title.ar,item.title.en,item.category?.ar,item.category?.en,dept?.ar,dept?.en].filter(Boolean).join(" ").toLocaleLowerCase();
    return search.includes(query);
  });
  $("filterCount").textContent=tr("filtered")+": "+filtered.length+" / "+clinicalCases.length;
  $("caseEmpty").hidden=filtered.length!==0;
  filtered.forEach(item=>{
    const button=document.createElement("button");button.type="button";button.className="hub-case-button";
    button.setAttribute("aria-pressed",String(item.id===current.id));
    const label=document.createElement("strong");label.textContent=tx(item.title);
    const meta=document.createElement("small");
    meta.textContent=tx(item.category)+" · "+difficulty(item)+" · "+(readDraft(item.id)?tr("resume"):done.has(item.id)?tr("completeLabel"):tr("start"));
    const count=document.createElement("span");count.className="case-filter-tag";count.textContent=item.steps.length+" "+tr("step");
    button.append(label,meta,count);
    button.addEventListener("click",()=>activateCase(item.id));
    target.append(button);
  });
}
function renderReferences(){
  const target=$("referenceLinks");target.replaceChildren();
  let count=0;
  for(const value of current.references??[]){
    try{
      const url=new URL(value);
      if(url.protocol!=="https:"||!LINK_HOSTS.has(url.hostname))continue;
      const link=document.createElement("a");
      link.href=url.href;link.target="_blank";link.rel="noopener noreferrer";link.textContent=url.hostname+" ↗";
      target.append(link);count++;
    }catch{/* Only allow known, valid HTTPS references */}
  }
  if(!count){const empty=document.createElement("span");empty.textContent=tr("noReferences");target.append(empty);}
}
function renderProgress(done=false){
  const host=$("stageProgress");host.replaceChildren();
  current.steps.forEach((step,index)=>{
    const marker=document.createElement("span");
    marker.className="stage-chip"+(index<stepIndex||done?" done":"")+(index===stepIndex&&!done?" current":"");
    marker.textContent=(index+1)+" · "+skill(index);
    host.append(marker);
  });
}
const caseNarration=narrator({onStatus:state=>{const a=lang==="ar";$("caseSpeechStatus").textContent=({playing:a?"جارٍ الشرح الصوتي":"Narrating",ended:a?"انتهى الشرح":"Narration finished",stopped:a?"توقف الصوت":"Stopped",noVoice:a?"لا يتوفر صوت محلي بهذه اللغة، النص متاح.":"No matching local voice; transcript is available.",unsupported:a?"المتصفح لا يدعم الصوت.":"Speech not supported.",error:a?"تعذر تشغيل الصوت.":"Speech failed."})[state]||"";}});
const caseAudio=recordedPlayer(caseNarration,state=>{$("caseSpeechStatus").textContent=state==="playing"?(lang==="ar"?"جارٍ تشغيل التسجيل الصوتي":"Playing audio file"):state==="ended"?(lang==="ar"?"انتهى التسجيل":"Audio finished"):(lang==="ar"?"تعذر تحميل التسجيل، جاري تجربة صوت الجهاز":"Audio unavailable; trying device voice");});
let lastVisualContext="";
function renderCaseMedia(){
 const a=lang==="ar",v=visualFor(current.department),key=[current.id,lang,stepIndex,selectedAnswer,reportMode].join(":");
 if(key!==lastVisualContext){caseAudio.stop();$("caseSpeechStatus").textContent="";lastVisualContext=key;}
 const img=$("caseVisual");if(img.dataset.image!==v.image){img.src=visualUrl(v.image);img.dataset.image=v.image;}
 img.alt=tx(v.desc);$("caseVisualTitle").textContent=tx(v.label);$("caseVisualCaption").textContent=tx(v.desc);
 $("caseVisualNotice").textContent=a?"رسم توضيحي أصلي وليس صورة المريض. وصف الحالة له ملف صوتي جاهز؛ السؤال والتفسير يعتمدان على توفر صوت محلي.":"Original schematic, not patient imaging. Case narration is a stored audio file; questions and feedback use a matching local device voice.";
 $("speakCase").textContent=a?"استمع للحالة والعلامات":"Listen to case & vitals";$("speakStep").textContent=a?"استمع للسؤال":"Listen to question";$("speakFeedback").textContent=a?"استمع للتفسير":"Listen to feedback";$("stopCaseSpeech").textContent=a?"إيقاف":"Stop";
 $("caseSpeedLabel").textContent=a?"سرعة الصوت":"Speech speed";$("visualStudioLink").textContent=a?"استوديو التعلم البصري والصوتي":"Visual & audio learning studio";
 $("speakStep").disabled=reportMode;$("speakFeedback").disabled=reportMode||selectedAnswer===null;
}
for(const [id,part] of [["speakCase","case"],["speakStep","step"],["speakFeedback","feedback"]])$(id).addEventListener("click",()=>caseAudio.play(part==="case"?mp3Path("case",current.id,lang):null,speechText(current,lang,part,stepIndex,selectedAnswer),lang,Number($("caseSpeed").value)));
$("stopCaseSpeech").addEventListener("click",()=>caseAudio.stop());window.addEventListener("pagehide",()=>caseNarration.stop());
function renderCaseHeader(){
  renderCaseMedia();
  $("caseTitle").textContent=tx(current.title);
  $("patientDescription").textContent=tx(current.patient);
  $("caseObjectives").textContent=tr("objective")+": "+tx(current.objectives);
  $("caseLevel").textContent=difficulty(current)+" · "+tr("unreviewed");
  $("vitalHr").textContent=current.vitals?.hr??"—";
  $("vitalBp").textContent=current.vitals?.bp??"—";
  $("vitalSpo").textContent=current.vitals?.spo2??"—";
}
function activateCase(id,{reset=false}={}){
  const item=clinicalCases.find(candidate=>candidate.id===id);
  if(!item||!validateCase(item))return;
  current=item;
  safeWrite(LAST_CASE_KEY,id);
  if(reset)clearDraft(id);
  const draft=reset?null:readDraft(id);
  picks=draft?[...draft.picks]:[];
  stepIndex=draft?draft.step:0;
  selectedAnswer=Number.isInteger(picks[stepIndex])?picks[stepIndex]:null;
  replayBefore=null;reportMode=false;lastRecorded=null;lastGrade=null;
  renderCatalog();renderReferences();renderStep();
}
function renderStep(){
  if(!current)return;
  reportMode=false;
  $("caseReport").hidden=true;$("caseExercise").hidden=false;
  renderCaseHeader();renderProgress();
  $("stepCounter").textContent=tr("step")+" "+(stepIndex+1)+" "+tr("of")+" "+current.steps.length;
  const stage=current.steps[stepIndex];
  $("stepTitle").textContent=tx(stage.title);
  $("skillLabel").textContent=skill(stepIndex);
  $("stepDescription").textContent=tx(stage.description);
  const host=$("optionList");host.replaceChildren();
  stage.options.forEach((option,index)=>{
    const button=document.createElement("button");
    button.type="button";button.className="answer";button.textContent=tx(option);
    if(selectedAnswer!==null){
      button.disabled=true;
      if(selectedAnswer===index)button.classList.add("chosen");
    }
    button.addEventListener("click",()=>{
      if(selectedAnswer!==null)return;
      selectedAnswer=index;picks[stepIndex]=index;saveDraft();renderStep();
    });
    host.append(button);
  });
  const feedback=$("stepFeedback"),next=$("nextStep");
  feedback.hidden=selectedAnswer===null;next.hidden=selectedAnswer===null;
  if(selectedAnswer!==null){
    const answer=stage.options[selectedAnswer];
    feedback.classList.toggle("caution",answer.points===0);
    feedback.textContent=tr(answer.points===2?"good":answer.points===1?"partial":"review")+": "+tx(answer.feedback);
    next.textContent=replayBefore!==null||stepIndex===current.steps.length-1?tr("finish"):tr("next");
  }
}
function proceed(){
  if(selectedAnswer===null)return;
  if(replayBefore!==null||stepIndex===current.steps.length-1){
    if(isFinished(current,picks))renderReport({record:true});
    return;
  }
  stepIndex++;selectedAnswer=Number.isInteger(picks[stepIndex])?picks[stepIndex]:null;
  saveDraft();renderStep();
}
function renderSkillReport(){
  const target=$("skillReport");target.replaceChildren();
  current.steps.forEach((stage,index)=>{
    const selected=stage.options[picks[index]];
    const top=Math.max(...stage.options.map(x=>x.points));
    const row=document.createElement("div");row.className="skill-row";
    const title=document.createElement("span");title.textContent=skill(index);
    const score=document.createElement("span");score.textContent=selected.points+" / "+top;
    const track=document.createElement("div");track.className="skill-meter";
    const fill=document.createElement("div");fill.className="skill-meter-fill";
    fill.style.width=100*(top?selected.points/top:0)+"%";
    track.append(fill);row.append(title,score,track);target.append(row);
  });
}
function renderReport({record=false}={}){
  if(!isFinished(current,picks))return;
  const result=grade(current,picks),signature=current.id+":"+picks.join(",");
  if(record && signature!==lastRecorded){
    const records=readHistory();
    const attempt={caseId:current.id,score:result.score,maxPoints:result.maxPoints,at:new Date().toISOString(),answers:[...picks],revision:current.revision??1};
    if(records && safeWrite(HISTORY_KEY,[...records.slice(-39),attempt])){
      lastRecorded=signature;
      clearDraft(current.id);
    }else{
      warning();
    }
  }
  lastGrade=result;reportMode=true;
  $("caseExercise").hidden=true;$("caseReport").hidden=false;
  renderCaseHeader();renderProgress(true);
  $("stepCounter").textContent=tr("completed");
  $("finalScore").textContent=result.score+" / "+result.maxPoints;
  const compare=$("compareMessage");
  if(replayBefore){
    const change=comparePath(current,replayBefore,picks);
    compare.hidden=false;
    compare.textContent=tr("compared")+": "+change.before+" / "+result.maxPoints+" · "+tr("comparedNew")+": "+change.after+" · "+tr("diff")+": "+(change.difference>=0?"+":"")+change.difference+". "+tr("replayNotice");
  }else{compare.hidden=true;compare.textContent="";}
  renderSkillReport();
  const priorities=reviewPriorities(current,picks);
  const target=$("decisionHistory");target.replaceChildren();
  const recordButton=document.createElement("button");recordButton.type="button";recordButton.textContent=lang==="ar"?"تنزيل تقرير قابل لإعادة الحساب":"Download reproducible practice record";recordButton.addEventListener("click",()=>{try{const record=makePracticeRecord(current,picks);const url=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="nabd-practice-"+current.id+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),500);}catch{warning();}});target.append(recordButton);

  const order=[...priorities.map(d=>d.index),...current.steps.map((_,i)=>i).filter(i=>!priorities.some(d=>d.index===i))];
  const note=document.createElement("p");note.textContent=lang==="ar"?"مراجعة تكيفية: القرارات ذات أكبر فجوة تعليمية أولاً.":"Adaptive review: largest learning gaps first.";target.append(note);
  order.forEach(index=>{
    const stage=current.steps[index];
    const option=stage.options[picks[index]];
    const card=document.createElement("article");card.className="hub-decision";
    const title=document.createElement("strong");title.textContent=tx(stage.title)+" · "+option.points+"/"+Math.max(...stage.options.map(x=>x.points));
    const explanation=document.createElement("p");explanation.textContent=tx(option.feedback);
    const replay=document.createElement("button");replay.type="button";replay.textContent=tr("replay");
    replay.addEventListener("click",()=>{
      replayBefore=[...picks];stepIndex=index;selectedAnswer=null;
      renderStep();
    });
    const alternatives=document.createElement("details");
    const summary=document.createElement("summary");summary.textContent=lang==="ar"?"مقارنة البدائل التعليمية":"Compare educational alternatives";alternatives.append(summary);
    const disclaimer=document.createElement("p");disclaimer.textContent=tr("replayNotice");alternatives.append(disclaimer);
    for(const alt of alternativeScores(current,picks,index)){
      const line=document.createElement("p");line.textContent=tx(stage.options[alt.answer])+" · "+alt.score+"/"+result.maxPoints+" ("+(alt.delta>=0?"+":"")+alt.delta+")"+(alt.selected?(lang==="ar"?" · اختيارك":" · your choice"):"");alternatives.append(line);
    }
    card.append(title,explanation,alternatives,replay);target.append(card);
  });
  renderHistory();renderCatalog();
}
function exportAttempt(){
  if(!lastGrade)return;
  try{
    const payload={kind:"NABD_ATLAS_EDUCATIONAL_SIMULATION",version:2,caseId:current.id,caseRevision:current.revision??1,score:lastGrade.score,maxPoints:lastGrade.maxPoints,decisions:lastGrade.decisions,medicalReview:"NOT_APPROVED_FOR_REAL_PATIENT_CARE",disclaimer:"This is not a clinical certificate."};
    const file=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(file);
    const a=document.createElement("a");a.href=url;a.download="nabd-atlas-"+current.id+"-practice.json";a.click();
    setTimeout(()=>URL.revokeObjectURL(url),500);
  }catch{$("compareMessage").hidden=false;$("compareMessage").textContent=tr("exportFailure");}
}
function translate(){
  document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";
  document.querySelectorAll("[data-i18n]").forEach(el=>el.textContent=tr(el.dataset.i18n));
  $("languageToggle").textContent=lang==="ar"?"English":"العربية";
  updateConnection();renderFilters();renderDepartments();renderHistory();renderCatalog();renderReferences();
  if(reportMode)renderReport();else renderStep();
}
document.querySelectorAll("[data-gallery-department]").forEach(button=>button.addEventListener("click",()=>{
  selectedDepartment=button.dataset.galleryDepartment;
  selectedLevel="all";searchQuery="";
  $("searchCases").value="";
  renderFilters();renderCatalog();
  $("caseList").scrollIntoView({behavior:"smooth",block:"start"});
}));
$("languageToggle").addEventListener("click",()=>{lang=lang==="ar"?"en":"ar";safeWrite(LANGUAGE_KEY,lang);translate();});
$("searchCases").addEventListener("input",e=>{searchQuery=e.target.value;renderCatalog();});
$("departmentFilter").addEventListener("change",e=>{selectedDepartment=e.target.value;renderCatalog();});
$("levelFilter").addEventListener("change",e=>{selectedLevel=e.target.value;renderCatalog();});
$("clearHistory").addEventListener("click",()=>{
  if(!confirm(tr("confirmClear")))return;
  if(!safeWrite(HISTORY_KEY,[])){warning();return;}
  renderHistory();renderCatalog();
});
$("nextStep").addEventListener("click",proceed);
$("restartCase").addEventListener("click",()=>activateCase(current.id,{reset:true}));
$("restartFromReport").addEventListener("click",()=>activateCase(current.id,{reset:true}));
$("exportAttempt").addEventListener("click",exportAttempt);
window.addEventListener("online",updateConnection);window.addEventListener("offline",updateConnection);
if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js",{scope:"./"}).catch(()=>{});
const warningNode=document.createElement("p");warningNode.id="storageWarning";warningNode.className="muted small";
$("caseReport").after(warningNode);
activateCase(current.id);
translate();
