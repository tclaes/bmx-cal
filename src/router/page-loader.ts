import type { Component } from 'svelte';
import type { PageLoader } from './routes';

const RELOAD_KEY = 'page-chunk-reload';

/**
 * Loads a page's code. If its chunk fails to load (typically an open tab after a
 * deploy, when the old chunk names are gone), reload the page once so the browser
 * fetches the current build. A second failure in the same session is rethrown
 * instead of reloading again, so a broken chunk cannot cause a reload loop.
 */
export async function loadPageOnce(load: PageLoader): Promise<Component<any>> {
  try {
    const module = await load();
    try {
      sessionStorage.removeItem(RELOAD_KEY);
    } catch (storageError) {
      console.warn('[router] Could not clear the page reload marker.', storageError);
    }
    return module.default;
  } catch (error) {
    let reloadedBefore = false;
    try {
      reloadedBefore = sessionStorage.getItem(RELOAD_KEY) === location.pathname;
      if (!reloadedBefore) sessionStorage.setItem(RELOAD_KEY, location.pathname);
    } catch (storageError) {
      // Without storage we cannot tell whether we reloaded already; reload anyway, once per load attempt.
      console.warn('[router] Could not read the page reload marker.', storageError);
    }
    if (reloadedBefore) throw error;
    location.reload();
    return new Promise<never>(() => {});
  }
}
