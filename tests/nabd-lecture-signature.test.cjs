const {test}=require("node:test"),assert=require("node:assert/strict");
const api=require("../assets/js/nabd-lecture-signature.js"),paths=require("../assets/js/student-study-paths.js");
test("catalog is derived only from the passed enrolled courses and keeps exact order",()=>{const c=[{id:"1",slug:"medical-terminology",title_ar:"المصطلحات",title_en:"Terminology"}];const rows=api.entries(c,paths);assert.equal(rows.length,paths["medical-terminology"].ar.items.length+paths["medical-terminology"].en.items.length);assert.ok(rows.every(x=>x.course.id==="1"));assert.equal(rows[0].item,paths["medical-terminology"].ar.items[0]);assert.equal(new Set(rows.map(x=>x.key)).size,rows.length);assert.equal(api.entries([],paths).length,0);assert.ok(api.filter(rows,{mode:"recorded"}).every(r=>r.item.kind==="video"&&r.item.metadataVerified));assert.ok(api.filter(rows,{language:"ar"}).every(r=>r.lang==="ar"));assert.equal(api.filter(rows,{query:"no-match-999"}).length,0);});
test("visual art uses fixed local assets",()=>{const r=api.entries([{id:"1",slug:"physiology"}],paths);for(const x of r)assert.ok(api.art(x.course,x.item,x.lang)===null||/^(heart|diffusion|blood|neuron|asthma-ar|asthma-en)\.webp$/.test(api.art(x.course,x.item,x.lang)));});

test("six-card pagination and honest topic-specific artwork",()=>{const rows=api.entries([{id:"a",slug:"medical-terminology"}],paths);assert.equal(api.pageRows(rows,0).rows.length,6);assert.ok(api.pageRows(rows,999).rows.length<=6);assert.equal(api.art({slug:"general-anatomy"},{title:"مقدمة التشريح",reference:"Anatomical language"},"ar"),null);assert.equal(api.art({slug:"medical-terminology"},{title:"مصطلحات القلب والأوعية",reference:"Body systems terminology"},"ar"),"heart.webp");assert.equal(api.art({slug:"general-anatomy"},{title:"الطرف السفلي",reference:"Musculoskeletal system"},"ar"),null);});

test("primary Arabic sources preserve non-primary paths and embryology attribution",()=>{const courses=[{id:"1",slug:"general-anatomy"},{id:"2",slug:"medical-terminology"},{id:"3",slug:"physiology"},{id:"4",slug:"biochemistry"}];const rows=api.entries(courses,paths),primary=api.filter(rows,{mode:"primary"});assert.ok(primary.every(r=>r.lang==="ar"));assert.equal(primary.filter(r=>r.item.module==="embryology").length,1);assert.ok(primary.filter(r=>r.item.module==="embryology").every(r=>r.path.teacher==="أ.د. يوسف حسين"));assert.ok(rows.some(r=>r.lang==="en"));assert.ok(primary.some(r=>r.item.url==="https://www.youtube.com/watch?v=JG6bSjX5oqI"));});
test("anatomy chapter filter and old evidence stay distinct",()=>{
 const rows=api.entries([{id:"a",slug:"general-anatomy"}],paths);
 assert.equal(api.filter(rows,{mode:"legacy"}).length,3);
 assert.ok(api.filter(rows,{mode:"all"}).every(r=>!r.item.legacyWatch));
 const pelvis=api.filter(rows,{unit:"Pelvis"});
 assert.ok(pelvis.length>10&&pelvis.every(r=>r.item.unit.en==="Pelvis"));
});
