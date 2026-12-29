const CACHE_NAME = 'mizan-pwa-v2';
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/apple-touch-icon.png',
];

const DEV_BYPASS_PREFIXES = [
  '/api/',
  '/ws',
  '/@vite/',
  '/@react-refresh',
  '/@fs/',
  '/@id/',
  '/src/',
  '/node_modules/',
];

self.addEventListener('install', (event) => {
  const isDevHost = self.location.hostname.startsWith('ais-dev-');
  event.waitUntil(
    (isDevHost
      ? Promise.resolve()
      : caches
          .open(CACHE_NAME)
          .then((cache) => cache.addAll(APP_SHELL))
          .catch(() => undefined)
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Skip AI Studio dev preview hosts, Vite dev paths, API routes, WebSockets, and third-party traffic
  if (
    url.origin !== self.location.origin ||
    url.hostname.startsWith('ais-dev-') ||
    DEV_BYPASS_PREFIXES.some((prefix) => url.pathname.startsWith(prefix)) ||
    /\.(ts|tsx|map)$/.test(url.pathname)
  ) {
    return;
  }

  // Network-first for HTML navigations and compiled JS/CSS so users always get fresh builds
  const isCodeOrDoc =
    request.mode === 'navigate' ||
    request.destination === 'script' ||
    request.destination === 'style' ||
    /\.(js|mjs|css|json)$/.test(url.pathname);

  if (isCodeOrDoc) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches
            .match(request)
            .then((cached) =>
              request.mode === 'navigate'
                ? cached || caches.match('/index.html')
                : cached
            )
        )
    );
    return;
  }

  // Stale-while-revalidate for static images and icons only
  event.respondWith(
    caches.match(request).then((cached) => {
      const fetchPromise = fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
