import type { ClientInit } from '@sveltejs/kit/hooks';
import { featureFlagsStore, startUpdateChecks } from '@core/stores';

/** Runs once when the app starts in the browser, before the first page renders. */
export const init: ClientInit = () => {
  featureFlagsStore.load();

  // The app can start before or after the window's load event.
  if (document.readyState === 'complete') startAfterLoad();
  else window.addEventListener('load', startAfterLoad, { once: true });
};

function startAfterLoad() {
  // Version detection compares the bundle with /version.json; it does not depend on the service worker.
  startUpdateChecks();

  // Not in development: the worker is cache-first and would keep serving old source files.
  // The dev server's /sw.js removes a worker that is still installed (see vite.config.ts).
  // In a build, /sw.js loads SvelteKit's /service-worker.js (src/routes/sw.js/+server.ts).
  if (!import.meta.env.DEV && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      // The app works without it; only offline support and push are missing.
      console.warn('[pwa] Could not register the service worker.', error);
    });
  }
}
