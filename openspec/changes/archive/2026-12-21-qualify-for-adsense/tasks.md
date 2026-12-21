# Tasks

Start after `migrate-to-sveltekit` is archived (2.6 home list merged). One PR per section where possible.

## 1. Race pages in the HTML

- [x] 1.1 Build-time race queries (ids for `entries()`, one race with type and location, related lists) with the anon key and a timeout; warn and return none when Supabase is unreachable
- [x] 1.2 `src/routes/events/[id]/+page.ts`: `prerender = 'auto'`, `ssr = true`, `entries()`, `load`; guard browser-only code in `EventDetailPage`
- [x] 1.3 Browser reload of the race after start (save star, edit action) without layout shift
- [x] 1.4 Title, meta description, canonical and `SportsEvent` JSON-LD
- [x] 1.5 Not-found race: `noindex`

## 2. Richer race pages

- [x] 2.1 Race type explanation (locale texts nl/fr/en, based on the guide)
- [x] 2.2 Track block with address, map link and link to `/tracks`
- [x] 2.3 "More at this track" and "Next races of this type" (5 each, upcoming, public)
- [x] 2.4 Generated summary sentence when the description is empty

## 3. Home intro

- [x] 3.1 Intro block above the list (`calendar.intro`, nl/fr/en), links to guide, tracks, subscribe; collapsed on narrow screens

## 4. Real 404s and screens without content

- [x] 4.1 Prerendered `404.html`; `_redirects` lists app-only routes instead of `/*`
- [x] 4.2 Scan test: every non-prerendered route in `src/routes` has a `_redirects` line
- [x] 4.3 `noindex` on sign-in, register, password reset, profile, admin, team manager, report bug and not-found screens
- [x] 4.4 Ad slots only when the race list has loaded with at least one race (sidebar and in-list)

## 5. Sitemap and checks

- [x] 5.1 Generated, prerendered `sitemap.xml` with content pages, race pages and the prerendered news articles (`/news/<slug>`, from `add-skeleton-loaders`); remove `static/sitemap.xml`
- [x] 5.2 e2e with JavaScript disabled: race page content and JSON-LD, home intro, unknown address returns 404

## 6. Outside the repo (Tom)

Open when this change was archived; tracked in issue #226.

- [ ] 6.1 Release `development` to production (phase 2 prerendering and this change)
- [ ] 6.2 Search Console: submit the new sitemap, check that race pages get indexed
- [ ] 6.3 Content: fill race descriptions where possible, publish news regularly
- [ ] 6.4 Wait a few weeks of traffic and indexing, then in AdSense tick "I confirm I have fixed the issues" and click "Request review"

## 7. Close

- [x] 7.1 Archive this change in the last PR and sync the specs
