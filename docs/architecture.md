## Architecture

### Module Boundaries (Sheriff)

Sheriff enforces import boundaries between modules, so features stay independent and there are no circular dependencies. `sheriff.config.ts` is the source of truth: it tags each module folder and lists, per tag, which tags it may import. The summary below follows it; when the two disagree, the config wins.

| Module (tag) | Folder | May import |
| --- | --- | --- |
| Features (`about`, `admin`, `auth`, `bug-report`, `calendar`, `guide`, `legal`, `my-events`, `news`, `profile`, `team-manager`) | `src/features/<name>` | `ui`, `shared`, `services`, `stores`, `data`, `types`, `i18n` |
| `layout` | `src/layout` | `shared`, `ui`, `services`, `stores`, `types`, `config`, `i18n` |
| `shared` | `src/shared` (incl. `utils/`, `parsers/`) | `shared`, `ui`, `stores`, `services`, `data`, `types`, `i18n`, `config` |
| `ui` | `src/libs/ui` | `types`, `shared` |
| `services` | `src/libs/core/services` | `data`, `types` |
| `stores` | `src/libs/core/stores` | `services`, `shared`, `types`, `data`, `config` |
| `data` | `src/data` | `types` |
| `routes` | `src/routes` | `layout`, `shared`, `types`, `config`, `services`, `i18n`, and every feature (one folder per page) |
| `config` | `src/config` | `types`, `i18n` (type-only: link types and translation keys) |
| `types`, `i18n` | `src/types`, `src/i18n` | nothing |
| root (`src/hooks.client.ts`, `src/hooks.server.ts`, `src/params.ts`) | | `stores`, `shared`, `layout`, `i18n` |

Exceptions recorded in the config:

- `admin` may also import `bug-report` and `team-manager` (the dashboard embeds the bug reports and `TeamMemberManager`).
- `profile` may also import `config`.
- Features do not import each other otherwise.

Sheriff starts at `src/hooks.client.ts`. It cannot resolve `.svelte` files, so it skips imports of them. The local ESLint rule `local/svelte-boundaries` (`eslint-rules/svelte-boundaries.js`) applies the same `depRules` to those imports. Run `npm run sheriff` (Sheriff plus ESLint) to verify both.

Feature code may import SvelteKit's `$app/*` modules (`goto` from `$app/navigation`, `page` from `$app/state`); they are not a Sheriff module. `tsconfig.json` repeats what SvelteKit's generated `$app/tsconfig` adds (`types`, `rootDirs`, `lib`) instead of extending it, because Sheriff follows `extends` and would then take `node_modules/$app` as the project root. SvelteKit prints a one-time `tsconfig_extends_missing` warning about this after `tsconfig.json` changes; it is expected. `src/service-worker/tsconfig.json` does the same with the worker's types.

### Design Principles

- **Smart/Dumb Components** - Smart components know about the app (stores, services, navigation, access) and live in `src/features/` and `src/layout/`. Dumb components only render what they get as props and emit events; the shared ones live in `src/libs/ui/`, which may import only `types` and `shared`. See "Split smart and dumb components" in `docs/coding-styles.md` for the full rule and an example.
- **Single Responsibility** - Each file has one clear purpose; things that change together belong together.
- **KISS** - Simple, readable code over clever abstractions.

### Directory Structure

