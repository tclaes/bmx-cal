import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { clearChunkReload, shouldReloadAfterChunkError } from '../router/page-loader';

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('shouldReloadAfterChunkError', () => {
  it('allows one reload per path and records it', () => {
    expect(shouldReloadAfterChunkError('/faq')).toBe(true);
    expect(sessionStorage.getItem('page-chunk-reload')).toBe('/faq');
    expect(shouldReloadAfterChunkError('/faq')).toBe(false);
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
    sessionStorage.setItem('page-chunk-reload', '/faq');
    clearChunkReload('/faq');
    expect(sessionStorage.getItem('page-chunk-reload')).toBeNull();
  });

  it('keeps the marker of another page', () => {
    sessionStorage.setItem('page-chunk-reload', '/faq');
    clearChunkReload('/');
    expect(sessionStorage.getItem('page-chunk-reload')).toBe('/faq');
  });
});
