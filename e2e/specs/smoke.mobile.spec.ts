import { test, expect } from '../fixtures/test';
import { PUBLIC_PAGES } from '../fixtures/pages';
import { makeEvent, makeEventType, futureDate } from '../fixtures/factories';

// Runs in the 375px "mobile" project only (see playwright.mock.config.ts).

const race = makeEventType({ name: 'European Cup' });
const events = [
  makeEvent({ title: 'Genk Euro Race', date: futureDate(5), event_type: race, event_type_id: race.id }),
  makeEvent({ title: 'Zolder Worlds', date: futureDate(20), event_type: race, event_type_id: race.id }),
];

test('the calendar lists races and keeps filters behind a toggle', async ({ page, backend }) => {
  await backend({ tables: { events, event_types: [race] } });
  await page.goto('/');

  await expect(page.getByText('Genk Euro Race')).toBeVisible();
  const search = page.getByLabel('Search', { exact: true });
  await expect(search).toBeHidden();

  await page.getByRole('button', { name: 'Show filters' }).click();
  await expect(search).toBeVisible();
  await search.fill('zolder');
  await expect(page.getByText('Genk Euro Race')).toHaveCount(0);
  await expect(page.getByText('Zolder Worlds')).toBeVisible();
});

test('the home intro shows one sentence, and the rest on request', async ({ page, backend }) => {
  await backend({ tables: { events, event_types: [race] } });
  await page.goto('/');

  await expect(page.getByText(/^BMX Kalender brings the BMX races/)).toBeVisible();
  const rest = page.getByText(/^For riders, parents and clubs/);
  await expect(rest).toBeHidden();
  await page.getByText('More about this calendar').click();
  await expect(rest).toBeVisible();

  await page.getByRole('link', { name: 'Subscribe to the calendar' }).click();
  await expect(page.getByRole('link', { name: 'Google Calendar' })).toBeInViewport();
});

test('the hamburger menu opens, navigates and closes', async ({ page, backend }) => {
  await backend();
  await page.goto('/');

  const toggle = page.getByRole('button', { name: 'Toggle menu' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');

  await page.locator('#mobile-menu').getByRole('link', { name: 'News' }).click();

  await expect(page).toHaveURL(/\/news$/);
  await expect(page.getByRole('heading', { level: 1, name: 'News & Updates' })).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('Escape closes the menu', async ({ page, backend }) => {
  await backend();
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Toggle menu' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');

  await page.keyboard.press('Escape');

  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

for (const { path, heading } of [{ path: '/', heading: 'BMX Events Calendar' }, { path: '/login', heading: 'Sign in' }, ...PUBLIC_PAGES]) {
  test(`${path} does not scroll sideways`, async ({ page, backend }) => {
    await backend({ tables: { events, event_types: [race] } });
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name: heading }).first()).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test.describe('race row type label', () => {
  const longTitle = 'Zolder Worlds Supercross Grand Finale Weekend Edition';
  const rowEvents = [events[0], makeEvent({ title: longTitle, date: futureDate(20), event_type: race, event_type_id: race.id })];
  const rider = { id: 'u1', email: 'rider@example.test', role: 'user' as const };

  async function boxes(page: import('@playwright/test').Page, withStar: boolean) {
    const row = page.getByRole('article').filter({ hasText: longTitle });
    await expect(row).toBeVisible();
    const box = async (sel: string) => (await row.locator(sel).boundingBox())!;
    return { row: await box('.inner'), when: await box('.when'), title: await box('.title a'), type: await box('.type'), star: withStar ? await box('.save') : null };
  }

  for (const [label, user, path] of [['calendar, signed out', null, '/'], ['calendar, signed in', rider, '/'], ['My calendar', null, '/my-events']] as const) {
    test(`sits top-right, clear of the title (${label})`, async ({ page, backend }) => {
      await backend({ tables: { events: rowEvents, event_types: [race] }, ...(user ? { user } : {}) });
      await page.goto(path);
      const withStar = user !== null || path === '/my-events';
      const b = await boxes(page, withStar);

      // Not under the date any more: it sits to the right of the title, in the title's first line.
      expect(b.type.x).toBeGreaterThan(b.when.x + b.when.width);
      expect(b.type.x).toBeGreaterThanOrEqual(b.title.x + b.title.width);
      expect(b.type.y).toBeLessThan(b.title.y + 20);
      if (b.star) {
        // Directly left of the star, without overlapping it.
        expect(b.type.x + b.type.width).toBeLessThanOrEqual(b.star.x + 1);
        expect(b.star.x - (b.type.x + b.type.width)).toBeLessThan(16);
      } else {
        expect(b.row.x + b.row.width - (b.type.x + b.type.width)).toBeLessThan(2);
      }
    });
  }
});
