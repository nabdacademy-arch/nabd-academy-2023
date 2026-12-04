const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
require("../assets/js/nabd-arabic-series-catalog.js");
const api=require("../assets/js/nabd-arabic-series.js");
const catalog=global.NABDArabicSeriesCatalog;
const migrations=path.join(__dirname,"../supabase/migrations");
const sql=fs.readdirSync(migrations).filter(s=>s.startsWith("20261204")).map(f=>fs.readFileSync(path.join(migrations,f),"utf8")).join("\n");
test("series map to real specialty courses, with usable sources and no duplicate clips per deck",()=>{
 for(const [slug,rows] of Object.entries(catalog)){
  assert.ok(sql.includes("'"+slug+"'"),slug);
  const resolved=api.series(slug);
  assert.equal(resolved.length,rows.length,slug);
  for(const [i,s] of resolved.entries()){
   assert.equal(s.clips.length,(rows[i].clips||[]).length,slug);
   assert.equal(new Set(s.clips.map(c=>c.id)).size,s.clips.length,slug);
   if(rows[i].url)assert.ok(s.url,slug);
  }
 }
 assert.ok(Object.keys(catalog).length>=1);
});
test("existing five tracks and non-courses are excluded",()=>{
 for(const slug of ["general-anatomy","medical-terminology","physiology","biochemistry","pathology","constructor","__proto__","missing"])
  assert.deepEqual(api.series(slug),[]);
});
test("only approved HTTPS video and publisher links are accepted",()=>{
 for(const s of ["javascript:alert(1)","http://www.youtube.com/watch?v=PaTFf8L4m_0","https://www.youtube.com.evil.invalid/","https://www.youtube.com/redirect?to=https://evil.invalid","https://user@www.youtube.com/watch?v=PaTFf8L4m_0","https://www.youtube.com/watch?v=bad"])
  assert.equal(api.secureLink(s),null,s);
 assert.equal(api.secureLink("https://www.youtube.com/watch?v=PaTFf8L4m_0"),"https://www.youtube.com/watch?v=PaTFf8L4m_0");
});

test("partial or unindexed material does not appear in the complete-course panel",()=>{
 const key="dental-anatomy-morphology";
 const [course]=catalog[key];
 for(const changed of [{...course,scope:"supplement"},{...course,scope:"series"},{...course,url:""}]){
  catalog[key].push(changed);
  try{assert.equal(api.series(key).length,1);}
  finally{catalog[key].pop();}
 }
});

test("oral tissues uses a complete ordered sequence and an additional trusted index",()=>{
 const [found]=api.series("dental-oral-tissues-development");
 assert.equal(found.clips.length,16);
 assert.match(found.clips.at(-1).title,/بزوغ/);
 assert.equal(found.sources.length,1);
 assert.equal(new URL(found.sources[0].url).hostname,"www.youtube.com");
 const [original]=catalog["dental-oral-tissues-development"];
 const prior=original.sources;
 try {
  original.sources=[{url:"https://www.youtube.com.evil.invalid/playlist",label:["ع","E"]}];
  assert.equal(api.series("dental-oral-tissues-development")[0].sources.length,0);
 } finally { original.sources=prior; }
});

test("the lifespan path preserves source fallback and covers all stages in order",()=>{
 const [row]=api.series("psych-lifespan-development");
 assert.equal(row.curated,true);
 assert.equal(row.clips.length,23);
 assert.match(row.clips[0].title,/مناهج/);
 assert.ok(row.clips.some(c=>c.title==="الرشد الأوسط"));
 assert.equal(row.clips.at(-1).title,"الشيخوخة");
 assert.ok(row.clips.some(c=>c.external===true));
 assert.equal(row.sources.length,1);
});

test("life physics spans the taught topics without changing NABD course work",()=>{
 const [row]=api.series("science-life-physics");
 assert.equal(row.curated,true);
 assert.equal(row.clips.length,12);
 assert.match(row.clips[0].title,/القياس/);
 assert.match(row.clips[5].title,/السائل الساكن/);
 assert.match(row.clips.at(-1).title,/المقاومة/);
});

test("the next three pathways keep ordered, individually addressable videos",()=>{
 const specs=[
  ["biostatistics-data-analysis",10,/العينة/,/السببية/],
  ["science-general-chemistry",12,/الاتزان الديناميكي/,/الحموضة/],
  ["psych-learning-memory",16,/الاشتراط الكلاسيكي/,/للمذاكرة/],
 ];
 for(const [slug,count,required,end] of specs){
  const [row]=api.series(slug);
  assert.equal(row.curated,true);
  assert.equal(row.clips.length,count);
  assert.ok(row.clips.some(c=>required.test(c.title)),slug);
  assert.match(row.clips.at(-1).title,end);
 }
});

test("histology, psychology methods and dental materials include the closing core topics",()=>{
 for(const [slug,n,required] of [
  ["med-cell-tissue-foundations",16,/الدبقية/],
  ["psych-research-foundations",15,/قراءة ورقة/],
  ["dental-material-properties",9,/زاوية التماس/]
 ]) {
  const [row]=api.series(slug);
  assert.equal(row.curated,true);
  assert.equal(row.clips.length,n,slug);
  assert.match(row.clips.at(-1).title,required);
 }
});
