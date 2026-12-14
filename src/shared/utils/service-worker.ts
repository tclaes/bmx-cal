/** Prefix of every cache public/sw.js creates (`bmx-calendar-<version>`). */
const CACHE_PREFIX = 'bmx-calendar-';

/**
 * Registers the service worker in production builds. On the Vite dev server it registers
 * nothing: there the worker's cache name is never stamped with a version, so it would keep
 * serving old modules. Instead it removes a worker and caches left by an earlier dev session.
 */
export async function setupServiceWorker(isDev: boolean): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

  if (!isDev) {
    try {
      await navigator.serviceWorker.register('/sw.js');
    } catch (error) {
      // The app works without it; only offline support and push are missing.
      console.warn('[pwa] Could not register the service worker.', error);
    }
    return;
  }

  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.map((registration) => registration.unregister()));
    if (typeof caches !== 'undefined') {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => name.startsWith(CACHE_PREFIX)).map((name) => caches.delete(name)));
    }
    if (registrations.length > 0) {
      console.info('[pwa] Removed the service worker and its caches; the dev server does not use one.');
    }
  } catch (error) {
    console.warn('[pwa] Could not remove an old service worker in local dev.', error);
  }
}
