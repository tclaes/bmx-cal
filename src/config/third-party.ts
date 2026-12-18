/** AdSense publisher id; also in index.html's google-adsense-account meta tag. */
export const ADSENSE_CLIENT = 'ca-pub-4950654000854684';
export const ADSENSE_SRC = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
export const GTAG_SRC = 'https://www.googletagmanager.com/gtag/js';
/**
 * Google's Privacy & messaging CMP (the consent message), for the same publisher. It loads on
 * every page, also where AdSense does not, so the consent message and GA's Consent Mode work there.
 */
export const CONSENT_SRC = `https://fundingchoicesmessages.google.com/i/${ADSENSE_CLIENT.replace('ca-', '')}?ers=1`;

/**
 * Ads and the consent message run only in production builds. The mocked e2e suite starts the dev
 * server in mode `ads-e2e` to test the ad gate (playwright.mock.config.ts).
 */
export const GOOGLE_ADS_BUILD = import.meta.env.PROD || import.meta.env.MODE === 'ads-e2e';

/** AdSense ad unit ids per home page position (docs/env.md); empty means no ad there. */
export const ADSENSE_SLOTS = {
  sidebar: String(import.meta.env.VITE_ADSENSE_SLOT_HOME_SIDEBAR ?? '').trim(),
  list: String(import.meta.env.VITE_ADSENSE_SLOT_HOME_LIST ?? '').trim(),
};

export type AdPosition = keyof typeof ADSENSE_SLOTS;
