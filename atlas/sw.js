/* Scope is restricted to /atlas/; never cache student or admin pages. */
const CACHE="nabd-atlas-foundation-v16-deep-labs";
const FILES = ["./","./index.html","./heart-lab.html","./deep-labs.html","./deep-labs.css","./deep-labs.mjs","./deep-labs-core.mjs","./advanced-labs.html","./advanced-labs.mjs","./advanced-core.mjs","./frontier-lab.html","./frontier-lab.mjs","./frontier-core.mjs","./local-ai.html","./local-ai.mjs","./local-ai-worker.mjs","./clinical-hub.html","./visual-audio.mjs","./visual-data.mjs","./visual-art.mjs","./visual-studio.html","./visual-studio.css","./visual-studio.mjs","./visual-media-data.mjs","./visual-media.mjs","./visual-hd.mjs","./media-hd/asthma-ar.webp","./media-hd/asthma-en.webp","./media-hd/heart.webp","./media-hd/diffusion.webp","./media-hd/blood.webp","./media-hd/neuron.webp","./media-hd/neuron-photo.webp","./audio/lesson-asthma-ar.mp3","./audio/lesson-asthma-en.mp3","./audio/lesson-heart-ar.mp3","./audio/lesson-heart-en.mp3","./audio/lesson-diffusion-ar.mp3","./audio/lesson-diffusion-en.mp3","./audio/lesson-blood-ar.mp3","./audio/lesson-blood-en.mp3","./audio/lesson-neuron-ar.mp3","./audio/lesson-neuron-en.mp3","./hospital-3d.html","./genesis-fhir-example.json","./hospital-3d.css","./hospital-3d.mjs","./styles.css","./clinical-hub.css","./app.mjs","./clinical-hub.mjs","./clinical-cases.mjs","./clinical-authoring.mjs","./cases-critical.mjs","./cases-general.mjs","./cases-specialist.mjs","./cases-injury.mjs","./clinical-engine.mjs","./scenario-data.mjs","./manifest.webmanifest","./icon.svg","./sw.js","./images/hero.webp","./images/emergency.webp","./images/pediatrics.webp","./images/simulation.webp"];
// Refresh the clinical hub for first-edition draft recovery, retaining the existing offline pack.
self.addEventListener("install",(event)=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(file => file === "./clinical-hub.mjs"
    ? new Request(new URL(file, self.registration.scope), {cache:"reload"}) : file))).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",(event)=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith("nabd-atlas-")&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",(event)=>{
  const request=event.request;
  if(request.method!=="GET")return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin||!url.pathname.startsWith(new URL("./",self.registration.scope).pathname))return;
  if(url.searchParams.has("health"))return;
  if(request.mode==="navigate"){
    event.respondWith(fetch(request).then(response=>{if(response.status>=500)throw Error("Origin unavailable");return response;}).catch(async error => {
      const cache = await caches.open(CACHE);
      // The hospital links to this bundled page with a client-side department filter.
      const clinicalHub = new URL("./clinical-hub.html", self.registration.scope);
      const key = url.pathname === clinicalHub.pathname ? clinicalHub.href : request;
      const page = await cache.match(key) || await cache.match("./index.html");
      if (page) return page;
      throw error;
    }));
    return;
  }
  event.respondWith(caches.open(CACHE).then(cache=>cache.match(request)).then(hit=>hit?.ok?hit:fetch(request).then(response=>{
    if(response.ok && response.type==="basic" && FILES.some(file=>new URL(file,self.registration.scope).href===url.href)){
      const clone=response.clone();
      event.waitUntil(caches.open(CACHE).then(cache=>cache.put(request,clone)));
    }
    return response;
  })));
});
self.addEventListener("message",(event)=>{if(event.data&&event.data.type==="SKIP_WAITING")self.skipWaiting();});