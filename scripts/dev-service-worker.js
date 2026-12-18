// Served as /sw.js by the dev server only (see devServiceWorker in vite.config.ts).
// The real worker (src/service-worker, loaded by /sw.js in a build) is cache-first, so on localhost it kept serving old source
// files after a code or branch change. Browsers that still have it installed fetch /sw.js on
// the next visit, get this one, and are cleaned up: caches gone, worker gone, page reloaded.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('bmx-calendar-')).map(name => caches.delete(name)));
    await self.clients.claim();
    await self.registration.unregister();
    const pages = await self.clients.matchAll({ type: 'window' });
    await Promise.all(pages.map(page => page.navigate(page.url)));
  })());
});
