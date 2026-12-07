# Proposal

## Why

Most riders open the calendar on a phone. Lighthouse (mobile, v12.8) scored the development deploy at 80 and production at 64 on 2026-12-07. Most of what #81 listed is already done: per-page code splitting, parsers that load only for an import, and self-hosted fonts. The measurement shows what still costs the most:

- **AdSense loads from `<head>` for every visitor.** `adsbygoogle.js` (56 KiB) and `show_ads_impl` (168 KiB) download next to the app's own chunks and run on the main thread before the app renders. Lighthouse reports about 150 KiB of that as unused JavaScript, and flags it for legacy JavaScript and short cache lifetime. On production, GA's `gtag.js` adds to this, again from `<head>`.
- **LCP is the cookie banner text, with a 3.6 s render delay.** The banner only renders after the app's JavaScript runs, so the time the main thread spends on third-party scripts first lands directly on LCP.
- **No preconnect to Supabase.** The first data requests wait for DNS, TCP and TLS to the Supabase host (about 300 ms).
- **Hashed `/assets/*` files have no long cache lifetime**, so repeat visits revalidate every chunk.
- **Nothing in CI catches a regression**, so the score can drop again without anyone noticing.

Tracks GitHub issue #81.

## What Changes

- **AdSense loads only after the visitor accepts ad cookies**, and then only once the page has loaded and the browser is idle. A visitor who rejects, or has not chosen yet, does not download AdSense and sees no ads. Accepting in the cookie banner loads it straight away, without a reload. (Decided with the maintainer: best for privacy and speed, at the cost of no ads for visitors who reject.)
- **GA's `gtag.js` loads after the page has loaded**, for every visitor as now. Consent Mode keeps deciding what GA may store. The consent defaults stay inline in `<head>`, so they still run before any Google script.
- A `google-adsense-account` meta tag keeps the AdSense site verification, which no longer depends on the script being in the page.
- A `preconnect` to the Supabase URL is added to `index.html` at build time.
- `public/_headers` caches `/assets/*` (hashed file names) for a year as `immutable`.
- A Lighthouse CI job builds the app, runs Lighthouse (mobile, median of 3 runs) on `/`, and fails when performance drops below 90.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `page-loading`: adds that third-party scripts do not delay the first render, that AdSense loads only after ad consent, that hashed assets are cached long-term, and that CI guards the performance score.

## Impact

- Code: `index.html`, `vite.config.ts` (Supabase preconnect), new `src/layout/third-party-scripts.ts` (+ unit tests and `e2e/specs/consent-ads.spec.ts`), `src/layout/CookieConsent.svelte`, `src/features/legal/PrivacyPolicyPage.svelte` (advertising paragraph and date), `public/_headers`, new `lighthouserc.json`, `.github/workflows/ci.yml`, `package.json` (`lighthouse` script running a pinned `@lhci/cli` through npx, not as a dev dependency, because its tree carries an old `glob` with an open advisory).
- Behaviour: visitors who reject ad cookies, or have not chosen, no longer get ads. Ads and analytics start a little later in the page load.
- Docs: `docs/features.md` (ads only after consent), `docs/contribute.md` (the Lighthouse CI job), `docs/env.md`, `docs/deploy.md`.
- Not breaking for the app's own features.
