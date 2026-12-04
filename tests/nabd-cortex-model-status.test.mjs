import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html=readFileSync(new URL('../nabd-cortex.html',import.meta.url),'utf8');
const loader=html.slice(html.indexOf('async function loadModelStatus('),html.indexOf('function renderProbeCooldown('));
const node=()=>({children:[],append(...children){this.children.push(...children);},replaceChildren(){this.children=[];}});
const verified={data:{ok:true,release:'V10',probe:{verified:true,model:'demo'},providers:[
 {provider:'fixture',model:'demo',configured:true,latest:{verified:true,model:'demo',finished_at:'2026-01-01T00:00:00Z'}}
]}};
function statusPage(responses){
 const els=new Map();
 const context={
  authorized:true,probeNextAllowed:0,fmt:x=>x,renderProbeCooldown(){},
  el(id){if(!els.has(id))els.set(id,node());return els.get(id);},
  make(tag,textContent){return {...node(),textContent};},
  db:{functions:{async invoke(name,{body}){
   assert.equal(name,'nabd-cortex');assert.equal(body.action,'model_status');
   const reply=responses.shift();if(reply instanceof Error)throw reply;return reply;
  }}}
 };
 runInNewContext(loader,context);
 return {render:()=>context.loadModelStatus(),el:context.el};
}
for(const failure of [new Error('internal diagnostics'),{error:{message:'internal diagnostics'}}]){
 test('a failed status refresh clears old verification and allows recovery',async()=>{
  const page=statusPage([verified,failure,verified]);
  await page.render();
  assert.match(page.el('providerReadiness').children[0].children[1].textContent,/استجابة حية مؤكدة/);
  await page.render();
  assert.equal(page.el('providerReadiness').children.length,0);
  assert.match(page.el('serverRelease').textContent,/غير متحقق/);
  assert.match(page.el('modelStatus').textContent,/تعذّر تحديث/);
  assert.doesNotMatch(page.el('modelStatus').textContent,/internal diagnostics/);
  await page.render();
  assert.equal(page.el('providerReadiness').children.length,1);
  assert.match(page.el('modelStatus').textContent,/نجاح موثق/);
 });
}
