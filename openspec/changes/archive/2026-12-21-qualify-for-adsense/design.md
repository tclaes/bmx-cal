# Design

## Context

Checked on 2026-12-18: the AdSense site page, production (1.4.0, `master`) and `development` at 2b6154a.

- AdSense: ownership verified; violations "Google-served ads on screens without publisher-content" and "Low value content"; a "Request review" button with an "I confirm I have fixed the issues" box.
- Production: `/`, `/about`, `/guide`, `/faq`, `/privacy-policy`, `/news` and `/nope-xyz` all return the same 3,950-byte HTML, status 200, empty `<body>`. `ads.txt` lists `pub-4950654000854684`; `robots.txt` allows everything public and points to `sitemap.xml`.
- `development`: `/guide`, `/faq`, `/race-day`, `/tracks`, `/about`, `/privacy-policy`, `/terms` and `/news` are prerendered (`migrate-to-sveltekit` 2.3 to 2.5). `/` (task 2.6, next) and `/events/[id]` are not. `static/_redirects` ends with `/* /200.html 200`, so any unknown address is a 200.
- Race page (`EventDetailPage`): title, type, date, time, location, description (often empty), registration, livestream. Example: a training at Sporta Westerlo shows six lines of text.
- Home ads (`CalendarView.svelte`): the sidebar slot mounts as soon as the layout is wide and a slot id exists, also while the list still shows its spinner, so an ad can sit next to a screen without content.
- Production deploys only on a merge into `master` (`docs/deploy.md`), so baked HTML ages between releases.

## Goals / Non-Goals

**Goals:** every page a crawler can reach has its main content in the HTML; no ad ever shows next to a loading, empty or error screen; unknown addresses are real 404s; race pages carry enough useful text to stand on their own.

**Non-goals:** see the proposal.

## Decisions

### Race pages: prerender with `entries()`, fall back to the app

`src/routes/events/[id]/+page.ts` sets `prerender = 'auto'` and `ssr = true` and exports `entries()`, which reads the ids of public races (anon key, so RLS keeps team and private races out) dated from 12 months ago onwards. `load` reads one race with its type and location, plus the related lists below, with the same build-time client and `AbortSignal` timeout as the news list (2.5). `'auto'` keeps the route in the app, so a race created after the build is served by `200.html` and loads in the browser as today. If Supabase cannot be read at build time, `entries()` returns none and the build warns instead of failing, like 2.5 and 2.6.

After start, the page loads the race again in the browser (signed-in extras: save star, edit action), as `NewsPage` does with its baked list.

Alternative: `adapter-netlify` with on-request rendering. Rejected for the same reasons as in `migrate-to-sveltekit` (functions to run and pay for).

### Related content from data the site already has

No new tables. The race page adds, in this order below the existing details:

1. **About this race type**: one or two sentences per type (CV, TC, CW, 3NC, EC, WC, DAR, TRA), from the texts in the guide, in the locales (nl/fr/en).
2. **Track**: name, address, map link and a link to its entry on `/tracks` (from `location_details`).
3. **More at this track**: the next 5 upcoming public races at the same location.
4. **Next races of this type**: the next 5 upcoming public races of the same type, other locations.
5. When the description is empty, a generated sentence (type, date, place, organiser team when known) instead of nothing.

`<head>`: title `<race title> – <date> – BMX Kalender`, meta description from the same sentence, canonical `/events/<id>`, and `SportsEvent` JSON-LD (name, startDate, endDate, location with address, eventStatus from `status`, url). Cancelled races keep their page with `EventCancelled`.

### Home intro

A short block above the list in `CalendarView`, part of the prerendered home (2.6). Three to four sentences in the `calendar.intro` locale key, plus links to `/guide`, `/tracks` and the subscribe action. On narrow screens it sits above the next-race hero and is collapsed to its first sentence with a "Meer" toggle (native `<details>`), so the calendar stays the first thing on a phone.

### Real 404s

