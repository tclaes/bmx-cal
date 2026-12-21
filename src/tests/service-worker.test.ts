import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  APP_SHELL,
  cacheFirst,
  cacheName,
  isNetworkOnly,
  networkFirstNavigation,
  precacheMissing,
  prerenderedPages,
  removeOldCaches,
} from '../service-worker/caching';
import { openNotificationTarget } from '../service-worker/push';

// The worker's caching strategies (src/service-worker), run with mocked caches and fetch.

const CACHE = cacheName('9.9.9');

function response(contentType: string, init: Partial<Response> = {}): Response {
  return {
    ok: true,
    status: 200,
    type: 'basic',
    headers: new Headers({ 'content-type': contentType }),
    clone: () => ({}) as Response,
    ...init,
  } as Response;
}

function fetchEvent(path: string, mode: RequestMode = 'no-cors') {
  return {
    request: { url: `https://bmxkalender.be${path}`, method: 'GET', mode } as Request,
    waitUntil: vi.fn(),
  } as unknown as FetchEvent & { waitUntil: ReturnType<typeof vi.fn> };
}

let cached: Record<string, unknown>;
let cache: { put: ReturnType<typeof vi.fn>; add: ReturnType<typeof vi.fn>; match: ReturnType<typeof vi.fn> };
let deleted: string[];

beforeEach(() => {
  cached = {};
  deleted = [];
  cache = {
    put: vi.fn().mockResolvedValue(undefined),
    add: vi.fn().mockResolvedValue(undefined),
    match: vi.fn(async (url: string) => cached[url]),
  };
  vi.stubGlobal('caches', {
    open: vi.fn().mockResolvedValue(cache),
    match: vi.fn(async (req: Request | string) => cached[typeof req === 'string' ? req : new URL(req.url).pathname]),
    keys: vi.fn(async () => ['bmx-calendar-v6', CACHE]),
    delete: vi.fn(async (name: string) => {
      deleted.push(name);
      return true;
    }),
  });
});

afterEach(() => vi.unstubAllGlobals());

