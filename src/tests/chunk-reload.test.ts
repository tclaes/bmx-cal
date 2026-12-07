import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { clearChunkReload, importOrReload, shouldReloadAfterChunkError } from '../shared/utils/chunk-reload';

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('shouldReloadAfterChunkError', () => {
  it('allows one reload per path and records it', () => {
    expect(shouldReloadAfterChunkError('/faq')).toBe(true);
    expect(sessionStorage.getItem('chunk-reload')).toBe(JSON.stringify(['/faq']));
    expect(shouldReloadAfterChunkError('/faq')).toBe(false);
  });

  it('keeps a separate record per path', () => {
    expect(shouldReloadAfterChunkError('/faq')).toBe(true);
    expect(shouldReloadAfterChunkError('/profile')).toBe(true);
    expect(shouldReloadAfterChunkError('/faq')).toBe(false);
    expect(shouldReloadAfterChunkError('/profile')).toBe(false);
  });

  it('treats an unreadable marker as empty', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    sessionStorage.setItem('chunk-reload', 'not json');
    expect(shouldReloadAfterChunkError('/faq')).toBe(true);
  });

  it('does not reload when session storage is unavailable, so it cannot loop', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(shouldReloadAfterChunkError('/faq')).toBe(false);
  });

  it('does not reload when the marker cannot be written', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(shouldReloadAfterChunkError('/faq')).toBe(false);
  });
});

describe('clearChunkReload', () => {
  it('clears the marker for the page that loaded', () => {
    sessionStorage.setItem('chunk-reload', JSON.stringify(['/faq']));
    clearChunkReload('/faq');
    expect(sessionStorage.getItem('chunk-reload')).toBeNull();
  });

  it('removes only the path that loaded', () => {
    sessionStorage.setItem('chunk-reload', JSON.stringify(['/faq', '/profile']));
    clearChunkReload('/faq');
    expect(sessionStorage.getItem('chunk-reload')).toBe(JSON.stringify(['/profile']));
  });

  it('keeps the marker of another page', () => {
    sessionStorage.setItem('chunk-reload', JSON.stringify(['/faq']));
    clearChunkReload('/');
    expect(sessionStorage.getItem('chunk-reload')).toBe(JSON.stringify(['/faq']));
  });
});

describe('importOrReload', () => {
  it('returns the loaded module and clears an earlier reload for its key', async () => {
    sessionStorage.setItem('chunk-reload', JSON.stringify(['parser:csv']));
    await expect(importOrReload('parser:csv', async () => 'module')).resolves.toBe('module');
    expect(sessionStorage.getItem('chunk-reload')).toBeNull();
  });

  it('reloads once when the import fails', async () => {
    const reload = vi.fn();
    vi.spyOn(window, 'location', 'get').mockReturnValue({ ...window.location, reload });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    void importOrReload('parser:csv', () => Promise.reject(new TypeError('Failed to fetch dynamically imported module')));
    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce());
    expect(sessionStorage.getItem('chunk-reload')).toBe(JSON.stringify(['parser:csv']));
  });

  it('rethrows when this key was already reloaded once', async () => {
    const reload = vi.fn();
    vi.spyOn(window, 'location', 'get').mockReturnValue({ ...window.location, reload });
    sessionStorage.setItem('chunk-reload', JSON.stringify(['parser:csv']));
    const failure = new TypeError('Failed to fetch dynamically imported module');
    await expect(importOrReload('parser:csv', () => Promise.reject(failure))).rejects.toBe(failure);
    expect(reload).not.toHaveBeenCalled();
  });
});
