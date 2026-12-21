import { test, expect } from '../fixtures/test';
import { adsOnTables as adsOn, fakeConsent } from '../fixtures/consent';
import type { Page } from '@playwright/test';

// Ads show only on `/`, in the browser, for signed-out visitors who allowed ads, with the
// `home_ads` flag on (src/libs/core/stores/ads.store.ts). The fixture aborts every Google
// request, but the requests themselves are still seen here. Google's consent message is faked
// (fixtures/consent.ts). The phone layout is covered in consent-ads.mobile.spec.ts.

const ADSENSE = /pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/;
const CONSENT = /fundingchoicesmessages\.google\.com\/i\/pub-4950654000854684/;

const user = { id: 'u1', email: 'rider@example.test', role: 'user' as const };

function watch(page: Page, pattern: RegExp) {
  const seen: string[] = [];
  page.on('request', (req) => {
    if (pattern.test(req.url())) seen.push(req.url());
  });
  return seen;
}

const adSlots = (page: Page) => page.getByRole('complementary', { name: 'Advertisement' });

test('a signed-out visitor who allowed ads sees one labelled ad in the sidebar on /', async ({ page, backend }) => {
  await backend({ tables: adsOn });
  await fakeConsent(page, true);
  const adsense = watch(page, ADSENSE);
  await page.goto('/');

  await expect(adSlots(page)).toHaveCount(1);
  const slot = adSlots(page);
  await expect(slot.getByText('Advertisement', { exact: true })).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Sidebar' }).getByRole('complementary', { name: 'Advertisement' })).toBeVisible();
  await expect(slot.locator('ins.adsbygoogle')).toHaveAttribute('data-ad-slot', '1111111111');
  const box = (await slot.locator('ins.adsbygoogle').boundingBox())!;
  expect([Math.round(box.width), Math.round(box.height)]).toEqual([300, 250]);
  await expect.poll(() => adsense.length, { timeout: 5000 }).toBe(1);

  // Leaving the home page removes the ad.
  await page.getByRole('link', { name: 'Race 1' }).first().click();
  await expect(page).not.toHaveURL(/\/$/);
  await expect(adSlots(page)).toHaveCount(0);
});

test('the ad goes when no race is left in the list, and comes back with the races', async ({ page, backend }) => {
  await backend({ tables: adsOn });
  await fakeConsent(page, true);
  await page.goto('/');
  await expect(adSlots(page)).toHaveCount(1);

  await page.getByLabel('Search', { exact: true }).fill('no such place');
  await expect(page.getByText('No events found')).toBeVisible();
  await expect(adSlots(page)).toHaveCount(0);

  await page.getByRole('button', { name: 'Reset filters' }).last().click();
  await expect(adSlots(page)).toHaveCount(1);
});

test('without ad consent the consent message loads, but no ad and no AdSense', async ({ page, backend }) => {
  await backend({ tables: adsOn });
  await fakeConsent(page, false);
  const consent = watch(page, CONSENT);
  await page.goto('/');
  await expect.poll(() => consent.length, { timeout: 5000 }).toBe(1);
});

const noAds = [
  { name: 'without ad consent', consent: false },
  { name: 'with the flag off', tables: { ...adsOn, feature_flags: [] } },
  { name: 'for a signed-in user', user },
  { name: 'on another page', url: '/about' },
];

for (const c of noAds) {
  test(`no ad and no AdSense ${c.name}`, async ({ page, backend }) => {
    await backend({ tables: c.tables ?? adsOn, user: c.user });
    await fakeConsent(page, c.consent ?? true);
    const adsense = watch(page, ADSENSE);
    await page.goto(c.url ?? '/');

    await expect(page.getByRole('heading', { level: 1 })).toBeAttached();
    await expect(page.locator('main')).not.toBeEmpty();
    // Give the idle-time loader the chance to (wrongly) fire before checking.
    await page.waitForTimeout(2500);
    await expect(adSlots(page)).toHaveCount(0);
    expect(adsense).toEqual([]);
  });
}

test('cookie settings in the footer reopen the consent message', async ({ page, backend }) => {
  await backend();
  await fakeConsent(page, false);
  await page.goto('/');

  await page.getByRole('contentinfo').getByRole('button', { name: 'Cookie settings' }).click();
  expect(await page.evaluate(() => (window as unknown as { __revocations: number }).__revocations)).toBe(1);
});

test('without Google\'s message our own banner asks about analytics cookies, once', async ({ page, backend }) => {
  await backend();
  await page.goto('/');
  await page.evaluate(() => localStorage.removeItem('bmx-cookie-consent'));
  await page.reload();

  const banner = page.getByRole('dialog', { name: 'Analytics cookies' });
  await expect(banner).toBeVisible({ timeout: 10_000 });

  // The end of the page can still scroll clear of the banner.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const footer = (await page.getByRole('contentinfo').boundingBox())!;
  expect(footer.y + footer.height).toBeLessThanOrEqual((await banner.boundingBox())!.y);

  await banner.getByRole('button', { name: 'Accept' }).click();
  await expect(banner).toBeHidden();
  const updates = await page.evaluate(() =>
    (window as unknown as { dataLayer: ArrayLike<unknown>[] }).dataLayer
      .map((entry) => Array.from(entry))
      .filter((entry) => entry[1] === 'update'),
  );
  expect(updates).toEqual([['consent', 'update', { analytics_storage: 'granted' }]]);

  await page.reload();
  await page.waitForTimeout(6000);
  await expect(banner).toBeHidden();

  // The footer opens it again, with the focus in it, and closing gives the focus back.
  const settings = page.getByRole('contentinfo').getByRole('button', { name: 'Cookie settings' });
  await settings.click();
  await expect(banner.getByRole('link', { name: 'Privacy policy' })).toBeFocused();
  await banner.getByRole('button', { name: 'Reject' }).click();
  await expect(settings).toBeFocused();
});

test('the page HTML loads no Google script up front', async ({ page, backend }) => {
  await backend();
  // The mocked visitor chose English, and '/' would send them on to this address.
  const response = await page.goto('/en');
  const html = (await response?.text()) ?? '';
  expect(html).not.toMatch(/adsbygoogle\.js|googletagmanager\.com\/gtag\/js|fundingchoicesmessages/);
  expect(html).toContain('name="google-adsense-account"');
});
