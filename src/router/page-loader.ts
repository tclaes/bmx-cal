const RELOAD_KEY = 'page-chunk-reload';

/**
 * Decides what to do when a page's code fails to load (typically an open tab after a
 * deploy, when the old chunk names are gone): reload once so the browser fetches the
 * current build, and record that in session storage so a second failure on the same
 * path shows an error instead of reloading again.
 *
 * Returns false (no reload) when this path was already reloaded once, or when session
 * storage cannot be used: without the marker a reload could loop forever.
 */
export function shouldReloadAfterChunkError(path: string): boolean {
  try {
    if (sessionStorage.getItem(RELOAD_KEY) === path) return false;
    sessionStorage.setItem(RELOAD_KEY, path);
    return true;
  } catch (storageError) {
    console.warn('[router] Could not use the page reload marker; not reloading.', storageError);
    return false;
  }
}

/** Forgets an earlier reload for this path once its page has loaded. Other paths keep their marker. */
export function clearChunkReload(path: string): void {
  try {
    if (sessionStorage.getItem(RELOAD_KEY) === path) sessionStorage.removeItem(RELOAD_KEY);
  } catch (storageError) {
    console.warn('[router] Could not clear the page reload marker.', storageError);
  }
}
