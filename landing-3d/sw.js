// Service Worker for offline caching and performance
const CACHE_NAME = 'messanger-landing-v1';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/assets/phone3d.min.js',
  '/assets/phone.54ea98b2.glb',
  '/screens/chat-list.1d31d016.webp',
  '/screens/chat.6776fb73.webp',
  '/screens/channel.baa63527.webp',
  '/favicon.svg',
  '/apple-touch-icon.png',
  '/og.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => 
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Skip cross-origin requests
  if (url.origin !== location.origin) return;
  
  // Cache-first for static assets
  if (request.method === 'GET' && 
      (url.pathname.startsWith('/assets/') || 
       url.pathname.startsWith('/screens/') ||
       url.pathname.match(/\.(webp|glb|js|svg|png|ico)$/))) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        });
      })
    );
    return;
  }
  
  // Network-first for HTML
  if (request.mode === 'navigate' || request.headers.get('accept')?.includes('text/html')) {
    event.respondWith(
      fetch(request).then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      }).catch(() => caches.match('/index.html'))
    );
  }
});