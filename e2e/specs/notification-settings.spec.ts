import { test, expect } from '../fixtures/test';

const notificationsOn = { feature_flags: [{ key: 'notifications', enabled: true, updated_at: '', updated_by: null }] };
const user = { id: 'u1', email: 'rider@example.test', role: 'user' as const };

test('the deadline notification settings are on the profile page, not on My calendar', async ({ page, backend }) => {
  await backend({ user, tables: notificationsOn });

  await page.goto('/my-events');
  const hint = page.getByRole('link', { name: 'Turn them on in your profile.' });
  await expect(hint).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Deadline notifications' })).toHaveCount(0);

  await hint.click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.getByRole('heading', { name: 'Deadline notifications' })).toBeVisible();
});

test('without the notifications flag neither page shows them', async ({ page, backend }) => {
  await backend({ user });

  await page.goto('/my-events');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Turn them on in your profile.' })).toHaveCount(0);

  await page.goto('/profile');
  await expect(page.getByRole('heading', { name: 'Change password' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Deadline notifications' })).toHaveCount(0);
});
