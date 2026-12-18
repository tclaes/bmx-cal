# Design

## Context

Checked on `development` at 772a9d5 (2026-12-16).

- Svelte 5.60 (runes enforced in `svelte.config.js`), Vite 8.4, TypeScript 5.9.3, `@sveltejs/vite-plugin-svelte` 7.3.
- Routing: `src/router/` with navaid, a route table of 23 routes in `routes.ts` (lazy page loaders, access rule, sign-in fallback, meta), `RouteOutlet.svelte` (loads the page, reloads once after a chunk error, sets title/description/canonical, adds `noad` meta), `/privacy` redirects to `/privacy-policy`. 48 `navigate()` calls; `routeParams`/`currentRoute` read in `EventDetailPage`, `NewsArticlePage`, `Navigation`.
- Data: 14 services and 9 stores in `src/libs/core`, all running in the browser against Supabase.
- Auth: `src/data/supabase.ts` default client (localStorage, auto refresh); `AppLayout` sets `authStore` on mount and on auth changes.
- i18n: own store, nl/fr/en dictionaries, language from localStorage or `navigator.language`, no language in the URL.
- Service worker: `public/sw.js` (versioned cache, network-first navigations with `/index.html` as offline shell, cache-first assets, push and notification click). The `release-manifest` plugin writes `/version.json` and stamps the version into `sw.js`; the dev server serves a self-removing worker.
- Build plugins in `vite.config.ts`: `releaseManifest`, `devServiceWorker`, `analyticsTag` (fills or strips the GA block in `index.html`), `supabasePreconnect`.
- Hosting: Netlify static from `dist/`; `public/_redirects` (calendar feed proxy, SPA fallback to `/index.html`), `public/_headers` (no-cache for `index.html`, `sw.js`, `version.json`; immutable `/assets/*`).
- Tests: Vitest (98 files, jsdom), Playwright (20 specs) with mocked Supabase against the Vite dev server, Lighthouse CI, Sheriff with entry `src/main.ts`.
- SvelteKit on npm: `@sveltejs/kit` 3.5.3, `adapter-static` 4.0.1, `adapter-netlify` 7.1.1. SvelteKit 3 needs TypeScript 6 or 7, reads its config from the `sveltekit()` Vite plugin (no `svelte.config.js`), and offers `version` (`$app/env`) and `immutable`/`assets` (`$app/manifest`) to the service worker.

## Goals / Non-Goals

**Goals:** same behaviour as today after phase 1, verified by the existing specs and tests; real HTML for public content pages after phase 2; less custom infrastructure code; static hosting kept.

**Non-goals:** see the proposal.

## Decisions

### Adapter: `adapter-static` with a `200.html` fallback

Keeps the site fully static on Netlify (no functions, no cold starts, no extra cost) and Supabase as the only backend. Prerendered pages are written as HTML files; every other address is served by `200.html`, which boots the app in the browser. The Netlify fallback line becomes `/*  /200.html  200`, below the calendar feed proxy. Not `index.html`, so it cannot clash with the prerendered home page.

Alternative considered: `adapter-netlify`. Rejected for now: nothing in the app needs rendering on request, and it adds functions to run and pay for. It can be adopted later without redoing the routes.

### Rendering mode: SPA by default, prerender by opt-in

The root `+layout.ts` sets `ssr = false`, so phase 1 runs nothing on the server and behaves like today. Phase 2 sets `prerender = true` (and `ssr = true`) per content route, one route per PR, after its browser-only code is guarded.

### Routes

One folder per current route under `src/routes/`, e.g. `faq/+page.svelte` that renders `FaqPage` from `@features/guide`. Dynamic routes become `events/[id]` and `news/[slug]`. The page components stay in `src/features/`, so Sheriff's feature boundaries keep their meaning; `src/routes` becomes a module that may import features, like `src/router` today.

- `navigate(path)` → `goto(path)`; `routeParams` → `page.params` from `$app/state`; `currentRoute` → `page.url.pathname`.
- Page meta (title, description, canonical) moves from the route table into `<svelte:head>`: each `+page.svelte` renders `<PageMeta path="/faq" />`, which reads the page's texts under `meta` in the locales (keyed by path), so prerendered HTML carries it. `app.html` has no description or canonical link, and only `200.html` gets a default title, so a page never has two.
- `/privacy` → `/privacy-policy`: a redirect line in `_redirects` (works before JavaScript) and a `+page.ts` redirect for in-app navigation.
- Not found → `+error.svelte` rendering `NotFoundPage`; chunk load errors → SvelteKit's version handling plus the existing one-time reload helper.
- Page views: `afterNavigate` in the root layout calls `trackPageView`.
- `noad` meta: the same `shouldSuppressAds` check in the root layout's `<svelte:head>`.