```
src/
├── app.html                 # Page template (meta, JSON-LD, consent defaults, GA block); SvelteKit fills it
├── hooks.client.ts          # App start in the browser: feature flags, update checks, service worker
├── hooks.server.ts          # Build time only: fills the GA block, the Supabase preconnect and the page's language in the HTML
├── params.ts                # Route parameter matchers: the language prefix (fr, en)
├── app.css                  # Global styles; imports src/styles/
├── routes/                  # SvelteKit routes: one folder per page, +layout.svelte (fonts, AppLayout),
│                            # +error.svelte, /privacy redirect, prerendered content pages, /version.json and /sw.js
├── service-worker/          # The service worker (caching, push), built as /service-worker.js
├── features/                # Feature modules (smart components), one Sheriff tag each
│   ├── about/              # About and get-in-touch pages
│   ├── admin/              # Admin dashboard, login, bug reports panel, feature flags panel
│   ├── auth/               # Login, register, forgot/reset password pages
│   ├── bug-report/         # Bug report form and service
│   ├── calendar/           # Calendar view, race rows, filters, event detail and editor, export
│   ├── guide/              # Guide, FAQ, race-day checklist, tracks pages
│   ├── legal/              # Privacy policy and terms pages
│   ├── my-events/          # Personal calendar builder, saved calendars, selection bar
│   ├── news/               # News list and article pages
│   ├── profile/            # User profile page
│   └── team-manager/       # Team manager dashboard, team member manager
│
├── layout/                  # App shell (smart): AppLayout, Navigation, MobileMenu, NavLink,
│                            # LanguageSwitcher, LanguageSuggestion, Footer, CookieBanner, InstallPrompt, UpdatePrompt, UpdateRequired,
│                            # RequireAccess, PageMeta, NotFoundPage, PageLoadError, view transitions
│
├── libs/                    # Reusable libraries
│   ├── ui/                 # Dumb/presentational components (Button, Input, Modal, MenuButton, RaceRow, etc.)
│   └── core/               # App-wide services and stores
│       ├── services/       # Business logic (auth, events, import, calendar, team, selection, news,
│       │                   # feature flags, notification preferences, push, release)
│       └── stores/         # Svelte stores (see State Management)
│
├── shared/                  # Shared code across features
│   ├── DocumentUpload.svelte   # Event import entry point (admin and team-manager dashboards)
│   ├── import/             # Event import steps, ImportSession (state and actions) and its pure logic
│   ├── LocationPicker.svelte
│   ├── parsers/            # File import parsers (CSV, Excel, iCal, PDF, image), row mapper; see docs/file-import.md
│   └── utils/              # Utilities (analytics, Google consent, the own analytics cookie choice and ad gate helpers, third-party script loading, nav active state,
│                           # iCal export, permissions, dates, chunk reload, version checker, etc.)
│
├── data/                    # Supabase client and data layer
├── types/                   # TypeScript type definitions (incl. generated database types and link types)
├── i18n/                    # Internationalization (EN/NL/FR locales)
├── config/                  # Static app config: release definition (release.json → APP_VERSION, /version.json;
│                            # see docs/releases.md), nav and footer links, page titles and descriptions,
│                            # third-party script URLs
├── styles/                  # CSS system (palette, colors, variables, reset, layout, utilities)
├── tests/                   # Vitest unit and component tests, fixtures and stubs
└── assets/                  # Static assets (PDF calendar)
```

### State Management

Svelte stores in `src/libs/core/stores/` hold global state:

- **authStore** (`auth.store.ts`) - Current user, authentication state, role
- **eventsStore** (`events.store.ts`) - Events list, event types, loading state
- **filtersStore** (`filters.store.ts`) - Active filters (type, date range, search, team)
- **importStore** (`import.store.ts`) - Upload progress, import history
- **selectedEventIds** and helpers (`selection.store.ts`) - User's selected events for the personal calendar
- **updateStore**, **installPromptStore** (`pwa.store.ts`) - App update checks and the PWA install prompt
- **homeAdSlots** (`ads.store.ts`) - The AdSense unit id per home page position, empty where no ad may show (see `docs/ads.md`)
- **featureFlagsStore** (`feature-flags.store.ts`) - Feature flags, read with `featureEnabled(key)` / `isFeatureEnabled(key)`
- **notificationPrefStore** (`notification-preference.store.ts`) - The user's notification preferences, such as preferred event types

### Routing

SvelteKit, with `@sveltejs/adapter-static`. The root `src/routes/+layout.ts` sets `ssr = false`, so pages render in the browser by default. The build writes `build/200.html`, which starts the app on the pages that only exist there. `static/_redirects` has one line per such page (`redirects.scan.test.ts` keeps the list complete); any other address without a file gets `build/404.html` (`src/routes/404`) with status 404. Configuration is in the `sveltekit()` plugin in `vite.config.ts` (there is no `svelte.config.js`).

Public content pages are prerendered: their `+page.ts` sets `prerender = true` and `ssr = true`, and the build writes them as HTML files (`build/faq.html`), so crawlers and the first paint get the real content. Now `/` (`build/index.html`), `/guide`, `/faq`, `/race-day`, `/tracks`, `/about`, `/privacy-policy`, `/terms` and `/news`, plus `/404`, `/sitemap.xml`, `/version.json` and `/sw.js`. The legal texts exist in English only and carry `lang="en"`. Rules for a prerendered page:

