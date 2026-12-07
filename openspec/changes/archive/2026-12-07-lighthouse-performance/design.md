# Design

## Context

Baseline, Lighthouse 12.8.2, mobile preset, 2026-12-07:

| Deploy | Score | FCP | LCP | TBT | SI |
| --- | --- | --- | --- | --- | --- |
| development (no GA on branch deploys) | 80 | 2.5 s | 4.4 s | 100 ms | 3.3 s |
| production | 64 | 3.8 s | 6.0 s | 140 ms | 6.1 s |

On both, the LCP element is the cookie banner's description: TTFB about 0.7 s, then a 3.6 s render delay while the main thread works through the app and the third-party scripts. AdSense is requested at the same moment as the app's own chunks.

`index.html` sets the Consent Mode defaults inline (everything denied, `wait_for_update: 500`). It then loads `gtag.js` (only when `VITE_GA_MEASUREMENT_ID` is set: the `analytics-tag` Vite plugin removes the `ga:start`/`ga:end` block otherwise) and `adsbygoogle.js`, both `async`. `CookieConsent.svelte` reads the stored choice on mount, pushes a Consent Mode update, and shows the banner when no choice is stored. The footer's cookie settings link reopens it through the `open-cookie-settings` window event.

## Decisions

- **AdSense only after ad consent.** This was a choice between loading AdSense later for everyone (Consent Mode serves limited ads to visitors who reject) and loading it only after ad consent. The maintainer chose the second: visitors who reject or have not chosen see no ads, the first visit of every new visitor skips AdSense entirely, and no Google ad script runs for people who said no.
- **GA keeps loading for everyone, but after load.** Consent Mode already keeps GA cookieless until analytics consent. Only the timing changes, so analytics behaviour stays the same.
- **One small loader module.** `src/layout/third-party-scripts.ts` has:
  - `whenPageLoaded(fn)` runs `fn` after the window `load` event (straight away if it has already fired), then waits for `requestIdleCallback` where the browser has it, with a timeout so it always runs;
  - `loadScript(src, options)` adds an `async` script once, and a second call for the same `src` does nothing;
  - `startThirdPartyScripts(consent)` loads GA when a measurement ID is set (never in dev) and AdSense when `consent.ads === 'granted'`, both through `whenPageLoaded`;
  - `onConsentChange(consent)` loads AdSense when ads become granted.

  `CookieConsent.svelte` calls `startThirdPartyScripts` on mount and `onConsentChange` after accept or reject. The consent logic itself stays in `cookie-consent.ts`.
- **Withdrawing consent.** If a visitor accepts and then rejects on the same page, AdSense is already loaded. The Consent Mode update stops ad storage straight away, and the script is gone from the next page load on. Unloading a third-party script is not reliable, so it is not attempted.
- **AdSense site verification.** `<meta name="google-adsense-account" content="ca-pub-…">` in `index.html` replaces the script tag as the ownership signal.
- **Supabase preconnect.** A Vite plugin adds `<link rel="preconnect" href="{VITE_SUPABASE_URL}" crossorigin>` to the `<head>`. With `crossorigin`, it matches the CORS fetches supabase-js makes. When the variable is not set, the plugin adds nothing.
- **Cache headers.** `/assets/*` gets `Cache-Control: public, max-age=31536000, immutable`. Vite puts a content hash in every file name there, so a changed file always gets a new URL.
- **Lighthouse CI.** `@lhci/cli` 0.16.1, run through `npx` (a dev dependency would bring an old `glob` with an open advisory into the lockfile), with `lighthouserc.json`:
  - collects from `vite preview` on the CI build (`numberOfRuns: 3`, default mobile emulation, Lighthouse's simulated throttling);
  - asserts `categories:performance >= 0.9` on the median run;
  - uploads the reports as a workflow artifact.

  It runs as its own job in `ci.yml`, skipped when a pull request changes no app code (the same `app` output the E2E jobs use). The build uses dummy Supabase values, as the mocked E2E suite does, so the score covers the app shell and bundle and not real data latency. Simulated throttling keeps it stable enough on shared runners; the 90 threshold can move to a warning if it turns out flaky.

## Risks / Trade-offs

- Fewer ad impressions: no ads for visitors who reject or ignore the banner.
- Ads and analytics start a little later in the page load. Page views are still sent: `trackPageView` pushes onto `dataLayer`, which `gtag.js` processes once it loads.
- The CI score is measured against a local preview without real Supabase data, so it can be higher than a real deploy. Measuring the real deploy stays a manual step: Netlify makes no deploy previews for pull requests into `development`, so it is done on the development deploy after the merge.