### Language of prerendered pages (phase 2)

The `locale` store starts in Dutch (`PRERENDER_LOCALE`), so prerendered HTML is Dutch and a Dutch visitor's first browser render matches it. `src/hooks.client.ts` runs `locale.init()` before the first render (not in `AppLayout`'s `onMount`, which runs after the pages' own `onMount` and let pages read texts in the wrong language). For a visitor with another language, an inline script in `src/app.html` (same rule as `detectLocale()`; a scan test checks that it uses the same storage key, languages and prerender language) adds `lang-pending` to `<html>`, which hides the body until `AppLayout` has mounted; a 4-second CSS animation shows it anyway if the app never starts. So the visitor never sees the Dutch text change, and Dutch visitors and crawlers get the HTML at once. Titles and meta descriptions are translated (`meta` in the locales, keyed by path); `src/hooks.server.ts` gives the home title only to HTML without a page title (`200.html`), so a prerendered page never has two titles. The service worker precaches the prerendered pages (`prerendered` from `$app/manifest`) and keeps each under its own address; every other address is the shell, as before.

### Access rules stay in the browser

Auth lives in localStorage, so the server (or the prerenderer) never knows who is signed in. Guarded routes keep today's behaviour with a small `RequireAccess` component: while auth is loading it shows nothing, then it renders the page or the sign-in fallback at the same address. No `load` redirects.

### Data stays in services and stores

No `load` functions in phase 1. Phase 2 may add build-time `load` only for public, slowly changing data (news, tracks) and only with a browser refresh after hydration, because prerendered data is frozen until the next deploy.

### Home page race list

The home page's `+page.ts` has a build-time `load` that reads the public races with the anon key (the same query as `EventsService.getAllEvents()` for a signed-out visitor), so RLS keeps team and private events out of the HTML. The page renders the list in Dutch with the default filters. After the app starts, the events store loads the races again as today and replaces the baked list; signed-in users then also see their team events and saved stars. The baked list and the live list use the same markup, so the swap causes no layout shift when nothing changed.

If Supabase cannot be read at build time, the build logs a warning and prerenders the home page without races (the browser load still fills it), rather than failing the release.

The baked list is as fresh as the last deploy, and deploys only happen on release. A scheduled Netlify build (for example nightly, via a build hook) would keep it fresh; that is a possible follow-up, not part of this change.

### Build plugins

