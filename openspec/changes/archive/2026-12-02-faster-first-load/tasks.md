# Tasks

## 1. File parsers

- [x] 1.1 Move `getSupportedFileTypes` into a module with no parser imports and make `file-parser.ts` import each parser with `await import()` per file type; verify the existing parser unit tests pass and a new test shows a CSV parse does not import the Excel parser
  - There were no parser unit tests; added `src/tests/file-parser.test.ts` (CSV loads only the CSV parser, xlsx/xls load the Excel parser, unsupported types throw, the accepted-types list).
- [x] 1.2 Make `DocumentUpload.svelte` import `parseFile` on demand and remove the `utils` manual chunk from `vite.config.ts`; verify `npm run build` emits separate lazy chunks for `papaparse` and `xlsx`, `dist/index.html` no longer preloads them, and the mock E2E CSV import specs pass
  - Build: `csv-parser` (7.4 KB gz, with papaparse) and `excel-parser` (112 KB gz, with xlsx) are lazy chunks; `dist/index.html` preloads only `vendor`. Admin and team-manager E2E specs: 16 passed.

## 2. Route code splitting

- [x] 2.1 Change `RouteDefinition` to `load` / `loadFallback` loaders with `() => import(...)` for every page except the calendar, which stays statically imported; verify `npm run check` passes and the route unit tests (`findRoute`, access, ad suppression) pass
  - 21 pages and 3 fallbacks are `() => import(...)` loaders; the calendar's loader returns its static import. `npm run check`: 0 errors, 0 warnings; `event-detail` route tests pass.
- [x] 2.2 Make `RouteOutlet.svelte` resolve the loader, render only the result for the still-current route, and reload the page if a chunk fails to load; add unit tests for the stale-load and fallback cases and verify they pass
  - Added `src/router/page-loader.ts` (reload once per path on a failed chunk, then rethrow) and `PageLoadError.svelte` (translated message and reload button, nl/fr/en), shown when a page still fails after that reload. The outlet swaps page and route key together only after the new page loads, so the previous page never remounts under the new route. Tests: `route-outlet.test.ts` (load, stale load ignored, access fallback then page after sign-in, unknown route, load failure) and `page-loader.test.ts`.
- [x] 2.3 Verify with `npm run build` that the entry chunk no longer contains the other pages (each page has its own chunk) and that the mock E2E suite, which opens every page, passes
  - Every page except the calendar is its own chunk; Svelte's runtime moves to a shared `legacy` chunk. First-load JS, gzipped, built with dummy Supabase env (without env the minifier strips most of the app, so those builds are not comparable): ~300 KB on development, 188 KB with lazy parsers only, 150 KB with route splitting. Mock E2E: 116 passed.

## 3. Fonts

- [x] 3.1 Add `@fontsource/barlow` (400, 500, 600) and `@fontsource/barlow-condensed` (600, 700), import them from the app styles, and remove the Google Fonts link and preconnects from `index.html`; verify the built page makes no request to `fonts.googleapis.com` or `fonts.gstatic.com` and headings and body text still render in Barlow
  - Imported in `src/main.ts`. Production build served with `vite preview`: no `fonts.googleapis.com`/`fonts.gstatic.com` requests; the five weights load from `/assets/` (latin subset only), and headings compute to Barlow Condensed.
- [x] 3.2 Document the font setup where the styles are documented (`docs/coding-styles.md` or `docs/architecture.md`); verify the doc names the packages and weights
  - Documented in `docs/architecture.md` (Styling), which is where the style tokens are described; `docs/coding-styles.md` covers code conventions only. The Routing section there now also describes the route loaders and the reload fallback.

## 4. Integration

- [x] 4.1 Run `npm run check`, `npm run sheriff`, `npm run stylelint`, `npm test` and `npm run test:e2e:mock`; verify all pass, recording any flaky failure and its rerun here
  - check 0 errors/0 warnings, sheriff and eslint clean, stylelint clean, unit 650 passed / 5 skipped, mock E2E 116 passed; no flaky failures.
- [x] 4.2 Open the PR against `development` and verify CI passes
  - PR #82: Test, E2E (mocked Supabase), Playwright against local Supabase, CodeQL and Analyze passed on ded8276.

## Workflow follow-up

- Archive the change in the same PR before merging (`/opsx:archive`).
- After merging, run Lighthouse 13.7.0 mobile 3 times on the development deploy and post the median score and LCP on #81, next to the baseline (median 71, LCP 4.8–8.1 s, measured with the stackbit snippet still present).
