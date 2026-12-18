import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/test';

// Page changes run as a view transition (src/layout/view-transition.ts) in Chromium, unless the
// visitor prefers reduced motion. The mock config emulates reduced motion by default.

const calendarHeading = (page: Page) => page.getByRole('heading', { level: 1, name: 'BMX Events Calendar' });
const newsHeading = (page: Page) => page.getByRole('heading', { level: 1, name: 'News & Updates' });
// A page's code: SvelteKit loads one node file per route on the first visit.
const PAGE_CODE = /\/_app\/immutable\/nodes\//;
const navLink = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name, exact: true });

/** Counts document.startViewTransition calls and collects page errors. */
async function instrument(page: Page) {
  await page.addInitScript(() => {
    const w = window as typeof window & { __transitions: number };
    w.__transitions = 0;
    const start = document.startViewTransition?.bind(document);
    if (!start) return;
    document.startViewTransition = ((arg: Parameters<typeof start>[0]) => {
      w.__transitions++;
      return start(arg);
    }) as typeof start;
  });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return {
    errors,
    transitions: () => page.evaluate(() => (window as typeof window & { __transitions: number }).__transitions),
  };
}

test.describe('with motion allowed', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('links, back and forward cross-fade the page while the header stays put', async ({ page, backend }) => {
    await backend();
    const { errors, transitions } = await instrument(page);
    await page.goto('/');
    await expect(calendarHeading(page)).toBeVisible();
    expect(await transitions()).toBe(0);

    await expect(page.getByRole('banner')).toHaveCSS('view-transition-name', 'site-header');

    await navLink(page, 'News').click();
    await expect(newsHeading(page)).toBeVisible();
    expect(await transitions()).toBe(1);

    await page.goBack();
    await expect(calendarHeading(page)).toBeVisible();
    expect(await transitions()).toBe(2);

    await page.goForward();
    await expect(newsHeading(page)).toBeVisible();
    expect(await transitions()).toBe(3);
    expect(errors).toEqual([]);
  });

  test('the old page stays usable while a slow page loads', async ({ page, backend }) => {
    await backend();
    const { errors, transitions } = await instrument(page);
    let release!: () => void;
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.goto('/');
    await expect(calendarHeading(page)).toBeVisible();
    await page.route(PAGE_CODE, async (route) => {
      await held;
      await route.continue();
    });

    const requested = page.waitForRequest(PAGE_CODE);
    await navLink(page, 'News').click();
    await requested;
    // The page code has not arrived: no transition yet, the calendar is still on screen and usable.
    await expect(calendarHeading(page)).toBeVisible();
    expect(await transitions()).toBe(0);
    await navLink(page, 'News').hover();

    release();
    await expect(newsHeading(page)).toBeVisible();
    await expect(page).toHaveURL(/\/news$/);
    expect(await transitions()).toBe(1);
    expect(errors).toEqual([]);
  });

  test('rapid navigation ends on the last page without errors', async ({ page, backend }) => {
    await backend();
    const { errors } = await instrument(page);
    // The news page's code arrives after the visitor has already moved on.
    await page.goto('/faq');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.route(PAGE_CODE, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      await route.continue();
    });

    // Page code requested from here on; the test waits until all of it has arrived.
    const pending = new Set<string>();
    let requested = 0;
    page.on('request', (request) => {
      if (!PAGE_CODE.test(request.url())) return;
      requested++;
      pending.add(request.url());
    });
    page.on('requestfinished', (request) => pending.delete(request.url()));
    await navLink(page, 'News').click();
    await navLink(page, 'Events').click();

    await expect(page).toHaveURL(/\/$/);
    await expect(calendarHeading(page)).toBeVisible();
    await expect.poll(() => requested > 0 && pending.size === 0).toBe(true);
    await page.waitForTimeout(300);
    await expect(calendarHeading(page)).toBeVisible();
    await expect(newsHeading(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

test('with reduced motion the page changes without a transition', async ({ page, backend }) => {
  await backend();
  const { errors, transitions } = await instrument(page);
  await page.goto('/');
  await expect(calendarHeading(page)).toBeVisible();

  await navLink(page, 'News').click();
  await expect(newsHeading(page)).toBeVisible();
  await page.goBack();
  await expect(calendarHeading(page)).toBeVisible();

  expect(await transitions()).toBe(0);
  expect(errors).toEqual([]);
});
