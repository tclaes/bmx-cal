import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/svelte';
import type { NewsArticle } from '@types';

const news = vi.hoisted(() => ({
  getArticleBySlug: vi.fn(),
  getPublishedArticles: vi.fn(),
}));
const calendars = vi.hoisted(() => ({
  getUserCalendars: vi.fn(),
  getCalendarEventIds: vi.fn(async () => []),
  deleteCalendar: vi.fn(),
}));
const env = vi.hoisted(() => ({ building: false, browser: true }));

vi.mock('@core/services', async (orig) => {
  const actual = await orig<typeof import('@core/services')>();
  return { ...actual, NewsService: news, CalendarService: calendars };
});
vi.mock('$app/env', () => env);

import Skeleton from '@ui/Skeleton.svelte';
import LoadingStatus from '@ui/LoadingStatus.svelte';
import SavedCalendarsList from '../features/my-events/SavedCalendarsList.svelte';
import NewsArticlePage from '../features/news/NewsArticlePage.svelte';
import { page } from '$app/state';
import { authStore } from '@core/stores';
import { locale } from '../i18n';

const article = (o: Partial<NewsArticle> = {}): NewsArticle => ({
  id: 'n1', title: 'Built title', slug: 'built', excerpt: 'Short', content: 'Text of the article',
  author: 'BMX Kalender', published: true, published_at: '2026-01-01T10:00:00Z',
  created_at: '', updated_at: '', ...o,
}) as NewsArticle;

const calendar = (id: string, name: string) => ({ id, name, event_count: 2, created_at: '2026-01-01T10:00:00Z' });

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

beforeEach(() => {
  locale.setLocale('nl');
  vi.clearAllMocks();
  page.params = {};
});

describe('Skeleton', () => {
  it('is hidden from assistive technology and takes the given size', () => {
    const { container } = render(Skeleton, { props: { shape: 'block', width: '3rem', height: '2rem' } });
    const shape = container.querySelector('.skeleton') as HTMLElement;
    expect(shape).toHaveAttribute('aria-hidden', 'true');
    expect(shape.style.inlineSize).toBe('3rem');
    expect(shape.style.blockSize).toBe('2rem');
  });

  it('keeps the text of a text placeholder, hidden from assistive technology, so it wraps like the real text', () => {
    const { container } = render(Skeleton, { props: { shape: 'text', text: 'Nog niets' } });
    const shape = container.querySelector('.skeleton.text')!;
    expect(shape).toHaveAttribute('aria-hidden', 'true');
    expect(shape).toHaveTextContent('Nog niets');
    // Only the inner text is transparent; the bar's fill is mixed from the outer element's colour.
    expect(shape.querySelector('.hidden-text')).toHaveTextContent('Nog niets');
  });

  it('gives a line no height of its own: it takes the line height', () => {
    const { container } = render(Skeleton, { props: { height: '2rem' } });
    expect((container.querySelector('.skeleton') as HTMLElement).style.blockSize).toBe('');
  });
});

describe('LoadingStatus', () => {
  it('stays on the page empty and only says it is loading while loading', async () => {
    const { rerender } = render(LoadingStatus, { props: { loading: false, label: 'Laden...' } });
    expect(screen.getByRole('status')).toHaveTextContent('');
    await rerender({ loading: true, label: 'Laden...' });
    expect(screen.getByRole('status')).toHaveTextContent('Laden...');
  });
});

