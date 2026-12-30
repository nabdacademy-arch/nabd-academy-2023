const CACHE="nabd-world-languages-v2";
const files=["./","./index.html","./style.css","./curriculum.js","./directory.js","./app.js","./icon.svg","./manifest.webmanifest","./global.html","./global.js","./global.css","./data/manifest.json","./data/sentences.json"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("nabd-world-languages-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||!e.request.url.startsWith(self.registration.scope))return; e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).catch(()=>e.request.mode==="navigate"?caches.match(new URL(e.request.url).pathname.endsWith("/global.html")?"./global.html":"./index.html"):Response.error())));});
