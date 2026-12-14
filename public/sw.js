// __APP_VERSION__ is replaced with the release version at build time (vite.config.ts),
// so every release ships a byte-different sw.js and gets its own cache.
const CACHE_NAME = 'bmx-calendar-__APP_VERSION__';
// The Vite dev server serves this file unstamped. A worker there would keep serving Vite's
// unhashed modules from a cache that never changes, so it removes itself instead. The
// placeholder is split so the build does not replace it here.
const IS_UNSTAMPED_DEV_WORKER = CACHE_NAME === 'bmx-calendar-' + '__APP_' + 'VERSION__';
const APP_SHELL = '/index.html';
const urlsToCache = [
  APP_SHELL,
  '/bmx-calendar.png',
  '/favicon.ico'
];

self.addEventListener('install', event => {
  if (IS_UNSTAMPED_DEV_WORKER) {
    self.skipWaiting();
    return;
  }
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
      .catch(err => {
        console.warn('Cache addAll failed:', err);
      })
  );
  self.skipWaiting();
});

// Returns the cache write so the fetch event can keep the worker alive until it finishes.
function putInCache(request, response) {
  if (!response || response.status !== 200 || response.type !== 'basic') return Promise.resolve();
  const copy = response.clone();
  return caches.open(CACHE_NAME)
    .then(cache => cache.put(request, copy))
    .catch(err => console.warn('Cache write failed:', err));
}

// Pages: network first, so a reload always loads the deployed release. Offline: cached shell.
function networkFirstNavigation(event) {
  const request = event.request;
  return fetch(request)
    .then(response => {
      // Only HTML can serve as the app shell; a direct visit to /sitemap.xml or /robots.txt
      // is a navigation too and must not replace it.
      const isHtml = (response?.headers.get('content-type') || '').includes('text/html');
      if (response && response.ok && isHtml) event.waitUntil(putInCache(APP_SHELL, response));
      return response;
    })
    .catch(() => caches.match(APP_SHELL).then(cached => cached || Response.error()));
}

// Other files: cache first (hashed assets never change).
function cacheFirst(event) {
  const request = event.request;
  return caches.match(request).then(cached => {
    if (cached) return cached;
    return fetch(request).then(response => {
      // A missing asset gets the SPA fallback (index.html with status 200); never store that.
      const isHtml = (response?.headers.get('content-type') || '').includes('text/html');
      if (!isHtml) event.waitUntil(putInCache(request, response));
      return response;
    });
  });
}

self.addEventListener('fetch', event => {
  // Local dev: everything comes from the dev server.
  if (IS_UNSTAMPED_DEV_WORKER) return;

  const request = event.request;
  const url = new URL(request.url);

  if (url.origin !== location.origin || request.method !== 'GET') {
    return;
  }

  // Release information and the calendar feed must always come from the network.
  if (url.pathname === '/version.json' || url.pathname === '/calendar.ics') {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(event));
    return;
  }

  event.respondWith(cacheFirst(event));
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('push', event => {
  let data = { title: 'BMX Kalender', body: '', url: '/' };
  try {
    if (event.data) {
      data = event.data.json();
    }
  } catch (err) {
    data = { title: 'BMX Kalender', body: event.data ? event.data.text() : '', url: '/' };
  }

  const options = {
    body: data.body,
    icon: '/bmx-calendar.png',
    badge: '/bmx-calendar.png',
    data: { url: data.url || '/' },
    tag: data.tag || 'bmx-notification',
    renotify: true,
    requireInteraction: false,
    actions: data.url ? [
      { action: 'open', title: 'Bekijken' },
      { action: 'close', title: 'Sluiten' },
    ] : undefined,
    vibrate: [200, 100, 200],
    timestamp: Date.now(),
    silent: false,
    dir: 'auto',
    lang: 'nl',
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();

  if (event.action === 'close') return;

  const targetUrl = event.notification.data?.url || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(clientList => {
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            client.navigate(targetUrl);
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      })
  );
});

// Local dev: drop every cache of this app, unregister and reload open tabs so they load
// the current code from the dev server.
function removeDevWorker() {
  return caches.keys()
    .then(cacheNames => Promise.all(
      cacheNames
        .filter(cacheName => cacheName.startsWith('bmx-calendar-'))
        .map(cacheName => caches.delete(cacheName))
    ))
    .then(() => self.registration.unregister())
    .then(() => self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
    .then(clientList => Promise.all(clientList.map(client => client.navigate(client.url))))
    .catch(err => console.warn('Removing the dev service worker failed:', err));
}

self.addEventListener('activate', event => {
  if (IS_UNSTAMPED_DEV_WORKER) {
    event.waitUntil(removeDevWorker());
    return;
  }
  event.waitUntil(
    caches.keys()
      .then(cacheNames => Promise.all(
        cacheNames
          .filter(cacheName => cacheName !== CACHE_NAME)
          .map(cacheName => caches.delete(cacheName))
      ))
      .then(() => self.clients.claim())
  );
});
