/* Public learning and synthetic operations only. No authenticated records. */
export function rankedLessons(lessons,practice){
 return lessons.map((lesson,index)=>{const r=practice[lesson.id]||{}, total=lesson.quiz.length;const attempted=Number.isInteger(r.score);const score=attempted?Math.min(total,Math.max(0,r.score)):0;const ratio=total?score/total:0;return {lesson,index,attempted,ratio,priority:attempted&&ratio<1?0:!r.completed?1:2};}).sort((a,b)=>a.priority-b.priority||a.ratio-b.ratio||a.index-b.index);
}
export function simulate({backlog,arrivals,staff,capacity,days}){
 for(const [k,v] of Object.entries({backlog,arrivals,staff,capacity,days}))if(!Number.isInteger(v)||v<0||v>10000)throw Error("invalid "+k);
 if(days<1||days>30||staff<1||staff>100||capacity<1||capacity>100)throw Error("invalid bounds");
 let pending=backlog,processed=0;const points=[];for(let day=1;day<=days;day++){const workload=pending+arrivals;const done=Math.min(workload,staff*capacity);pending=workload-done;processed+=done;points.push({day,pending,done});}return{pending,processed,points};
}
export function related(graph,id){const node=graph.nodes.find(n=>n.id===id);if(!node)return [];return graph.nodes.filter(n=>n.id!==id&&graph.edges.some(e=>{const a=Array.isArray(e)?e[0]:e.from??e.source;const b=Array.isArray(e)?e[1]:e.to??e.target;return(a===id&&b===n.id)||(b===id&&a===n.id);}));}
export function reviewPipeline({sources,privacy,approval}){return [{id:"evidence",pass:sources===true},{id:"privacy",pass:privacy===true},{id:"human",pass:approval===true}];}

export function atlasGraph(topics){
 const ids=new Set(topics.map(t=>t.id)),edges=[],seen=new Set();
 for(const t of topics)for(const dest of t.links||[]){if(dest===t.id||!ids.has(dest))continue;const key=[t.id,dest].sort().join('|');if(!seen.has(key)){seen.add(key);edges.push([t.id,dest]);}}
 return {nodes:topics.map(t=>({id:t.id,label:{ar:t.ar,en:t.en},summary:{ar:t.summaryAr,en:t.summaryEn}})),edges};
}
export function findPath(graph,start,end){
 const ids=new Set(graph.nodes.map(n=>n.id));if(!ids.has(start)||!ids.has(end))return [];
 const queue=[[start]],seen=new Set([start]);for(let i=0;i<queue.length;i++){const path=queue[i],last=path[path.length-1];if(last===end)return path;for(const node of related(graph,last)){if(!seen.has(node.id)){seen.add(node.id);queue.push([...path,node.id]);}}}return [];
}
export function studyPlan(lessons,practice,budget){
 if(!Number.isInteger(budget)||budget<5||budget>180)throw Error('invalid study minutes');
 let remaining=budget;const selected=[];for(const row of rankedLessons(lessons,practice)){const minutes=row.lesson.minutes;if(!Number.isInteger(minutes)||minutes<1||minutes>remaining)continue;selected.push(row);remaining-=minutes;}return {selected,remaining,minutes:budget-remaining};
}
export function searchConcepts(graph,query,normalize){const q=normalize(String(query||'')).trim().split(/\s+/).filter(Boolean);return graph.nodes.filter(n=>q.every(token=>normalize([n.label.ar,n.label.en,n.id,n.summary.ar,n.summary.en].join(' ')).includes(token)));}
