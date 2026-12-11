'use strict';
const CACHE = 'kaygi-kurdu-v6';
const CORE = [
  "./",
  "./index.html",
  "./index.css",
  "./okuma.js",
  "./assets/img/kapak-levha.jpg",
  "./favicon.png",
  "./manifest.webmanifest",
  "./atlas-bilim.css?v=1",
  "./atlas-veri.js?v=1",
  "./atlas-bilim.js?v=1"
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.allSettled(CORE.map(u => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || url.pathname.includes('/api/')) return;
  event.respondWith(
    fetch(event.request)
      .then(resp => {
        if (resp && resp.ok && resp.type === 'basic') {
          const copy = resp.clone();
          caches.open(CACHE).then(c => c.put(event.request, copy)).catch(() => {});
        }
        return resp;
      })
      .catch(() =>
        caches.match(event.request, { ignoreSearch: false })
          .then(hit => hit || caches.match(event.request, { ignoreSearch: true }))
          .then(cached => {
            if (cached) return cached;
            if (event.request.mode === 'navigate') {
              return caches.match('./index.html').then(idx => idx || Response.error());
            }
            return Response.error();
          })
      )
  );
});
