import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { createRawSnippet, flushSync } from 'svelte';
import { page } from '$app/state';
import RequireAccess from '../layout/RequireAccess.svelte';
import PageMeta from '../layout/PageMeta.svelte';
import ErrorPage from '../routes/+error.svelte';
import { authStore } from '@core/stores';
import { shouldNotIndex, shouldSuppressAds } from '@shared/utils';
import { locale } from '../i18n';

const text = (value: string) => createRawSnippet(() => ({ render: () => `<p>${value}</p>` }));

describe('RequireAccess', () => {
  beforeEach(() => authStore.reset());

  const renderAdminPage = () =>
    render(RequireAccess, { access: 'admin', children: text('Dashboard'), fallback: text('Sign in') });

  it('shows nothing while the session is being restored', () => {
    renderAdminPage();
    expect(screen.queryByText('Dashboard')).toBeNull();
    expect(screen.queryByText('Sign in')).toBeNull();
  });

  it('shows the sign-in fallback at the same address when access is denied', () => {
    authStore.setUser({ id: 'u1', email: 'user@example.test', role: 'user' } as never);
    renderAdminPage();
    expect(screen.getByText('Sign in')).toBeInTheDocument();
    expect(screen.queryByText('Dashboard')).toBeNull();
  });

  it('swaps to the page after sign-in, and back when access ends', () => {
    authStore.setUser(null);
    renderAdminPage();
    expect(screen.getByText('Sign in')).toBeInTheDocument();

    authStore.setUser({ id: 'a1', email: 'admin@example.test', role: 'admin' } as never);
    flushSync();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.queryByText('Sign in')).toBeNull();

    authStore.logout();
    flushSync();
    expect(screen.queryByText('Dashboard')).toBeNull();
    expect(screen.getByText('Sign in')).toBeInTheDocument();
  });
});

describe('PageMeta', () => {
  afterEach(() => {
    document.head.querySelectorAll('meta[name="description"], link[rel="canonical"], link[rel="alternate"]').forEach((el) => el.remove());
  });

  const alternates = () =>
    [...document.head.querySelectorAll('link[rel="alternate"]')].map((el) => [el.getAttribute('hreflang'), el.getAttribute('href')]);

  it('sets the title, description and canonical address of the page', () => {
    render(PageMeta, { path: '/faq' });
    expect(document.title).toBe('BMX Racing FAQ - BMX Kalender');
    expect(document.head.querySelector('meta[name="description"]')?.getAttribute('content')).toMatch(/^Frequently asked/);
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://bmxkalender.be/en/faq');
  });

  it('links every language version of the page, with Dutch as the default', () => {
    render(PageMeta, { path: '/faq' });
    expect(alternates()).toEqual([
      ['en', 'https://bmxkalender.be/en/faq'],
      ['nl', 'https://bmxkalender.be/faq'],
      ['fr', 'https://bmxkalender.be/fr/faq'],
      ['x-default', 'https://bmxkalender.be/faq'],
    ]);
  });

  it('links only the languages an article is written in', () => {
    render(PageMeta, { path: '/news/a', title: 'A', description: 'A', locales: ['en', 'fr'] });
    expect(alternates().map(([hreflang]) => hreflang)).toEqual(['en', 'fr', 'x-default']);
  });

  it('has no language versions for a page with one address', () => {
    render(PageMeta, { path: '/terms' });
    expect(alternates()).toEqual([]);
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://bmxkalender.be/terms');
  });

  it("follows the visitor's language", () => {
    locale.setLocale('fr');
    try {
      render(PageMeta, { path: '/tracks' });
      expect(document.title).toBe('Pistes BMX en Belgique - BMX Kalender');
      expect(document.head.querySelector('meta[name="description"]')?.getAttribute('content')).toMatch(/^Découvrez/);
    } finally {
      locale.setLocale('en');
    }
  });

  it('gives the Dutch home page the site root as canonical address', () => {
    locale.show('nl');
    try {
      render(PageMeta, { path: '/' });
    } finally {
      locale.show('en');
    }
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://bmxkalender.be/');
  });
});

describe('error page', () => {
  const reload = vi.fn();

  beforeEach(() => {
    locale.setLocale('en');
    sessionStorage.clear();
    reload.mockClear();
    vi.stubGlobal('location', { ...window.location, reload });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    page.url = new URL('http://localhost/news');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    page.status = 200;
    page.error = null;
  });

  it('shows the not-found page for an unknown address', () => {
    page.status = 404;
    render(ErrorPage);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('404 - Page Not Found');
    expect(reload).not.toHaveBeenCalled();
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  });

  it('reloads once when the page code fails to load, then shows a reload message', () => {
    page.status = 500;
    page.error = { message: 'Failed to fetch dynamically imported module' } as App.Error;
    const first = render(ErrorPage);
    expect(reload).toHaveBeenCalledOnce();
    expect(screen.queryByRole('alert')).toBeNull();
    first.unmount();

    render(ErrorPage);
    expect(reload).toHaveBeenCalledOnce();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
});

describe('shouldNotIndex', () => {
  it.each([
    ['/login', true],
    ['/report-bug', true],
    ['/my-events', false],
    ['/', false],
  ])('%s → %s', (path, expected) => {
    expect(shouldNotIndex(path)).toBe(expected);
  });
});

describe('shouldSuppressAds', () => {
  it.each([
    ['/login', true],
    ['/admin/login', true],
    ['/news/some-article', true],
    ['/news', false],
    ['/', false],
  ])('%s → %s', (path, expected) => {
    expect(shouldSuppressAds(path)).toBe(expected);
  });
});
