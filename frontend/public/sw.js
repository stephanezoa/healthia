// ─── MediCare Service Worker v2 ───
const CACHE_NAME = 'medicare-v2';
const SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
];

// Install: cache app shell
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_URLS))
      .then(() => self.skipWaiting())
  );
});

// Activate: clean old caches
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// Fetch strategy
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);

  // Skip non-GET and chrome-extension requests
  if (e.request.method !== 'GET') return;
  if (url.protocol === 'chrome-extension:') return;

  // API calls: Network First → cache fallback → JSON error
  if (url.pathname.startsWith('/api/')) {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          // Cache successful API responses for offline fallback
          if (res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(e.request, clone));
          }
          return res;
        })
        .catch(() =>
          caches.match(e.request).then((r) =>
            r || new Response(
              JSON.stringify({ error: 'Hors ligne — données non disponibles', offline: true }),
              { headers: { 'Content-Type': 'application/json' } }
            )
          )
        )
    );
    return;
  }

  // Static assets & app shell: Cache First → Network fallback
  e.respondWith(
    caches.match(e.request).then((cached) => {
      if (cached) return cached;

      return fetch(e.request)
        .then((res) => {
          if (!res || res.status !== 200 || res.type === 'opaque') return res;
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, clone));
          return res;
        })
        .catch(() => {
          // Fallback to index.html for SPA navigation
          if (e.request.destination === 'document') {
            return caches.match('/index.html');
          }
        });
    })
  );
});

// Background sync for offline mutations (POST/PUT queued)
self.addEventListener('sync', (e) => {
  if (e.tag === 'sync-mutations') {
    // Future: replay queued offline mutations
    console.log('[SW] Background sync triggered');
  }
});
