/* أوفلاين: الصفحة والكود من الكاش، والفيديوهات اللي اتفتحت بتتحفظ بحد أقصى معين. */

const V = '17';
const VERSION = 'aq-v' + V;
const MEDIA_CACHE = VERSION + '-media';
const MAX_VIDEOS = 10;

const withVersion = (path) => path + '?v=' + V;
const SHELL = [
  './',
  withVersion('style.css'),
  withVersion('app.js'),
  withVersion('js/ui.js'),
  withVersion('js/store.js'),
  withVersion('js/platforms.js'),
  withVersion('js/share.js'),
  withVersion('js/cards.js'),
  withVersion('js/data.js'),
  withVersion('js/validate.js'),
  'data.json',
  'manifest.json',
  'assets/avatar.png'
];

const VIDEO = /\.mp4$/i;
const IMAGE = /\.(jpg|jpeg|png|woff2)$/i;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => Promise.all(SHELL.map((url) => cache.add(url).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== VERSION && key !== MEDIA_CACHE).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

/** بيخلي كاش الفيديوهات عند حد أقصى، ويمسح الأقدم. */
async function trimVideos() {
  const cache = await caches.open(MEDIA_CACHE);
  const keys = await cache.keys();
  const videos = keys.filter((request) => VIDEO.test(new URL(request.url).pathname));
  const extra = videos.length - MAX_VIDEOS;
  for (let i = 0; i < extra; i += 1) await cache.delete(videos[i]);
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response && response.ok) await cache.put(request, response.clone());
  return response;
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(VERSION);
      await cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(request);
    if (hit) return hit;
    return (await cache.match('./')) || Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (VIDEO.test(url.pathname)) {
    event.respondWith(cacheFirst(request, MEDIA_CACHE).then((response) => {
      event.waitUntil(trimVideos());
      return response;
    }));
    return;
  }

  if (IMAGE.test(url.pathname)) {
    event.respondWith(cacheFirst(request, VERSION));
    return;
  }

  event.respondWith(networkFirst(request));
});
