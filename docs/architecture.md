## Architecture

### Module Boundaries (Sheriff)

Sheriff enforces strict import boundaries between modules to prevent circular dependencies:

```
features/calendar   → can import → [ui, components, services, stores, data, types]
features/admin      → can import → [ui, components, services, stores, data, types]
shared/components   → can import → [ui, services, stores, types]
lib/core/services   → can import → [data, types]
lib/core/stores     → can import → [services, utils, types, data, config]
data                → can import → [types]
types               → no dependencies
```

Run `npm run sheriff` to verify boundaries are respected.

### Design Principles

- **Smart/Dumb Components** - Smart components (in `features/`) handle data fetching and business logic; dumb components (in `shared/components/`) are pure presentation receiving data via props.
- **Single Responsibility** - Each file has one clear purpose; things that change together belong together.
- **KISS** - Simple, readable code over clever abstractions.

### Directory Structure

```
src/
├── features/                # Feature modules (smart components)
│   ├── calendar/           # Calendar view, event list, cards, filters, editor, export
│   ├── admin/              # Admin dashboard, login, bug reports, document upload, team member manager
│   ├── auth/               # Login, register, forgot/reset password pages
│   ├── profile/            # User profile page
│   ├── my-events/          # Personal calendar builder, saved calendars, iCal export
│   ├── team-manager/       # Team manager dashboard
│   ├── bug-report/         # Bug report form and service
│   ├── about/              # About and get-in-touch pages
│   ├── guide/              # Guide, FAQ, race-day checklist, tracks pages
│   └── legal/              # Privacy policy and terms pages
│
├── lib/                     # Reusable libraries
│   ├── ui/                 # Dumb/presentational components (Button, Input, Modal, etc.)
│   └── core/               # App-wide services and stores
│       ├── services/       # Business logic (events, auth, import, calendar, team, selection)
│       └── stores/         # Svelte stores (auth, events, filters, import, pwa, selection)
│
├── shared/                  # Shared code across features
│   ├── components/         # App-specific widgets (Navigation, InstallPrompt, LocationPicker, etc.)
│   └── utils/              # Utilities (parsers, analytics, iCal export, permissions, etc.)
│
├── data/                    # Supabase client and data layer
├── types/                   # TypeScript type definitions
├── router/                  # Client-side routing (Navaid)
├── i18n/                    # Internationalization (EN/NL/FR locales)
├── config/                  # Release definition (release.json → APP_VERSION, /version.json); see docs/releases.md
├── styles/                  # CSS system (variables, reset, layout, utilities)
└── assets/                  # Static assets (PDF calendar)
```

### State Management

Svelte stores are used for global state:

- **authStore** - Current user, authentication state, role
- **eventsStore** - Events list, event types, loading state
- **filtersStore** - Active filters (type, date range, search, team)
- **importStore** - Upload progress, import history
- **selectionStore** - User's selected events for personal calendar
- **pwaStore** - PWA install/update state

### Routing

Client-side routing via Navaid. The route table is `src/router/routes.ts`; `src/router/index.ts` registers each path with Navaid. `src/router/RouteOutlet.svelte` checks the route's access rule (authentication or role) and renders the page, or the route's sign-in fallback.

Pages are code-split: every route has a `load` loader (`() => import(...)`), so a page's code downloads on its first visit. The calendar (`/`) is the exception and stays in the main bundle, because it is the landing page. If a page's chunk fails to load (usually an open tab after a deploy), `src/shared/utils/chunk-reload.ts` reloads the page once; if it fails again, `PageLoadError.svelte` asks the visitor to reload. The event-import file parsers load the same way, per file type, so only an import downloads papaparse or xlsx, and a parser chunk that fails to load gets the same reload-once recovery (`importOrReload`); a second failure shows the import error.

### Styling

- CSS custom properties defined in `src/styles/palette.css` (color palette, the only raw color values), `src/styles/colors.css` (role-based color tokens built on the palette) and `src/styles/variables.css` (spacing scale, typography, border radii, shadows, transitions)
- Mobile-first responsive design with breakpoints at 768px and 1024px
- Scoped styles per Svelte component; no Tailwind or BEM
- Fonts are self-hosted with Fontsource and imported in `src/main.ts`: Barlow 400/500/600 for body text and Barlow Condensed 600/700 for headings (`--font-family`, `--font-family-heading`). These are the same weights the old Google Fonts link loaded. Body text set in bold (`--font-weight-bold`, 700) and the logo's 800 have no font file, so the browser synthesizes them from the nearest loaded weight; this is deliberate, to keep the first load small. To get a true weight, import its Fontsource file in `src/main.ts` and list it here. Do not add third-party font stylesheets: they block the first render.

### Internationalization

- Three locales: `en`, `nl`, `fr`
- Translations in `src/i18n/locales/`
- Locale auto-detected from browser language or localStorage, user-switchable
- Accessed via the `t` derived store and `interpolate()` helper