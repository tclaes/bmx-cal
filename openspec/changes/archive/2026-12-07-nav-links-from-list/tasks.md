# Tasks

## 1. Navigation item list

- [x] 1.1 Add `src/layout/nav-items.ts` with the typed items (Events, My calendar, News, Admin, Team manager, Profile), `visibleNavItems(user)` using `isAccessGranted`, and `isNavItemActive(item, route)`; verify with `src/tests/nav-items.test.ts` covering visible items for signed-out, signed-in, team manager and admin, active matching for `/`, `/events/<id>`, `/news`, `/about`, and that each item's access equals its route's access in `routes`

## 2. Render from the list

- [x] 2.1 Render desktop `.nav-links` page links with `{#each}` over the visible items, keeping sign in / sign out after them; verify `npm run check` passes
- [x] 2.2 Render the mobile menu page links from the same items; remove `isAdmin` / `isTeamManager` from `Navigation.svelte`; verify `npm run check`, `npx eslint src/layout` and `npm test` pass
- [x] 2.3 Extract each link into `src/layout/NavLink.svelte` with `nav` / `menu` variants and `signin` / `signout` tones, used by both lists; verify `npm run check` and stylelint pass and computed link styles match `development` on desktop and mobile

## 3. Integration

- [x] 3.1 Run `npm run test:e2e:mock` and verify `guards`, `auth`, `smoke.mobile` and `site-navigation` specs pass with no visible change

## Workflow follow-up

- Archive the change (`/opsx:archive`, syncing the delta into `openspec/specs/site-navigation`) in the implementing PR, before merging (done).
