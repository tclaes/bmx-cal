# Design

## Context

See proposal.md - Why. Today `src/router/routes.ts` statically imports all 22 page components and `RouteOutlet.svelte` renders `route.component` (or `route.fallback` when access fails) with `<svelte:component>`. `src/router/index.ts` registers each route path with navaid; `findRoute`, `isAccessGranted` and `shouldSuppressAds` are synchronous and used by tests. `DocumentUpload.svelte` (used by the admin and team-manager dashboards) statically imports `parseFile` and `getSupportedFileTypes` from `src/shared/parsers/file-parser.ts`, which statically imports every parser. `vite.config.ts` forces `papaparse` and `xlsx` into a `utils` manual chunk, which Vite then preloads from the entry. Fonts come from a Google Fonts stylesheet in `index.html` (Barlow 400/500/600, Barlow Condensed 600/700, `display=swap`).

## Goals / Non-Goals

**Goals:**
- Initial load of `/` contains the app shell, the calendar page and shared code only.
- No third-party request is needed to render text.
- Behaviour, page titles/meta, access rules and ad suppression stay the same.

**Non-Goals:**
- AdSense/GA deferral, asset caching, CSS trimming and the Lighthouse CI budget (later #81 changes).
- Changing the router library or URL structure.

## Decisions

**Routes carry a loader, not a component.** `RouteDefinition.component` becomes `load: () => Promise<{ default: Component }>` (and `fallback` becomes `loadFallback`), written as `() => import('…')`. Everything else on the route (path, access, meta, prefix) stays static, so `findRoute`, navaid registration and meta updates remain synchronous. `RouteOutlet` resolves the loader for the matched route and renders the result; while a page loads it keeps showing nothing new rather than a spinner, since chunks are small. Alternative: a generic lazy wrapper component per route. Rejected: more indirection for the same result.

**A failed chunk reloads once, then asks the visitor.** A page whose chunk fails to load (usually an open tab after a deploy, when old chunk names are gone) triggers one full reload of the same URL; a session-storage marker per path prevents a reload loop. The marker is removed only once the route's own page has loaded, not when a sign-in fallback loads in its place, so a later deploy in the same tab still gets its one reload. If it fails again, the outlet shows a translated "could not load this page" message with a reload button instead of a blank page.

**The calendar stays eager.** `/` is the landing page and LCP target; making it lazy would add a request between the main script and the first race row. Its loader returns the statically imported module (`() => Promise.resolve(CalendarModule)`), so every route has the same shape.

**Ignore stale loads.** If a visitor navigates again before a page's code arrives, the outlet only renders the result for the route that is still current (compare a load token), so a slow chunk cannot overwrite a newer page.

**Parsers load per file type.** `DocumentUpload` imports `parseFile` with `await import()` when a file is parsed. `file-parser.ts` imports each parser with `await import()` inside its `switch`, so a CSV import never loads xlsx. `getSupportedFileTypes` (a static list used for the file input's `accept`) moves to a small module without parser imports, so the component can still use it synchronously. The `utils` manual chunk is removed from `vite.config.ts` so Vite creates separate lazy chunks for `papaparse` and `xlsx` instead of preloading one shared chunk.

**Self-host fonts with Fontsource.** Add `@fontsource/barlow` (400, 500, 600) and `@fontsource/barlow-condensed` (600, 700) and import those CSS files from the app's styles. They keep `font-display: swap` and per-subset `unicode-range`, so the browser fetches only the subsets a page uses, from our origin. Remove the Google Fonts `<link>` and both preconnects from `index.html`. Alternative: download the woff2 files into `public/`. Rejected: no versioning and manual subset handling. The weights stay exactly the ones loaded today, so text looks the same.

**Measure the same way before and after.** Lighthouse 13.7.0 mobile preset, 3 runs, median, against the Netlify development deploy. The baseline (71, LCP 4.8–8.1 s) was taken with the stackbit snippet still present, so the after-measurement is compared with that and the snippet removal is reported separately.

## Risks / Trade-offs

- [A page's first visit now waits for its chunk] → Chunks are a few KiB; on fast networks the delay is not visible. Mock E2E navigates through every page and checks headings.
- [Chunk names change on every build; an open tab after a deploy may request a chunk that no longer exists] → The existing update check (`/version.json`) already prompts reloads after a release; a failed page load falls back to a full page reload to the same URL.
- [Unit tests that render pages through the router expect synchronous rendering] → Tests that need it await the loader (`findRoute(...).load()`); route-shape tests keep working.
- [Fontsource CSS adds font files to our deploy] → Only the five weights are imported, and woff2 subsets download on demand.

## Migration Plan

Merge into `development`, check the development deploy with Lighthouse, then it ships with the next release. Rollback is reverting the PR.
