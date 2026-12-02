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