describe('SavedCalendarsList', () => {
  it('shows placeholders while loading, then the calendars', async () => {
    const read = deferred<unknown[]>();
    calendars.getUserCalendars.mockReturnValue(read.promise);
    const { container } = render(SavedCalendarsList);
    expect(screen.getByRole('heading', { name: 'Bewaarde kalenders' })).toBeInTheDocument();
    expect(container.querySelector('[aria-busy="true"] .skeleton')).not.toBeNull();
    read.resolve([calendar('c1', 'Zomer')]);
    expect(await screen.findByText('Zomer')).toBeInTheDocument();
    expect(screen.getByText('2 wedstrijden · bewaard op', { exact: false })).toBeInTheDocument();
    expect(container.querySelector('.skeleton')).toBeNull();
  });

  it('says there are none only after a read that found none', async () => {
    calendars.getUserCalendars.mockResolvedValue([]);
    const { container } = render(SavedCalendarsList);
    // The placeholder holds the same text, unreadable and hidden from assistive technology.
    expect(container.querySelector('[aria-busy="true"] [aria-hidden="true"]')).toHaveTextContent(/Nog geen bewaarde kalenders/);
    await waitFor(() => expect(container.querySelector('[aria-busy="true"]')).toBeNull());
    expect(screen.getByText(/Nog geen bewaarde kalenders/)).toBeVisible();
  });

  it('shows an error, not the empty text, when the first read fails', async () => {
    calendars.getUserCalendars.mockRejectedValue(new Error('offline'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(SavedCalendarsList);
    expect(await screen.findByText('Je bewaarde kalenders konden niet geladen worden.')).toBeInTheDocument();
    expect(screen.queryByText(/Nog geen bewaarde kalenders/)).not.toBeInTheDocument();
    warn.mockRestore();
  });

  it('keeps the list while it reloads and when the reload fails', async () => {
    calendars.getUserCalendars.mockResolvedValueOnce([calendar('c1', 'Zomer')]);
    const { container, rerender } = render(SavedCalendarsList, { props: { refreshTrigger: 0 } });
    expect(await screen.findByText('Zomer')).toBeInTheDocument();

    const reload = deferred<unknown[]>();
    calendars.getUserCalendars.mockReturnValueOnce(reload.promise);
    await rerender({ refreshTrigger: 1 });
    expect(screen.getByText('Zomer')).toBeInTheDocument();
    expect(container.querySelector('.skeleton')).toBeNull();

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    reload.reject(new Error('offline'));
    await waitFor(() => expect(warn).toHaveBeenCalled());
    expect(screen.getByText('Zomer')).toBeInTheDocument();
    expect(screen.queryByText('Je bewaarde kalenders konden niet geladen worden.')).not.toBeInTheDocument();
    warn.mockRestore();
  });

  it('does not bring back a calendar deleted while a reload was running', async () => {
    calendars.getUserCalendars.mockResolvedValueOnce([calendar('c1', 'Zomer')]);
    const { rerender } = render(SavedCalendarsList, { props: { refreshTrigger: 0 } });
    expect(await screen.findByText('Zomer')).toBeInTheDocument();

    const reload = deferred<unknown[]>();
    calendars.getUserCalendars.mockReturnValueOnce(reload.promise);
    await rerender({ refreshTrigger: 1 });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    calendars.deleteCalendar.mockResolvedValueOnce(undefined);
    await fireEvent.click(screen.getByRole('button', { name: 'Verwijderen' }));
    await waitFor(() => expect(screen.queryByText('Zomer')).not.toBeInTheDocument());

    reload.resolve([calendar('c1', 'Zomer'), calendar('c2', 'Winter')]);
    expect(await screen.findByText('Winter')).toBeInTheDocument();
    expect(screen.queryByText('Zomer')).not.toBeInTheDocument();
    confirm.mockRestore();
  });

  it('reads nothing and offers no actions while the account is still being checked', async () => {
    calendars.getUserCalendars.mockClear();
    calendars.getUserCalendars.mockResolvedValue([calendar('c1', 'Zomer')]);
    const { container, rerender } = render(SavedCalendarsList, { props: { pending: true } });
    expect(container.querySelector('[aria-busy="true"] .skeleton')).not.toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(calendars.getUserCalendars).not.toHaveBeenCalled();
    await rerender({ pending: false });
    expect(await screen.findByText('Zomer')).toBeInTheDocument();
  });

  it('keeps the newest list when an older read finishes last', async () => {
    const first = deferred<unknown[]>();
    calendars.getUserCalendars.mockReturnValueOnce(first.promise);
    const { rerender } = render(SavedCalendarsList, { props: { refreshTrigger: 0 } });
    calendars.getUserCalendars.mockResolvedValueOnce([calendar('c1', 'Zomer'), calendar('c2', 'Winter')]);
    await rerender({ refreshTrigger: 1 });
    expect(await screen.findByText('Winter')).toBeInTheDocument();
    first.resolve([calendar('c1', 'Zomer')]);
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.getByText('Winter')).toBeInTheDocument();
  });

  it('does not show a list read for an account that was switched away from', async () => {
    authStore.setUser({ id: 'a', email: 'a@b.c', role: 'user', managedTeams: [] } as any);
    const read = deferred<unknown[]>();
    calendars.getUserCalendars.mockReturnValueOnce(read.promise);
    const { container } = render(SavedCalendarsList);
    authStore.setUser({ id: 'b', email: 'b@b.c', role: 'user', managedTeams: [] } as any);
    read.resolve([calendar('c1', 'Van A')]);
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.queryByText('Van A')).toBeNull();
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    authStore.reset();
  });

  it('translates the actions', async () => {
    calendars.getUserCalendars.mockResolvedValue([calendar('c1', 'Zomer')]);
    render(SavedCalendarsList);
    expect(await screen.findByRole('button', { name: 'Laden' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Verwijderen' })).toBeInTheDocument();
  });
});

describe('NewsArticlePage', () => {
  it('shows the article of the build at once and keeps it when the refresh fails', async () => {
    page.params = { slug: 'built' };
    news.getArticleBySlug.mockRejectedValue(new Error('offline'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = render(NewsArticlePage, { props: { initialArticle: article() } });
    expect(screen.getByRole('heading', { level: 1, name: 'Built title' })).toBeInTheDocument();
    expect(container.querySelector('.skeleton')).toBeNull();
    await waitFor(() => expect(warn).toHaveBeenCalled());
    expect(screen.getByRole('heading', { level: 1, name: 'Built title' })).toBeInTheDocument();
    warn.mockRestore();
  });

  it('shows the edited text once the refresh is in', async () => {
    page.params = { slug: 'built' };
    news.getArticleBySlug.mockResolvedValue(article({ title: 'Edited title' }));
    render(NewsArticlePage, { props: { initialArticle: article() } });
    expect(await screen.findByRole('heading', { level: 1, name: 'Edited title' })).toBeInTheDocument();
  });

  it('shows not found when the article was unpublished after the build', async () => {
    page.params = { slug: 'built' };
    news.getArticleBySlug.mockResolvedValue(null);
    render(NewsArticlePage, { props: { initialArticle: article() } });
    expect(await screen.findByText('Bericht niet gevonden.')).toBeInTheDocument();
  });

  it('shows placeholders for an article that was not built, then the article', async () => {
    page.params = { slug: 'later' };
    const read = deferred<NewsArticle | null>();
    news.getArticleBySlug.mockReturnValue(read.promise);
    const { container } = render(NewsArticlePage, { props: { initialArticle: null } });
    expect(container.querySelector('[aria-busy="true"] .skeleton')).not.toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('Laden...');
    read.resolve(article({ slug: 'later', title: 'Later title' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Later title' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('shows an error when an article that was not built cannot be read', async () => {
    page.params = { slug: 'later' };
    news.getArticleBySlug.mockRejectedValue(new Error('offline'));
    render(NewsArticlePage, { props: { initialArticle: null } });
    expect(await screen.findByRole('link', { name: 'Terug naar het nieuws' })).toBeInTheDocument();
  });
});

describe('news article route load', () => {
  const event = (slug: string) => ({
    params: { slug },
    url: new URL(`http://localhost/news/${slug}`),
    fetch: vi.fn() as unknown as typeof fetch,
  });

  async function freshRoute() {
    vi.resetModules();
    return import('../routes/[[lang=lang]]/news/[slug]/+page');
  }

  beforeEach(() => {
    env.building = false;
    document.body.innerHTML = '';
    window.history.replaceState(null, '', '/news/built');
  });

  it('reads the article while building', async () => {
    env.building = true;
    const { load } = await freshRoute();
    news.getArticleBySlug.mockResolvedValue(article());
    const e = event('built');
    expect(await load(e as never)).toEqual({ article: article() });
    expect(news.getArticleBySlug).toHaveBeenCalledWith('built', e.fetch, expect.any(AbortSignal));
  });

  it('builds no page for an article the build cannot read or no longer finds', async () => {
    env.building = true;
    const { load } = await freshRoute();
    news.getArticleBySlug.mockRejectedValueOnce(new Error('down'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(load(event('built') as never)).rejects.toMatchObject({ status: 503 });
    news.getArticleBySlug.mockResolvedValueOnce(null);
    await expect(load(event('built') as never)).rejects.toMatchObject({ status: 404 });
    warn.mockRestore();
  });

  it('reuses the response stored in the prerendered page when the browser starts on it', async () => {
    const { load } = await freshRoute();
    document.body.innerHTML = '<script type="application/json" data-sveltekit-fetched></script>';
    news.getArticleBySlug.mockResolvedValue(article());
    expect(await load(event('built') as never)).toEqual({ article: article() });
    // A later load is a navigation in the app: no waiting on the network.
    expect(await load(event('other') as never)).toEqual({ article: null });
    expect(news.getArticleBySlug).toHaveBeenCalledTimes(1);
  });

  it('does not wait on the network on the fallback page', async () => {
    const { load } = await freshRoute();
    expect(await load(event('built') as never)).toEqual({ article: null });
    expect(news.getArticleBySlug).not.toHaveBeenCalled();
  });

  it('lists the published articles to prerender, and none when the database cannot be read', async () => {
    const { entries } = await freshRoute();
    news.getPublishedArticles.mockResolvedValueOnce([article({ slug: 'a' }), article({ slug: 'b' })]);
    expect(await entries()).toEqual([
      { slug: 'a' },
      { lang: 'fr', slug: 'a' },
      { lang: 'en', slug: 'a' },
      { slug: 'b' },
      { lang: 'fr', slug: 'b' },
      { lang: 'en', slug: 'b' },
    ]);
    news.getPublishedArticles.mockRejectedValueOnce(new Error('down'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await entries()).toEqual([]);
    warn.mockRestore();
  });
});
