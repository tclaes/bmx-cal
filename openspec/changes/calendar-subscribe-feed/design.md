# Design

## Context

See proposal.md for motivation. The frontend is a static build on Netlify; the only server side is Supabase. Race data changes through the admin UI and the JSTiming sync, without a frontend deploy. `generateICalContent` already produces the iCal text in the browser and depends on nothing but the event type. RLS lets the anon role read only events without a team.

## Goals / Non-Goals

**Goals:**
- One stable URL on our own domain that stays valid if the backend behind it changes.
- One iCal generator for both the file export and the feed.

**Non-Goals:**
- Pushing updates to calendar apps; they decide when to fetch.
- Query parameters or per-type feeds (can be added later without changing the URL).

## Decisions

### Serve the feed from a Supabase edge function

`calendar-feed` answers `GET` and `HEAD` with `verify_jwt = false`, because calendar services send no credentials.

- A static file generated at build time was rejected: it goes stale between deploys.
- A Netlify function was rejected: it adds a second server runtime next to the edge functions.

### Read with the anon key

The function queries with the anon key and no user token, so RLS decides what is public. It also filters on `team_id is null`, so a later policy mistake does not publish team events. The service-role key is not used.

The query selects events with `date` on or after 1 January of the previous year (year taken in Europe/Brussels), ordered by date. This stays far below the 1000-row response limit.

### Proxy through Netlify

A line in `public/_redirects`, above the SPA fallback:

```
/calendar.ics  https://<project-ref>.supabase.co/functions/v1/calendar-feed  200
```

`<project-ref>` is the production project from `VITE_SUPABASE_URL`, which is already public. Deploy previews use the same line and read production data, which is harmless for a read-only public feed. Publishing the Supabase URL itself was rejected: subscribers cannot be moved to a new address afterwards.

`public/sw.js` leaves `/calendar.ics` to the network, as it does for `/version.json`, so the cache-first rule never keeps an old copy.

### Share the generator from `supabase/functions/_shared/ical.ts`

The pure generator moves there, with no imports and no Deno globals, like the other shared modules. `src/shared/utils/ical-exporter.ts` re-exports it and keeps `downloadICalFile`.

- Copying the generator was rejected: the two would drift.
- Importing from `src/` in the function was rejected: path aliases and extensionless imports do not resolve in a function deploy.

The cancelled prefix is an option of the generator that only the feed passes, so the file export keeps its titles. Event UIDs stay as they are. The generator also folds lines at 75 octets and escapes carriage returns, as RFC 5545 requires, since feed readers are stricter than a one-off import.

### Mark cancellation in the title only

Cancelled races keep `STATUS:CONFIRMED`. `STATUS:CANCELLED` was rejected because some calendar apps hide such events, and the subscriber would not learn the race is off.

### Fail loudly

A failed database query answers with a 5xx status. An empty calendar with status 200 would remove every race from subscribers' calendars. Successful responses send `Content-Type: text/calendar; charset=utf-8` and `Cache-Control: public, max-age=3600`.

### Subscribe control

One component in `src/features/calendar`, a button that reveals three actions:

| Action | Target |
|--------|--------|
| Google Calendar | `https://calendar.google.com/calendar/r?cid=<encoded webcal://bmxkalender.be/calendar.ics>` |
| Apple Calendar | `webcal://bmxkalender.be/calendar.ics` |
| Copy link | `https://bmxkalender.be/calendar.ics` |

The addresses are the production address in every environment. The control shows below the filters and export in the desktop sidebar, and below the race list on narrower screens. It does not depend on the sign-in state.

## Risks / Trade-offs

- [Google refreshes subscriptions only about every 12 to 24 hours] → Say so in the control, so nobody relies on it for same-day changes.
- [The Google `cid` link is not documented and behaves differently on phones] → Test it on a real phone before release; "copy link" with a short instruction is the fallback.
- [The merge to `master` publishes the button before the function is deployed] → Follow "Release order" in `docs/deploy.md` (option 2, hold the frontend publish): lock Netlify auto publishing before the release PR merges, deploy the function, run the smoke script, then publish and unlock.
- [Many calendar apps poll the function] → The response is small and cacheable.

## Migration Plan

1. Merge to `development`.
2. Before the release PR merges to `master`, lock Netlify auto publishing (**Deploys → Lock to stop auto publishing**).
3. Merge the release PR, deploy `calendar-feed` and run the smoke script against production.
4. Publish the held Netlify deploy and unlock auto publishing.
5. Check `https://bmxkalender.be/calendar.ics` and subscribe once in Google and Apple Calendar.

The change cannot be split into a backend-first release: the feed address and the control belong together, and the function only deploys from `master`. Rollback: restore the previous frontend deploy to remove the button. Keep the function deployed once people have subscribed.
