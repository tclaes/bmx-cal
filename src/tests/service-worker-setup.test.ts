import { afterEach, describe, expect, it, vi } from 'vitest';
import { setupServiceWorker } from '@shared/utils';

function mockServiceWorker(registrationCount: number) {
  const registrations = Array.from({ length: registrationCount }, () => ({ unregister: vi.fn().mockResolvedValue(true) }));
  const container = {
    register: vi.fn().mockResolvedValue({}),
    getRegistrations: vi.fn().mockResolvedValue(registrations),
  };
  Object.defineProperty(navigator, 'serviceWorker', { value: container, configurable: true });
  return { container, registrations };
}

function mockCaches(names: string[]) {
  const cachesMock = { keys: vi.fn().mockResolvedValue(names), delete: vi.fn().mockResolvedValue(true) };
  vi.stubGlobal('caches', cachesMock);
  return cachesMock;
}

describe('setupServiceWorker', () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'serviceWorker');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('registers /sw.js in a production build', async () => {
    const { container } = mockServiceWorker(0);
    const cachesMock = mockCaches(['bmx-calendar-1.2.0']);

    await setupServiceWorker(false);

    expect(container.register).toHaveBeenCalledWith('/sw.js');
    expect(container.getRegistrations).not.toHaveBeenCalled();
    expect(cachesMock.delete).not.toHaveBeenCalled();
  });

  it('logs and carries on when registration fails', async () => {
    const { container } = mockServiceWorker(0);
    container.register.mockRejectedValue(new Error('blocked'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(setupServiceWorker(false)).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalled();
  });

  it('does not register on the dev server and removes an old worker and its caches', async () => {
    const { container, registrations } = mockServiceWorker(1);
    const cachesMock = mockCaches(['bmx-calendar-__APP_VERSION__', 'bmx-calendar-1.2.0', 'other-app']);
    vi.spyOn(console, 'info').mockImplementation(() => {});

    await setupServiceWorker(true);

    expect(container.register).not.toHaveBeenCalled();
    expect(registrations[0].unregister).toHaveBeenCalled();
    expect(cachesMock.delete.mock.calls.map((call) => call[0])).toEqual(['bmx-calendar-__APP_VERSION__', 'bmx-calendar-1.2.0']);
  });

  it('does nothing without service worker support', async () => {
    Reflect.deleteProperty(navigator, 'serviceWorker');
    await expect(setupServiceWorker(true)).resolves.toBeUndefined();
  });
});
