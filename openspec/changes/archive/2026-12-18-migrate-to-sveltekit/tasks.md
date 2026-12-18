# Tasks

## 0. Prerequisite (own PR)

- [x] 0.1 TypeScript 6 or 7; typescript-eslint, svelte-check, Sheriff and all gates green

## 1. Phase 1: SvelteKit in SPA mode (one branch, released alone)

- [x] 1.1 Add `@sveltejs/kit` 3 and `@sveltejs/adapter-static` (`fallback: '200.html'`); move config into `sveltekit()` in `vite.config.ts` (aliases stay in Vite's `resolve.alias`, see design); remove `svelte.config.js` (runes option moves along)
- [x] 1.2 `src/app.html` from `index.html` (meta, JSON-LD, consent defaults, GA block, AdSense meta); preconnect and GA handling as in the design
- [x] 1.3 Root `+layout.ts` (`ssr = false`) and `+layout.svelte` from `AppLayout` (locale init, auth listener, prompts, consent, `noad` meta, page views in `afterNavigate`)
- [x] 1.4 One route folder per current route rendering the existing page component, with `<svelte:head>` meta (`PageMeta`); `events/[id]`, `news/[slug]`
- [x] 1.5 `RequireAccess` component for admin, team-manager and authenticated routes (sign-in fallback at the same address)
- [x] 1.6 Replace `navigate()` with `goto()`, `routeParams`/`currentRoute` with `page` from `$app/state`; remove navaid and `src/router/` (move `NotFoundPage`, `PageLoadError`, `shouldSuppressAds`, `isAccessGranted` to their new homes)
- [x] 1.7 `+error.svelte` with the not-found page; chunk error reload kept
- [x] 1.8 `/privacy` redirect in `_redirects` and in the app
- [x] 1.9 `version.json` as prerendered endpoint; SvelteKit `version.name` = release version; update checks unchanged
- [x] 1.10 `src/service-worker/` with today's strategies and push handlers; offline shell `/200.html`; registration kept at `/sw.js` (prerendered loader for `/service-worker.js`, see design) from `src/hooks.client.ts`
- [x] 1.11 `public/` → `static/`; `_redirects` fallback to `/200.html` below the feed proxy; `_headers` for `/_app/immutable/*`, HTML, worker and `version.json`; `netlify.toml` publish `build`
- [x] 1.12 Unit tests: rewrite router-related tests, mock `$app/*` in the setup file, all green
- [x] 1.13 e2e: web server on the built site (`vite preview`), all specs green on chromium and mobile
- [x] 1.14 Sheriff entry and `routes` tag, ESLint boundary rule, `npm run check`, stylelint, Lighthouse ≥ 90
- [x] 1.15 Docs: `architecture.md`, `deploy.md`, `test-env.md`, `coding-styles.md`, AGENTS.md, openspec config context
- [ ] 1.16 Deploy preview checks by Tom: install the PWA from the old release, update to the preview, push still arrives (push test plan), offline open, update prompt, consent and GA, `/calendar.ics`

## 2. Phase 2: prerender public pages (one PR per route)

- [x] 2.1 Guard browser-only code (`window`, `document`, `navigator`, `localStorage`) in the layout, stores and the pages below so they render at build time
- [x] 2.1a Service worker: cache prerendered pages per address (precached from `$app/manifest`) and fall back to `/200.html` offline (phase 1 caches only the shell, as before)
- [x] 2.2 Prerender in Dutch (`lang="nl"`), switch to the visitor's language after start without layout shift
- [x] 2.3 Prerender `/guide`, `/faq`, `/race-day`, `/tracks`
- [x] 2.4 Prerender `/about`, `/privacy-policy`, `/terms`
- [x] 2.5 Prerender `/news` (list in the HTML, refreshed in the browser)
- [x] 2.6 Prerender `/` with the public race list from a build-time `load` (anon key, default filters, Dutch), replaced by the live list after start; build warning and empty list when Supabase is unreachable
- [x] 2.7 e2e per route: content, title and description present with JavaScript disabled; no signed-in content in the HTML (`e2e/specs/prerendered-pages.spec.ts`)
- [x] 2.8 Sitemap and canonical check; Lighthouse ≥ 90 (`/news` added to the static sitemap and a scan test keeps every prerendered page in it; a generated sitemap is part of the follow-up change `qualify-for-adsense`; local Lighthouse 0.97 to 1.0)

## 3. Close

- [x] 3.1 Archive this change in the last phase 2 PR and sync the specs
- [x] 3.2 Open the follow-up issue for language URLs (`/nl/`, `/fr/`, hreflang): #225
