import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { writable } from 'svelte/store';
import type { RouteDefinition } from '../router/routes';
import NamedPage from './fixtures/pages/NamedPage.svelte';
import SignInPage from './fixtures/pages/SignInPage.svelte';

const state = vi.hoisted(() => ({ routes: [] as unknown[] }));

vi.mock('../router/index', async () => {
  const { writable: w } = await import('svelte/store');
  return { currentRoute: w('/') };
});
vi.mock('@core/stores', async () => {
  const { writable: w } = await import('svelte/store');
  return { authStore: w({ user: null }) };
});
vi.mock('../router/routes', () => ({
  findRoute: (path: string) => (state.routes as RouteDefinition[]).find((r) => r.path === path),
  isAccessGranted: (access: string | undefined, user: unknown) => !access || access === 'public' || !!user,
  shouldSuppressAds: () => false,
}));

import { currentRoute } from '../router/index';
import { authStore } from '@core/stores';
import RouteOutlet from '../router/RouteOutlet.svelte';

/** A loader whose promise the test settles by hand. */
function deferred(component: unknown) {
  let resolve!: () => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<{ default: never }>((res, rej) => {
    resolve = () => res({ default: component as never });
    reject = rej;
  });
  return { load: () => promise, resolve, reject };
}

const page = (name: string) => {
  // A distinct component per page so the outlet swaps components, not props.
  const Wrapped = function (anchor: unknown, props: Record<string, unknown>) {
    return (NamedPage as unknown as (a: unknown, p: unknown) => unknown)(anchor, { ...props, name });
  };
  return Wrapped;
};

beforeEach(() => {
  (currentRoute as ReturnType<typeof writable<string>>).set('/');
  (authStore as unknown as ReturnType<typeof writable>).set({ user: null });
});

// Always runs, even when a test fails, so stubs and the reload marker never leak into later tests.
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  sessionStorage.clear();
});

