import { test, expect } from '../fixtures/test';
import { nl } from '../../src/i18n/locales/nl';
import { fr } from '../../src/i18n/locales/fr';
import { BUILD_ARTICLE, BUILD_EVENT, BUILD_PAST_EVENT } from '../fixtures/build-data';

// Pages prerendered at build time (src/routes/*/+page.ts with `prerender = true`): their HTML
// carries the content and meta in Dutch, so crawlers and clients without JavaScript get them.

const PRERENDERED = [
  // The home page's h1 is visually hidden; the calendar is the page.
  { path: '/', heading: nl.calendar.title },
  { path: '/guide', heading: nl.guide.heading },
  { path: '/faq', heading: nl.faq.heading },
  { path: '/race-day', heading: nl.raceDay.heading },
  { path: '/tracks', heading: nl.tracks.heading },
  { path: '/about', heading: nl.about.title },
  // The legal texts exist in English only.
  { path: '/privacy-policy', heading: 'Privacy Policy' },
  { path: '/terms', heading: 'Terms of Service' },
  { path: '/news', heading: nl.news.title },
] as const;

test.describe('prerendered pages without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const { path, heading } of PRERENDERED) {
    test(`${path} is served as Dutch HTML with its meta`, async ({ page }) => {
      const meta = nl.meta[path];
      await page.goto(path);

      await expect(page.locator('html')).toHaveAttribute('lang', 'nl');
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      await expect(page).toHaveTitle(meta.title);
      await expect(page.locator('title')).toHaveCount(1);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', meta.description);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://bmxkalender.be${path}`);
      // Signed-out navigation only: the HTML never depends on the visitor.
      await expect(page.getByRole('link', { name: nl.nav.signIn })).toBeVisible();
      await expect(page.getByRole('button', { name: nl.nav.signOut })).toHaveCount(0);
    });
  }
});

test.describe('news list', () => {
  test('carries the articles of the build without JavaScript', async ({ browser }) => {
    const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
    await page.goto('/news');

    await expect(page.getByRole('link', { name: BUILD_ARTICLE.title })).toHaveAttribute('href', `/news/${BUILD_ARTICLE.slug}`);
  });

  test('replaces them with the current articles in the browser', async ({ page, backend }) => {
    await backend({ tables: { news: [{ ...BUILD_ARTICLE, id: 'news-live', title: 'Published after the build' }] } });
    await page.goto('/news');

    await expect(page.getByRole('link', { name: 'Published after the build' })).toBeVisible();
    await expect(page.getByRole('link', { name: BUILD_ARTICLE.title })).toHaveCount(0);
  });
});

test.describe('news article', () => {
  const path = `/news/${BUILD_ARTICLE.slug}`;

  test('carries the article of the build and its meta without JavaScript', async ({ browser }) => {
    const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
    await page.goto(path);

    await expect(page.locator('html')).toHaveAttribute('lang', 'nl');
    await expect(page.locator('.article-title')).toHaveText(BUILD_ARTICLE.title);
    await expect(page).toHaveTitle(`${BUILD_ARTICLE.title} - BMX Kalender`);
    await expect(page.locator('title')).toHaveCount(1);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', BUILD_ARTICLE.excerpt!);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://bmxkalender.be${path}`);
  });

  test('starts in the browser on the built article, without a placeholder', async ({ page, backend }) => {
    await backend({ tables: { news: [BUILD_ARTICLE] } });
    await page.addInitScript(() => {
      new MutationObserver(() => {
        if (document.querySelector('[aria-busy="true"]')) document.documentElement.dataset.sawPlaceholder = 'true';
      }).observe(document, { childList: true, subtree: true });
    });
    await page.goto(path);

    await expect(page.locator('.article-title')).toHaveText(BUILD_ARTICLE.title);
    await expect(page.locator('html')).not.toHaveAttribute('data-saw-placeholder');
  });

  test('shows a placeholder, then an article published after the build', async ({ page, backend }) => {
    const later = { ...BUILD_ARTICLE, id: 'news-later', slug: 'published-later', title: 'Published after the build' };
    await backend({ tables: { news: [BUILD_ARTICLE, later] } });
    let answer!: () => void;
    const answered = new Promise<void>((resolve) => { answer = resolve; });
    await page.route(/\/rest\/v1\/news\b/, async (route) => { await answered; await route.fallback(); });
    await page.goto(`/news/${later.slug}`);

    await expect(page.locator('[aria-busy="true"]')).toBeVisible();
    answer();
    await expect(page.locator('.article-title')).toHaveText(later.title);
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  });
});

test.describe('home page race list', () => {
  test('carries the upcoming races of the build without JavaScript', async ({ browser }) => {
    const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
    await page.goto('/');

    await expect(page.getByRole('heading', { name: BUILD_EVENT.title })).toBeVisible();
    await expect(page.getByText(BUILD_EVENT.location)).toBeVisible();
    await expect(page.getByText(BUILD_PAST_EVENT.title)).toHaveCount(0);
  });

  test('replaces them with the current races in the browser', async ({ page, backend }) => {
    await backend({ tables: { events: [{ ...BUILD_EVENT, id: 'event-live', title: 'Race added after the build' }] } });
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Race added after the build' })).toBeVisible();
    await expect(page.getByRole('heading', { name: BUILD_EVENT.title })).toHaveCount(0);
  });

  test('keeps the races of the build when the refresh fails', async ({ page, backend }) => {
    await backend();
    await page.route(/\/rest\/v1\/events\b/, route => route.fulfill({ status: 500, json: { message: 'down' } }));
    const refresh = page.waitForResponse(/\/rest\/v1\/events\b/);
    await page.goto('/');
    expect((await refresh).status()).toBe(500);

    await expect(page.getByRole('heading', { name: BUILD_EVENT.title })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
});

test.describe('legal pages', () => {
  test.use({ javaScriptEnabled: false });

  for (const path of ['/privacy-policy', '/terms']) {
    test(`${path} marks its English text as English`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('article[lang="en"]')).toBeVisible();
    });
  }
});

test.describe('prerendered pages in the browser', () => {
  test('a Dutch visitor sees the page without a language switch', async ({ page, backend }) => {
    await backend();
    await page.addInitScript(() => localStorage.setItem('bmx-locale', 'nl'));
    await page.goto('/faq');

    await expect(page.locator('html')).not.toHaveClass(/lang-pending/);
    await expect(page.getByRole('heading', { level: 1, name: nl.faq.heading })).toBeVisible();
  });

  test('a French visitor sees the page in French once the app has started', async ({ page, backend }) => {
    await backend();
    const hydrationWarnings: string[] = [];
    page.on('console', (message) => {
      if (/hydrat/i.test(message.text())) hydrationWarnings.push(message.text());
    });
    await page.addInitScript(() => localStorage.setItem('bmx-locale', 'fr'));
    await page.goto('/guide');

    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect(page.locator('html')).not.toHaveClass(/lang-pending/);
    await expect(page.getByRole('heading', { level: 1, name: fr.guide.heading })).toBeVisible();
    await expect(page).toHaveTitle(fr.meta['/guide'].title);
    expect(hydrationWarnings).toEqual([]);
  });

  test('the fallback page has one default title', async ({ page, backend }) => {
    await backend();
    const html = await (await page.request.get('/login')).text();

    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html).toContain(`<title>${nl.meta['/'].title}</title>`);
  });
});
