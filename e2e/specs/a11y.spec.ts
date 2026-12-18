import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/test';
import { PUBLIC_PAGES } from '../fixtures/pages';
import { makeEvent, makeEventType, futureDate } from '../fixtures/factories';
import type { SessionUser } from '../fixtures/mock-supabase';

const race = makeEventType({ name: 'European Cup' });
const events = [
  makeEvent({ title: 'Genk Euro Race', date: futureDate(5), event_type: race, event_type_id: race.id }),
  makeEvent({ title: 'Zolder Worlds', date: futureDate(20), event_type: race, event_type_id: race.id }),
];

const PAGES = [{ path: '/', heading: 'BMX Events Calendar' }, { path: '/login', heading: 'Sign in' }, { path: '/register', heading: 'Create an account' }, ...PUBLIC_PAGES];

const axeViolations = async (page: Page, exclude: string[] = []) => {
  // The footer's version button is dimmed while the startup update check runs and fades back
  // in; measure the colours once that is over, not halfway through the fade.
  await expect(page.getByTitle(/Current version:/)).toBeEnabled();
  // Poll the play state: a transition's `finished` promise sometimes never settles in Chromium,
  // even once the transition shows as finished.
  await expect
    .poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length))
    .toBe(0);
  const builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']);
  for (const selector of exclude) builder.exclude(selector);
  const { violations } = await builder.analyze();
  return violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
};

for (const { path, heading } of PAGES) {
  test(`${path} has no axe violations`, async ({ page, backend }) => {
    await backend({ tables: { events, event_types: [race] } });
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name: heading }).first()).toBeVisible();

    expect(await axeViolations(page)).toEqual([]);
  });
}

test('the team-manager event form has no axe violations', async ({ page, backend }) => {
  const team = { id: 't1', name: 'Team One', created_at: '2025-01-01T00:00:00Z' };
  const manager: SessionUser = { id: 'm1', email: 'manager@example.test', role: 'user', managedTeams: [team] };
  // A light type colour: the badge must stay readable whatever colour an event type has.
  const training = makeEventType({ name: 'Team One Training', team_id: team.id, color_code: '#FFD700' });
  await backend({ user: manager, tables: { events: [], event_types: [training] } });
  await page.goto('/team-manager');
  await page.getByRole('button', { name: '+ Add Event' }).click();
  await expect(page.getByLabel('Title')).toBeVisible();
  await expect(page.getByText('Team One Training')).toBeVisible();

  expect(await axeViolations(page)).toEqual([]);
});

test('the admin event list has no axe violations', async ({ page, backend }) => {
  const admin: SessionUser = { id: 'a1', email: 'admin@example.test', role: 'admin' };
  const light = makeEventType({ name: 'Club Race', color_code: '#FFD700' });
  const pale = makeEventType({ name: 'Open Training', color_code: '#E0F7FA' });
  const plain = makeEventType({ name: 'Club Meeting', color_code: '' });
  await backend({
    user: admin,
    tables: {
      events: [
        makeEvent({ title: 'Genk Club Race', date: futureDate(5), event_type: light, event_type_id: light.id }),
        makeEvent({ title: 'Zolder Training', date: futureDate(9), event_type: pale, event_type_id: pale.id }),
        makeEvent({ title: 'Lommel Meeting', date: futureDate(12), event_type: plain, event_type_id: plain.id }),
      ],
      event_types: [light, pale, plain],
    },
  });
  await page.goto('/admin');
  await expect(page.locator('.event-item').getByText('Club Race', { exact: true })).toBeVisible();

  expect(await axeViolations(page)).toEqual([]);

  // A type without a colour gets the neutral dot from the badge's stylesheet.
  const dot = page.locator('.event-item').filter({ hasText: 'Lommel Meeting' }).locator('.dot');
  const [dotColor, neutral] = await dot.evaluate((el) => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--color-text-secondary)';
    document.body.append(probe);
    const colors = [getComputedStyle(el).backgroundColor, getComputedStyle(probe).color];
    probe.remove();
    return colors;
  });
  expect(dotColor).toBe(neutral);
});
