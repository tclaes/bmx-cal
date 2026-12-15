import { test, expect } from '../fixtures/test';
import { makeEvent, makeEventType, futureDate } from '../fixtures/factories';
import type { SessionUser } from '../fixtures/mock-supabase';

// Runs in the 375px "mobile" project only (see playwright.mock.config.ts).

const race = makeEventType({ name: 'Race' });
const events = Array.from({ length: 40 }, (_, i) =>
  makeEvent({ title: `Race ${i + 1}`, date: futureDate(i + 1), event_type: race, event_type_id: race.id }),
);
// Signed in as admin so the menu has every item and overflows a short screen.
const admin: SessionUser = { id: 'a1', email: 'admin@example.test', role: 'admin' };

test('the header and menu toggle stay pinned while scrolling', async ({ page, backend }) => {
  await backend({ tables: { events, event_types: [race] } });
  await page.goto('/');
  await expect(page.getByText('Race 40')).toBeAttached();

  await page.evaluate(() => window.scrollTo(0, 2000));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);

  await expect(page.getByRole('banner')).toBeInViewport();
  expect((await page.getByRole('banner').boundingBox())?.y).toBe(0);
  await expect(page.getByRole('button', { name: 'Toggle menu' })).toBeInViewport();
});

test('the open menu scrolls on a short screen so its last item is reachable', async ({ page, backend }) => {
  await page.setViewportSize({ width: 375, height: 400 });
  await backend({ user: admin, tables: { events, event_types: [race] } });
  await page.goto('/');
  await expect(page.getByText('Race 40')).toBeAttached();
  await page.evaluate(() => window.scrollTo(0, 1500));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);

  await page.getByRole('button', { name: 'Toggle menu' }).click();
  const menu = page.locator('#mobile-menu');
  await expect(menu).toBeVisible();

  // The menu is capped to the viewport, so it overflows and scrolls on its own.
  const { scrollHeight, clientHeight, bottom } = await menu.evaluate((el) => ({
    scrollHeight: el.scrollHeight,
    clientHeight: el.clientHeight,
    bottom: el.getBoundingClientRect().bottom,
  }));
  expect(scrollHeight).toBeGreaterThan(clientHeight);
  expect(bottom).toBeLessThanOrEqual(400);

  // Scroll the menu itself with the wheel, as a user would: the menu scrolls, the page behind it does not.
  const pageScrollBefore = await page.evaluate(() => window.scrollY);
  const box = (await menu.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 1000);
  await expect.poll(() => menu.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(pageScrollBefore);

  // The last item is reachable after scrolling the menu.
  await expect(menu.getByRole('link', { name: 'Sign out' })).toBeInViewport();
});

test('the language switcher sits in the bar next to the menu button', async ({ page, backend }) => {
  await backend({ tables: { events, event_types: [race] } });
  await page.goto('/');

  const banner = page.getByRole('banner');
  const language = banner.getByRole('combobox', { name: 'Language' });
  const toggle = page.getByRole('button', { name: 'Toggle menu' });
  await expect(language).toBeInViewport({ ratio: 1 });

  const select = (await language.boundingBox())!;
  const button = (await toggle.boundingBox())!;
  expect(select.x + select.width).toBeLessThanOrEqual(button.x);
  expect(select.height).toBeGreaterThanOrEqual(44);

  // The menu no longer repeats it, and it works without opening the menu.
  await toggle.click();
  await expect(page.locator('#mobile-menu')).toBeVisible();
  await expect(page.locator('#mobile-menu').getByRole('combobox')).toHaveCount(0);
  await toggle.click();

  await language.selectOption('fr');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
});
