import { describe, it, expect, vi, beforeEach } from 'vitest';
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

  it('shows the not-found page for an unknown route', async () => {
    state.routes = [];
    currentRoute.set('/nope');
    render(RouteOutlet);
    expect(await screen.findByRole('heading', { name: /404/ })).toBeInTheDocument();
  });

  it('shows a reload message when a page fails to load again after a reload', async () => {
    sessionStorage.setItem('page-chunk-reload', location.pathname);
    const broken = deferred(page('Broken'));
    state.routes = [{ path: '/', load: broken.load }];
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(RouteOutlet);
    broken.reject(new TypeError('Failed to fetch dynamically imported module'));
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
    expect(screen.getByRole('button')).toBeInTheDocument();
    errors.mockRestore();
    sessionStorage.clear();
  });
});
