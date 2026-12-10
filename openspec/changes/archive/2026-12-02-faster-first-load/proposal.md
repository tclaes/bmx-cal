# Proposal

## Why

Issue #81: the calendar loads slowly on phones. Lighthouse mobile (3 runs each, 2026-12-02) gives a median performance score of 71 on both production (Svelte 4) and development (Svelte 5), so this is not a regression from #80. Largest Contentful Paint is 4.8–8.1 s: the first race title only appears once all app JavaScript has loaded. Our own share of that cost is avoidable:

- Every page preloads the xlsx/papaparse chunk (~90 KiB unused), which only the admin/team-manager file import needs.
- All 22 pages are bundled into the main script, so the calendar waits for admin, profile, guide and legal page code (~48 KiB unused).
- The Barlow fonts come from Google Fonts as render-blocking CSS (~840 ms on the mobile profile).

A Netlify-injected `stackbit-widget` script also blocked rendering for ~780 ms; it was removed from the site's snippet injection on 2026-12-02 (no code change).

## What Changes

- Load the file parsers only when a file is imported, and load xlsx and papaparse only for the file types that need them.
- Load each page's code when that page is opened. The calendar (`/`) stays in the main bundle so the first page does not wait for a second request.
- Self-host the Barlow and Barlow Condensed fonts (Barlow 400, 500 and 600, Barlow Condensed 600 and 700) and remove the Google Fonts stylesheet and preconnects. Barlow bold (700), used for body bold text, and the logo's 800 weight are not self-hosted, so the browser synthesizes them.
- Record the before/after Lighthouse numbers in the change.
- Not in this change (follow-ups under #81): deferring AdSense and Google Analytics, long-lived caching for `/assets/*`, the remaining CSS/audit fixes, and the Lighthouse CI budget.

## Capabilities

### New Capabilities

- `page-loading`: what a visitor's browser downloads to show a page — which code and fonts load up front and which load only when needed.

### Modified Capabilities

None.

## Impact

- `src/shared/DocumentUpload.svelte`, `src/shared/parsers/file-parser.ts`: lazy parser loading.
- `src/router/routes.ts`, `src/router/RouteOutlet.svelte`: route components become loaders; meta, access rules and prefix matching stay synchronous.
- `vite.config.ts`: drop the `utils` manual chunk so the parsers become separate lazy chunks.
- `index.html`, `src/app.css` or `src/styles/`: font loading; `package.json`: `@fontsource/barlow`, `@fontsource/barlow-condensed`.
- Unit tests for parsing and routing; mock E2E (which covers every page) checks that pages still render.
- No backend, data or user-visible behaviour change, apart from pages other than the calendar loading their code on first visit.
