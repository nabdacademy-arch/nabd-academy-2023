'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const activities=require('../lingua/fieldwork-data.js');
test('six independently authored levels include source text, comprehension feedback and self-review',()=>{
  assert.deepEqual(activities.map(a=>a.level),['A1','A2','B1','B2','C1','C2']);
  assert.equal(new Set(activities.map(a=>a.id)).size,6);
  const optionPositions=new Set();
  for(const a of activities){
    assert.equal(a.brief.length,2);
    assert.equal(a.tasks.length,2);
    assert.equal(a.prompt.length,2);
    assert.equal(a.rubric.length,3);
    assert.ok(a.model.length>60);
    for(const [q,choices,correct,explanation,arabic] of a.tasks){
      assert.ok(q.length>15 && explanation.length>15 && arabic.length>15);
      assert.equal(new Set(choices).size,3);
      assert.ok(choices[correct]);
      optionPositions.add(correct);
    }
  }
  assert.equal(optionPositions.size,3);
});
test('both entry points link to the applied studio; offline cache excludes cloud and auth',()=>{
  for(const file of ['language-department.html','lingua/index.html']){
    assert.match(fs.readFileSync(file,'utf8'),/href="(?:lingua\/)?fieldwork\.html"/);
  }
  const worker=fs.readFileSync('lingua/fieldwork-worker.js','utf8');
  assert.doesNotMatch(worker,/cloud\.html|\/auth\/|supabase/);
  assert.match(worker,/request\.method !== 'GET' \|\| !urls\.has\(url\.href\)/);
});
