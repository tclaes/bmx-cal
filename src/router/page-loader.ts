const RELOAD_KEY = 'page-chunk-reload';

/** Paths already reloaded once in this session after their chunk failed. */
function readReloaded(): string[] {
  const raw = sessionStorage.getItem(RELOAD_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((p): p is string => typeof p === 'string') : [];
  } catch (parseError) {
    // An older build stored a single path as plain text; read it as a one-item list.
    console.warn('[router] Reading an old-format page reload marker.', parseError);
    return [raw];
  }
}

/**
 * Decides what to do when a page's code fails to load (typically an open tab after a
 * deploy, when the old chunk names are gone): reload once so the browser fetches the
 * current build, and record the path in session storage so a second failure on that
 * path shows an error instead of reloading again. Each path keeps its own record.
 *
 * Returns false (no reload) when this path was already reloaded once, or when session
 * storage cannot be used: without the record a reload could loop forever.
 */
export function shouldReloadAfterChunkError(path: string): boolean {
  try {
    const reloaded = readReloaded();
    if (reloaded.includes(path)) return false;
    sessionStorage.setItem(RELOAD_KEY, JSON.stringify([...reloaded, path]));
    return true;
  } catch (storageError) {
    console.warn('[router] Could not use the page reload marker; not reloading.', storageError);
    return false;
  }
}

/** Forgets an earlier reload for this path once its page has loaded. Other paths keep theirs. */
export function clearChunkReload(path: string): void {
  try {
    const reloaded = readReloaded();
    if (!reloaded.includes(path)) return;
    const rest = reloaded.filter((p) => p !== path);
    if (rest.length) sessionStorage.setItem(RELOAD_KEY, JSON.stringify(rest));
    else sessionStorage.removeItem(RELOAD_KEY);
  } catch (storageError) {
    console.warn('[router] Could not clear the page reload marker.', storageError);
  }
}
