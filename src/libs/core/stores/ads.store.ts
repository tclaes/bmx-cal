import { derived, readable, type Readable } from 'svelte/store';
import { ADSENSE_SLOTS, GOOGLE_ADS_BUILD, type AdPosition } from '@config';
import { adConsent, isInstalledApp } from '@shared/utils';
import { authStore } from './auth.store';
import { featureEnabled } from './feature-flags.store';

export interface HomeAdsConditions {
  productionBuild: boolean;
  installedApp: boolean;
  authLoading: boolean;
  signedIn: boolean;
  adConsent: boolean;
  flagOn: boolean;
}

/**
 * Whether the home page may show ads: a production build in a browser tab (not the installed
 * app), a visitor known to be signed out, who allowed ads, with the `home_ads` flag on.
 */
export function homeAdsAllowed(c: HomeAdsConditions): boolean {
  if (!c.productionBuild || c.installedApp) return false;
  if (c.authLoading || c.signedIn) return false;
  return c.adConsent && c.flagOn;
}

const noSlots: Record<AdPosition, string> = { sidebar: '', list: '' };

function createHomeAdSlots(): Readable<Record<AdPosition, string>> {
  // Neither changes during a visit: without them no ad can show, so nothing needs watching.
  // No ads in prerendered HTML either: consent is only known in the visitor's browser.
  const productionBuild = GOOGLE_ADS_BUILD;
  if (!productionBuild || typeof window === 'undefined') return readable(noSlots);
  const installedApp = isInstalledApp();
  if (installedApp) return readable(noSlots);

  const allowed = derived(
    [authStore, adConsent, featureEnabled('home_ads')],
    ([$auth, $adConsent, $flagOn]) =>
      homeAdsAllowed({
        productionBuild,
        installedApp,
        authLoading: $auth.loading,
        signedIn: $auth.user !== null,
        adConsent: $adConsent,
        flagOn: $flagOn,
      }),
  );
  return derived(allowed, ($allowed) => ($allowed ? ADSENSE_SLOTS : noSlots));
}

/**
 * The AdSense unit id per home page position, or '' where no ad may show. Every position is
 * empty unless `homeAdsAllowed`, and a position without a configured id stays empty.
 */
let slots: Readable<Record<AdPosition, string>> | undefined;
export const homeAdSlots: Readable<Record<AdPosition, string>> = {
  // Built on first use, not on import, so the build and app checks run only where ads can show.
  subscribe: (run, invalidate) => (slots ??= createHomeAdSlots()).subscribe(run, invalidate),
};
