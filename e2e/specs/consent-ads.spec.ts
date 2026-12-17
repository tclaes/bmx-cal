import { test, expect } from '../fixtures/test';
import type { Page } from '@playwright/test';

// AdSense loads only after the visitor accepts ad cookies, and only once the page has loaded
// (src/shared/utils/third-party-scripts.ts). The fixture aborts every Google request, but the request
// itself is still seen here.

const ADSENSE = /pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/;

function watchAdSense(page: Page) {
  const seen: string[] = [];
  page.on('request', (req) => {
    if (ADSENSE.test(req.url())) seen.push(req.url());
  });
  return seen;
}

/** Start without a stored choice, so the cookie banner shows. */
async function openUndecided(page: Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.removeItem('bmx-cookie-consent'));
  await page.reload();
  await page.waitForLoadState('load');
}

test('no AdSense before the visitor chooses, AdSense after Accept all', async ({ page, backend }) => {
  await backend();
  const seen = watchAdSense(page);
  await openUndecided(page);

  const banner = page.getByRole('dialog', { name: 'We value your privacy' });
  await expect(banner).toBeVisible();
  // Give an idle-time loader the chance to (wrongly) fire before checking.
  await page.waitForTimeout(2500);
  expect(seen).toEqual([]);

  await banner.getByRole('button', { name: 'Accept all' }).click();

  await expect(banner).toBeHidden();
  await expect.poll(() => seen.length, { timeout: 5000 }).toBe(1);
  expect(seen[0]).toContain('client=ca-pub-4950654000854684');
});

test('no AdSense after rejecting', async ({ page, backend }) => {
  await backend();
  const seen = watchAdSense(page);
  await openUndecided(page);

  await page.getByRole('button', { name: 'Reject non-essential' }).click();
  await page.waitForTimeout(2500);
  await page.reload();
  await page.waitForLoadState('load');
  await page.waitForTimeout(2500);

  expect(seen).toEqual([]);
});

test('a returning visitor who accepted gets AdSense after load', async ({ page, backend }) => {
  await backend();
  const seen = watchAdSense(page);
  await page.goto('/');
  await page.evaluate(() =>
    localStorage.setItem(
      'bmx-cookie-consent',
      JSON.stringify({ analytics: 'granted', ads: 'granted', decidedAt: '2026-12-07T00:00:00Z' }),
    ),
  );
  await page.reload();

  await expect.poll(() => seen.length, { timeout: 5000 }).toBe(1);
});

test('the page HTML loads no Google script up front', async ({ page, backend }) => {
  await backend();
  const response = await page.goto('/');
  const html = (await response?.text()) ?? '';
  expect(html).not.toMatch(/adsbygoogle\.js|googletagmanager\.com\/gtag\/js/);
  expect(html).toContain('name="google-adsense-account"');
});
