"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const {runInNewContext}=require("node:vm");
const source=readFileSync(require.resolve("../assets/js/student-classroom.js"),"utf8");
const show=source.slice(source.indexOf("  function showMedia("),source.indexOf("  function studyViewer("));

function player(lang,online){
 const el=(tag,cls,textContent)=>({
  tag,textContent,children:[],
  classList:{add(){},remove(){}},
  append(...children){this.children.push(...children);},
  replaceChildren(){this.children=[];},
  querySelector(tag){return this.children.find(child=>child.tag===tag);},
  setAttribute(){},addEventListener(event,cb){this[event]=cb;},
  focus(){this.focused=true;}
 });
 const stage=el("div"),current={stage},root={navigator:{onLine:online}};
 const context={root,youtubeStandardEmbed:()=>null,active:current,valid:()=>true,el,action:label=>el("button","",label),t:(ar,en)=>lang==="ar"?ar:en};
 runInNewContext(show,context);
 context.showMedia(current,{kind:"embed",src:"https://www.youtube-nocookie.com/embed/abcdefghijk"},"Lesson");
 return {stage,root,context};
}
for(const lang of ["ar","en"]){
 test(lang+": offline embeds can retry in the same player after reconnection",()=>{
  const {stage,root}=player(lang,false);
  assert.equal(stage.querySelector("iframe"),undefined);
  assert.match(stage.querySelector("p").textContent,lang==="ar"?/لا يوجد اتصال/:/You are offline/);
  const retry=stage.querySelector("button");
  retry.click();
  assert.equal(stage.querySelector("button"),retry);
  root.navigator.onLine=true;
  retry.click();
  assert.equal(stage.querySelector("button"),undefined);
  assert.match(stage.querySelector("iframe").src,/youtube-nocookie/);
  assert.equal(stage.querySelector("iframe").focused,true);
 });
}
test("an online lesson embeds immediately and a closed viewer cannot retry",()=>{
 assert.match(player("en",true).stage.querySelector("iframe").src,/youtube-nocookie/);
 const {stage,root,context}=player("en",false);
 root.navigator.onLine=true;
 context.active=null;
 stage.querySelector("button").click();
 assert.equal(stage.querySelector("iframe"),undefined);
});
