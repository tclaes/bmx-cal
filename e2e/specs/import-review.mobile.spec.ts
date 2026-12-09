import { test, expect } from '../fixtures/test';
import { makeEvent, makeEventType, futureDate } from '../fixtures/factories';
import type { SessionUser } from '../fixtures/mock-supabase';

const race = makeEventType({ name: 'Race' });
const admin: SessionUser = { id: 'a1', email: 'admin@example.test', role: 'admin' };

test('the possible-duplicate review fits at 375px and can be completed', async ({ page, backend }) => {
  const existing = makeEvent({ title: 'Existing Cup', location: 'Genk', date: futureDate(30), event_type: race, event_type_id: race.id });
  await backend({ user: admin, tables: { events: [existing], event_types: [race] } });
  await page.goto('/admin');

  await page.getByText('Import Events from File').click();
  await page.locator('input[type="file"]').setInputFiles({
    name: 'events.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(`title,date,location,event_type\nExisting Cup,${futureDate(31)},Genk,Race`),
  });

  const panel = page.getByRole('region', { name: 'Possible duplicate' });
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Update existing event' })).toBeVisible();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  await panel.getByRole('button', { name: 'Add as new event' }).click();
  await expect(page.getByRole('button', { name: 'Review & Confirm' })).toBeEnabled();
});
