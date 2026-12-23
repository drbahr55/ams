/* أوفلاين: الصفحة وكودها وبياناتها من الكاش، والفيديوهات اللي اتفتحت بتتحفظ بحد أقصى معين. */

const V = '23';
const VERSION = 'aq-v' + V;
const MEDIA_CACHE = VERSION + '-media';
const MAX_VIDEOS = 10;
const PAGE = './';
const EXTRA = ['data.json', 'manifest.json'];

const VIDEO = /\.mp4$/i;
const IMAGE = /\.(jpg|jpeg|png|webp|svg|ico|woff2?)$/i;

/** بنقرا أسماء ملفات الصفحة من الـHTML نفسه بدل ما نكتبها بإيدنا،
 * عشان أي رفع جديد بيغيّر رقم النسخة (?v=) مايكسرش الكاش. */
function assetUrlsFromHtml(html) {
  const found = [];
  const tag = /<(script|link|img)\b[^>]*>/gi;
  let match;
  while ((match = tag.exec(html))) {
    const attr = /(?:src|href)\s*=\s*["']([^"']+)["']/i.exec(match[0]);
    if (attr) found.push(attr[1]);
  }
  return found;
}

async function shellUrls() {
  const urls = new Set();
  const add = (raw) => {
    if (!raw) return;
    const clean = String(raw).trim();
    if (!clean || clean.startsWith('#') || /^(data|mailto|tel|javascript|blob):/i.test(clean)) return;
    let url;
    try {
      url = new URL(clean, self.registration.scope);
    } catch (error) {
      return;
    }
    if (url.origin !== self.location.origin) return;
    url.hash = '';
    urls.add(url.href);
  };

  add(PAGE);
  EXTRA.forEach(add);

  try {
    const response = await fetch(PAGE, { cache: 'reload' });
    assetUrlsFromHtml(await response.text()).forEach(add);
  } catch (error) {
    /* لو الصفحة نفسها مش جاية، الكاش هيتكمل باللي عندنا */
  }

  try {
    const manifest = await (await fetch('manifest.json', { cache: 'reload' })).json();
    (manifest.icons || []).forEach((icon) => add(icon && icon.src));
  } catch (error) {
    /* من غير المانيفست الكاش شغال عادي */
  }

  return [...urls];
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    const urls = await shellUrls();
    await Promise.all(urls.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => null)));
    await self.skipWaiting();
  })());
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

/** الشبكة الأول، ولو النت واقف نرجّع نفس الملف من الكاش. من غير ما نرجّع صفحة HTML مكان ملف JS. */
async function assetFirst(request) {
  const cache = await caches.open(VERSION);
  try {
    const response = await fetch(request);
    if (response && response.ok) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    const hit = await cache.match(request, { ignoreSearch: false });
    if (hit) return hit;
    const loose = await cache.match(request, { ignoreSearch: true });
    if (loose) return loose;
    return Response.error();
  }
}

/** بعد أي فتح للصفحة والنت شغال، بنحدّث ملفات الكاش باللي في النسخة الجديدة. */
async function refreshShell(cache, response) {
  try {
    const urls = assetUrlsFromHtml(await response.text());
    await Promise.all(urls.map(async (raw) => {
      let url;
      try {
        url = new URL(raw, self.registration.scope);
      } catch (error) {
        return;
      }
      if (url.origin !== self.location.origin) return;
      url.hash = '';
      if (await cache.match(url.href)) return;
      await cache.add(new Request(url.href, { cache: 'reload' })).catch(() => null);
    }));
  } catch (error) {
    /* تحديث الكاش رفاهية، من غير ما يوقف الصفحة */
  }
}

/** صفحة كاملة: الشبكة الأول، ولو النت واقف نرجّع الصفحة المحفوظة. */
async function pageFirst(request, event) {
  const cache = await caches.open(VERSION);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      await cache.put(request, response.clone());
      if (event) event.waitUntil(refreshShell(cache, response.clone()));
    }
    return response;
  } catch (error) {
    const hit = (await cache.match(request)) || (await cache.match(PAGE)) || (await cache.match(PAGE, { ignoreSearch: true }));
    if (hit) return hit;
    return Response.error();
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

  if (request.mode === 'navigate') {
    event.respondWith(pageFirst(request, event));
    return;
  }

  event.respondWith(assetFirst(request));
});
