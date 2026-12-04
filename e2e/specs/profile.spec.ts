import { test, expect } from '../fixtures/test';

test('the update check message does not touch the button below it', async ({ page, backend }) => {
  await backend({ user: { id: 'u1', email: 'rider@example.test', role: 'user' } });
  await page.goto('/profile');

  const button = page.getByRole('button', { name: 'Check for updates' });
  await button.click();
  const message = page.getByText('You are running the latest version.');
  await expect(message).toBeVisible();

  const alertBox = await page.locator('.alert').filter({ has: message }).boundingBox();
  const buttonBox = await button.boundingBox();
  expect(buttonBox!.y - (alertBox!.y + alertBox!.height)).toBeGreaterThanOrEqual(8);
});