| Today | After |
| --- | --- |
| `analyticsTag` (`transformIndexHtml`) | GA block in `src/app.html`, filled from `VITE_GA_MEASUREMENT_ID` or removed by `transformPageChunk` in `src/hooks.server.ts` (runs at build time for `200.html` and prerendered pages) |
| `supabasePreconnect` | A placeholder comment in `app.html`, replaced with the preconnect by the same hook |
| `releaseManifest` | `version.json` emitted by a prerendered `src/routes/version.json/+server.ts`; the SW stamp is gone (SvelteKit's `version` is set to the release version via the `version.name` option) |
| `devServiceWorker` | Kept as a dev-only Vite plugin until no developer machine has the old worker, then removed |

Env vars keep their `VITE_*` names (Tom's decision) and code keeps reading `import.meta.env`. SvelteKit 3 has no option for the public env prefix, so `%sveltekit.env.VITE_*%` is not available in `app.html`; the server hook fills those values instead (Vite inlines `import.meta.env.VITE_*` there too).

Path aliases (`@features`, `@core`, …) stay in Vite's `resolve.alias` and `tsconfig.json` `paths`: the `alias` option of `sveltekit()` is deprecated in SvelteKit 3 in favour of subpath imports, which would rename every import. `tsconfig.json` does not extend `$app/tsconfig`, because Sheriff follows `extends` and would take `node_modules/$app` as the project root; it repeats the few options that config adds.

### Service worker and handover

`src/service-worker.ts` keeps today's strategy: network-first navigations, cache-first hashed files, never cache `/version.json` or `/calendar.ics`, plus the push and notification click handlers unchanged. The offline shell becomes `/200.html`; prerendered pages are precached and kept under their own address, so they open offline; every other address gets the shell. The cache name uses `version` from `$app/env`.

Handover (changed during phase 1): push subscriptions belong to the service worker registration, and the push service does not re-subscribe on its own, so a new registration would silently end push for every installed app. The registration therefore stays at `/sw.js`. `/sw.js` is a prerendered endpoint (`src/routes/sw.js/+server.ts`) whose whole body is `importScripts('/service-worker.js?v=<version>')`: browsers update the worker in place (the version makes `/sw.js` byte-different per release, and imported scripts are checked for changes too), the new worker deletes the old caches on activate, and the subscription is kept. SvelteKit's own registration is off (`serviceWorker.register: false`); `src/hooks.client.ts` registers `/sw.js` as `main.ts` did. The dev server still answers `/sw.js` with the self-removing worker. This is checked on a real Android phone and iPhone with an installed app before release (the 3-day push test plan).

### Tests

- Vitest: services, stores and most component tests stay. Router tests (`route-outlet`, `nav-link`, `chunk-reload`, `my-events-page`, `event-detail`) are rewritten; `$app/*` imports get mocks in `src/tests/setup.ts`.
- Playwright: Supabase stays mocked in the browser. The web server becomes `vite build && vite preview` so prerendered HTML and the fallback are tested as deployed. New scenarios check that prerendered pages contain their content without JavaScript.
- Lighthouse CI points at the built home page as before.
- Sheriff: new entry file `src/hooks.client.ts` (app start: feature flags, update checks, service worker registration) and a `routes` tag; `docs/architecture.md` updated.

### Delivery

Phase 1 is one switch: the two routers cannot share the site, and a feature flag cannot choose a router. It is built on a branch from `development`, kept up to date, and merged when all gates pass, then released on its own (no other features in that release) so a rollback in Netlify is clean. Phase 2 is a series of small PRs, one route each.

## Risks / Trade-offs

- **Installed PWAs stuck on the old shell** if the handover worker is wrong → tested handover, the self-removing `/sw.js`, and the mandatory update policy as a fallback.
- **Push subscriptions lost** on the new registration → re-subscribe on start; verify with the push test plan before release.
- **Hydration flashes** on prerendered pages that depend on language, sign-in or consent → placeholders, and no signed-in content in prerendered HTML.
- **Dutch-only prerendered HTML** until URLs carry the language (follow-up); French and English visitors wait for the app to start, as before the migration, instead of seeing a switch.
- **Stale race list in the home HTML** between deploys (changed dates, cancellations) → the browser refresh replaces it within a second for real visitors; crawlers may index old data until the next deploy.
- **Merge conflicts** with open work touching `AppLayout`, routing or the service worker (#186, #188, #184) → start after they land.
- **TypeScript 6/7** may break typings in tooling (typescript-eslint, svelte-check, Sheriff) → separate prerequisite PR.

## Migration Plan

1. Prerequisite PR: TypeScript 6 or 7, all gates green.
2. Phase 1 branch, merged into `development` when parity is verified (existing e2e, unit tests, manual PWA and push checks on a deploy preview).
3. Release phase 1 alone. Rollback: publish the previous Netlify deploy; the handover `/sw.js` keeps working in both directions.
4. Phase 2 PRs, one prerendered route each, each with a no-JavaScript e2e check.
5. Archive this change with the last phase 2 PR.

## Open Questions

All answered by Tom on 2026-12-16:

1. **Scope:** decided (Tom, 2026-12-16): phases 1 and 2 only; language URLs get their own follow-up change.
2. **Language of prerendered HTML:** decided (Tom, 2026-12-16): Dutch (`<html lang="nl">`); visitors with another language see the page switch after load.
3. **Home page:** decided (Tom, 2026-12-16): bake the public race list into the prerendered HTML at build time and refresh it in the browser after load (see "Home page race list").
4. **Env var names:** decided (Tom, 2026-12-16): keep `VITE_*`; no change to Netlify settings, `.env` files or `SECRETS_SCAN_OMIT_KEYS`.
5. **Timing:** decided (Tom, 2026-12-16): start after the open PRs #186, #188 and #184 have landed.
