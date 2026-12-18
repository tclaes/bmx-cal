import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/test';
import { makeEvent, makeEventType, futureDate } from '../fixtures/factories';
import type { SessionUser } from '../fixtures/mock-supabase';

const europeanCup = makeEventType({ name: 'European Cup' });
const worldCup = makeEventType({ name: 'World Cup' });

const genk = makeEvent({ title: 'Genk Euro Race', date: futureDate(5), event_type: europeanCup, event_type_id: europeanCup.id });
const zolder = makeEvent({ title: 'Zolder Worlds', date: futureDate(20), event_type: worldCup, event_type_id: worldCup.id });
const heusden = makeEvent({ title: 'Heusden Euro Finale', date: futureDate(40), event_type: europeanCup, event_type_id: europeanCup.id });

const tables = { events: [genk, zolder, heusden], event_types: [europeanCup, worldCup] };
const rider: SessionUser = { id: 'u1', email: 'rider@example.test', role: 'user' };

const row = (page: Page, title: string) => page.getByRole('article').filter({ hasText: title });
/** Toggles a race's save button and waits for its state to flip (the store updates after the write). */
const toggleSave = async (page: Page, title: string) => {
  const button = row(page, title).getByRole('button', { name: /^(Save race|Saved)$/ });
  const wasSaved = (await button.getAttribute('aria-pressed')) === 'true';
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', wasSaved ? 'false' : 'true');
};

test.describe('signed out', () => {
  test('selecting races keeps them across a reload and asks for an account to export', async ({ page, backend }) => {
    await backend({ tables });
    await page.goto('/my-events');

    await toggleSave(page, 'Genk Euro Race');
    await toggleSave(page, 'Zolder Worlds');

    await expect(page.getByText('2 selected')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Create an account to export' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Export to Calendar (.ics)' })).toHaveCount(0);

    await page.reload();
    await expect(page.getByText('2 selected')).toBeVisible();
  });
});

test.describe('signed in', () => {
  test('selecting a race stores it for the account', async ({ page, backend }) => {
    const mock = await backend({ tables, user: rider });
    await page.goto('/my-events');

    await toggleSave(page, 'Genk Euro Race');

    await expect(page.getByText('1 selected')).toBeVisible();
    expect(mock.writes).toContainEqual(
      expect.objectContaining({ method: 'POST', table: 'user_event_selections', body: { user_id: rider.id, event_id: genk.id } }),
    );
  });

  test('export downloads an .ics with exactly the selected races', async ({ page, backend }) => {
    await backend({ tables, user: rider });
    await page.goto('/my-events');
    await toggleSave(page, 'Genk Euro Race');
    await toggleSave(page, 'Heusden Euro Finale');

    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export to Calendar (.ics)' }).click();
    const file = await download;

    expect(file.suggestedFilename()).toBe('bmx-events.ics');
    const ics = await readFile((await file.path())!, 'utf8');
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('SUMMARY:Genk Euro Race');
    expect(ics).toContain('SUMMARY:Heusden Euro Finale');
    expect(ics).not.toContain('Zolder Worlds');
  });

  test('a type chip selects every race of that type', async ({ page, backend }) => {
    await backend({ tables, user: rider });
    await page.goto('/my-events');

    await page.getByTitle('Select European Cup (2)').click();

    await expect(page.getByText('2 selected')).toBeVisible();
    await expect(row(page, 'Genk Euro Race').getByRole('button', { name: 'Saved' })).toBeVisible();
    await expect(row(page, 'Zolder Worlds').getByRole('button', { name: 'Save race' })).toBeVisible();
  });

  test('clearing the selection can be undone', async ({ page, backend }) => {
    await backend({ tables, user: rider });
    await page.goto('/my-events');
    await toggleSave(page, 'Genk Euro Race');
    await toggleSave(page, 'Zolder Worlds');

    await page.getByRole('button', { name: 'Clear selection' }).click();
    await expect(page.getByText('2 events cleared')).toBeVisible();
    await expect(page.getByText('2 selected')).toHaveCount(0);

    // A race picked after clearing must not survive: undo restores exactly the cleared selection.
    await toggleSave(page, 'Heusden Euro Finale');

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByText('2 selected')).toBeVisible();
    await expect(row(page, 'Genk Euro Race').getByRole('button', { name: 'Saved' })).toBeVisible();
    await expect(row(page, 'Zolder Worlds').getByRole('button', { name: 'Saved' })).toBeVisible();
    await expect(row(page, 'Heusden Euro Finale').getByRole('button', { name: 'Save race' })).toBeVisible();
  });

  test('saving a calendar writes the calendar and its races', async ({ page, backend }) => {
    const mock = await backend({ tables, user: rider });
    await page.goto('/my-events');
    await toggleSave(page, 'Genk Euro Race');
    await toggleSave(page, 'Zolder Worlds');

    await page.getByRole('button', { name: 'Save calendar' }).click();
    await page.getByLabel('Calendar name').fill('My 2026 season');
    await page.getByRole('dialog').getByRole('button', { name: 'Save calendar' }).click();

    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(mock.writes).toContainEqual(
      expect.objectContaining({ table: 'user_calendars', body: { user_id: rider.id, name: 'My 2026 season' } }),
    );
    const calendarEvents = mock.writes.find((w) => w.table === 'user_calendar_events');
    expect((calendarEvents?.body as { event_id: string }[]).map((r) => r.event_id).sort()).toEqual(
      [genk.id, zolder.id].sort(),
    );
  });

  test('saving without a name is rejected', async ({ page, backend }) => {
    const mock = await backend({ tables, user: rider });
    await page.goto('/my-events');
    await toggleSave(page, 'Genk Euro Race');

    await page.getByRole('button', { name: 'Save calendar' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Save calendar' }).click();

    // The browser's `required` validation blocks the submit; the modal stays open.
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByLabel('Calendar name')).toHaveJSProperty('validity.valueMissing', true);
    expect(mock.writes.filter((w) => w.table === 'user_calendars')).toEqual([]);
  });
});

