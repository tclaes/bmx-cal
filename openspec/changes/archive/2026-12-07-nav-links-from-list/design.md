# Design

## Context

See proposal.md - Why. The router already types access with `AccessRule` (`'public' | 'authenticated' | 'admin' | 'teamManager'`) and decides it with `isAccessGranted(access, user)`; the navigation re-derives the same rules from `$authStore.user`. Components use Svelte 5 runes.

## Goals / Non-Goals

**Goals:**
- One typed source for the page links, shared by desktop and mobile rendering.
- Visibility decided by the same function as the route guards, so a link and its route cannot disagree.
- Unit-testable helpers for "which items show" and "is this item active" that read no store and take the user and route as arguments. The module imports `isAccessGranted` from the router barrel, which also loads `svelte/store`, the router instance and the `CalendarView` component, so its unit test mocks `CalendarView`.

**Non-Goals:**
- Extracting the hamburger button or mobile menu into components (#61, #62).
- Deriving the nav list from the route table.
- Putting sign in / sign out in the list.

## Decisions

- **Item shape**: `{ path: string; labelKey: NavLabelKey; access?: AccessRule; matchPrefix?: string }`, where `NavLabelKey` is a key of `$t.nav`. Label keys, not strings, so the list stays language-free and the component resolves `$t.nav[item.labelKey]`. Alternative: storing translated labels via a function of `$t` — rejected, it ties the list to the i18n store.
- **Access source**: each item's `access` copies the rule of its route (`/admin` → `admin`, `/team-manager` → `teamManager`, `/profile` → `authenticated`). Looking it up from `routes` with `findRoute` was considered, but `routes.ts` imports page components (CalendarView), and the explicit field keeps the list readable; a unit test asserts each item's access equals its route's access, so the two cannot drift.
- **Helpers**: `visibleNavItems(user)` filters with `isAccessGranted`; `isNavItemActive(item, route)` returns `route === item.path || (item.matchPrefix && route.startsWith(item.matchPrefix))`. Events gets `matchPrefix: '/events/'`.
- **Rendering**: `Navigation.svelte` derives `items = $derived(visibleNavItems(user))` and renders both lists with `{#each items as item (item.path)}`. Each link, including sign in / sign out, is a `NavLink` component (`src/layout/NavLink.svelte`) with a `variant` (`nav` for the desktop bar, `menu` for the mobile menu) and an optional `tone` (`signin`, `signout`); the link styles move from `Navigation.svelte` into it. Computed styles stay identical to before.

## Risks / Trade-offs

- [Importing `routes.ts` into the nav pulls `CalendarView` into its import graph] → it is already in the main bundle (the landing page), so no bundle change; sheriff boundaries allow `layout` → `router` already (Navigation imports `../router`).
- [`access` duplicated between the nav list and routes] → unit test compares them.