describe('RouteOutlet', () => {
  it('renders the page once its code has loaded', async () => {
    const a = deferred(page('A'));
    state.routes = [{ path: '/', load: a.load }];
    render(RouteOutlet);
    expect(screen.queryByRole('heading')).toBeNull();
    a.resolve();
    expect(await screen.findByRole('heading', { name: 'Page A' })).toBeInTheDocument();
  });

  it('ignores a page that finishes loading after a newer navigation', async () => {
    const slow = deferred(page('Slow'));
    const fast = deferred(page('Fast'));
    state.routes = [{ path: '/slow', load: slow.load }, { path: '/fast', load: fast.load }];
    currentRoute.set('/slow');
    render(RouteOutlet);
    currentRoute.set('/fast');
    await tick();
    fast.resolve();
    expect(await screen.findByRole('heading', { name: 'Page Fast' })).toBeInTheDocument();
    slow.resolve();
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.queryByRole('heading', { name: 'Page Slow' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Page Fast' })).toBeInTheDocument();
  });

  it('loads the fallback page when access is denied, and the page after sign-in', async () => {
    state.routes = [{
      path: '/profile',
      access: 'authenticated',
      load: () => Promise.resolve({ default: page('Profile') as never }),
      loadFallback: () => Promise.resolve({ default: SignInPage }),
    }];
    currentRoute.set('/profile');
    render(RouteOutlet);
    expect(await screen.findByRole('heading', { name: 'Sign in page' })).toBeInTheDocument();
    (authStore as unknown as ReturnType<typeof writable>).set({ user: { id: 'u1' } });
    expect(await screen.findByRole('heading', { name: 'Page Profile' })).toBeInTheDocument();
  });

  it('hides a protected page at once when access ends, before the fallback has loaded', async () => {
    (authStore as unknown as ReturnType<typeof writable>).set({ user: { id: 'u1' } });
    const fallback = deferred(SignInPage);
    state.routes = [{
      path: '/profile',
      access: 'authenticated',
      load: () => Promise.resolve({ default: page('Profile') as never }),
      loadFallback: fallback.load,
    }];
    currentRoute.set('/profile');
    render(RouteOutlet);
    expect(await screen.findByRole('heading', { name: 'Page Profile' })).toBeInTheDocument();

    (authStore as unknown as ReturnType<typeof writable>).set({ user: null });
    await tick();
    expect(screen.queryByRole('heading', { name: 'Page Profile' })).toBeNull();

    fallback.resolve();
    expect(await screen.findByRole('heading', { name: 'Sign in page' })).toBeInTheDocument();
  });

  it('keeps the sign-in fallback on screen while the page loads after sign-in', async () => {
    const profile = deferred(page('Profile'));
    state.routes = [{
      path: '/profile',
      access: 'authenticated',
      load: profile.load,
      loadFallback: () => Promise.resolve({ default: SignInPage }),
    }];
    currentRoute.set('/profile');
    render(RouteOutlet);
    expect(await screen.findByRole('heading', { name: 'Sign in page' })).toBeInTheDocument();

    (authStore as unknown as ReturnType<typeof writable>).set({ user: { id: 'u1' } });
    await tick();
    expect(screen.getByRole('heading', { name: 'Sign in page' })).toBeInTheDocument();

    profile.resolve();
    expect(await screen.findByRole('heading', { name: 'Page Profile' })).toBeInTheDocument();
  });

  it('keeps the current page on screen while the next route loads', async () => {
    const b = deferred(page('B'));
    state.routes = [{ path: '/', load: () => Promise.resolve({ default: page('A') as never }) }, { path: '/b', load: b.load }];
    render(RouteOutlet);
    expect(await screen.findByRole('heading', { name: 'Page A' })).toBeInTheDocument();
    currentRoute.set('/b');
    await tick();
    expect(screen.getByRole('heading', { name: 'Page A' })).toBeInTheDocument();
    b.resolve();
    expect(await screen.findByRole('heading', { name: 'Page B' })).toBeInTheDocument();
  });

  it('shows the not-found page for an unknown route', async () => {
    state.routes = [];
    currentRoute.set('/nope');
    render(RouteOutlet);
    expect(await screen.findByRole('heading', { name: /404/ })).toBeInTheDocument();
  });

  it('reloads once when the current page fails to load', async () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, pathname: '/faq', reload });
    const broken = deferred(page('Broken'));
    state.routes = [{ path: '/faq', load: broken.load }];
    currentRoute.set('/faq');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(RouteOutlet);
    broken.reject(new TypeError('Failed to fetch dynamically imported module'));
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows a reload message when a page fails to load again after a reload', async () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, pathname: '/faq', reload });
    sessionStorage.setItem('page-chunk-reload', JSON.stringify(['/faq']));
    const broken = deferred(page('Broken'));
    state.routes = [{ path: '/faq', load: broken.load }];
    currentRoute.set('/faq');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(RouteOutlet);
    broken.reject(new TypeError('Failed to fetch dynamically imported module'));
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
    expect(screen.getByRole('button')).toBeInTheDocument();
    expect(reload).not.toHaveBeenCalled();
  });

  it('ignores a failure from a page the visitor already navigated away from', async () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, pathname: '/fast', reload });
    const slow = deferred(page('Slow'));
    const fast = deferred(page('Fast'));
    state.routes = [{ path: '/slow', load: slow.load }, { path: '/fast', load: fast.load }];
    currentRoute.set('/slow');
    render(RouteOutlet);
    currentRoute.set('/fast');
    await tick();
    fast.resolve();
    expect(await screen.findByRole('heading', { name: 'Page Fast' })).toBeInTheDocument();
    slow.reject(new TypeError('Failed to fetch dynamically imported module'));
    await new Promise((r) => setTimeout(r, 0));
    expect(reload).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Page Fast' })).toBeInTheDocument();
  });

  it('keeps the reload marker of a failing page when another page loads', async () => {
    sessionStorage.setItem('page-chunk-reload', JSON.stringify(['/faq']));
    vi.stubGlobal('location', { ...window.location, pathname: '/' });
    state.routes = [{ path: '/', load: () => Promise.resolve({ default: page('Home') as never }) }];
    render(RouteOutlet);
    expect(await screen.findByRole('heading', { name: 'Page Home' })).toBeInTheDocument();
    expect(sessionStorage.getItem('page-chunk-reload')).toBe(JSON.stringify(['/faq']));
  });

  it('keeps the reload marker when only the sign-in fallback has loaded', async () => {
    sessionStorage.setItem('page-chunk-reload', JSON.stringify(['/profile']));
    vi.stubGlobal('location', { ...window.location, pathname: '/profile', reload: vi.fn() });
    state.routes = [{
      path: '/profile',
      access: 'authenticated',
      load: () => new Promise(() => {}),
      loadFallback: () => Promise.resolve({ default: SignInPage }),
    }];
    currentRoute.set('/profile');
    render(RouteOutlet);
    expect(await screen.findByRole('heading', { name: 'Sign in page' })).toBeInTheDocument();
    expect(sessionStorage.getItem('page-chunk-reload')).toBe(JSON.stringify(['/profile']));
  });

  it('clears the reload marker once the route\'s own page loads', async () => {
    sessionStorage.setItem('page-chunk-reload', JSON.stringify(['/faq']));
    vi.stubGlobal('location', { ...window.location, pathname: '/faq' });
    state.routes = [{ path: '/faq', load: () => Promise.resolve({ default: page('FAQ') as never }) }];
    currentRoute.set('/faq');
    render(RouteOutlet);
    expect(await screen.findByRole('heading', { name: 'Page FAQ' })).toBeInTheDocument();
    expect(sessionStorage.getItem('page-chunk-reload')).toBeNull();
  });
});
