/* Professional Bazar PWA service worker */
const CACHE_NAME = 'professional-bazar-shell-v1';
const APP_SHELL = ['./', './index.html', './manifest.json', './assets/pwa-icon-192.png', './assets/pwa-icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith('professional-bazar-shell-') && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Never cache backend/API requests or third-party content, including account data.
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put('./index.html', response.clone());
        }
        return response;
      } catch (error) {
        return (await caches.match('./index.html')) || (await caches.match('./'));
      }
    })());
    return;
  }

  // Cache only the app's own install assets; use network for all other requests.
  const path = url.pathname;
  if (/\/(manifest\.json|pwa-icon-(192|512)\.png)$/.test(path)) {
    event.respondWith((async () => (await caches.match(request)) || fetch(request))());
  }
});
