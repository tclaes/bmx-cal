# Tasks

Start after `migrate-to-sveltekit` is archived (2.6 home list merged). One PR per section where possible.

## 1. Race pages in the HTML

- [ ] 1.1 Build-time race queries (ids for `entries()`, one race with type and location, related lists) with the anon key and a timeout; warn and return none when Supabase is unreachable
- [ ] 1.2 `src/routes/events/[id]/+page.ts`: `prerender = 'auto'`, `ssr = true`, `entries()`, `load`; guard browser-only code in `EventDetailPage`
- [ ] 1.3 Browser reload of the race after start (save star, edit action) without layout shift
- [ ] 1.4 Title, meta description, canonical and `SportsEvent` JSON-LD
- [ ] 1.5 Not-found race: `noindex`

## 2. Richer race pages

- [ ] 2.1 Race type explanation (locale texts nl/fr/en, based on the guide)
- [ ] 2.2 Track block with address, map link and link to `/tracks`
- [ ] 2.3 "More at this track" and "Next races of this type" (5 each, upcoming, public)
- [ ] 2.4 Generated summary sentence when the description is empty

## 3. Home intro

- [ ] 3.1 Intro block above the list (`calendar.intro`, nl/fr/en), links to guide, tracks, subscribe; collapsed on narrow screens

## 4. Real 404s and screens without content

- [ ] 4.1 Prerendered `404.html`; `_redirects` lists app-only routes instead of `/*`
- [ ] 4.2 Scan test: every non-prerendered route in `src/routes` has a `_redirects` line
- [ ] 4.3 `noindex` on sign-in, register, password reset, profile, admin, team manager, report bug and not-found screens
- [ ] 4.4 Ad slots only when the race list has loaded with at least one race (sidebar and in-list)

## 5. Freshness and sitemap

- [ ] 5.1 Generated, prerendered `sitemap.xml` with content pages and race pages; remove `static/sitemap.xml`
- [ ] 5.2 `scheduled-deploy.yml` calling the Netlify build hook daily on `master`; document the secret in `docs/deploy.md`
- [ ] 5.3 e2e with JavaScript disabled: race page content and JSON-LD, home intro, unknown address returns 404

## 6. Outside the repo (Tom)

- [ ] 6.1 Release `development` to production (phase 2 prerendering and this change)
- [ ] 6.2 Add `NETLIFY_BUILD_HOOK_URL` (Netlify build hook for `master`) as a GitHub Actions secret
- [ ] 6.3 Search Console: submit the new sitemap, check that race pages get indexed
- [ ] 6.4 Content: fill race descriptions where possible, publish news regularly
- [ ] 6.5 Wait a few weeks of traffic and indexing, then in AdSense tick "I confirm I have fixed the issues" and click "Request review"

## 7. Close

- [ ] 7.1 Archive this change in the last PR and sync the specs
