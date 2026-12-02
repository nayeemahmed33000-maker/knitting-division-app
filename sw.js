// Knitting Division App service worker.
// Static assets: cache-first. API calls: network-first, never cached.
// Navigation / HTML: stale-while-revalidate — repeat visits open instantly
// from cache while the newest version downloads in the background.
const CACHE = 'knitting-app-v5';
const ASSETS = ['/', '/index.html', '/manifest.json', '/config.js', '/icon-192.png', '/icon-512.png', '/logo.jpg'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  // API: always network, never cache
  if (url.pathname.startsWith('/api/')) {
    e.respondWith(fetch(e.request));
    return;
  }
  // Navigation / HTML: serve cache at once if present, refresh in background
  if (e.request.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('.html')) {
    e.respondWith((async () => {
      const cached = await caches.match(e.request);
      const net = fetch(e.request).then((fresh) => {
        const c = fresh.clone();
        caches.open(CACHE).then((cc) => cc.put(e.request, c));
        return fresh;
      }).catch(() => null);
      if (cached) return cached;
      const fresh = await net;
      if (fresh) return fresh;
      throw new Error('offline');
    })());
    return;
  }
  // Static assets: cache-first
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
    const c = r.clone();
    caches.open(CACHE).then((cc) => cc.put(e.request, c));
    return r;
  })));
});
