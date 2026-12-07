// The key 1.2.0 already writes: keeping it means a marker set by that build still counts here.
const RELOAD_KEY = 'page-chunk-reload';

/** Keys (page paths or other lazily loaded code) already reloaded once in this session after their chunk failed. */
function readReloaded(): string[] {
  const raw = sessionStorage.getItem(RELOAD_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((p): p is string => typeof p === 'string') : [];
  } catch (parseError) {
    console.warn('[chunk-reload] Ignoring an unreadable reload marker.', parseError);
    return [];
  }
}

/**
 * Decides what to do when lazily loaded code fails to load (typically an open tab after a
 * deploy, when the old chunk names are gone): reload once so the browser fetches the
 * current build, and record the key in session storage so a second failure for that key
 * shows an error instead of reloading again. Each key keeps its own record.
 *
 * Returns false (no reload) when this key was already reloaded once, or when session
 * storage cannot be used: without the record a reload could loop forever.
 */
export function shouldReloadAfterChunkError(key: string): boolean {
  try {
    const reloaded = readReloaded();
    if (reloaded.includes(key)) return false;
    sessionStorage.setItem(RELOAD_KEY, JSON.stringify([...reloaded, key]));
    return true;
  } catch (storageError) {
    console.warn('[chunk-reload] Could not use the reload marker; not reloading.', storageError);
    return false;
  }
}

/** Forgets an earlier reload for this key once its code has loaded. Other keys keep theirs. */
export function clearChunkReload(key: string): void {
  try {
    const reloaded = readReloaded();
    if (!reloaded.includes(key)) return;
    const rest = reloaded.filter((p) => p !== key);
    if (rest.length) sessionStorage.setItem(RELOAD_KEY, JSON.stringify(rest));
    else sessionStorage.removeItem(RELOAD_KEY);
  } catch (storageError) {
    console.warn('[chunk-reload] Could not clear the reload marker.', storageError);
  }
}

/**
 * Runs a lazy `import()` with the same reload-once recovery as pages: when it fails and this
 * key has not been reloaded yet, the page reloads (the returned promise then never settles);
 * otherwise the error is rethrown so the caller can show it.
 *
 * `isActive` says whether the code that asked for the import is still shown. When it is not
 * (the user moved to another page while the import was loading), the error is rethrown
 * without reloading, so the page now shown is not reloaded for an import it never asked for.
 */
export async function importOrReload<T>(key: string, load: () => Promise<T>, isActive: () => boolean = () => true): Promise<T> {
  let loaded: T;
  try {
    loaded = await load();
  } catch (error) {
    if (!isActive() || !shouldReloadAfterChunkError(key)) throw error;
    console.warn(`[chunk-reload] Could not load ${key}; reloading once.`, error);
    location.reload();
    return new Promise<T>(() => {});
  }
  clearChunkReload(key);
  return loaded;
}
