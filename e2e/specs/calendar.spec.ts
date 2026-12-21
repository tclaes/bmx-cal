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

    // Measure the loaded hero with its star, not the race list of the build that shows first.
    const hero = page.locator('section.hero');
    await expect(hero.getByRole('link', { name: 'Genk Cup' })).toBeVisible();
    await expect(hero.locator('.save')).toBeVisible();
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

test.describe('next race date block on a wide hero', () => {
  // Every month with a one-digit and a two-digit day (28 has the widest digits in the heading font).
  const DATES = Array.from({ length: 12 }, (_, m) => String(m + 1).padStart(2, '0')).flatMap((mm) => [
    `2099-${mm}-05`,
    `2099-${mm}-28`,
  ]);

  for (const lang of ['en', 'nl', 'fr']) {
    test(`keeps the title in place and the date packed for every month in ${lang}`, async ({ page, backend }) => {
      const hero = page.locator('section.hero');
      const races = (date: string) => ({
        tables: { events: [makeEvent({ title: 'Genk Cup', date, event_type: race, event_type_id: race.id })], event_types: [race] },
      });
      // The title's left edge relative to the card, and the space between the rendered day and month text
      // (measured on the text itself, so any reserved space inside the day box counts as a gap).
      const measure = () =>
        hero.evaluate((el) => {
          const text = (selector: string) => {
            const walker = document.createTreeWalker(el.querySelector(selector)!, NodeFilter.SHOW_TEXT, {
              acceptNode: (n) => (n.textContent?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP),
            });
            const range = document.createRange();
            range.selectNodeContents(walker.nextNode()!);
            return range.getBoundingClientRect();
          };
          const card = el.getBoundingClientRect();
          return {
            title: el.querySelector('.info')!.getBoundingClientRect().left - card.left,
            gap: text('.month').left - text('.day').right,
          };
        });

      await page.setViewportSize({ width: 1400, height: 900 });
      await backend(races(DATES[0]));
      await page.addInitScript((l) => localStorage.setItem('bmx-locale', l), lang);
      await page.goto(lang === 'nl' ? '/' : `/${lang}`);

      let first: { title: number; gap: number } | undefined;
      for (const date of DATES) {
        // A later mock takes precedence over the earlier one.
        await backend(races(date));
        await page.reload();
        await expect(page.locator('html')).toHaveAttribute('lang', lang);
        await expect(hero.locator('.day').first()).toHaveText(String(Number(date.slice(8))));
        await page.evaluate(() => document.fonts.ready);
        const now = await measure();
        first ??= now;
        expect(now.title, `title offset for ${date}`).toBeCloseTo(first.title, 0);
        expect(now.gap, `day to month gap for ${date}`).toBeCloseTo(first.gap, 0);
      }

      // Every day, month and weekday combination fits the fixed date width: written into the
      // rendered date one by one, the date text never reaches past its box.
      const overflow = await hero.evaluate((el, tag) => {
        const intl = ({ en: 'en-US', nl: 'nl-BE', fr: 'fr-BE' } as Record<string, string>)[tag];
        const date = el.querySelector<HTMLElement>('.date')!;
        const [day, month, weekday] = ['.day', '.month', '.weekday'].map((s) => date.querySelector<HTMLElement>(s)!);
        const box = date.getBoundingClientRect().right;
        const months = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleDateString(intl, { month: 'long' }));
        const weekdays = Array.from({ length: 7 }, (_, i) => new Date(2000, 0, 2 + i).toLocaleDateString(intl, { weekday: 'long' }));
        const misses: string[] = [];
        for (let d = 1; d <= 31; d++) {
          for (const m of months) {
            for (const w of weekdays) {
              day.textContent = String(d);
              month.textContent = m;
              weekday.textContent = w;
              const right = Math.max(month.getBoundingClientRect().right, weekday.getBoundingClientRect().right);
              if (right > box + 0.5) misses.push(`${d} ${m} ${w}`);
            }
          }
        }
        return misses;
      }, lang);
      expect(overflow, 'dates wider than the date block').toEqual([]);
    });
  }
});
