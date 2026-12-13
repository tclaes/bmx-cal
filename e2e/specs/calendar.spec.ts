import { test, expect } from '../fixtures/test';
import { makeEvent, makeEventType, futureDate } from '../fixtures/factories';

const race = makeEventType({ name: 'Race' });

test('home page lists upcoming events from the backend', async ({ page, backend }) => {
  await backend({
    tables: {
      events: [
        makeEvent({ title: 'Genk Cup', date: futureDate(5), event_type: race, event_type_id: race.id }),
        makeEvent({ title: 'Zolder Open', date: futureDate(12), event_type: race, event_type_id: race.id }),
      ],
      event_types: [race],
    },
  });

  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1, name: 'BMX Events Calendar' })).toBeVisible();
  await expect(page.getByText('Genk Cup')).toBeVisible();
  await expect(page.getByText('Zolder Open')).toBeVisible();
});

test('shows the empty state when there are no events', async ({ page, backend }) => {
  await backend();
  await page.goto('/');
  await expect(page.getByText('No events found')).toBeVisible();
});

test.describe('save controls', () => {
  const tables = {
    events: [
      makeEvent({ id: 'genk', title: 'Genk Cup', date: futureDate(5), event_type: race, event_type_id: race.id }),
      makeEvent({ title: 'Zolder Open', date: futureDate(12), event_type: race, event_type_id: race.id }),
    ],
    event_types: [race],
  };
  const stars = (page: import('@playwright/test').Page) => page.getByRole('button', { name: /^(Save race|Saved)$/ });

  test('signed-out visitors get no save star or Save button', async ({ page, backend }) => {
    await backend({ tables });
    await page.goto('/');
    await expect(page.getByText('Zolder Open')).toBeVisible();
    await expect(stars(page)).toHaveCount(0);

    await page.goto('/events/genk');
    await expect(page.getByRole('heading', { name: 'Genk Cup' })).toBeVisible();
    await expect(stars(page)).toHaveCount(0);
  });

  test('the hero star sits in the top-right corner of a wide hero', async ({ page, backend }) => {
    await backend({ tables, user: { id: 'u1', email: 'rider@example.test', role: 'user' } });
    await page.setViewportSize({ width: 1400, height: 900 });
    await page.goto('/');

    const hero = page.locator('section.hero');
    const card = (await hero.boundingBox())!;
    const star = (await hero.locator('.save').boundingBox())!;
    const label = (await hero.locator('.label').boundingBox())!;

    expect(card.x + card.width - (star.x + star.width)).toBeLessThanOrEqual(32);
    expect(Math.abs(star.y + star.height / 2 - (label.y + label.height / 2))).toBeLessThanOrEqual(1);
  });

  test('signed-in users get the star on the hero, each row and the detail page', async ({ page, backend }) => {
    await backend({ tables, user: { id: 'u1', email: 'rider@example.test', role: 'user' } });
    await page.goto('/');
    await expect(stars(page)).toHaveCount(2);

    await page.goto('/events/genk');
    await expect(stars(page)).toHaveCount(1);
  });
});

test('the next race title does not move and the date stays packed on a wide hero', async ({ page, backend }) => {
  // A short date (5 March, a Thursday) and a long one (23 September, a Wednesday).
  const races = (date: string) => ({
    tables: { events: [makeEvent({ title: 'Genk Cup', date, event_type: race, event_type_id: race.id })], event_types: [race] },
  });
  const hero = page.locator('section.hero');
  const infoOffset = async () => {
    await expect(hero.locator('.title')).toHaveText('Genk Cup');
    const heroBox = (await hero.boundingBox())!;
    const info = (await hero.locator('.info').boundingBox())!;
    return info.x - heroBox.x;
  };
  // Space between the visible day and month: the reserved width must not end up there.
  // Measured on the rendered text, so reserved space inside the day box counts too.
  const dayToMonthGap = () =>
    hero.evaluate((el) => {
      const textBox = (selector: string) => {
        // The first text node inside, i.e. the visible text.
        const walker = document.createTreeWalker(el.querySelector(selector)!, NodeFilter.SHOW_TEXT, {
          acceptNode: (n) => (n.textContent?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP),
        });
        const range = document.createRange();
        range.selectNodeContents(walker.nextNode()!);
        return range.getBoundingClientRect();
      };
      const day = textBox('.day');
      return textBox('.month').left - day.right;
    });

  await page.setViewportSize({ width: 1400, height: 900 });
  for (const lang of ['en', 'nl', 'fr']) {
    await backend(races('2099-03-05'));
    await page.goto('/');
    await page.evaluate((l) => localStorage.setItem('bmx-locale', l), lang);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    const short = await infoOffset();
    const shortGap = await dayToMonthGap();

    // A later mock takes precedence over the earlier one.
    await backend(races('2099-09-23'));
    await page.reload();
    await expect(hero.locator('.month').first()).toHaveText(/sep/i);
    expect(await infoOffset(), `title offset in ${lang}`).toBeCloseTo(short, 0);
    expect(await dayToMonthGap(), `day to month gap in ${lang}`).toBeCloseTo(shortGap, 0);
  }
});
