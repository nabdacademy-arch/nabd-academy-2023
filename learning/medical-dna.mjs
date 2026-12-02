import {CATALOG} from './content.mjs';
import {PRACTICE_KEY} from './zero-core.mjs';
import {buildLearningDNA,clinicalDNA,CLINICAL_HISTORY_KEY,DOMAIN_LABELS} from './medical-dna-core.mjs';
const root=document.getElementById('medical-dna');
const $=id=>document.getElementById(id);
const lang=()=>document.documentElement.lang==='en'?'en':'ar';
const t=(ar,en)=>lang()==='ar'?ar:en;
let enabled=false,clinicalEnabled=false,epoch=0;
const n=(tag,s,cls)=>{const e=document.createElement(tag);if(s!==undefined)e.textContent=s;if(cls)e.className=cls;return e;};
function link(s,url){const a=n('a',s);a.href=url;return a;}
function ratioCard(title,read,coverage,ratio){const c=n('article',undefined,'card dna-domain');c.append(n('strong',title),n('span',read),n('small',coverage));if(ratio!==null){const progress=n('progress');progress.max=100;progress.value=Math.round(ratio*100);progress.setAttribute('aria-label',title);c.append(progress,n('span',Math.round(ratio*100)+'%'));}else c.append(n('span',t('لا توجد نتيجة قابلة للقياس','No scored evidence')));return c;}
function read(key,fallback){const raw=localStorage.getItem(key);return raw===null?fallback:JSON.parse(raw);}
function render(){const out=$('dna-results');out.replaceChildren();if(!enabled)return;try{const p=buildLearningDNA(CATALOG.lessons,read(PRACTICE_KEY,{}));out.append(n('p',t('الدروس المقروءة: ','Lessons read: ')+p.read+'/'+p.available+' · '+t('الدروس ذات اختبار مسجل: ','Lessons with recorded quiz: ')+p.attempted+'/'+p.available));const grid=n('div',undefined,'cards');for(const d of p.domains)grid.append(ratioCard(DOMAIN_LABELS[d.id]?.[lang()]??d.id,t('قراءة: ','Read: ')+d.read+'/'+d.available,t('تغطية الاختبارات: ','Quiz coverage: ')+d.attempted+'/'+d.available,d.ratio));out.append(grid,n('h3',t('خطوة المراجعة التالية','Next revision step')));for(const p0 of p.priorities.slice(0,3)){const row=n('div',undefined,'card');row.append(link(p0.title[lang()],'./index.html#lesson/'+encodeURIComponent(p0.id)),n('small',p0.score===null?t('غير مختبر','Not assessed'):t('أفضل نتيجة محفوظة محليًا: ','Best locally stored score: ')+p0.score+'/'+p0.total));out.append(row);}}catch{out.append(n('p',t('تعذرت قراءة سجل التدريب. لم نغيّر البيانات.','Practice could not be read. No data changed.')));}}
async function renderClinical(){const out=$('dna-clinical'),run=++epoch;out.replaceChildren();if(!enabled||!clinicalEnabled)return;out.textContent=t('قراءة المحاكاة المحلية…','Reading local simulation…');try{const [{clinicalCases,clinicalDepartments},{learningEvidence}]=await Promise.all([import('../atlas/clinical-cases.mjs'),import('../atlas/clinical-engine.mjs')]);const p=clinicalDNA(clinicalCases,read(CLINICAL_HISTORY_KEY,[]),learningEvidence);if(run!==epoch||!enabled||!clinicalEnabled)return;out.replaceChildren(n('p',t('حالات ذات محاولة مكتملة قابلة لإعادة الحساب: ','Cases with reproducible completed attempts: ')+p.completed+'/'+p.available));const grid=n('div',undefined,'cards');for(const d of p.departments){const label=clinicalDepartments.find(x=>x.id===d.department)?.[lang()]??d.department;grid.append(ratioCard(label,t('تغطية الحالات: ','Case coverage: ')+d.completed+'/'+d.available,t('آخر المحاولات المكتملة: ','Latest completed attempts: ')+d.score+'/'+d.maxPoints,d.ratio));}out.append(grid);}catch{if(run===epoch&&enabled&&clinicalEnabled)out.textContent=t('تعذرت قراءة وحدات المحاكاة. افتح المستشفى عند توفر الاتصال أو احفظ حزمة أطلس.','Simulation modules unavailable. Open the hospital when connected or save the Atlas pack.');}}
function reset(){enabled=false;clinicalEnabled=false;epoch++;$('dna-results').replaceChildren();$('dna-clinical').replaceChildren();$('dna-controls').hidden=true;$('dna-show').hidden=false;}
$('dna-show').addEventListener('click',()=>{enabled=true;$('dna-show').hidden=true;$('dna-controls').hidden=false;render();});
$('dna-hide').addEventListener('click',reset);
$('dna-show-clinical').addEventListener('click',()=>{clinicalEnabled=true;renderClinical();});
window.addEventListener('storage',e=>{if(e.key===PRACTICE_KEY||e.key===null)render();if(e.key===CLINICAL_HISTORY_KEY||e.key===null)renderClinical();});
window.addEventListener('pageshow',reset);window.addEventListener('pagehide',reset);
new MutationObserver(()=>{render();renderClinical();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
reset();
