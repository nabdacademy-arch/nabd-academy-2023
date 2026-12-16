/* Lecture signature dashboard: enrolled public study references only.
 * Uses the original classroom viewer and access checks. Session-only saved/opened lists. */
(function(root){"use strict";
let cleanup=()=>{},selectCourse=()=>false;
const PAGE_SIZE=6;
const images={"medical-terminology":"diffusion.webp","general-anatomy":"heart.webp","physiology":"heart.webp","biochemistry":"diffusion.webp","pathology":"blood.webp"};
const credits={"heart.webp":"BruceBlaus · CC BY 3.0","diffusion.webp":"OpenStax · CC BY 3.0","blood.webp":"DocImages · CC0","neuron.webp":"BruceBlaus · CC BY 3.0","asthma-ar.webp":"NIH/NHLBI · Public domain","asthma-en.webp":"NIH/NHLBI · Public domain"};
const sources={"heart.webp":"Blausen_0452_Heart_BloodFlow.png","diffusion.webp":"0305_Simple_Diffusion_Across_Plasma_Membrane_labeled.jpg","blood.webp":"Human_Blood_Smear.png","neuron.webp":"Blausen_0657_MultipolarNeuron.png","asthma-ar.webp":"Asthma_attack-illustration_NIH-ar.jpg","asthma-en.webp":"Asthma_attack-illustration_NIH.jpg"};
function art(course,item,lang){const title=(item.title+" "+item.reference).toLowerCase().normalize("NFKC");
 if(/neuron|nervous|neurology|عصب|دماغ/.test(title))return "neuron.webp";
 if(/asthma|الربو/.test(title))return "asthma-"+lang+".webp";
 if(/cardiovascular|cardiac|\bheart\b|القلب|قلبية/.test(title))return "heart.webp";
 if(/blood smear|hematology|مسحة دم|خلايا الدم|كريات الدم/.test(title))return "blood.webp";
 if(/\bdiffusion\b|الانتشار عبر|انتشار الجزيئات/.test(title))return "diffusion.webp";
 return null;
}
function pageRows(rows,page){const pages=Math.max(1,Math.ceil(rows.length/PAGE_SIZE)),index=Math.max(0,Math.min(pages-1,Number.isInteger(page)?page:0));return {rows:rows.slice(index*PAGE_SIZE,(index+1)*PAGE_SIZE),page:index,pages};}
function entries(courses,paths){return courses.flatMap(course=>["ar","en"].flatMap(lang=>{const path=paths[course.slug]?.[lang];return (path?.items||[]).map((item,index)=>({key:JSON.stringify([String(course.id),lang,index]),course,lang,path,item,index}));}));}
function searchKey(value){return String(value??"").normalize("NFKC").toLowerCase().replace(/[\u064b-\u065f\u0670\u0640]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").trim();}
function filter(rows,{query="",course="",language="",mode="all",unit=""}={}){
 const words=searchKey(query).split(/\s+/).filter(Boolean);
 return rows.filter(r=>(!course||String(r.course.id)===course)&&(!language||r.lang===language)&&
   (mode==="legacy"?r.item.legacyWatch===true:r.item.legacyWatch!==true)&&(!unit||r.item.unit?.en===unit)&&
   (mode!=="primary"||r.item.primary===true)&&(mode!=="recorded"||r.item.kind==="video"&&r.item.metadataVerified===true)&&
   (!words.length||words.every(word=>searchKey([r.item.title,r.item.reference,r.item.unit?.ar,r.item.teacher||r.path.teacher,r.course.title_ar,r.course.title_en].join(" ")).includes(word))));
}
function mount(host,original,courses,valid,lang){clear();if(!host||!original||!valid())return;
 const ar=lang==="ar",t=(a,e)=>ar?a:e,rows=entries(courses,root.NABDStudyPaths||{}),saved=new Set(),opened=new Set(),recent=[];let mode="all",page=0;
 const n=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!=null)x.textContent=txt;return x;};
 const button=(txt,fn,cls="nls-btn")=>{const b=n("button",cls,txt);b.type="button";b.addEventListener("click",()=>{if(valid())fn()});return b;};
 const link=(txt,url,cls="nls-btn")=>{const a=n("a",cls,txt);a.href=url;return a;};
 const titleOf=r=>r.item.module==="embryology"?t("علم الأجنة · ضمن التشريح","Embryology · within anatomy"):(ar?r.course.title_ar||r.course.title_en:r.course.title_en||r.course.title_ar);
 const shell=n("section","nls-shell");shell.dir=ar?"rtl":"ltr";shell.setAttribute("aria-label",t("محاضرات نبض","NABD Lectures"));
 const hero=n("header","nls-banner"),brand=n("div","nls-banner-title");
 brand.append(n("small","","NABD / LECTURE INDEX"),n("h2","",t("فهرس المحاضرات","Lecture index")),
   n("p","",t("اعثر على مورد المساق حسب العنوان أو اللغة. ستجد مواد المحاضر المنشورة في قسم مستقل.","Find course resources by title or language. Published lecturer materials have their own section.")));
 hero.append(brand);shell.append(hero);
 const layout=n("div","nls-layout"),side=n("div","nls-side"),main=n("div","nls-main");
 const extras=n("details","nls-extra"),extraTitle=n("summary","",t("موارد إضافية ونشاط هذه الجلسة","Extra resources and session activity"));
 extras.append(extraTitle,side);layout.append(main,extras);shell.append(layout);
 const sideBox=(title)=>{const s=n("section","nls-panel");s.append(n("h3","",title));side.append(s);return s;};
 const progressBox=sideBox(t("المصادر المفتوحة في هذه الجلسة","Sources opened in this session")),progress=n("progress","");progress.max=Math.max(1,rows.length);progress.value=0;progress.setAttribute("aria-label",t("المصادر المفتوحة هذه الجلسة","Sources opened this session"));const progressText=n("p","");progressBox.append(progress,progressText,n("small","",t("فتح المصدر لا يعني إكمال المحاضرة.","Opening a source is not lecture completion.")));
 const schedule=sideBox(t("الجدول القادم","Upcoming schedule"));schedule.append(n("p","",t("المواعيد المنشورة والمؤكدة في الحرم.","Confirmed published sessions in campus.")),link(t("عرض كامل الجدول ↗","View schedule ↗"),"nabd-campus.html#sessions"));
 const savedBox=sideBox(t("محاضراتي المحفوظة","Saved lectures")),savedList=n("div","nls-mini");savedBox.append(savedList,n("small","",t("الحفظ لهذه الجلسة فقط.","Saved for this session only.")));
 const activityBox=sideBox(t("النشاط الأخير","Recent activity")),recentList=n("div","nls-mini");activityBox.append(recentList);
 const toolbar=n("div","nls-tabs"),filters=n("div","nls-filters"),grid=n("div","nls-grid"),message=n("p","nls-status");
 message.setAttribute("role","status");grid.tabIndex=-1;grid.setAttribute("aria-label",t("نتائج فهرس المحاضرات","Lecture index results"));
 const materialsJump=button(t("مواد هذا المساق","Published course materials"),()=>revealMaterials(courseSelect.value));materialsJump.hidden=true;
 const sourceNote=n("p","nls-source-note",t("هذه مصادر خارجية مقترحة، وليست تسجيلات نبض.","Suggested external sources, not NABD recordings."));
 main.append(filters,toolbar,materialsJump,sourceNote,message,grid);
 const tabButtons=[];for(const [id,a,e] of [["all","الكل","All"],["primary","المصادر الأساسية","Primary sources"],["recorded","فيديوهات موثقة","Documented videos"],["saved","المحفوظة","Saved"],...(rows.some(r=>r.item.legacyWatch)?[["legacy","سجل التشريح السابق","Previous anatomy viewing"]]:[])]){
  const b=button(t(a,e),()=>{mode=id;page=0;draw()},"nls-tab");b.setAttribute("aria-pressed",String(id==="all"));tabButtons.push([id,b]);toolbar.append(b);
 }
 const search=n("input","");search.type="search";search.placeholder=t("ابحث في المحاضرات…","Search lectures…");search.setAttribute("aria-label",search.placeholder);search.maxLength=150;
 const select=(label,options)=>{const s=n("select","");s.setAttribute("aria-label",label);for(const [v,l] of options){const o=n("option","",l);o.value=v;s.append(o);}return s;};
 const courseSelect=select(t("الدورة","Course"),[["",t("جميع دوراتي","All my courses")],...courses.map(c=>[String(c.id),ar?c.title_ar||c.title_en:c.title_en||c.title_ar])]);
 const language=select(t("لغة المحاضرة","Lecture language"),[["",t("كل اللغات","All languages")],["ar","العربية"],["en","English"]]);
 const chapter=select(t("محور التشريح","Anatomy chapter"),[]);
 function syncChapters(){
  const anatomy=courses.find(c=>c.slug==="general-anatomy");
  const active=anatomy&&(courseSelect.value===String(anatomy.id)||!courseSelect.value&&courses.length===1);
  const groups=new Map(rows.filter(r=>r.course.slug==="general-anatomy"&&r.item.primary&&r.item.kind==="series"&&r.item.unit)
   .map(r=>[r.item.unit.en,ar?r.item.unit.ar:r.item.unit.en]));
  const before=chapter.value;chapter.replaceChildren();
  for(const [value,label] of [["",t("كل محاور التشريح","All anatomy chapters")],...groups]){
   const o=n("option","",label);o.value=value;chapter.append(o);
  }
  chapter.hidden=!active||mode==="legacy"||language.value==="en"||!groups.size;
  chapter.value=chapter.hidden?"":before;
  if(chapter.selectedIndex<0)chapter.selectedIndex=0;
 }
 filters.append(search,courseSelect,language,chapter);
 for(const x of [search,courseSelect,language,chapter])x.addEventListener(x===search?"input":"change",()=>{page=0;draw()});
 function image(r,file){
  const wrap=n("figure","nls-reference");
  const img=n("img","");img.src="atlas/media-hd/"+file;img.alt=t("صورة مرجعية تعليمية","Educational reference illustration");
  img.loading="lazy";img.decoding="async";img.width=600;img.height=360;
  img.addEventListener("error",()=>wrap.remove());
  const caption=n("figcaption",""),attribution=link(credits[file],"https://commons.wikimedia.org/wiki/File:"+sources[file],"nls-credit");
  attribution.target="_blank";attribution.rel="noopener noreferrer";caption.append(attribution);wrap.append(img,caption);return wrap;
 }
 function open(r){
  if(!valid())return;
  const target=[...original.querySelectorAll(".nsc-lesson[data-nsc-course]")].find(x=>x.dataset.nscCourse===String(r.course.id)&&x.dataset.nscLanguage===r.lang&&x.dataset.nscIndex===String(r.index));
  const classroom=target?.closest(".nsc-classroom"),path=target?.closest(".nsc-language-path"),trigger=target?.querySelector(".nsc-study-title-button");
  if(!classroom||!path||!trigger){message.textContent=t("هذا المصدر غير مدرج في مساقك.","This source is not listed in your course.");return;}
  classroom.open=true;path.open=true;
  const request=new CustomEvent("nabd:open-lecture",{cancelable:true,detail:{returnFocus:document.activeElement}});
  if(trigger.dispatchEvent(request))return;
  opened.add(r.key);recent.splice(0,recent.length,...[r.key,...recent.filter(k=>k!==r.key)].slice(0,5));drawSide();
 }
 function save(r){
  if(saved.has(r.key))saved.delete(r.key);else saved.add(r.key);draw();
  const again=[...grid.querySelectorAll("[data-nls-save]")].find(el=>el.dataset.nlsSave===r.key);
  (again||tabButtons.find(([id])=>id===mode)?.[1])?.focus({preventScroll:true});
 }
 function meta(r){return r.item.embedAllowed===false?t("عرض من المصدر","Watch at source"):r.item.kind==="video"&&r.item.metadataVerified===true?t("فيديو موثق","Documented video"):r.item.kind==="series"?t("قائمة تشغيل","Playlist"):r.item.kind==="directory"?t("فهرس المصدر","Source directory"):t("رابط تعليمي","Learning link");}
 function details(r){
  const copy=n("div","nls-copy"),heading=n("div","nls-title-line");
  heading.append(n("h3","",r.item.title),n("span","nls-status-tag",meta(r)));
  if(r.item.primary)heading.append(n("span","nls-primary-tag",t("مصدر أساسي","Primary source")));
  const parts=[titleOf(r),r.item.teacher||r.path.teacher,r.lang==="ar"?"العربية":"English",r.item.durationSeconds?root.NABDClassroom.durationLabel(r.item.durationSeconds):t("المدة غير موثقة","Duration unverified")];
  copy.append(heading,n("p","nls-meta",parts.filter(Boolean).join(" · ")));
  const actions=n("div","nls-actions"),watch=button(r.item.embedAllowed===false||r.item.kind==="directory"?t("خيارات المصدر","Source options"):t("▶ مشاهدة","▶ Watch"),()=>open(r),"nls-btn nls-primary");
  const pin=button(saved.has(r.key)?t("✓ محفوظ","✓ Saved"):t("☆ حفظ","☆ Save"),()=>save(r));pin.dataset.nlsSave=r.key;pin.setAttribute("aria-pressed",String(saved.has(r.key)));
  const source=link(t("المصدر ↗","Source ↗"),r.item.source);source.target="_blank";source.rel="noopener noreferrer";
  actions.append(watch,pin,source);copy.append(actions);return copy;
 }
 function drawSide(){progress.value=opened.size;progressText.textContent=opened.size+" / "+rows.length+" "+t("مصدر مفتوح هذه الجلسة","sources opened this session");for(const [list,keys,empty] of [[savedList,[...saved],t("لا توجد محاضرات محفوظة.","No saved lectures.")],[recentList,recent,t("لا يوجد نشاط بعد.","No activity yet.")]]){list.replaceChildren();if(!keys.length)list.append(n("p","",empty));for(const key of keys.slice(0,3)){const r=rows.find(x=>x.key===key);if(r)list.append(button(r.item.title,()=>open(r),"nls-mini-button"));}}}
 function draw(){
  if(!valid())return;
  syncChapters();
  for(const [id,b] of tabButtons)b.setAttribute("aria-pressed",String(mode===id));
  const visible=filter(rows,{query:search.value,course:courseSelect.value,language:language.value,mode,unit:chapter.value}).filter(r=>mode!=="saved"||saved.has(r.key));
  materialsJump.hidden=!courseSelect.value;
  message.textContent=visible.length+" "+t("مورد تعليمي","study resources");
  const listing=pageRows(visible,page);page=listing.page;grid.replaceChildren();pager.replaceChildren();
  for(const [i,r] of listing.rows.entries()){
   const card=n("article","nls-card"),number=n("span","nls-index",String(page*PAGE_SIZE+i+1).padStart(2,"0"));number.setAttribute("aria-hidden","true");
   card.append(number,details(r));const file=art(r.course,r.item,r.lang);if(file)card.append(image(r,file));grid.append(card);
  }
  if(!visible.length)grid.append(n("p","nls-empty",t("لا توجد مصادر مطابقة. جرّب تغيير الفلاتر.","No matching sources. Try changing the filters.")));
  const go=delta=>{page+=delta;draw();grid.focus({preventScroll:true});grid.scrollIntoView({block:"start"});};
  if(listing.pages>1){
   const prev=button(t("السابق","Previous"),()=>go(-1)), next=button(t("التالي","Next"),()=>go(1));prev.disabled=page===0;next.disabled=page===listing.pages-1;
   pager.append(prev,n("span","",t("صفحة ","Page ")+(page+1)+" / "+listing.pages),next);
  }
  drawSide();
 }
 const pager=n("nav","nls-pagination");pager.setAttribute("aria-label",t("صفحات المحاضرات","Lecture pages"));main.append(pager);
 function revealMaterials(id){
  const card=courses.some(c=>String(c.id)===String(id))?document.getElementById("mdl-lecture-"+id):null;
  materials.open=true;
  const details=card?.querySelector(".nsc-classroom");
  if(details)details.open=true;
  const target=details?.querySelector("summary")||materials.querySelector("summary");
  target?.focus({preventScroll:true});(card||materials).scrollIntoView({block:"start"});
 }
 const materials=n("details","nls-materials");materials.append(n("summary","",t("مواد المحاضر المنشورة","Published course materials")));original.before(materials);materials.append(original);
 const resources=n("section","nls-resources");
 resources.append(n("h3","",t("روابط الدراسة","Study links")),button(t("مواد المحاضر المنشورة","Published course materials"),()=>{materials.open=true;materials.scrollIntoView({block:"start"})}),link(t("نماذج ثلاثية الأبعاد","3D models"),"atlas/"),link(t("الحالات السريرية","Clinical cases"),"atlas/clinical-hub.html"),link(t("الاختبارات","Quizzes"),"#mdl-exams-section"),link(t("البصمة المعرفية","Medical DNA"),"learning/nexus-lab.html#medical-dna"));
 extras.append(resources);host.append(shell);
 if(rows.length)original.classList.add("nls-original-catalog");
 selectCourse=id=>{if(!valid()||!courses.some(c=>String(c.id)===String(id)))return false;courseSelect.value=String(id);search.value="";language.value="";mode="all";page=0;draw();if(rows.some(r=>String(r.course.id)===String(id))){host.scrollIntoView({block:"start"});courseSelect.focus({preventScroll:true});}else revealMaterials(id);return true;};
 draw();
 cleanup=()=>{shell.remove();original.classList.remove("nls-original-catalog");materials.before(original);materials.remove();saved.clear();opened.clear();recent.length=0;};
}
function clear(){cleanup();cleanup=()=>{};selectCourse=()=>false;}
const api={entries,filter,art,pageRows,mount,clear,focusCourse:id=>selectCourse(id)};if(typeof module==="object"&&module.exports)module.exports=api;else root.NABDLectureSignature=Object.freeze(api);
})(typeof window!=="undefined"?window:globalThis);
