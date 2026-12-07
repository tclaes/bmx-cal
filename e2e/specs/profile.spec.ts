import type { Locator, Page } from '@playwright/test';
import { test, expect } from '../fixtures/test';

/** Space between the bottom of the alert holding `message` and the top of `below`. */
const gapBelowAlert = async (page: Page, message: Locator, below: Locator) => {
  const alertBox = await page.locator('.alert').filter({ has: message }).boundingBox();
  const belowBox = await below.boundingBox();
  return belowBox!.y - (alertBox!.y + alertBox!.height);
};

test.beforeEach(async ({ page, backend }) => {
  await backend({ user: { id: 'u1', email: 'rider@example.test', role: 'user' } });
  await page.goto('/profile');
});

test('the update check message does not touch the button below it', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Check for updates' });
  await button.click();
  const message = page.getByText('You are running the latest version.');
  await expect(message).toBeVisible();

  expect(await gapBelowAlert(page, message, button)).toBeGreaterThanOrEqual(8);
});

test('a password error does not touch the form below it', async ({ page }) => {
  await page.getByLabel('Current password').fill('old-password');
  await page.getByLabel('New password', { exact: true }).fill('new-password-1');
  await page.getByLabel('Repeat new password').fill('new-password-2');
  await page.getByRole('button', { name: 'Update password' }).click();
  const message = page.getByText('New passwords do not match');
  await expect(message).toBeVisible();

  const form = page.locator('form').filter({ has: page.getByLabel('Current password') });
  expect(await gapBelowAlert(page, message, form)).toBeGreaterThanOrEqual(8);
});