describe('service worker caching', () => {
  it('names one cache per release', () => {
    expect(CACHE).toBe('bmx-calendar-9.9.9');
  });

  const pages = new Set(['/faq']);

  it('finds the prerendered pages among the prerendered files, as pathnames', () => {
    // $app/manifest lists paths relative to the base path, the home page as an empty string.
    const files = [{ path: 'faq' }, { path: 'version.json' }, { path: 'sw.js' }, { path: '' }, { path: 'news/__data.json' }];
    expect(prerenderedPages(files)).toEqual(['/faq', '/']);
  });

  it('loads a prerendered page from the network first and keeps it under its address', async () => {
    const fresh = response('text/html; charset=UTF-8');
    vi.stubGlobal('fetch', vi.fn(async () => fresh));
    const event = fetchEvent('/faq?utm_source=x', 'navigate');
    expect(await networkFirstNavigation(event, CACHE, pages)).toBe(fresh);
    await event.waitUntil.mock.calls[0][0];
    expect(cache.put).toHaveBeenCalledWith('/faq', expect.anything());
  });

  it.each(['/faq/', '/faq.html'])('keeps %s as the prerendered page, not as the shell', async (path) => {
    vi.stubGlobal('fetch', vi.fn(async () => response('text/html')));
    const event = fetchEvent(path, 'navigate');
    await networkFirstNavigation(event, CACHE, pages);
    await event.waitUntil.mock.calls[0][0];
    expect(cache.put).toHaveBeenCalledWith('/faq', expect.anything());
  });

  it('never stores another page as the offline shell (a newer release may serve a page there)', async () => {
    const fresh = response('text/html');
    vi.stubGlobal('fetch', vi.fn(async () => fresh));
    const event = fetchEvent('/news/published-later', 'navigate');
    expect(await networkFirstNavigation(event, CACHE, pages)).toBe(fresh);
    expect(event.waitUntil).not.toHaveBeenCalled();
    expect(cache.put).not.toHaveBeenCalled();
  });

  it('does not store a non-HTML navigation', async () => {
    const xml = response('application/xml');
    vi.stubGlobal('fetch', vi.fn(async () => xml));
    const event = fetchEvent('/sitemap.xml', 'navigate');
    expect(await networkFirstNavigation(event, CACHE, pages)).toBe(xml);
    expect(event.waitUntil).not.toHaveBeenCalled();
  });

  it('serves the cached prerendered page when offline', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline'); }));
    const faq = { faq: true };
    cached['/faq'] = faq;
    cached[APP_SHELL] = { shell: true };
    expect(await networkFirstNavigation(fetchEvent('/faq', 'navigate'), CACHE, pages)).toBe(faq);
  });

  it('falls back to the cached shell for any other page when offline', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline'); }));
    const shell = { shell: true };
    cached[APP_SHELL] = shell;
    expect(await networkFirstNavigation(fetchEvent('/news', 'navigate'), CACHE, pages)).toBe(shell);
  });

  it('serves hashed files from the cache first', async () => {
    const asset = { cached: true };
    cached['/_app/immutable/chunks/abc.js'] = asset;
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    expect(await cacheFirst(fetchEvent('/_app/immutable/chunks/abc.js'), CACHE)).toBe(asset);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('never caches the SPA fallback HTML for a missing file', async () => {
    const fallback = response('text/html');
    vi.stubGlobal('fetch', vi.fn(async () => fallback));
    const event = fetchEvent('/_app/immutable/chunks/gone.js');
    expect(await cacheFirst(event, CACHE)).toBe(fallback);
    expect(event.waitUntil).not.toHaveBeenCalled();
  });

  it.each(['/version.json', '/_app/version.json', '/calendar.ics'])('always fetches %s from the network', (path) => {
    expect(isNetworkOnly(path)).toBe(true);
  });

  it('caches other files', () => {
    expect(isNetworkOnly('/favicon.ico')).toBe(false);
  });

  it('precaches only the files the cache does not hold yet', async () => {
    cached['/faq'] = { faq: true };
    await expect(precacheMissing(CACHE, ['/faq', '/_app/immutable/a.js'])).resolves.toBe(true);
    expect(cache.add).toHaveBeenCalledTimes(1);
    expect(cache.add).toHaveBeenCalledWith('/_app/immutable/a.js');
  });

  it('keeps precaching the other files when one fails, and says the cache is not complete', async () => {
    cache.add.mockRejectedValueOnce(new TypeError('offline'));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(precacheMissing(CACHE, ['/a.js', '/b.js'])).resolves.toBe(false);
    expect(cache.add).toHaveBeenCalledWith('/b.js');
  });

  it('removes the caches of earlier releases', async () => {
    await removeOldCaches(CACHE);
    expect(deleted).toEqual(['bmx-calendar-v6']);
  });
});

describe('notification click', () => {
  it('opens the page in an open app window', async () => {
    const navigate = vi.fn().mockResolvedValue(undefined);
    const focus = vi.fn().mockResolvedValue(undefined);
    const clients = {
      matchAll: vi.fn().mockResolvedValue([{ url: 'https://bmxkalender.be/', navigate, focus }]),
      openWindow: vi.fn(),
    } as unknown as Clients;
    await openNotificationTarget(clients, 'https://bmxkalender.be', '/events/1');
    expect(navigate).toHaveBeenCalledWith('/events/1');
    expect(focus).toHaveBeenCalled();
    expect(clients.openWindow).not.toHaveBeenCalled();
  });

  it('opens a new window when the app is not open', async () => {
    const clients = { matchAll: vi.fn().mockResolvedValue([]), openWindow: vi.fn() } as unknown as Clients;
    await openNotificationTarget(clients, 'https://bmxkalender.be', '/events/1');
    expect(clients.openWindow).toHaveBeenCalledWith('/events/1');
  });
});
