import { test, expect } from '../fixtures/test';
import { adsOnTables, fakeConsent } from '../fixtures/consent';

// Below 1024px the one ad sits in the list, after the 5th upcoming race (consent-ads.spec.ts
// covers who sees ads).

test('one ad in the list, after the 5th upcoming race', async ({ page, backend }) => {
  await backend({ tables: adsOnTables });
  await fakeConsent(page, true);
  await page.goto('/');

  const slot = page.getByRole('complementary', { name: 'Advertisement' });
  await expect(slot).toHaveCount(1);
  await expect(slot.locator('ins.adsbygoogle')).toHaveAttribute('data-ad-slot', '2222222222');

  // Race 1 is the hero; the list starts at Race 2, so its 5th row is Race 6.
  const y = async (name: string) => (await page.getByText(name, { exact: true }).boundingBox())!.y;
  const adY = (await slot.boundingBox())!.y;
  expect(adY).toBeGreaterThan(await y('Race 6'));
  expect(adY).toBeLessThan(await y('Race 7'));
});
