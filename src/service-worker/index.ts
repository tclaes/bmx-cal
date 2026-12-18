// The app's service worker, built by SvelteKit as /service-worker.js and loaded by /sw.js
// (src/routes/sw.js/+server.ts), the address installed apps registered it at.
import { self } from '$app/service-worker';
import { version } from '$app/env';
import { immutable, prerendered } from '$app/manifest';
import {
  APP_SHELL,
  cacheFirst,
  cacheName,
  isNetworkOnly,
  networkFirstNavigation,
  prerenderedPages,
  removeOldCaches,
} from './caching';
import { openNotificationTarget, showPushNotification } from './push';

const CACHE_NAME = cacheName(version);
const PAGES = prerenderedPages(prerendered);
// The prerendered pages and the app's code too, so every page opens offline before its first visit.
const PRECACHE = [APP_SHELL, ...PAGES, ...immutable.map(({ path }) => `/${path}`), '/bmx-calendar.png', '/favicon.ico'];
const PAGE_SET = new Set(PAGES);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      // One file at a time: a page that fails to load must not cost the offline shell.
      .then((cache) =>
        Promise.all(
          PRECACHE.map((url) => cache.add(url).catch((error) => console.warn(`[sw] Could not cache ${url}.`, error))),
        ),
      )
      .catch((error) => console.warn('[sw] Could not open the cache.', error)),
  );
  void self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(removeOldCaches(CACHE_NAME).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || request.method !== 'GET') return;
  if (isNetworkOnly(url.pathname)) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(event, CACHE_NAME, PAGE_SET));
    return;
  }
  event.respondWith(cacheFirst(event, CACHE_NAME));
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') void self.skipWaiting();
});

self.addEventListener('push', (event) => {
  event.waitUntil(showPushNotification(self.registration, event.data));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'close') return;
  event.waitUntil(openNotificationTarget(self.clients, self.location.origin, event.notification.data?.url || '/'));
});
