/* كاش بسيط: الشبكة الأول للصفحة والكود، والكاش الأول للفيديو والصور والخطوط. */
const VERSION = 'aq-v12';
const SHELL = [
  './',
  'style.css?v=12',
  'app.js?v=12',
  'js/ui.js?v=12',
  'js/store.js?v=12',
  'js/platforms.js?v=12',
  'js/share.js?v=12',
  'js/cards.js?v=12',
  'data.json',
  'js/validate.js',
  'manifest.json',
  'assets/avatar.png'
];
const MEDIA = /\.(mp4|jpg|jpeg|png|woff2)$/i;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (MEDIA.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then((hit) => {
        if (hit) return hit;
        return fetch(request).then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      })
    );
    return;
  }

  event.respondWith(
    fetch(request).then((response) => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(VERSION).then((cache) => cache.put(request, copy));
      }
      return response;
    }).catch(() => caches.match(request).then((hit) => hit || caches.match('./')))
  );
});
