import { test, expect } from '../fixtures/test';

// Page navigation uses real links (<a href>): screen readers announce links, and
// Cmd/Ctrl/middle-click opens a new tab, while a plain click stays in the app. The mocked visitor
// reads English, so pages with an address per language are linked under /en.

const footerLinks = [
  ['About', '/en/about'],
  ['Guide', '/en/guide'],
  ['News', '/en/news'],
  ['Get in touch', '/get-in-touch'],
  ['Report a bug', '/report-bug'],
  ['Privacy Policy', '/privacy-policy'],
  ['Terms', '/terms'],
] as const;

test('footer pages are links with their URL; cookie settings and version stay buttons', async ({ page, backend }) => {
  await backend();
  await page.goto('/');
  const footer = page.getByRole('contentinfo');

  for (const [name, href] of footerLinks) {
    await expect(footer.getByRole('link', { name, exact: true })).toHaveAttribute('href', href);
  }
  await expect(footer.getByRole('link', { name: 'Support this project' })).toHaveAttribute('target', '_blank');
  await expect(footer.getByRole('button', { name: 'Cookie settings' })).toBeVisible();
  await expect(footer.getByRole('button', { name: /^v\d/ })).toBeVisible();
  await expect(footer.locator('[class*="__"], [class*="--"]')).toHaveCount(0);
});

test('a plain click on a footer link navigates without a page load', async ({ page, backend }) => {
  await backend();
  await page.goto('/');
  // A full page load would drop this marker.
  await page.evaluate(() => ((window as unknown as { marker: boolean }).marker = true));

  await page.getByRole('contentinfo').getByRole('link', { name: 'Guide', exact: true }).click();

  await expect(page).toHaveURL('/en/guide');
  expect(await page.evaluate(() => (window as unknown as { marker?: boolean }).marker)).toBe(true);
});

test('a Ctrl-click on a link opens the page in a new tab', async ({ page, context, backend }) => {
  await backend();
  await page.goto('/guide');

  const newPage = context.waitForEvent('page');
  await page.getByRole('link', { name: 'Browse all events' }).click({ modifiers: ['ControlOrMeta'] });

  await expect(await newPage).toHaveURL('/en');
  await expect(page).toHaveURL('/en/guide');
});

test('call-to-action and related links on the guide are links', async ({ page, backend }) => {
  await backend();
  await page.goto('/guide');
  const main = page.getByRole('main');

  await expect(main.getByRole('link', { name: 'Browse all events' })).toHaveAttribute('href', '/en');
  await expect(main.getByRole('link', { name: 'Create my calendar' })).toHaveAttribute('href', '/my-events');
  await expect(main.getByRole('link', { name: /^FAQ/ })).toHaveAttribute('href', '/en/faq');

  await main.getByRole('link', { name: /^FAQ/ }).click();
  await expect(page).toHaveURL('/en/faq');
});

test('the sign-in page links to password reset and sign-up', async ({ page, backend }) => {
  await backend();
  await page.goto('/login');

  await expect(page.getByRole('link', { name: 'Create one' })).toHaveAttribute('href', '/register');
  await page.getByRole('link', { name: 'Forgot password?' }).click();
  await expect(page).toHaveURL('/forgot-password');
});
