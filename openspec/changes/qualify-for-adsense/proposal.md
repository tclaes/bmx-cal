# Proposal

## Why

AdSense rejected bmxkalender.be (site status "Needs attention", checked 2026-12-18) for two policy reasons: **Google-served ads on screens without publisher-content** and **low value content**. Ownership, `ads.txt`, `robots.txt`, the sitemap and the privacy policy are fine.

What a crawler sees on production (1.4.0) explains the first reason: every address, including `/about`, `/guide`, `/privacy-policy` and addresses that do not exist, returns the same 3.9 KB HTML with an empty body and status 200. Without JavaScript every page is blank; with JavaScript the home page first shows a spinner. The second reason comes from what is there once the app runs: race pages show only a title, date, time and place, and many races are trainings with the same text.

`migrate-to-sveltekit` phase 2 already fixes most of the first reason: the content pages are prerendered on `development`, and task 2.6 bakes the public race list into the home page. This change covers what phase 2 does not: race pages, real 404s, ads only next to real content, more substance on race and home pages, and keeping the baked HTML fresh.

## What Changes

- **Race pages in the HTML.** Prerender `/events/<id>` for every public race (upcoming and the past 12 months) from a build-time `entries()` + `load`, in Dutch, with title, meta description and `schema.org/SportsEvent` JSON-LD. Races added after the build keep working through `200.html`.
- **Richer race pages.** Add what the site already knows: what the race type means (from the guide), the track with its address, map link and a link to `/tracks`, other upcoming races at the same track, and the next races of the same type. A race without a description gets a generated summary sentence instead of an empty block.
- **Home intro.** A short Dutch intro above the race list (what BMX Kalender is, who it is for, links to the guide, tracks and the calendar subscription), translated in the browser like the rest. Lands with or after task 2.6 of `migrate-to-sveltekit`, which bakes the list itself.
- **Real 404s.** Unknown addresses return a not-found page with status 404, instead of `200.html` with status 200. `static/_redirects` lists the app-only routes explicitly; everything else gets the prerendered `404.html`. A race or news id that does not exist gets `noindex`.
- **Ads only next to content.** An ad slot renders only once the race list shows races, never during loading, on an empty result or on an error. Pages without publisher content (sign-in, register, password reset, profile, admin, team manager, offline/not-found) get `noindex` and never an ad slot.
- **Fresh HTML.** A daily scheduled rebuild of production (Netlify build hook called from a scheduled GitHub Actions workflow on `master`), so baked race lists and race pages are at most a day old.
- **Sitemap.** Generated at build time from the prerendered pages, including every prerendered race page, replacing the hand-written `static/sitemap.xml`.

## Non-goals

- No server-side rendering (`adapter-netlify`); the site stays static.
- No language URLs (`/nl/`, `/fr/`); the HTML stays Dutch (follow-up of `migrate-to-sveltekit`).
- No ads on race pages in this change. Whether ads go there is a separate decision after approval.
- No new content written by the app's authors (news, guide texts): that is Tom's part, listed in `tasks.md` section 6.

## Capabilities

### Modified Capabilities

- `event-detail`: prerendered race pages, related content, structured data, not-found handling.
- `calendar-overview`: home intro text.
- `advertising`: ad slots only next to loaded content; no slots on screens without content.
- `page-loading`: real 404 status, scheduled rebuild, generated sitemap.

## Impact

- Code: `src/routes/events/[id]/+page.ts` (prerender, `entries`, `load`), `src/features/calendar/EventDetailPage.svelte` and new related-races blocks, `CalendarView.svelte` / `EventList.svelte` (intro, ad gating), `static/_redirects`, `src/routes/+error.svelte` / a prerendered `404` page, sitemap route, `noindex` for app-only routes, i18n (nl/fr/en).
- CI: a scheduled workflow calling a Netlify build hook (secret `NETLIFY_BUILD_HOOK_URL`), a scan test that keeps `_redirects` in sync with `src/routes`.
- Build time: one Supabase query for all public races at build; a few hundred extra HTML files.
- Depends on `migrate-to-sveltekit` 2.6 (home list) being merged first; both need a release before AdSense sees anything.
