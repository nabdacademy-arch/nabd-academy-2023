import assert from 'node:assert/strict';import {simulateCirculation,crossrefRecords,mergeEvidence,diffusion} from '../frontier-core.mjs';const p=simulateCirculation({hr:75,sv:70,svr:1200,cvp:5});assert.ok(p.min>5&&p.max>p.min&&Math.abs(p.mean-83.75)<5);assert.ok(simulateCirculation({hr:75,sv:70,svr:1200,cvp:5,compliance:.5}).max>p.max);let d=diffusion({inside:80,outside:20,permeability:.2});assert.ok(d.every(x=>Math.abs(x.inside+x.outside-100)<1e-10));assert.ok(Math.abs(d.at(-1).inside-50)<.1);assert.equal(diffusion({inside:20,outside:80,permeability:0}).at(-1).inside,20);assert.throws(()=>diffusion({inside:-1}));let c=crossrefRecords([{DOI:'10.1234/A',title:['Paper']},{DOI:'javascript:bad',title:['bad']}]);assert.equal(c.length,1);let m=mergeEvidence([['Crossref',c],['Europe PMC',[{...c[0],url:'https://doi.org/10.1234/a',open:true}]]]);assert.equal(m.length,1);assert.equal(m[0].providers.length,2);assert.equal(m[0].open,true);console.log('Frontier model invariants passed');

const partial = crossrefRecords([
  {DOI:'10.1234/partial',title:['Partial metadata'],author:[null,{given:' Amina ',family:' Ali '},{name:'Research Group'},{family:'Chen'}]},
  {DOI:'10.1234/independent',title:['Independent record'],author:[null,{}]}
]);
assert.deepEqual(partial.map(record=>record.title),['Partial metadata','Independent record']);
assert.deepEqual(partial.map(record=>record.authors),['Amina Ali, Chen','']);
