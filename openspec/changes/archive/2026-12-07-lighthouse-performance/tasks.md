# Tasks

## 1. Third-party scripts

- [x] 1.1 Add `src/layout/third-party-scripts.ts` (`whenPageLoaded`, `loadScript`, `startThirdPartyScripts`, `onConsentChange`); verify with `src/tests/third-party-scripts.test.ts` (nothing loads before `load`, GA loads after `load` when an ID is set, AdSense only with ads granted, accept loads AdSense, a repeated load adds one script) and `e2e/specs/consent-ads.spec.ts` (undecided, accept, reject, returning visitor, no Google script in the HTML)
- [x] 1.2 Remove the `gtag.js` and `adsbygoogle.js` tags from `index.html` (keep the inline Consent Mode defaults and the GA `config` inside the `ga` block), add the `google-adsense-account` meta tag, and call the loader from `CookieConsent.svelte`; verify `npm run check` and the cookie-consent tests

## 2. Network and caching

- [x] 2.1 Add the Supabase `preconnect` through a Vite plugin in `vite.config.ts`; verify the built `dist/index.html` contains it and drops it without `VITE_SUPABASE_URL`
- [x] 2.2 Cache `/assets/*` as immutable for a year in `public/_headers`

## 3. Lighthouse CI

- [x] 3.1 Add `lighthouserc.json` and an `npm run lighthouse` script (pinned `@lhci/cli` through npx); add a Lighthouse job to `.github/workflows/ci.yml` that uploads the reports; verify locally that the median performance score is at least 90

## 4. Docs and verification

- [x] 4.1 Update `docs/features.md` (ads only after consent), `docs/contribute.md` (the Lighthouse job), `docs/env.md`, `docs/deploy.md` and the privacy policy's advertising paragraph
- [x] 4.2 Run `npm run check`, `stylelint`, `sheriff`, `npm test`, `npm run test:e2e:mock`, and the Lighthouse CI job. Netlify makes no deploy preview for pull requests into `development`, so the real deploy is measured on the development deploy after the merge and the scores are added to issue #81

## Workflow follow-up

- Archive the change (`/opsx:archive`, syncing the delta into `openspec/specs/page-loading`) in the implementing PR, before merging (done).
