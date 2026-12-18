// Caching strategies of the service worker, kept apart from the worker's events so unit tests
// can run them with mocked caches and fetch.

/** The page that starts the app for any address (adapter-static's fallback). */
export const APP_SHELL = '/200.html';

const CACHE_PREFIX = 'bmx-calendar-';

/** One cache per release: SvelteKit's version is the release version (vite.config.ts). */
export function cacheName(version: string): string {
  return `${CACHE_PREFIX}${version}`;
}

/**
 * Release information (the app's and SvelteKit's) and the calendar feed always come from the
 * network: a cached copy would hide a new release or an updated feed.
 */
export function isNetworkOnly(pathname: string): boolean {
  return pathname === '/version.json' || pathname === '/_app/version.json' || pathname === '/calendar.ics';
}

function isHtml(response: Response | undefined): boolean {
  return (response?.headers.get('content-type') ?? '').includes('text/html');
}

// Returns the cache write so the fetch event can keep the worker alive until it finishes.
function putInCache(name: string, key: RequestInfo, response: Response): Promise<void> {
  if (!response || response.status !== 200 || response.type !== 'basic') return Promise.resolve();
  const copy = response.clone();
  return caches
    .open(name)
    .then((cache) => cache.put(key, copy))
    .catch((error) => console.warn('[sw] Could not write to the cache.', error));
}

/** Pages: network first, so a reload always loads the deployed release. Offline: the cached shell. */
export function networkFirstNavigation(event: FetchEvent, name: string): Promise<Response> {
  return fetch(event.request)
    .then((response) => {
      // Every page is the same shell until pages are prerendered. Only HTML can serve as the
      // shell; a direct visit to /sitemap.xml or /robots.txt is a navigation too.
      if (response?.ok && isHtml(response)) event.waitUntil(putInCache(name, APP_SHELL, response));
      return response;
    })
    .catch((error) => {
      console.warn('[sw] Offline: serving the cached app shell.', error);
      return caches.match(APP_SHELL).then((cached) => cached ?? Response.error());
    });
}

/** Other files: cache first (hashed files never change). */
export function cacheFirst(event: FetchEvent, name: string): Promise<Response> {
  const { request } = event;
  return caches.match(request).then((cached) => {
    if (cached) return cached;
    return fetch(request).then((response) => {
      // A missing file gets the SPA fallback (200.html with status 200); never store that.
      if (!isHtml(response)) event.waitUntil(putInCache(name, request, response));
      return response;
    });
  });
}

/** Deletes the caches of earlier releases. */
export async function removeOldCaches(current: string): Promise<void> {
  const names = await caches.keys();
  await Promise.all(names.filter((name) => name !== current).map((name) => caches.delete(name)));
}
