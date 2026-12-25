const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
function walk(d){return fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>['.git','node_modules'].includes(e.name)?[]:e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)])}
const pages=walk(root).filter(p=>p.endsWith('.html'));
const results=pages.map(p=>{const h=fs.readFileSync(p,'utf8');const links=[...new Set([...h.matchAll(/(?:href|src)\s*=\s*["']([^"']+)["']/gi)].map(x=>x[1]))];const missing=[];for(const l of links){if(/^(?:[a-z]+:|\/\/|#|\/)/i.test(l))continue;const t=l.split(/[?#]/)[0];if(!t||!(/\.html$|\/$|\.(?:js|css)$/.test(t)))continue;let target=path.resolve(path.dirname(p),t);if(t.endsWith('/'))target=path.join(target,'index.html');if(!fs.existsSync(target))missing.push(l)}return {page:path.relative(root,p),title:h.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim(),links:links.length,missing}});
console.log(JSON.stringify({pages:results.length,affected:results.filter(x=>x.missing.length).length,results},null,2));
