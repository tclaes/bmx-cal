# Proposal

## Why

The maintainer wants BMX Kalender to earn a little from Google AdSense to help fund the project. The site is already verified in AdSense (`ads.txt`, the `google-adsense-account` meta tag) and the cookie banner already asks for ad consent, but there are no ad units: the AdSense script loads on every page for visitors who accepted ad cookies, signed-in or not, and nothing in the code decides where an ad may appear. Members with an account should not see ads for now, and ads must not make the calendar slow, jumpy or confusing on a phone.

## What Changes

- Show AdSense display ads **only on the home page (`/`)**, **only in the browser (not in the installed app)** and **only to signed-out visitors** who accepted ad cookies. Signed-in users get no ads and their browser does not download AdSense at all.
- Add an `AdSlot` component with manual ad units (no Auto ads) that reserves its space before the ad loads, carries a translated "Advertisement" label and fits the dark theme.
- Load the AdSense script only when an ad slot is shown, instead of on every page for every consenting visitor. Wait until the sign-in state is known before deciding.
- Put the ads behind a feature flag (`home_ads`, off by default) and per-slot ids from build env vars, so the maintainer can turn ads on and off without a deploy.
- Meet Google's requirement for serving ads in the EEA (a Google-certified CMP that supports the IAB TCF) by replacing the custom cookie banner with Google's own Privacy & messaging CMP (decided), which also drives GA's Consent Mode. See `design.md`.
- Update the privacy policy text: ads only on the home page, only for visitors without an account.
- `design.md` compares four placements (in-feed, desktop sidebar + mobile in-list, sticky footer, between list sections) and recommends one.

## Non-goals

- No ads for signed-in users, on other pages, in emails, push notifications or the iCal feeds.
- No "remove ads" subscription or paid tier.
- No other ad networks than Google AdSense.
- No server-side ad logic; everything runs in the browser.

## Capabilities

### New Capabilities

- `advertising`: where, when and to whom the app shows ads, and how an ad slot behaves.

### Modified Capabilities

- `page-loading`: "Ads load only after ad consent" becomes stricter: AdSense also only loads for signed-out visitors on a page that shows an ad slot.

## Impact

- Code: `src/layout/third-party-scripts.ts` (no more site-wide AdSense load), new `AdSlot.svelte` (`src/libs/ui` or `src/features/ads`), `src/features/calendar/CalendarView.svelte` / `EventList.svelte` (slot placement), i18n strings (nl/fr/en), feature flag `home_ads`, env vars for slot ids (`docs/env.md`), tests.
- Consent: `CookieConsent.svelte` / `cookie-consent.ts` are replaced by Google's Privacy & messaging CMP; the footer cookie-settings link opens its revocation message.
- AdSense dashboard (manual, outside the repo): create the ad units, turn Auto ads off, set up the CMP message.
- Docs: privacy policy page, `docs/env.md`, a short `docs/ads.md`.
- Performance: Lighthouse CI on `/` runs without consent, so it never sees ads; real visitors who accept do pay the AdSense cost (see `design.md`).
