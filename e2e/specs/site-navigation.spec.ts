import { test, expect } from '../fixtures/test';
import { makeEvent, makeEventType, futureDate } from '../fixtures/factories';
import type { SessionUser } from '../fixtures/mock-supabase';

// Desktop: the header stays pinned while scrolling and nothing hides under it.

const race = makeEventType({ name: 'Race' });
// Enough races to make the calendar taller than the viewport.
const events = Array.from({ length: 40 }, (_, i) =>
  makeEvent({ title: `Race ${i + 1}`, date: futureDate(i + 1), event_type: race, event_type_id: race.id }),
);

test('the header stays pinned while scrolling the calendar', async ({ page, backend }) => {
  await backend({ tables: { events, event_types: [race] } });
  await page.goto('/');
  await expect(page.getByText('Race 40')).toBeVisible();

  await page.mouse.wheel(0, 2000);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);

  const banner = page.getByRole('banner');
  await expect(banner).toBeInViewport();
  const box = await banner.boundingBox();
  expect(box?.y).toBe(0);
});

test('the calendar sidebar stays below the header', async ({ page, backend }) => {
  await backend({ tables: { events, event_types: [race] } });
  await page.goto('/');
  await expect(page.getByText('Race 40')).toBeVisible();

  await page.mouse.wheel(0, 2000);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);

  const banner = await page.getByRole('banner').boundingBox();
  const sidebar = await page.getByRole('complementary', { name: 'Sidebar' }).boundingBox();
  expect(sidebar!.y).toBeGreaterThanOrEqual(banner!.y + banner!.height);
});

test('the skip link moves focus to the main content below the header', async ({ page, backend }) => {
  await backend({ tables: { events, event_types: [race] } });
  await page.goto('/');
  await expect(page.getByText('Race 40')).toBeVisible();

  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');

  const main = page.getByRole('main');
  await expect(main).toBeFocused();
  const banner = (await page.getByRole('banner').boundingBox())!;
  expect((await main.boundingBox())!.y).toBeGreaterThanOrEqual(banner.y + banner.height - 1);
});

test('an in-page link brings its section to rest below the header', async ({ page, backend }) => {
  await backend();
  await page.goto('/guide');

  await page.getByRole('link', { name: 'Useful links' }).click();
  const heading = page.getByRole('heading', { level: 2, name: 'Useful links' });
  await expect(heading).toBeInViewport();

  const banner = await page.getByRole('banner').boundingBox();
  await expect
    .poll(async () => (await heading.boundingBox())!.y)
    .toBeGreaterThanOrEqual(banner!.y + banner!.height);
});

// A signed-in admin has the most links, so the bar is at its fullest.
const admin: SessionUser = { id: 'a1', email: 'admin@example.test', role: 'admin' };

for (const width of [1024, 1280]) {
  test(`the language switcher is the rightmost item in the bar, outside the links, at ${width}px`, async ({ page, backend }) => {
    await page.setViewportSize({ width, height: 800 });
    await backend({ user: admin });
    await page.goto('/');

    const nav = page.getByRole('navigation', { name: 'Main navigation' });
    const language = nav.getByRole('combobox', { name: 'Language' });
    await expect(language).toBeInViewport({ ratio: 1 });
    await expect(nav.getByRole('list').getByRole('combobox')).toHaveCount(0);

    const select = (await language.boundingBox())!;
    const signOut = (await nav.getByRole('link', { name: 'Sign out' }).boundingBox())!;
    expect(select.x).toBeGreaterThan(signOut.x + signOut.width);
    expect(select.x + select.width).toBeLessThanOrEqual(width);
    await expect(page.getByRole('button', { name: 'Toggle menu' })).toBeHidden();

    await language.selectOption('nl');
    await expect(page.locator('html')).toHaveAttribute('lang', 'nl');
  });
}
