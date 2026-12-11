# Proposal

## Why

Today the calendar can only be taken into Google or Apple Calendar by downloading an iCal file, which is limited to signed-in users on a wide screen and goes stale as soon as a race changes. A public subscription link lets anyone add the full calendar once and receive changes automatically.

## What Changes

- A public iCal feed at `https://bmxkalender.be/calendar.ics` with all public races, in Dutch, from 1 January of the previous year onwards. No account needed.
- Team events are never part of the feed.
- Cancelled races stay in the feed, with "AFGELAST:" before the title.
- A "Subscribe" control on the calendar page, for everyone and at every width, offering Google Calendar, Apple Calendar and "copy link".
- Fix: the iCal description of a race with both a description and a type shows a literal `\n\n` instead of a blank line. This also affects the existing file export.

Out of scope: one feed per race type, other languages for the feed, personal or team feeds. The existing export button does not change.

## Capabilities

### New Capabilities

- `calendar-feed`: the public subscribable iCal feed, its address, content and failure behaviour.

### Modified Capabilities

- `calendar-overview`: adds the subscribe control to the calendar page.

## Impact

- New Supabase edge function `calendar-feed` (public, read-only), which has to be deployed after the merge to `master`.
- `public/_redirects` (proxy for `/calendar.ics`) and `public/sw.js`.
- The iCal generator in `src/shared/utils/ical-exporter.ts` moves to code shared with the edge function.
- Calendar page components and the nl, fr and en locale files.
- `scripts/smoke-edge-functions.mjs`, `docs/edge-functions.md`, `docs/features.md`, `docs/deploy.md`.
- No database changes and no new dependencies.