`static/_redirects` drops `/* /200.html 200` and lists the app-only routes instead, each to `/200.html 200`: `/events/*`, `/news/*`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/profile`, `/my-events`, `/team-manager`, `/admin`, `/admin/*`, `/report-bug`, `/get-in-touch` (whichever are not prerendered by then). Netlify serves the prerendered `404.html` with status 404 for anything else. A scan test reads `src/routes` and fails when a non-prerendered route has no line in `_redirects`, so a new route cannot silently become a 404.

`/events/<unknown>` and `/news/<unknown>` still reach the app (status 200, they cannot be told apart from new races at the edge); the not-found state there adds `<meta name="robots" content="noindex">`.

### Ads only next to content

`homeAdSlots` (or `CalendarView`) gets one more condition: the events store has finished loading without error and the list shows at least one race. The in-list slot already needs five races. Routes without publisher content (sign-in, register, password reset, profile, admin, team manager, report bug, not-found) set `noindex` through their page meta; they never had slots and keep none.

### No scheduled rebuild

Production is rebuilt only on a release, as today (decided by Tom, 2026-12-18). Baked race lists and race pages can therefore lag the database until the next release; the browser reload fixes that for visitors, not for crawlers. Races created after the last release have no HTML file and are served by the app.

### Generated sitemap

`src/routes/sitemap.xml/+server.ts` (prerendered) lists the prerendered content pages and every prerendered race page with `lastmod` from `updated_at`. `static/sitemap.xml` is removed. Overlaps with `migrate-to-sveltekit` 2.8 ("sitemap and canonical check"): this change builds the generated sitemap, 2.8 keeps the canonical and Lighthouse checks.

## How this fits `migrate-to-sveltekit`

- 2.6 (home list baked at build) stays in phase 2 and lands first. This change only adds the intro and the ad condition on top of it.
- 2.8's sitemap part moves here; the phase 2 thread ticks 2.8 with a note pointing to this change, or this change starts after `migrate-to-sveltekit` is archived and takes it over. Recommended: start after the archive, so the two never edit the same files at once.
- Uses the build-time client, timeout and e2e stand-in backend (`e2e/build-with-backend.ts`) from 2.5.

## Risks / Trade-offs

- **Stale race pages** until the next release (no scheduled rebuild) → the browser reload replaces them for visitors; crawlers may see old dates or miss cancellations. Releasing regularly keeps this small.
- **Build depends on Supabase** for more data → same warn-and-continue rule as 2.5/2.6.
- **Forgotten route in `_redirects`** turns into a 404 → the scan test.
- **AdSense may still say "low value"** after the code: approval also weighs traffic and how actively the site is kept up. That part is not code (tasks section 6).

## Decisions taken

1. How far back should race pages be prerendered? **Decided 2026-12-18 (Tom): upcoming races plus the past 12 months.**
2. Daily rebuild or only on release? **Decided 2026-12-18 (Tom): only on release.**
3. Should race pages ever show ads? **Decided 2026-12-18 (Tom): not in this change; decide after AdSense approval.**

## Changed while building (2026-12-21)

- `load` does not query the database per race. The build reads all races once (`src/routes/build-races.ts`) and the page fetches `/events/<id>/race.json`, so the race and its related races are stored in the HTML like the news article is.
- The track block links to `/tracks`, not to an entry on it: races and the entries there share no key.
- The summary sentence has no organising team: the race data the page loads does not hold it, and public races have no team.
- Types without a text in the guide (a team's own type, Dare2Race) get no explanation instead of an invented one.
- The races baked into the home page count as content for the ad condition: they are on screen while the current list loads.
- `/my-events`, `/get-in-touch` and `/report-bug` left the sitemap, because it lists prerendered pages only.
- The service worker does not precache the race pages (there can be hundreds); it keeps the ones a visitor opened.
- `kit.paths.relative` is off: `404.html` is served at any depth, where relative asset addresses do not resolve.
