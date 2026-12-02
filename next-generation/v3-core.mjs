import {TOPICS,TOPIC_BY_ID,connectedIds} from "../learning/knowledge-data.mjs";
import {lessons} from "../atlas/visual-data.mjs";
import {hdImage} from "../atlas/visual-hd.mjs";
import {cases,cleanHistory} from "./studio-core.mjs";
import {checkPracticeRecord,comparePracticeRecords,grade} from "../atlas/clinical-engine.mjs";
export {cases,lessons};
export function caseDialogue(id,key,lang){
 const c=cases.find(x=>x.id===id),l=lang==="en"?"en":"ar";if(!c)return "";
 if(key==="history")return c.patient[l];
 if(key==="observations")return Object.entries(c.vitals||{}).map(([k,v])=>k.toUpperCase()+": "+String(v)).join(" · ")||(l==="ar"?"لا توجد قياسات في السيناريو.":"No measurements in this scenario.");
 if(key==="objective")return c.objectives?.[l]||(l==="ar"?"راجع خطوات الحالة التعليمية.":"Review the scenario steps.");
 if(key==="limitations")return l==="ar"?"لم يُذكر ذلك في الحالة المكتوبة؛ لا يمكنني اختراع تفاصيل إضافية.":"That information is not provided in the written scenario; no additional facts are invented.";
 return "";
}
export function compareShared(a,b){try{return comparePracticeRecords(cases,a,b);}catch{return null;}}
export function validateShared(input){try{if(typeof input!=="string"||input.length>18000)return null;return checkPracticeRecord(cases,JSON.parse(input));}catch{return null;}}
export function lessonMedia(id,lang){if(!lessons.some(l=>l.id===id))return null;const l=lang==="en"?"en":"ar",x=hdImage(id,l);return {audio:"../atlas/audio/lesson-"+id+"-"+l+".mp3",image:"../atlas/"+x.url.replace(/^\.\//,""),source:x.source,license:x.license,credit:x.credit};}
export function topicById(id){return TOPIC_BY_ID[id]||null;}
const norm=s=>String(s||"").normalize("NFKC").toLowerCase().replace(/[\u064b-\u065f]/g,"").replace(/[أإآ]/g,"ا").trim();
export function tutorSearch(q){const t=norm(q).slice(0,160);if(t.length<2)return [];return TOPICS.map(x=>({x,score:[x.ar,x.en].some(v=>norm(v)===t)?3:[x.ar,x.en].some(v=>norm(v).includes(t))?2:[x.summaryAr,x.summaryEn].some(v=>norm(v).includes(t))?1:0})).filter(x=>x.score).sort((a,b)=>b.score-a.score||a.x.id.localeCompare(b.x.id)).slice(0,5).map(x=>x.x);}
export function cleanQuiz(input){const result={};if(!input||typeof input!=="object")return result;for(const x of TOPICS){const v=input[x.id];if(v&&Number.isInteger(v.right)&&Number.isInteger(v.total)&&v.right>=0&&v.total>=v.right&&v.total<=1000)result[x.id]={right:v.right,total:v.total};}return result;}
export function quizNext(history){const h=cleanQuiz(history);return [...TOPICS].sort((a,b)=>{const av=h[a.id]||{right:0,total:0},bv=h[b.id]||{right:0,total:0};const priority=v=>v.total===0?1:1-v.right/v.total;return priority(bv)-priority(av)||av.total-bv.total||a.id.localeCompare(b.id);})[0];}
export function quizQuestion(id){const t=topicById(id);if(!t)return null;const options=[t,...TOPICS.filter(x=>x.id!==id).slice(0,3)].sort((a,b)=>a.id.localeCompare(b.id));return {id,options,answer:options.findIndex(x=>x.id===id),prompt:{ar:t.summaryAr,en:t.summaryEn}};}
export function answerQuiz(history,id,index){const h=cleanQuiz(history),q=quizQuestion(id);if(!q||!Number.isInteger(index)||index<0||index>=q.options.length)return h;const v=h[id]||{right:0,total:0};if(v.total>=1000)return h;return {...h,[id]:{right:v.right+Number(index===q.answer),total:v.total+1}};}
export function researchIdeas(id,lang){const t=topicById(id);if(!t)return [];const l=lang==="en"?"en":"ar";return connectedIds(id).slice(0,4).map(k=>TOPIC_BY_ID[k]).filter(Boolean).map(x=>l==="ar"?"كيف تعرض المراجع التعليمية العلاقة بين "+t.ar+" و"+x.ar+"؟":"How do educational references describe the relationship between "+t.en+" and "+x.en+"?");}
export function quizTotals(history){const v=Object.values(cleanQuiz(history));return {right:v.reduce((n,x)=>n+x.right,0),total:v.reduce((n,x)=>n+x.total,0),topics:v.length};}
