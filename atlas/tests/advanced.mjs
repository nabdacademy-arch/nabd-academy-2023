import assert from 'node:assert/strict';import {twin,searchLocal,normalizeArticles,nextHealth,slideGeometry} from '../advanced-core.mjs';
const p=twin({hr:75,sv:70,svr:1200,hb:15,sat:.98,vo2:250,cvp:5});assert.equal(p.co,5.25);assert.equal(p.map,83.75);assert.ok(p.delivery>1000&&p.validBalance);assert.equal(twin({hr:40,sv:30,svr:400,hb:5,sat:.5,vo2:500,cvp:0}).validBalance,false);assert.throws(()=>twin({}));assert.equal(searchLocal([{title:'القلب',text:'عضو'}],'القَلْب').length,1);assert.equal(searchLocal([],'').length,0);assert.equal(normalizeArticles([{title:'x',doi:'10.1234/a'},{title:'y',doi:'10.1234/A'},{title:'bad',doi:'javascript:x'}]).length,1);let h={failures:0,successes:0,status:'uncertain'};for(let i=0;i<3;i++)h=nextHealth(h,false);assert.equal(h.status,'unavailable');h=nextHealth(nextHealth(h,true),true);assert.equal(h.status,'healthy');assert.equal(slideGeometry('blood').length,75);assert.deepEqual(slideGeometry('blood'),slideGeometry('blood'));assert.throws(()=>slideGeometry('unknown'));
const citations = normalizeArticles([
  {title: 'First result', doi: ' 10.1234/Item\t', source: 'MED', id: '42'},
  {title: 'Duplicate result', doi: '10.1234/item'},
  {title: 'DOI only', doi: '\n10.1234/next '},
  {title: 'Fallback', doi: '10.1234/two words', source: 'MED', id: '43'},
  {title: 'Unusable', doi: '   '}
]);
assert.deepEqual(citations.map(({title, url}) => [title, url]), [
  ['First result', 'https://doi.org/10.1234/Item'],
  ['DOI only', 'https://doi.org/10.1234/next'],
  ['Fallback', 'https://europepmc.org/article/MED/43']
]);
console.log('Advanced engine checks passed');