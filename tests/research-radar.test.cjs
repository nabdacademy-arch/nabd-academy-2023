const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const source=fs.readFileSync(path.join(__dirname,"../assets/js/research-radar.js"),"utf8");
test("radar keeps scopes separate, filters stale/expired entries, prevents unsafe links and handles errors",async()=>{
const mk=tag=>({tag,children:[],attrs:{},events:{},hidden:false,value:"",textContent:"",append(...xs){this.children.push(...xs)},replaceChildren(){this.children=[]},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,v){this.events[k]=v},focus(){this.focused=true}});
const ids="research-radar rr-tab-opportunity rr-tab-study rr-search rr-count rr-retry rr-panel-opportunity rr-panel-study rr-list-opportunity rr-list-study".split(" ");
const els=Object.fromEntries(ids.map(i=>[i,mk(i)]));const now=Date.now(),future=new Date(now+1e9).toISOString(),past=new Date(now-3600000).toISOString(),stale=new Date(now-35*86400000).toISOString();
let bad=false;const item=(kind,title,url,extra={})=>({kind,title,source_name:"مصدر",source_url:url,summary:"test",limitations:"limitations",evidence_type:"type",published_on:"2026-12-17",deadline_at:future,verified_at:past,status:"published",...extra});
const data={opportunity:[item("opportunity","أشعة","https://example.com"),item("opportunity","expired","https://example.com",{deadline_at:past}),item("opportunity","stale","https://example.com",{verified_at:stale})],study:[item("study","study one","javascript:alert(1)"),item("study","study two","https://example.com")]};
const doc={getElementById:id=>els[id],createElement:mk,addEventListener(){},hidden:false};
const db={from(t){assert.equal(t,"nabd_research_radar");let k;const a={select(){return a},eq(field,v){if(field==="kind")k=v;return a},order(){return a},limit(){return Promise.resolve(bad?{error:{code:1}}:{data:data[k]})}};return a}};
vm.runInNewContext(source,{window:{nabdSupabase:db},document:doc,URL,Intl,Date,setTimeout,clearTimeout,setInterval(){}});
await new Promise(setImmediate);assert.equal(els["rr-list-opportunity"].children.length,1);
assert.ok(els["rr-list-opportunity"].children[0].children.some(c=>c.href==="https://example.com/"));
els["rr-tab-study"].events.click();assert.ok(els["rr-panel-opportunity"].hidden);assert.ok(!els["rr-panel-study"].hidden);
assert.equal(els["rr-list-study"].children.length,2);assert.ok(!els["rr-list-study"].children[0].children.some(c=>c.tag==="a"));
els["rr-search"].value="two";els["rr-search"].events.input();assert.equal(els["rr-list-study"].children.length,1);
els["rr-tab-study"].events.keydown({key:"Home",preventDefault(){}});assert.ok(els["rr-tab-opportunity"].focused);
bad=true;await els["rr-retry"].events.click();assert.ok(!els["rr-retry"].hidden);
});
test("manual publication archive and portal remain in place; no write policy",()=>{
const html=fs.readFileSync(path.join(__dirname,"../research-news.html"),"utf8");
assert.match(html,/data-research-list/);assert.match(html,/research-center\.js\?v=5/);assert.match(html,/research-manager\.html/);
const sql=fs.readFileSync(path.join(__dirname,"../supabase/migrations/20261224101825_nabd_research_radar_public_read_only.sql"),"utf8");
assert.match(sql,/enable row level security/i);assert.match(sql,/grant select on table public\.nabd_research_radar to anon, authenticated/i);assert.doesNotMatch(sql,/for (insert|update|delete) to/i);
});