// SetGlass offline & instant-repeat-load cache.
// Only manages caches with the `setglass-cache-` prefix so sibling apps (e.g. vespa-pride-3d-*) are untouched.

const CACHE_PREFIX = 'setglass-cache-';
const CACHE_NAME = `${CACHE_PREFIX}v2`;
const SCOPE_PATH = new URL('./', self.location.href).pathname;

const PRECACHE_URLS = [
  './',
  './index.html',
  './assets/index-XntmyKUg.js',
  './assets/index-KZAEtwb_.css',
  './previs/index.html',
  './previs/three.min.js'
];

function isCacheable(response) {
  return Boolean(response) && response.ok && response.type === 'basic' && !response.redirected;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(
        PRECACHE_URLS.map(async (url) => {
          const response = await fetch(new Request(url, { cache: 'reload' }));
          if (isCacheable(response)) {
            await cache.put(url, response);
          }
        })
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(async () => {
        if (self.registration && self.registration.navigationPreload) {
          await self.registration.navigationPreload.enable().catch(() => {});
        }
      })
      .then(() => self.clients.claim())
  );
});

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (isCacheable(response)) await cache.put(request, response.clone());
    return response;
  } catch {
    return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
  }
}

async function staleWhileRevalidate(event, preloadResponse) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(event.request);
  const refresh = (async () => {
    try {
      const preloaded = preloadResponse ? await preloadResponse : null;
      const response = preloaded || (await fetch(event.request));
      if (isCacheable(response)) await cache.put(event.request, response.clone());
      return response;
    } catch {
      return null;
    }
  })();

  if (cached) {
    event.waitUntil(refresh);
    return cached;
  }
  return (await refresh) || new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE_PATH)) return;

  const path = url.pathname.slice(SCOPE_PATH.length);
  if (path === 'sw.js') return;

  if (path.startsWith('assets/')) {
    event.respondWith(cacheFirst(request));
  } else if (request.mode === 'navigate' || path === '' || path === 'index.html' || path.startsWith('previs/')) {
    event.respondWith(staleWhileRevalidate(event, event.preloadResponse));
  }
});
