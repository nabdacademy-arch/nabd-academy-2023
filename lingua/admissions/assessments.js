/* Low-stakes practice: all questions in English. No video-view tracking. */
(()=>{
'use strict';
const bank=window.NABD_ASSESSMENT_BANK||[], lessons=window.NABD_ACADEMIC_LESSONS||[];
const $=id=>document.getElementById(id);
const e=(tag,text)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;return x;};
const dayItems=(day,kind)=>bank.filter(x=>x.day===Number(day)&&(!kind||x.kind===kind));
let currentDay=1,open=false;
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function quiz(root,items,{heading='Quick check',showPassage=true}={}){
 root.replaceChildren(e('h4',heading));const form=e('form');form.lang='en';form.dir='ltr';const result=e('p');result.setAttribute('role','status');
 items.forEach((q,i)=>{const group=e('fieldset');if(showPassage&&q.passage)group.append(e('p',q.passage));group.append(e('legend',(i+1)+'. '+q.q));shuffle(q.options).forEach(opt=>{const label=e('label'),input=e('input');input.type='radio';input.name='assessment-'+i;input.value=opt;input.required=true;label.append(input,document.createTextNode(' '+opt));group.append(label);});form.append(group);});
 const button=e('button','Check answers');button.className='btn primary';button.type='submit';form.append(button,result);root.append(form);
 form.onsubmit=ev=>{ev.preventDefault();const d=new FormData(form);let correct=0;const feedback=[];items.forEach((q,i)=>{if(d.get('assessment-'+i)===q.correct)correct++;else feedback.push((i+1)+'. '+q.correct);});result.textContent=correct+' / '+items.length+' correct. '+(feedback.length?'Review: '+feedback.join(' · '):'Excellent work!');};
 form.onchange=()=>{result.textContent='';};
}
function shortChecks(day){
 currentDay=day;
 quiz($('lesson-quick-check'),[...dayItems(day,'language'),...dayItems(day,'reading')],{heading:'Lesson quick check · 2 questions'});
 quiz($('listening-quick-check'),dayItems(day,'reading'),{heading:'Listening comprehension · Listen to the text above before answering.',showPassage:false});
 const root=$('speaking-quick-check');root.replaceChildren(e('h4','Speaking reflection'),e('p',lessons[day-1].task));const form=e('form');form.lang='en';form.dir='ltr';
 ['I completed the speaking task aloud.','I used suitable words and complete sentences.','I listened to my recording or reviewed my speech.'].forEach(t=>{const label=e('label'),input=e('input');input.type='checkbox';label.append(input,document.createTextNode(' '+t));form.append(label);});
 const button=e('button','Review my speaking');button.type='submit';button.className='btn';const result=e('p');result.setAttribute('role','status');form.append(button,result);form.onsubmit=ev=>{ev.preventDefault();const n=form.querySelectorAll('input:checked').length;result.textContent=n+'/3 self-checks completed. This is reflection, not an automated speaking score.';};root.append(form);
 clearVideo();
}
function clearVideo(){const root=$('video-quick-check');if(root){root.hidden=true;root.replaceChildren();}}
function videoCheck(title,auto=false){
 if(!open)return;const root=$('video-quick-check');root.hidden=false;root.replaceChildren(e('h4','Post-video review'),e('p',title||'Selected lecture'),e('p','In English: write the main idea and one example from the video. Then try two related exercises from today’s NABD lesson. These questions are not verified against the individual video transcript.'));
 const label=e('label','What did you learn?');const input=e('textarea');input.rows=3;input.maxLength=2000;input.lang='en';input.dir='ltr';label.append(input);root.append(label);
 const area=e('div');root.append(area);quiz(area,[...dayItems(currentDay,'language'),...dayItems(currentDay,'vocabulary').slice(0,1)],{heading:'Related course practice · 2 questions'});
 if(!auto)root.scrollIntoView({block:'nearest'});
}
function final(){
 const root=$('final-questions');const select=$('final-mode');const value=select.value;
 const items=value==='all'?shuffle(bank):value==='exam'?shuffle(Array.from({length:60},(_,i)=>shuffle(dayItems(i+1))[0])):shuffle(bank.filter(x=>x.day>=Number(value)&&x.day<Number(value)+7));
 quiz(root,items,{heading:value==='exam'?'Comprehensive practice exam · 60 questions':value==='all'?'Full question bank · 300 questions':'Weekly review · '+items.length+' questions'});
}
function start(){open=true;const select=$('final-mode');select.replaceChildren(new Option('Comprehensive mock exam (60 questions)','exam'),new Option('Full question bank (300 questions)','all'),...Array.from({length:9},(_,i)=>new Option('Days '+(i*7+1)+'–'+Math.min(60,i*7+7),String(i*7+1))));$('final-questions').replaceChildren();$('final-start').onclick=final;}
function close(){open=false;clearVideo();['lesson-quick-check','listening-quick-check','speaking-quick-check','final-questions'].forEach(id=>$(id)?.replaceChildren());}
window.NABD_ASSESSMENTS={start,close,day:shortChecks,video:videoCheck,clearVideo};
})();