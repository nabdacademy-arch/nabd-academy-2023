import assert from 'node:assert/strict';
import {clinicalCases} from '../clinical-cases.mjs';
import {visualFor,lessons} from '../visual-data.mjs';
import {drawings,visualUrl} from '../visual-art.mjs';
import {speechText,narrator} from '../visual-audio.mjs';
assert.equal(Object.keys(drawings).length,12);assert.equal(lessons.length,5);
for(const c of clinicalCases){assert.ok(drawings[visualFor(c.department).image]);for(const l of ['ar','en']){assert.ok(speechText(c,l).includes(c.patient[l]));assert.ok(speechText(c,l).includes(c.vitals.hr));assert.ok(speechText(c,l,'step',0).includes(c.steps[0].description[l]));assert.equal(speechText(c,l,'feedback',0,null),'');assert.equal(speechText(c,l,'feedback',0,0),c.steps[0].options[0].feedback[l]);}}
for(const l of lessons){assert.ok(drawings[l.image]);assert.ok(l.source.startsWith('https://'));for(const lang of ['ar','en']){assert.ok(l.options[lang][l.correct]);assert.equal(l.points[lang].length,3);}}
assert.ok(visualUrl('unknown').startsWith('data:image/svg+xml'));assert.ok(!Object.values(drawings).some(s=>/<script|<foreignObject|onload=/i.test(s)));
const states=[],spoken=[];globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
globalThis.speechSynthesis={cancel(){},getVoices(){return [{lang:'ar-SA',localService:true},{lang:'en-US',localService:false}]},speak(u){spoken.push(u);u.onstart();}};
try{let n=narrator({onStatus:s=>states.push(s)});assert.equal(n.play('اختبار','ar'),true);assert.equal(spoken[0].lang,'ar');assert.equal(spoken[0].voice.localService,true);assert.equal(n.play('test','en'),false);assert.equal(states.at(-1),'noVoice');n.stop();assert.equal(states.at(-1),'stopped');}finally{delete globalThis.speechSynthesis;delete globalThis.SpeechSynthesisUtterance;}
console.log('Visual catalogue, 22 bilingual case transcripts, quizzes and local speech guardrails passed');