"use strict";
const CACHE="nabd-next-workspace-v2";
const SHELL=["./","./index.html","./style.css","./core.js","./app.js","./manifest.webmanifest"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("nabd-next-workspace-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{const u=new URL(event.request.url);const allowed=SHELL.some(p=>new URL(p,self.registration.scope).href===u.href);if(event.request.method!=="GET"||!allowed)return;event.respondWith(caches.open(CACHE).then(async c=>{try{const r=await fetch(event.request);if(r.ok&&r.type==="basic")await c.put(event.request,r.clone());return r;}catch{const r=await c.match(event.request);return r||Response.error();}}));});