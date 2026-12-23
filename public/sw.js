// Naikkan VERSION setiap kali file website diubah.
const VERSION = 'ik-v11';
const SHELL = ['./', 'index.html', 'config.js', 'extras.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const LIBS = [
  'https://cdn.jsdelivr.net/npm/lucide@0.469.0/dist/umd/lucide.min.js',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })));
    await Promise.allSettled(LIBS.map(u => cache.add(u)));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

async function networkFirst(request, fallback) {
  const cache = await caches.open(VERSION);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(fallback || request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(fallback || request, { ignoreSearch: true });
    if (cached) return cached;
    throw error;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(VERSION);
  const cached = await cache.match(request.url);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) await cache.put(request.url, response.clone());
  return response;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Hanya pustaka berversi tetap. Request Supabase (data, auth, storage) tidak pernah di-cache.
  if (LIBS.includes(url.href)) return event.respondWith(cacheFirst(request));
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') return event.respondWith(networkFirst(request, 'index.html'));
  const path = url.pathname.slice(new URL(self.registration.scope).pathname.length);
  if (SHELL.includes(path)) event.respondWith(networkFirst(request));
});
