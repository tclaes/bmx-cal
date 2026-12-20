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

/**
 * Prerendered pages are files of their own; every other address serves the app shell.
 * `$app/manifest` gives their paths relative to the base path (`faq`, and `` for the home page),
 * so they get a leading slash to match a request's pathname.
 */
export function prerenderedPages(prerendered: ReadonlyArray<{ path: string }>): string[] {
  // The list includes endpoints such as version.json and sw.js; pages have no extension.
  return prerendered
    .map(({ path }) => `/${path.replace(/^\//, '')}`)
    .filter((path) => !/\.\w+$/.test(path));
}

/** `/faq/` and `/faq.html` are the same page as `/faq`, so they never pass for the shell. */
function pagePath(pathname: string): string {
  return pathname.replace(/\.html$/, '').replace(/(.)\/$/, '$1');
}

/**
 * Pages: network first, so a reload always loads the deployed release. A prerendered page is
 * cached under its address. Any other address is not stored: the shell is precached by each
 * release's worker, and a newer release may already serve a page of its own there (a news
 * article built after this worker), which must never be kept as the shell. Offline: the cached
 * page, or the shell for an address that has no page of its own.
 */
export function networkFirstNavigation(event: FetchEvent, name: string, pages: ReadonlySet<string>): Promise<Response> {
  const path = pagePath(new URL(event.request.url).pathname);
  const key = pages.has(path) ? path : APP_SHELL;
  return fetch(event.request)
    .then((response) => {
      // Only HTML: a direct visit to /sitemap.xml or /robots.txt is a navigation too.
      if (key !== APP_SHELL && response?.ok && isHtml(response)) event.waitUntil(putInCache(name, key, response));
      return response;
    })
    .catch(async (error) => {
      console.warn('[sw] Offline: serving the cached page.', error);
      const cached = (await caches.match(key)) ?? (await caches.match(APP_SHELL));
      return cached ?? Response.error();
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

/**
 * Adds the files the cache does not hold yet, one at a time, so a file that fails to load costs
 * only itself. Runs at install and again later: a connection lost during install must not leave
 * the release without files for good.
 */
export async function precacheMissing(name: string, urls: readonly string[]): Promise<boolean> {
  try {
    const cache = await caches.open(name);
    const cached = await Promise.all(
      urls.map(async (url) => {
        if (await cache.match(url)) return true;
        return cache.add(url).then(
          () => true,
          (error) => {
            console.warn(`[sw] Could not cache ${url}.`, error);
            return false;
          },
        );
      }),
    );
    return cached.every(Boolean);
  } catch (error) {
    console.warn('[sw] Could not open the cache.', error);
    return false;
  }
}

/** Deletes the caches of earlier releases. */
export async function removeOldCaches(current: string): Promise<void> {
  const names = await caches.keys();
  await Promise.all(names.filter((name) => name !== current).map((name) => caches.delete(name)));
}
