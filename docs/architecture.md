## Architecture

### Module Boundaries (Sheriff)

Sheriff enforces import boundaries between modules, so features stay independent and there are no circular dependencies. `sheriff.config.ts` is the source of truth: it tags each module folder and lists, per tag, which tags it may import. The summary below follows it; when the two disagree, the config wins.

| Module (tag) | Folder | May import |
| --- | --- | --- |
| Features (`about`, `admin`, `auth`, `bug-report`, `calendar`, `guide`, `legal`, `my-events`, `news`, `profile`, `team-manager`) | `src/features/<name>` | `ui`, `shared`, `services`, `stores`, `data`, `types`, `i18n`, `router` |
| `layout` | `src/layout` | `shared`, `ui`, `services`, `stores`, `types`, `config`, `router`, `i18n` |
| `shared` | `src/shared` (incl. `utils/`, `parsers/`) | `shared`, `ui`, `stores`, `services`, `data`, `types`, `i18n`, `config` |
| `ui` | `src/libs/ui` | `types`, `shared` |
| `services` | `src/libs/core/services` | `data`, `types` |
| `stores` | `src/libs/core/stores` | `services`, `shared`, `types`, `data`, `config` |
| `data` | `src/data` | `types` |
| `router` | `src/router` | `shared`, `i18n`, `stores`, and every feature (it lazy-loads the pages) |
| `config` | `src/config` | `types`, `i18n` (type-only: link types and translation keys) |
| `types`, `i18n` | `src/types`, `src/i18n` | nothing |
| entry (`src/main.ts`) | | `stores`, `shared`, `layout` |

Exceptions recorded in the config:

- `admin` may also import `bug-report` and `team-manager` (the dashboard embeds the bug reports and `TeamMemberManager`).
- `profile` may also import `config`.
- Features do not import each other otherwise.

Sheriff cannot resolve `.svelte` files, so it skips imports of them. The local ESLint rule `local/svelte-boundaries` (`eslint-rules/svelte-boundaries.js`) applies the same `depRules` to those imports. Run `npm run sheriff` (Sheriff plus ESLint) to verify both.

### Design Principles

- **Smart/Dumb Components** - Smart components know about the app (stores, services, navigation, access) and live in `src/features/` and `src/layout/`. Dumb components only render what they get as props and emit events; the shared ones live in `src/libs/ui/`, which may import only `types` and `shared`. See "Split smart and dumb components" in `docs/coding-styles.md` for the full rule and an example.
- **Single Responsibility** - Each file has one clear purpose; things that change together belong together.
- **KISS** - Simple, readable code over clever abstractions.

### Directory Structure

```
src/
├── main.ts                  # App entry: mounts App.svelte, starts update checks and feature flags
├── App.svelte               # Root component: renders AppLayout
├── app.css                  # Global styles; imports src/styles/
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
├── layout/                  # App shell (smart), components only: AppLayout, Navigation, MobileMenu,
│                            # NavLink, LanguageSwitcher, Footer, InstallPrompt,
│                            # UpdatePrompt, UpdateRequired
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
│   └── utils/              # Utilities (analytics, Google consent and ad gate helpers, third-party script loading, nav active state,
│                           # iCal export, permissions, dates, chunk reload, version checker, etc.)
│
├── data/                    # Supabase client and data layer
├── types/                   # TypeScript type definitions (incl. generated database types and link types)
├── router/                  # Client-side routing (Navaid): routes, RouteOutlet, not-found and load-error pages
├── i18n/                    # Internationalization (EN/NL/FR locales)
├── config/                  # Static app config: release definition (release.json → APP_VERSION, /version.json;
│                            # see docs/releases.md), nav and footer links, third-party script URLs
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

Client-side routing via Navaid. The route table is `src/router/routes.ts`; `src/router/index.ts` registers each path with Navaid. `src/router/RouteOutlet.svelte` checks the route's access rule (authentication or role) and renders the page, or the route's sign-in fallback.

Pages are code-split: every route has a `load` loader (`() => import(...)`), so a page's code downloads on its first visit. The calendar (`/`) is the exception and stays in the main bundle, because it is the landing page. If a page's chunk fails to load (usually an open tab after a deploy), `src/shared/utils/chunk-reload.ts` reloads the page once; if it fails again, `PageLoadError.svelte` asks the visitor to reload. The event-import file parsers load the same way, per file type, so only an import downloads papaparse or xlsx, and a parser chunk that fails to load gets the same reload-once recovery (`importOrReload`); a second failure shows the import error.

### Styling

- CSS custom properties defined in `src/styles/palette.css` (color palette, the only raw color values), `src/styles/colors.css` (role-based color tokens built on the palette) and `src/styles/variables.css` (spacing scale, typography, border radii, shadows, transitions)
- Mobile-first responsive design with breakpoints at 768px and 1024px
- Scoped styles per Svelte component; no Tailwind or BEM
- Fonts are self-hosted with Fontsource and imported in `src/main.ts`: Barlow 400/500/600 for body text, Barlow Condensed 600/700 for headings (`--font-family`, `--font-family-heading`) and Barlow Condensed 800 italic for the race type code on the side plate (TypeLabel). The upright weights are the ones the old Google Fonts link loaded. Body text set in bold (`--font-weight-bold`, 700) and the logo's 800 have no font file, so the browser synthesizes them from the nearest loaded weight; this is deliberate, to keep the first load small. To get a true weight, import its Fontsource file in `src/main.ts` and list it here. Do not add third-party font stylesheets: they block the first render.

### Internationalization

- Three locales: `en`, `nl`, `fr`
- Translations in `src/i18n/locales/`
- Locale auto-detected from browser language or localStorage, user-switchable
- Accessed via the `t` derived store and `interpolate()` helper