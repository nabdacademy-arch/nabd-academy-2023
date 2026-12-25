const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.ok(scripts.length>=3,'Expected three scripts');
for(const [i,s] of scripts.entries())new vm.Script(s[1],{filename:'inline-'+i+'.js'});
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
assert.equal(new Set(ids).size,ids.length,'Duplicate IDs');
for(const id of ['centralLogin','centralPassword','centralStatus','centralLogout','centralRefresh','scienceForm','scienceResults','saveRecord','domain','operations'])assert.ok(ids.includes(id),'Missing '+id);
assert.ok(!/sb_secret_[\w-]+/.test(html),'Secret key exposed');
assert.ok(html.includes('/rest/v1/nsicc_records'));
console.log('PASS: script syntax, unique IDs, required controls, public-key configuration');
async function check(){for(const [name,url,valid] of [['Europe PMC','https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&pageSize=1&query=diabetes',d=>Array.isArray(d.resultList?.result)],['Crossref','https://api.crossref.org/works?rows=1&query.bibliographic=diabetes',d=>Array.isArray(d.message?.items)]]){const r=await fetch(url,{signal:AbortSignal.timeout(20000)});assert.ok(r.ok,name+' HTTP '+r.status);assert.ok(valid(await r.json()),name+' invalid response');console.log('PASS: '+name)}}
if(process.argv.includes('--live'))check().catch(e=>{console.error(e);process.exitCode=1});
