const CACHE_PREFIX = 'uth-stroke-pwa-';
const CACHE_NAME = `${CACHE_PREFIX}v39`;
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/home.css',
  '/src/main.js',
  '/manifest.json',
  '/icons/icon-192.svg',
  '/icons/icon-512.svg'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.map((key) => {
        if (key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME) {
          return caches.delete(key);
        }
      })
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== location.origin) {
    return;
  }

  const requestUrl = new URL(event.request.url);
  const isAppCode = /\.(?:html|css|m?js)$/i.test(requestUrl.pathname);

  event.respondWith(
    (async () => {
      const cached = await caches.match(event.request);
      if (cached && !isAppCode) return cached;

      try {
        const resp = await fetch(event.request, isAppCode ? { cache: 'no-cache' } : undefined);
        if (resp && resp.status === 200 && event.request.method === 'GET' && new URL(event.request.url).origin === location.origin) {
          const respClone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, respClone));
        }
        return resp;
      } catch {
        if (cached) return cached;
        // Fallback: serve index.html for navigation requests
        if (event.request.mode === 'navigate') return caches.match('/index.html');
      }
    })()
  );
});
