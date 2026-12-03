// Knitting Division App service worker.
// Static assets: cache-first. API calls: network-first, never cached.
// Navigation / HTML: stale-while-revalidate — repeat visits open instantly
// from cache while the newest version downloads in the background.
const CACHE = 'knitting-app-v13';
const ASSETS = ['/', '/index.html', '/manifest.json', '/config.js', '/icon-192.png', '/icon-512.png', '/logo.jpg', '/meeting-alarm.mp3'];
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

// ---------- Web Push: meeting notification when the app is closed ----------
// The Worker sends a bare trigger push (no payload). When one arrives, ask
// the API which meeting it is about — the endpoint is public and returns
// only the single most relevant upcoming meeting.
const API_BASE = 'https://knitting-division-api.nayeemahmed33000.workers.dev';
self.addEventListener('push', (e) => {
  // Display off / Doze thakleo jeno baje: the phone may be slow to fetch
  // in Doze, so if the meeting lookup does not answer within 8 seconds,
  // still ring + vibrate with a generic note instead of staying silent.
  // (If the lookup answers later, the real notification shows as well.)
  const lookup = fetch(API_BASE + '/api/meetings/latest-public', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  }).then((r) => r.json()).catch(() => null);
  const timeout = new Promise((resolve) => setTimeout(() => resolve(null), 8000));
  const fallback = () => self.registration.showNotification('📅 Meeting', {
    body: 'A meeting is due — open the app to see it.',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: 'knit-meeting-fallback',
    data: { url: '/' },
    requireInteraction: true,
    renotify: true,
    vibrate: [500, 200, 500, 200, 500, 200, 500],
    silent: false,
  });
  e.waitUntil(
    Promise.race([lookup, timeout])
      .then((d) => {
        const m = d && d.meeting;
        if (!m) return fallback();
        return self.registration.showNotification('📅 ' + (d.kind === 'time' ? 'Meeting Time!' : 'New Meeting'), {
          body: m.topic + '\n📅 Meeting Date: ' + m.date + '\n🕐 Meeting Time: ' + (m.time || '—') + (m.venue ? '\n📍 Venue: ' + m.venue : ''),
          icon: '/icon-192.png',
          badge: '/icon-192.png',
          tag: 'knit-meeting-' + m.id,
          data: { url: '/' },
          requireInteraction: true,
          renotify: true,
          // Loud attention: long vibration pattern. The sound itself is the
          // phone's notification sound at the phone's notification volume —
          // a web page cannot raise the system volume, only vibrate + stay.
          vibrate: [500, 200, 500, 200, 500, 200, 500],
          silent: false,
        });
      })
      .catch(() => fallback())
  );
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) return c.focus();
      }
      return self.clients.openWindow('/');
    })
  );
});
