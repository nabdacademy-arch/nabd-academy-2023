/* Descriptive self-study evidence only. No identity, credential or competency claims. */
export const CLINICAL_HISTORY_KEY='nabd_atlas_clinical_history_v1';
export const DOMAIN_LABELS={terminology:{ar:'المصطلحات الطبية',en:'Medical terminology'},anatomy:{ar:'التشريح',en:'Anatomy'},physiology:{ar:'الفيزيولوجيا',en:'Physiology'},research:{ar:'البحث والأدلة',en:'Research and evidence'}};
export function buildLearningDNA(lessons,raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid practice');
 const domains=new Map(),priorities=[];
 for(const l of lessons){const total=l.quiz.length,row=Object.hasOwn(raw,l.id)?raw[l.id]:undefined;
 const valid=row&&typeof row==='object'&&!Array.isArray(row);
 const completed=valid&&row.completed===true;
 const scored=Boolean(valid&&total>0&&Object.hasOwn(row,'score')&&Number.isInteger(row.score)&&row.score>=0&&row.score<=total);
 const d=domains.get(l.topic)??{id:l.topic,available:0,read:0,attempted:0,correct:0,questions:0};
 d.available++;if(completed)d.read++;if(scored){d.attempted++;d.correct+=row.score;d.questions+=total;}domains.set(l.topic,d);
 priorities.push({id:l.id,title:l.title,minutes:l.minutes,topic:l.topic,score:scored?row.score:null,total,priority:scored&&row.score<total?0:!scored?1:!completed?2:3});}
 const rows=[...domains.values()].map(d=>({...d,ratio:d.questions?d.correct/d.questions:null}));
 return {domains:rows,available:lessons.length,read:rows.reduce((a,d)=>a+d.read,0),attempted:rows.reduce((a,d)=>a+d.attempted,0),priorities:priorities.sort((a,b)=>a.priority-b.priority||((a.score??0)/Math.max(a.total,1))-((b.score??0)/Math.max(b.total,1)))};
}
export function clinicalDNA(cases,history,learningEvidence){
 if(!Array.isArray(history))throw Error('Invalid simulation history');
 const evidence=learningEvidence(cases,history.slice(-40));
 return {...evidence,departments:evidence.departments.map(d=>({...d,ratio:d.maxPoints?d.score/d.maxPoints:null}))};
}
