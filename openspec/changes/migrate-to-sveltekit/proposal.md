# Proposal

## Why

BMX Kalender is a client-only single-page app: every address serves the same empty `index.html`, and the title, description and content of a page only appear after JavaScript has run and Supabase has answered. Search engines and the AdSense crawler see little of the content pages (guide, FAQ, race day, tracks, about, news, legal), which matters now that the site wants to earn from ads (`show-ads-on-home`). The router (navaid plus `RouteOutlet`), the service worker and four custom Vite plugins are hand-written code the project maintains on its own.

SvelteKit is the official framework for Svelte. It can serve chosen pages as ready-made HTML (prerendering) while the rest of the app stays a single-page app on the same static Netlify site.

Tracks GitHub issue 196.

## What Changes

- **Prerequisite (own PR):** TypeScript 5.9 to 6 or 7, which SvelteKit 3 requires.
- **Phase 1, parity:** move to SvelteKit 3 with `@sveltejs/adapter-static` and a `200.html` fallback on the existing Netlify site.
  - One folder under `src/routes/` per current route; each `+page.svelte` renders today's page component, so features keep their code.
  - navaid, `src/router/` and `RouteOutlet` are replaced by SvelteKit routing (`goto`, `page.params`, `+error.svelte`, `afterNavigate` for page views). Access rules keep showing the sign-in page at the same address.
  - `index.html` becomes `src/app.html`; the Vite plugins for the GA tag, Supabase preconnect, release manifest and dev service worker are replaced or reworked for SvelteKit.
  - `public/sw.js` becomes `src/service-worker.ts`, with a release that hands over cleanly from the installed worker and keeps push subscriptions working.
  - `public/` becomes `static/` (`_redirects`, `_headers`, manifest, icons, `ads.txt`); Netlify publishes `build/`.
  - Unit tests, e2e tests, Sheriff boundaries and docs follow the new structure.
- **Phase 2, prerender:** the public content pages and the home page (with the public race list as of the build, refreshed in the browser) are prerendered to HTML at build time, with their title, description and canonical link in the HTML. Browser-only code in those pages waits for the browser.
- Auth stays in the browser (supabase-js with localStorage). `/calendar.ics` stays the Supabase edge function behind the Netlify proxy.

## Capabilities

### New Capabilities

- `prerendered-pages`: which pages are served as HTML at build time and what that HTML contains.
- `offline-app`: the service worker's offline shell, caching and handover between releases.

### Modified Capabilities

- `page-loading`: hashed build files live under SvelteKit's immutable folder instead of `/assets/`; the no-cache files change with the new output.

All other capabilities (navigation, language switch, app updates, analytics, ads consent, calendar feed, sign-in, my calendar) keep their behaviour. Their existing specs are the acceptance tests for phase 1.

## Non-goals

- Language in the URL (`/nl/…`, `/fr/…`, hreflang, localized sitemap): a follow-up change. Until then prerendered HTML is in Dutch.
- Server-side rendering on Netlify Functions (`adapter-netlify`), such as event pages with link previews.
- Moving sessions to cookies (`@supabase/ssr`) or any signed-in content on the server.
- Moving the calendar feed or other edge functions into SvelteKit endpoints.
- Visual or functional changes to pages.
