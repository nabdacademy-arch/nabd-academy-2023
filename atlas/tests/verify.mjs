import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {scenario} from "../scenario-data.mjs";
const root=new URL("../",import.meta.url);
const html=readFileSync(new URL("index.html",root),"utf8");
const app=readFileSync(new URL("app.mjs",root),"utf8");
const sw=readFileSync(new URL("sw.js",root),"utf8");
const manifest=JSON.parse(readFileSync(new URL("manifest.webmanifest",root),"utf8"));
for(const file of ["index.html","heart-lab.html","clinical-hub.html","hospital-3d.html","hospital-3d.css","hospital-3d.mjs","clinical-hub.css","clinical-hub.mjs","clinical-engine.mjs","clinical-cases.mjs","clinical-authoring.mjs","cases-critical.mjs","cases-general.mjs","cases-specialist.mjs","cases-injury.mjs","app.mjs","styles.css","sw.js","scenario-data.mjs","manifest.webmanifest","icon.svg","images/hero.webp","images/emergency.webp","images/pediatrics.webp","images/simulation.webp"])assert.ok(existsSync(new URL(file,root)),file);
assert.equal(scenario.steps.length,3);
assert.equal(scenario.maxPoints,6);
scenario.steps.forEach((step,i)=>{
  assert.equal(step.options.length,3, "step "+i);
  assert.ok(step.options.some(o=>o.points===2),"positive answer in step "+i);
  for(const option of step.options){
    assert.ok([0,2].includes(option.points));
    assert.ok(option.ar&&option.en&&option.feedback.ar&&option.feedback.en);
  }
});
assert.equal(manifest.start_url,"./index.html");
assert.equal(manifest.scope,"./");
assert.match(html,/lang="ar" dir="rtl"/);
assert.match(html,/data-view-button="case"/);
assert.match(html,/data-view-button="offline"/);
assert.match(html,/heart-lab.html/);
const version=sw.match(/const CACHE\s*=\s*"([^"]+)"/)?.[1];
assert.ok(/^nabd-atlas-foundation-v\d+(?:-deep-labs)?$/.test(version));
assert.equal(app.match(/const CACHE\s*=\s*"([^"]+)"/)?.[1],version);
for(const file of ["deep-labs.html","deep-labs.css","deep-labs.mjs","deep-labs-core.mjs","advanced-labs.html","advanced-labs.mjs","advanced-core.mjs","frontier-core.mjs","frontier-lab.html","frontier-lab.mjs","local-ai.html","local-ai.mjs","local-ai-worker.mjs"]){assert.ok(existsSync(new URL(file,root)),file);assert.ok(sw.includes(`"./${file}"`),file);assert.ok(app.includes(`"./${file}"`),file);}
await import("../deep-labs.test.mjs");
await import("./advanced.mjs");
await import("./frontier.mjs");
await import("./visual.mjs");
await import("./visual-media.mjs");
await import("./visual-hd.mjs");
for(const file of ["visual-audio.mjs","visual-data.mjs","visual-art.mjs","visual-studio.html","visual-studio.css","visual-studio.mjs","visual-media-data.mjs","visual-media.mjs","visual-hd.mjs"]){assert.ok(existsSync(new URL(file,root)),file);assert.ok(sw.includes(`"./${file}"`),file);assert.ok(app.includes(`"./${file}"`),file);}
assert.match(html,/clinical-hub.html/);
assert.match(html,/hospital-3d.html/);
assert.match(app,/hospital-3d\.mjs/);
assert.match(app,/clinical-hub\.mjs/);
for(const asset of ["hero","emergency","pediatrics","simulation"]){
  const binary=readFileSync(new URL("images/"+asset+".webp",root));
  assert.equal(binary.toString("ascii",0,4),"RIFF",asset);
  assert.equal(binary.toString("ascii",8,12),"WEBP",asset);
  assert.match(sw,new RegExp("images/"+asset+"\\.webp"));
  assert.match(app,new RegExp("images/"+asset+"\\.webp"));
}
assert.match(sw,/cases-critical\.mjs/);
assert.match(sw,/cases-general\.mjs/);
assert.match(sw,/cases-specialist\.mjs/);
assert.match(sw,/cases-injury\.mjs/);
assert.match(app,/import \{scenario\}/);
assert.match(app,/localStorage/);
assert.match(app,/caches\.open/);
assert.match(sw,/request\.method!=="GET"/);
assert.match(sw,/url\.origin!==self\.location\.origin/);
assert.match(sw,/url\.pathname\.startsWith/);
assert.ok(!/supabase\.co|service_role|patient_email|api_key/i.test(app+sw+html));
console.log("NABD ATLAS foundation structural and simulation checks passed.");