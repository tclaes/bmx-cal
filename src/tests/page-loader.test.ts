import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { loadPageOnce } from '../router/page-loader';

const Page = (() => null) as never;
const reload = vi.fn();

beforeEach(() => {
  sessionStorage.clear();
  reload.mockClear();
  vi.stubGlobal('location', { ...window.location, pathname: '/faq', reload });
});
afterEach(() => vi.unstubAllGlobals());

describe('loadPageOnce', () => {
  it('returns the page component', async () => {
    await expect(loadPageOnce(() => Promise.resolve({ default: Page }))).resolves.toBe(Page);
    expect(reload).not.toHaveBeenCalled();
  });

  it('reloads once when the chunk fails to load', async () => {
    void loadPageOnce(() => Promise.reject(new TypeError('Failed to fetch dynamically imported module')));
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    expect(sessionStorage.getItem('page-chunk-reload')).toBe('/faq');
  });

  it('rethrows instead of reloading again after a reload for the same page', async () => {
    sessionStorage.setItem('page-chunk-reload', '/faq');
    const error = new TypeError('Failed to fetch dynamically imported module');
    await expect(loadPageOnce(() => Promise.reject(error))).rejects.toBe(error);
    expect(reload).not.toHaveBeenCalled();
  });

  it('clears the reload marker after a successful load', async () => {
    sessionStorage.setItem('page-chunk-reload', '/faq');
    await loadPageOnce(() => Promise.resolve({ default: Page }));
    expect(sessionStorage.getItem('page-chunk-reload')).toBeNull();
  });
});
