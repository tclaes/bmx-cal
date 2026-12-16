# Tasks

## 1. AdSense and consent setup (maintainer, outside the repo)

- [ ] 1.1 Check whether Auto ads is on in the AdSense dashboard (status unknown) and turn it off, for all pages; do this first, independent of the rest
- [ ] 1.2 Create the ad units for the chosen placement and note their slot ids
- [ ] 1.3 Set up Google Privacy & messaging (EU consent message: EEA, UK, Switzerland), themed dark, in nl/fr/en
- [ ] 1.4 Maintainer picks and blocks sensitive ad categories in the AdSense dashboard (suggested: gambling, dating, alcohol)

## 2. Script loading

- [ ] 2.1 Stop loading AdSense site-wide in `startThirdPartyScripts` / `onConsentChange`; keep `whenPageLoaded` and `loadScript`
- [ ] 2.2 Add a helper that loads AdSense once on demand and pushes one `<ins>` unit
- [ ] 2.3 Replace the custom banner with Google's CMP: load its script after page load for every visitor, keep the inline Consent Mode defaults in `index.html`, remove `CookieConsent.svelte` and the banner logic in `cookie-consent.ts`
- [ ] 2.4 Read ad consent from the CMP (Consent Mode / `__tcfapi`) for the ad gate
- [ ] 2.5 Point the footer cookie-settings link to `googlefc.showRevocationMessage()`

## 3. Ad slot

- [ ] 3.1 `AdSlot.svelte`: `<aside>` with translated label, framed surface using tokens, reserved `min-height` per position, `<ins class="adsbygoogle">` with slot id
- [ ] 3.2 Visibility gate: not standalone (installed app), route `/`, auth loaded and signed out, ad consent, `home_ads` flag, production build, slot id set
- [ ] 3.3 Unfilled handling: collapse only when below the viewport
- [ ] 3.4 i18n strings for the label (nl, fr, en)
- [ ] 3.5 Env vars for slot ids; document in `docs/env.md`

## 4. Placement (per chosen option)

- [ ] 4.1 Place the sidebar slot in `CalendarView.svelte` (from 1024px, under the subscribe block) and the list slot in `EventList.svelte` (below 1024px, after the 5th upcoming race)
- [ ] 4.2 Check the sticky sidebar still fits short desktop screens with the ad

## 5. Feature flag and docs

- [ ] 5.1 Add the `home_ads` flag (off by default) via migration or admin panel
- [ ] 5.2 Update the privacy policy page (ads only on the home page, only without an account, CMP)
- [ ] 5.3 `docs/ads.md`: how ads are gated, dashboard setup, how to turn them off

## 6. Tests

- [ ] 6.1 Unit tests: gate (installed app, signed in, auth loading, no consent, flag off, no slot id, other route) shows no slot and loads no script
- [ ] 6.2 Unit test: script loads once for several slots; signing in removes the slots
- [ ] 6.3 Update `third-party-scripts.test.ts` for the removed site-wide load
- [ ] 6.4 E2E (mocked): signed-out visitor with consent and flag on sees a labelled slot on `/`, not on another page; signed-in user sees none
- [ ] 6.5 Manual: CLS check on a production build with consent, mobile and desktop

## 7. Rollout (maintainer, after release)

- [ ] 7.1 Turn `home_ads` on briefly on production; check CLS, label and placement on a phone and a desktop with consent, and that signed-in users and the installed app show no ads
- [ ] 7.2 Leave the flag on for everyone, or turn it off and fix what the check found
