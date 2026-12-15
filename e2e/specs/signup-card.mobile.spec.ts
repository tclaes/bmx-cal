import { test, expect } from '../fixtures/test';
import { makeEvent, makeEventType, futureDate } from '../fixtures/factories';

const race = makeEventType({ name: 'Race' });
const tables = {
  events: [makeEvent({ title: 'Genk Cup', date: futureDate(5), event_type: race, event_type_id: race.id })],
  event_types: [race],
};

test('the card sits below the next race and stays closed after a reload', async ({ page, backend }) => {
  await backend({ tables });
  await page.goto('/');

  const card = page.getByRole('complementary', { name: 'Your personal BMX calendar' });
  await expect(card).toBeVisible();
  const hero = (await page.locator('section.hero').boundingBox())!;
  expect((await card.boundingBox())!.y).toBeGreaterThanOrEqual(hero.y + hero.height);

  await card.getByRole('button', { name: 'Close' }).click();
  await expect(card).toHaveCount(0);

  await page.reload();
  await expect(page.getByText('Genk Cup')).toBeVisible();
  await expect(card).toHaveCount(0);
});

test('without a next race the card sits above the empty state', async ({ page, backend }) => {
  await backend();
  await page.goto('/');

  const card = page.getByRole('complementary', { name: 'Your personal BMX calendar' });
  await expect(card).toBeVisible();
  const empty = (await page.getByText('No events found').boundingBox())!;
  expect((await card.boundingBox())!.y).toBeLessThan(empty.y);
});
