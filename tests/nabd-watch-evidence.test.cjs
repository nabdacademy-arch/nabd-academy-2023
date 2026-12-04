const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const api=require("../assets/js/nabd-watch-evidence.js");
test("time samples fail closed on seek, replay or a tab gap",()=>{
 assert.equal(api.plausible(0,700,700,1),true);
 assert.equal(api.plausible(700,2100,700,2),true);
 assert.equal(api.plausible(700,13000,700,1),false);
 assert.equal(api.plausible(700,100,700,1),false);
 assert.equal(api.plausible(0,5000,5000,1),false);
});
test("watch evidence and existing completion checklists are separate",()=>{
 const code=fs.readFileSync("assets/js/nabd-watch-evidence.js","utf8"),view=fs.readFileSync("assets/js/student-classroom.js","utf8"),os=fs.readFileSync("university-os.html","utf8");
 assert.doesNotMatch(code,/nabd_self_study_progress|localStorage|sessionStorage|getUserMedia|issue_certificate/);
 assert.match(code,/navigator\.onLine===false/);assert.match(code,/document\.hidden/);
 assert.match(view,/item\.embedAllowed!==false/);assert.match(view,/item\.kind==="video"/);
 assert.match(os,/id="osWatchPlanForm"/);
});
