# Tasks

## 1. Component

- [x] 1.1 Add `src/layout/MobileMenu.svelte` (bindable `open`, `id`, `items`, `route`, `signedIn`, `onnavigate`, `onsignout`; Escape, resize and link-click close; menu styles including the height cap); verify with `src/tests/mobile-menu.test.ts` covering: hidden when closed, the id, links and active link, sign in vs sign out, link click closes and calls `onnavigate`, sign out calls `onsignout`, Escape and resize to 1024px close, narrower resize keeps it open

## 2. Navigation

- [x] 2.1 Replace the inline menu in `src/layout/Navigation.svelte` with `<MobileMenu bind:open={menuOpen}>`, remove its Escape / resize handlers and the `.mobile-menu` / `.mobile-language` styles; verify `npm run check`, `npm run stylelint` and `npm run sheriff` pass

## 3. Integration

- [x] 3.1 Run `npm test` and `npm run test:e2e:mock` and verify `smoke.mobile` (menu open, navigate, close, Escape) passes, then check the menu at 375px in the browser with no visible change

## Workflow follow-up

- Archive the change (`/opsx:archive`, syncing the delta into `openspec/specs/site-navigation`) in the implementing PR, before merging (done).