- **One address per language.** The content pages, the home page and the news have one address per language: Dutch without a prefix (`/faq`), French and English with one (`/fr/faq`, `/en/faq`), each prerendered in its language. See "Language in the URL" below. The legal pages have one address; their HTML is Dutch around the English text, and a script in `src/app.html` hides it (`lang-pending`) for a visitor with another language until `AppLayout` has started, so the text never visibly changes.
- **Nothing visitor-specific in the HTML.** No sign-in state, saved races, consent or ads: these come from the browser after start. Browser-only code (`window`, `document`, `localStorage`) stays in `onMount`, effects or event handlers, never in a component's script body or a store's start.
- **Meta.** The page renders `<PageMeta path="/x" />`, its path has translated texts under `meta` in each locale, and it is listed in `CONTENT_PAGES` (`src/routes/sitemap.ts`), from which the build writes `sitemap.xml`, in every language a page has, together with every news article and race it has a page for (`page-meta.scan.test.ts` checks all three).
- **Build-time data.** Public data that changes slowly is read at build time in a `+page.server.ts` `load` (with the anon key, a timeout, and an empty result plus a warning when the database can't be reached), then loaded again in the browser, so the page never keeps showing build-time data. `/news` does this for the article list, and `/` for the upcoming public races and the race types: `CalendarView` seeds the empty events store with them (`eventsStore.seed`), and `EventList` keeps them on screen while the current list loads, or if that fails, instead of a spinner or an error. Team events stay out because the build reads with the anon key (RLS).
- **Pages per item.** `/news/<slug>` is prerendered for every article published at build time (`prerender = 'auto'` with `entries()`, so an article published later still opens through `200.html`, and a build without articles does not fail). Its universal `load` reads the article only while building, through SvelteKit's `fetch`, so the response is stored in the HTML; when the browser starts on that page, `load` reads it again from there without a request. Any other load returns at once and the page reads the article itself with a placeholder, because SvelteKit renders a page only once its `load` is done. An article the build cannot read (or no longer finds) gets no page: `load` throws 503/404 and `prerender.handleHttpError` in `vite.config.ts` only warns for `/news/` and `/events/` addresses, so that article opens through `200.html` instead of a page with only the placeholder.
- **Race pages.** `/events/<id>` works the same way for every public race from 12 months before the build onwards. All of them come from one database read (`racesOfTheBuild`, `src/routes/build-races.ts`): the page's `load` fetches `/events/<id>/race.json`, an endpoint only the build calls, which holds the race and the related races shown under it. In the browser the page shows that race at once, reads it and the upcoming races again, and keeps the built one if that fails. The page also has the race as `SportsEvent` structured data (`RaceStructuredData.svelte`). Only a release rebuilds these pages. The service worker does not precache them; it keeps the ones a visitor opened.
- **Tests.** Each page gets a no-JavaScript check in `e2e/specs/prerendered-pages.spec.ts`. The mocked suite builds through `e2e/build-with-backend.ts`, which serves the public data in `e2e/fixtures/build-data.ts` to the build.

**Loading states.** Content of a known shape that still loads in the browser shows placeholders instead of a spinner: `Skeleton` shapes (`src/libs/ui/Skeleton.svelte`) in the size of the real content, inside a region with `aria-busy="true"`, and one `LoadingStatus` that stays on the page and says "Loading" only while loading. The race page, news article, My races and the saved calendars do this. Each has one skeleton component next to its page (`EventDetailSkeleton`, `NewsArticleSkeleton`, `MyEventsSkeleton`, `SavedCalendarsSkeleton`) that holds the whole placeholder, its `aria-busy` region and its own sizes; the page's loading branch renders only that component. Admin and team manager pages, button busy states and the document import keep `LoadingSpinner`.

**Language in the URL.** `src/i18n/paths.ts` says which pages have an address per language (`LOCALIZED_PATH`) and converts between them; their routes are in `src/routes/[[lang=lang]]/` (the `lang` matcher is in `src/params.ts`). Rules:

- **The address decides.** On these pages the interface is in the language of the address: `AppLayout` sets the `locale` store from it, while building and on every navigation. On any other page (sign-in, profile, races, legal) the current language stays, and a direct visit uses the visitor's own (saved, else browser language).
- **Links use `$localHref('/faq')`** (from `src/i18n`), also in `goto()`, so a visitor stays in their language and the HTML of each version links to its own language. `page-meta.scan.test.ts` fails on a plain link to one of these pages.
- **A choice is remembered, a guess is only offered.** The language select saves the language and goes to the same page in it. A visitor who chose French or English and opens a Dutch address goes to their own version, from the script in `src/app.html`, before anything shows. An address with a prefix is never redirected. Without an earlier choice nobody is redirected: Google advises against it, because its crawler would then not see every version. The visitor gets a link to the page in their browser language instead (`LanguageSuggestion`), until they follow or close it.
- **For search engines** `PageMeta` gives each version its own canonical link and `hreflang` links to all versions, with the Dutch one as `x-default`. A news article links only the languages it is written in, and the sitemap lists only those.
- **A new page** in this group: put its folder in `[[lang=lang]]`, export `entries = languageEntries`, add its path to `LOCALIZED_PATH` and to `CONTENT_PAGES`. A page that is not always prerendered needs a line per language in `static/_redirects`.

Each page is a folder in `src/routes/` whose `+page.svelte` renders the feature page, such as `src/routes/[[lang=lang]]/faq/+page.svelte` rendering `FaqPage`. Dynamic pages are `events/[id]` and `[[lang=lang]]/news/[slug]`; their components read `page.params` from `$app/state`. Code navigates with `goto()` from `$app/navigation`; plain `<a href>` links to in-app pages are followed by SvelteKit without a page load (the `Link` and `Button` components render plain links).

- **Access:** pages behind a rule wrap their content in `RequireAccess` (`src/layout/RequireAccess.svelte`), with the sign-in screen as `fallback` at the same address. Sign-in lives in the browser, so the check runs there; nothing shows while the session is restored. A unit test (`route-access.scan.test.ts`) keeps the nav and footer links' `access` in step with the pages.
- **Meta:** title, description and canonical link come from `PageMeta`, from the page's texts under `meta` (keyed by path) in each locale. `200.html` gets the home page's title from `src/hooks.server.ts`.
- **Page views and ads:** Google Analytics counts page views itself (see `docs/analytics.md`). `AppLayout` adds `<meta name="google" content="noad">` on the pages `shouldSuppressAds` lists, and `<meta name="robots" content="noindex">` on the screens `shouldNotIndex` lists (sign-in, profile, admin and so on). The not-found page and an unknown race or article carry `noindex` too.
- **Transitions:** `onNavigate` runs the page change in a view transition (`src/layout/view-transition.ts`).
- **Errors:** `src/routes/+error.svelte` shows `NotFoundPage` for an unknown address opened inside the app (a direct visit gets `404.html`). Any other error means the page's code did not load (usually an open tab after a deploy): it reloads once (`src/shared/utils/chunk-reload.ts`), and shows `PageLoadError` if it fails again. SvelteKit itself also falls back to a full page load when it sees a new deploy.
- `/privacy` redirects to `/privacy-policy` in `static/_redirects` and in `src/routes/privacy/+page.ts`.

SvelteKit splits the code per page, so a page's code downloads on its first visit. The event-import file parsers load on demand per file type, so only an import downloads papaparse or xlsx, and a parser chunk that fails to load gets the same reload-once recovery (`importOrReload`); a second failure shows the import error.

### Styling

- CSS custom properties defined in `src/styles/palette.css` (color palette, the only raw color values), `src/styles/colors.css` (role-based color tokens built on the palette) and `src/styles/variables.css` (spacing scale, typography, border radii, shadows, transitions)
- Mobile-first responsive design with breakpoints at 768px and 1024px
- Scoped styles per Svelte component; no Tailwind or BEM
- Fonts are self-hosted with Fontsource and imported in `src/routes/+layout.svelte`: Barlow 400/500/600 for body text, Barlow Condensed 600/700 for headings (`--font-family`, `--font-family-heading`) and Barlow Condensed 800 italic for the race type code on the side plate (TypeLabel). The upright weights are the ones the old Google Fonts link loaded. Body text set in bold (`--font-weight-bold`, 700) and the logo's 800 have no font file, so the browser synthesizes them from the nearest loaded weight; this is deliberate, to keep the first load small. To get a true weight, import its Fontsource file in `src/routes/+layout.svelte` and list it here. Do not add third-party font stylesheets: they block the first render.

### Internationalization

- Three locales: `en`, `nl`, `fr`
- Translations in `src/i18n/locales/`
- The locale comes from the address on public pages, elsewhere from localStorage or the browser language, before the first render (`src/hooks.client.ts`); user-switchable (see "Language in the URL" under Routing)
- Accessed via the `t` derived store and `interpolate()` helper