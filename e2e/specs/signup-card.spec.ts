import { test, expect } from '../fixtures/test';
import { makeEvent, makeEventType, futureDate } from '../fixtures/factories';

const race = makeEventType({ name: 'Race' });
const tables = {
  events: [makeEvent({ title: 'Genk Cup', date: futureDate(5), event_type: race, event_type_id: race.id })],
  event_types: [race],
};

test('desktop shows the card above the filters, without a close button', async ({ page, backend }) => {
  await backend({ tables });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  const card = page.getByRole('complementary', { name: 'Your personal BMX calendar' });
  await expect(card).toHaveCount(1);
  await expect(card.getByRole('button', { name: 'Close' })).toHaveCount(0);

  const search = page.getByLabel('Search', { exact: true });
  expect((await card.boundingBox())!.y).toBeLessThan((await search.boundingBox())!.y);

  await expect(page.getByLabel('Start Date')).toBeHidden();
  await page.getByRole('button', { name: 'More filters' }).click();
  await expect(page.getByLabel('Start Date')).toBeVisible();
});
