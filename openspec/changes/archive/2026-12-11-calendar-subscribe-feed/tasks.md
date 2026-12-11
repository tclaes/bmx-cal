# Tasks

## 1. Shared iCal generator

- [x] 1.1 Move the generator to `supabase/functions/_shared/ical.ts` and re-export it from `src/shared/utils/ical-exporter.ts`; verify `npm run test`, the type check and the build pass and the brand name scan still covers the generator
- [x] 1.2 Fix the blank line between description and type, escape carriage returns and fold lines at 75 octets; verify with unit tests, including a long line with non-ASCII characters
- [x] 1.3 Add the optional cancelled title prefix; verify with unit tests that it applies only when passed

## 2. Feed edge function

- [x] 2.1 Add `calendar-feed` (GET, HEAD, OPTIONS) with `verify_jwt = false`, reading with the anon key, excluding team events, from 1 January of the previous year; verify with unit tests for the period, team filter, headers, cancelled prefix and a 5xx on a query error
- [x] 2.2 Run the function against the local seeded Supabase; verify an anonymous request returns the public races and no team event
- [x] 2.3 Add `calendar-feed` to `scripts/smoke-edge-functions.mjs` (200 with `text/calendar`) and verify the smoke tests pass
- [x] 2.4 Document the function in `docs/edge-functions.md` and verify its table row matches `supabase/config.toml`

## 3. Public address

- [x] 3.1 Add the `/calendar.ics` proxy line above the SPA fallback in `public/_redirects`; verify after the release that the address returns the feed and not the app page (Netlify builds no preview for this branch, and a feed is only possible once the function is deployed; see the workflow follow-up)
- [x] 3.2 Let `public/sw.js` pass `/calendar.ics` to the network; verify with a service worker test
- [x] 3.3 Describe the proxy in `docs/deploy.md` and verify it names the same path as `public/_redirects`

## 4. Subscribe control

- [x] 4.1 Add the nl, fr and en strings, including the up-to-a-day note and a short "add by URL" instruction; verify the locale tests pass
- [x] 4.2 Build the subscribe component with the Google, Apple and copy actions, touch targets of at least 44px and design tokens only; verify with component tests, including the clipboard fallback
- [x] 4.3 Place it in the desktop sidebar and below the race list on narrower screens, signed in or not; verify in the browser at 375px and 1280px and with `npm run lint`
- [x] 4.4 Add the feed and the control to `docs/features.md` and verify the described behaviour matches the app

## Workflow follow-up

- Archive the change in the implementing PR, before merging into `development`.
- Before the release PR merges to `master`: lock Netlify auto publishing ("Release order" in `docs/deploy.md`). After it merges: deploy `calendar-feed`, run the smoke script, publish the held deploy, unlock, and check `https://bmxkalender.be/calendar.ics`.
- Subscribe once through Google Calendar and Apple Calendar on a phone.
