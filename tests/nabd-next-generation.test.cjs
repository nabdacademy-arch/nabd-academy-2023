"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const C=require("../next-generation/core.js");
const root=path.resolve(__dirname,"..");
test("all catalog and journey routes are unique or existing files",()=>{assert.equal(new Set(C.catalog.map(r=>r[3])).size,C.catalog.length);for(const p of [...C.catalog.map(r=>r[3]),...C.journeys.flatMap(j=>j.steps.map(s=>s[0]))]){assert.ok(!p.includes("..")&&!p.includes(":"));assert.ok(fs.existsSync(path.join(root,p)),p);}});
test("Arabic normalization and group filtering",()=>{assert.ok(C.find("اطلس").some(r=>r[3]==="atlas/index.html"));assert.ok(C.find("heart","medical").length);assert.equal(C.find("heart","admin").length,0);});
test("local progress is bounded and never a grade",()=>{const s=C.clean({lang:"xx",minutes:999,done:{heart:[0,0,-1,99,"2",2]}});assert.equal(s.lang,"ar");assert.equal(s.minutes,20);assert.deepEqual(C.progress(s,"heart"),{done:2,total:4});assert.equal(C.progress(C.toggle(s,"heart",0),"heart").done,1);assert.equal(C.progress(C.toggle(s,"heart",99),"heart").done,2);});
test("shell caches only explicit public files and production home is untouched",()=>{const sw=fs.readFileSync(path.join(root,"next-generation/sw.js"),"utf8");assert.match(sw,/SHELL\.some/);assert.doesNotMatch(sw,/portal\.html|student-exams|supabase/);assert.doesNotMatch(fs.readFileSync(path.join(root,"index.html"),"utf8"),/next-generation\/index\.html/);});