test.describe('subscribe to my calendar', () => {
  const TOKEN = 'e2e-token-'.padEnd(43, 'x');
  const feedOn = { feature_flags: [{ key: 'personal_calendar_feed', enabled: true, updated_at: '', updated_by: null }] };
  const feedTables = { ...tables, ...feedOn };
  const rpcValues = { calendar_feed_token: TOKEN };
  const block = (page: Page) => page.getByText('Subscribe to my calendar');

  test('a signed-in user opens the block and copies their personal link', async ({ page, context, backend }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await backend({ tables: feedTables, rpcValues, user: rider });
    await page.goto('/my-events');

    await block(page).click();
    await page.getByRole('button', { name: 'Copy link' }).click();

    await expect(page.getByRole('status').filter({ hasText: 'Link copied.' })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText()))
      .toBe(`https://bmxkalender.be/feed/${TOKEN}/calendar.ics`);
  });

  test('resetting the link asks first, and Escape keeps the link', async ({ page, backend }) => {
    await backend({ tables: feedTables, rpcValues: { ...rpcValues, reset_calendar_feed_token: 'new-token-'.padEnd(43, 'y') }, user: rider });
    await page.goto('/my-events');
    await block(page).click();

    const resetCalls: string[] = [];
    page.on('request', (req) => { if (req.url().includes('/rpc/reset_calendar_feed_token')) resetCalls.push(req.url()); });

    await page.getByRole('button', { name: 'Reset link' }).click();
    const dialog = page.getByRole('dialog', { name: 'Reset your calendar link?' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Keep link' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    expect(resetCalls).toEqual([]);

    await page.getByRole('button', { name: 'Reset link' }).click();
    await dialog.getByRole('button', { name: 'Reset link' }).click();
    await expect(page.getByText('New link made. Calendar apps subscribed to the old link must subscribe again.')).toBeVisible();
    expect(resetCalls).toHaveLength(1);
    await expect(page.getByRole('link', { name: 'Apple Calendar' }))
      .toHaveAttribute('href', `webcal://bmxkalender.be/feed/${'new-token-'.padEnd(43, 'y')}/calendar.ics`);
  });

  test('is not shown to signed-out visitors', async ({ page, backend }) => {
    await backend({ tables: feedTables, rpcValues });
    await page.goto('/my-events');
    await expect(row(page, 'Genk Euro Race')).toBeVisible();
    await expect(block(page)).toHaveCount(0);
  });

  test('is not shown while the flag is off', async ({ page, backend }) => {
    await backend({ tables: { ...feedTables, feature_flags: [{ ...feedOn.feature_flags[0], enabled: false }] }, rpcValues, user: rider });
    await page.goto('/my-events');
    await expect(row(page, 'Genk Euro Race')).toBeVisible();
    await expect(block(page)).toHaveCount(0);
  });
});
