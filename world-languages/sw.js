const CACHE="nabd-world-languages-v3";
const files=["./","./index.html","./style.css","./visual.css","./art/world.svg","./art/practice.svg","./art/atlas.svg","./art/notebook.svg","./curriculum.js","./directory.js","./app.js","./icon.svg","./manifest.webmanifest","./global.html","./global.js","./global.css","./data/manifest.json","./data/sentences.json"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
 const current=await caches.open(CACHE);
 for(const name of await caches.keys()){
  if(!name.startsWith("nabd-world-languages-")||name===CACHE)continue;
  const older=await caches.open(name);
  // Previously downloaded packs remain available after a visual-only update.
  for(const req of await older.keys()){
   const url=new URL(req.url);
   if(url.href.startsWith(self.registration.scope+"data/")&&url.pathname.endsWith(".gz")&&!(await current.match(req))){
    const response=await older.match(req);if(response)await current.put(req,response);
   }
  }
  await caches.delete(name);
 }
 await self.clients.claim();
})()));
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||!e.request.url.startsWith(self.registration.scope))return; e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).catch(()=>e.request.mode==="navigate"?caches.match(new URL(e.request.url).pathname.endsWith("/global.html")?"./global.html":"./index.html"):Response.error())));});
