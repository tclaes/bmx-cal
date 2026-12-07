# Proposal

## Why

`src/layout/Navigation.svelte` hardcodes every navigation link twice: once in the desktop `.nav-links` list and again in the mobile menu. Each copy repeats the path, the label key, the active-route check and the visibility rule, and the role checks (`isAdmin`, `isTeamManager`) duplicate `isAccessGranted` in `src/router/routes.ts`. Adding, renaming or hiding a link means editing both copies. Doing this before the hamburger (#61) and mobile-menu (#62) extractions lets the extracted menu take the list as a prop. Tracks GitHub issue #60.

## What Changes

- Add one list of navigation items (path, i18n label key, access rule, active-path matching) in `src/layout/nav-items.ts`.
- Decide which items show with the router's `AccessRule` and `isAccessGranted`, replacing the local `isAdmin` / `isTeamManager` checks.
- Render the desktop links and the mobile menu links with `{#each}` over that list, and mark the active link from it ("Events" also matches `/events/*`).
- Sign in / sign out stay separate actions after the list (sign out is an action, not a route).
- No visible change: same links, order, labels and active state for every role.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `site-navigation`: records which links the navigation shows per role and which link is marked active. The behaviour exists today but is not in the spec; this change adds it so the refactor has a contract to keep.

## Impact

- Code: `src/layout/Navigation.svelte`, new `src/layout/nav-items.ts` (+ unit test), `src/router/routes.ts` (reused, not changed).
- No API, data or dependency changes. Not breaking.
- E2E coverage already in `e2e/specs/guards.spec.ts`, `auth.spec.ts`, `smoke.mobile.spec.ts`, `site-navigation*.spec.ts`.
