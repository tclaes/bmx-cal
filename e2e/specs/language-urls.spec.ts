import type { Browser, Page } from '@playwright/test';
import { test, expect } from '../fixtures/test';
import { nl } from '../../src/i18n/locales/nl';
import { fr } from '../../src/i18n/locales/fr';
import { en } from '../../src/i18n/locales/en';
import { BUILD_ARTICLE, BUILD_EVENT } from '../fixtures/build-data';

// Public pages have an address per language: /faq (Dutch), /fr/faq and /en/faq (src/i18n/paths.ts).

const SITE = 'https://bmxkalender.be';

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const [lang, texts] of [['fr', fr], ['en', en]] as const) {
    test(`/${lang} pages are HTML in that language with links to the other versions`, async ({ page }) => {
      await page.goto(`/${lang}/faq`);

      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.getByRole('heading', { level: 1, name: texts.faq.heading })).toBeVisible();
      await expect(page).toHaveTitle(texts.meta['/faq'].title);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', texts.meta['/faq'].description);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE}/${lang}/faq`);
      const alternates = page.locator('link[rel="alternate"]');
      expect(await alternates.evaluateAll((links) => links.map((l) => [l.getAttribute('hreflang'), l.getAttribute('href')]))).toEqual([
        ['en', `${SITE}/en/faq`],
        ['nl', `${SITE}/faq`],
        ['fr', `${SITE}/fr/faq`],
        ['x-default', `${SITE}/faq`],
      ]);
      // In-app links stay in the language.
      await expect(page.getByRole('contentinfo').getByRole('link', { name: texts.footer.guide, exact: true })).toHaveAttribute('href', `/${lang}/guide`);
    });

    test(`/${lang} serves the home page and a news article`, async ({ page }) => {
      await page.goto(`/${lang}`);
      await expect(page).toHaveTitle(texts.meta['/'].title);
      await page.goto(`/${lang}/news/${BUILD_ARTICLE.slug}`);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('.article-title')).toBeVisible();
    });
  }
});

test.describe('a visitor who chose a language', () => {
  test('goes from the Dutch address to their own, with query and hash', async ({ page, backend }) => {
    await backend();
    await page.addInitScript(() => localStorage.setItem('bmx-locale', 'fr'));
    await page.goto('/faq?ref=mail#main-content');

    await expect(page).toHaveURL('/fr/faq?ref=mail#main-content');
    await expect(page.getByRole('heading', { level: 1, name: fr.faq.heading })).toBeVisible();
  });

  test('sees the language of an address that names one', async ({ page, backend }) => {
    await backend();
    await page.addInitScript(() => localStorage.setItem('bmx-locale', 'fr'));
    await page.goto('/en/faq');

    await expect(page).toHaveURL('/en/faq');
    await expect(page.getByRole('heading', { level: 1, name: en.faq.heading })).toBeVisible();
  });

  test('switches to the same page in the other language, without a page load', async ({ page, backend }) => {
    await backend();
    await page.goto('/en/guide');
    await page.evaluate(() => ((window as unknown as { marker: boolean }).marker = true));

    await page.getByRole('combobox', { name: en.nav.language }).selectOption('fr');
    await expect(page).toHaveURL('/fr/guide');
    await expect(page.getByRole('heading', { level: 1, name: fr.guide.heading })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');

    await page.getByRole('combobox', { name: fr.nav.language }).selectOption('nl');
    await expect(page).toHaveURL('/guide');
    await expect(page.getByRole('heading', { level: 1, name: nl.guide.heading })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { marker?: boolean }).marker)).toBe(true);
  });

  test('gets the last of two quick choices', async ({ page, backend }) => {
    await backend();
    await page.goto('/en/guide');
    await expect(page.getByRole('combobox', { name: en.nav.language })).toHaveValue('en');
    // Both in one task: the second choice comes while the first page is still loading.
    await page.locator('#language-select').evaluate((select: HTMLSelectElement) => {
      for (const code of ['fr', 'en']) {
        select.value = code;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL('/en/guide');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('#language-select')).toHaveValue('en');
  });

  test('keeps the language on pages with one address, and on the way back', async ({ page, backend }) => {
    await backend();
    await page.goto('/fr/faq');
    await page.getByRole('link', { name: fr.nav.signIn, exact: true }).click();
    await expect(page).toHaveURL('/login');
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');

    await page.getByRole('link', { name: fr.nav.news, exact: true }).first().click();
    await expect(page).toHaveURL('/fr/news');
  });
});

test('the home page keeps its races when the language changes', async ({ page, backend }) => {
  await backend({ tables: { events: [BUILD_EVENT] } });
  await page.goto('/en');
  await page.getByRole('combobox', { name: en.nav.language }).selectOption('fr');

  await expect(page).toHaveURL('/fr');
  await expect(page).toHaveTitle(fr.meta['/'].title);
  await expect(page.getByRole('heading', { name: BUILD_EVENT.title })).toBeVisible();
});

test.describe('a first visit with a French browser', () => {
  // Without backend(), whose seed stores a language; Supabase is out of reach instead.
  async function firstVisit(browser: Browser): Promise<Page> {
    const context = await browser.newContext({ locale: 'fr-BE' });
    await context.route((url) => url.hostname !== 'localhost', (route) => route.abort());
    return context.newPage();
  }

  test('shows the Dutch page with a link to the French one', async ({ browser }) => {
    const page = await firstVisit(browser);
    await page.goto('/faq');

    await expect(page).toHaveURL('/faq');
    await expect(page.getByRole('heading', { level: 1, name: nl.faq.heading })).toBeVisible();
    await expect(page.getByRole('link', { name: en.nav.readInLanguage })).toBeHidden();
    await page.getByRole('link', { name: fr.nav.readInLanguage }).click();

    await expect(page).toHaveURL('/fr/faq');
    await expect(page.getByRole('link', { name: nl.nav.readInLanguage })).toBeHidden();
    // The choice is remembered.
    await page.goto('/guide');
    await expect(page).toHaveURL('/fr/guide');
  });

  test('is not asked again after closing the link', async ({ browser }) => {
    const page = await firstVisit(browser);
    await page.goto('/faq');
    await page.getByRole('button', { name: fr.pwa.dismiss }).click();
    await page.reload();

    await expect(page.getByRole('heading', { level: 1, name: nl.faq.heading })).toBeVisible();
    await expect(page.getByRole('link', { name: fr.nav.readInLanguage })).toBeHidden();
  });
});
