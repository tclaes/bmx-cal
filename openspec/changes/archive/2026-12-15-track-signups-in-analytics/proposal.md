# Proposal

## Why

The maintainer wants to follow how many new accounts are created. Google Analytics 4 already runs on the site (with Consent Mode and the cookie banner), but it only receives page views, so signups can't be seen there.

## What Changes

- After a successful registration on `/register`, the app sends GA4's recommended `sign_up` event with `method: 'email'` (the only signup method). No user id, email or other personal data is sent.
- Like page views, the event is only sent in production builds with `VITE_GA_MEASUREMENT_ID` set, and Consent Mode decides what GA may store.
- `docs/analytics.md` lists the events and the one-time GA setup: mark `sign_up` as a key event and save a "Signups" exploration. (Decided with the maintainer: a key event and a report in GA, no alerts or Supabase counts for now.)

## Capabilities

### New Capabilities

- `analytics`: which events the app sends to Google Analytics, when, and the privacy limits on them.

### Modified Capabilities

(none)

## Impact

- Code: `src/shared/utils/analytics.ts` (new `trackSignUp`), `src/shared/utils/index.ts`, `src/features/auth/RegisterPage.svelte`, `src/tests/analytics.test.ts`.
- Docs: new `docs/analytics.md`, link from `docs/env.md`.
- GA property: the maintainer marks `sign_up` as a key event (manual, outside the repo).
- Not breaking. The privacy policy already covers Google Analytics.
