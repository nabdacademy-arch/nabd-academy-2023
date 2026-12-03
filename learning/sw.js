/* Only explicit PUBLIC learning assets. Never cache auth, API, account or private course responses. */
const CACHE='nabd-learning-public-v14';
const FILES=['./','./index.html','./zero.html','./zero.css','./zero.mjs','./zero-core.mjs','./styles.css','./visuals.css','./knowledge.css','./app.mjs','./crisis-tracks.mjs','./crisis-evidence.html','./crisis-evidence.mjs','./crisis-observations.json','./knowledge-data.mjs','./knowledge-atlas.mjs','./medical-visuals.mjs','./anatomy-lightbox.mjs','./heart-studio.mjs','./heart-webgl.mjs','./heart-simulator.mjs','./tutor-format.mjs','./core.mjs','./content.mjs','./icon.svg','./manifest.webmanifest','./nexus-lab.html','./nexus-lab.css','./nexus-lab.mjs','./nexus-core.mjs','./medical-dna.mjs','./medical-dna-core.mjs','./medical-dna-gallery.mjs'];
const allowed=new Set(FILES.map(path=>new URL(path,self.registration.scope).pathname));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('nabd-learning-public-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||!allowed.has(url.pathname)||request.headers.has('authorization'))return;
 const canonical=new URL(url.pathname,url.origin).href;
 event.respondWith(loadPublicAsset(event, canonical));
});

async function cachedOr(canonical, fallback) {
 try {
  return await caches.match(canonical, {cacheName: CACHE}) || fallback;
 } catch {
  return fallback;
 }
}

async function loadPublicAsset(event, canonical) {
 let response;
 try {
  response = await fetch(event.request);
 } catch {
  return cachedOr(canonical, Response.error());
 }
 if ([502, 503, 504].includes(response.status)) {
  return cachedOr(canonical, response);
 }
 if (response.ok && response.type === 'basic') {
  const copy = response.clone();
  event.waitUntil(caches.open(CACHE).then(cache => cache.put(canonical, copy)));
 }
 return response;
}
