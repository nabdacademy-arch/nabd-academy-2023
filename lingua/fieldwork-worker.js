/* Explicit opt-in. Cache public static learning assets only, never cloud requests. */
'use strict';
const cacheName = 'nabd-lingua-fieldwork-offline-v1';
const files = ['fieldwork.html','fieldwork.css?v=1','fieldwork-data.js?v=1','fieldwork.js?v=1','index.html','sound-lab.html'];
const urls = new Set(files.map(path => new URL(path, self.registration.scope).href));
async function refresh() {
  const cache = await caches.open(cacheName);
  await cache.addAll([...urls].map(url => new Request(url,{cache:'reload',credentials:'omit',redirect:'error'})));
}
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('message', event => {
  const port = event.ports[0];
  if (event.data !== 'refresh-fieldwork' || !port) return;
  event.waitUntil(refresh().then(() => port.postMessage('ready'), () => port.postMessage('error')));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  url.hash = '';
  if (request.method !== 'GET' || !urls.has(url.href)) return;
  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(url.href)) || Response.error();
  }));
});
