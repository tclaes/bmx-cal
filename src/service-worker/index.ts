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
  precacheMissing,
  prerenderedPages,
  removeOldCaches,
} from './caching';
import { openNotificationTarget, showPushNotification } from './push';

const CACHE_NAME = cacheName(version);
const PAGES = prerenderedPages(prerendered);
// The prerendered pages and the app's code too, so every page opens offline before its first visit.
// Not the race pages: there are hundreds, so they are cached only when visited.
const PRECACHE = [APP_SHELL, ...PAGES.filter((path) => !path.startsWith('/events/')), ...immutable.map(({ path }) => `/${path}`), '/bmx-calendar.png', '/favicon.ico'];
const PAGE_SET = new Set(PAGES);

self.addEventListener('install', (event) => {
  event.waitUntil(precacheMissing(CACHE_NAME, PRECACHE));
  void self.skipWaiting();
});

// Fetch what the install could not (for example offline halfway): on the first navigation after
// the worker starts, and again on the next one for as long as something is still missing.
let precacheChecked = false;

self.addEventListener('activate', (event) => {
  event.waitUntil(removeOldCaches(CACHE_NAME).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || request.method !== 'GET') return;
  if (isNetworkOnly(url.pathname)) return;

  if (request.mode === 'navigate') {
    if (!precacheChecked) {
      precacheChecked = true;
      event.waitUntil(precacheMissing(CACHE_NAME, PRECACHE).then((complete) => {
        if (!complete) precacheChecked = false;
      }));
    }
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
