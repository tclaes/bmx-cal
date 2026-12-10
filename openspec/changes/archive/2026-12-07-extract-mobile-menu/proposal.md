# Proposal

## Why

The mobile menu lives inline in `src/layout/Navigation.svelte`: the `<ul class="mobile-menu">` with its page links, sign in / sign out, a second language switcher, and the logic that closes it on Escape, on widening to the desktop layout, and after a link is followed. Together with about 50 lines of styles it sits in the same component as the desktop bar, so one is hard to change without reading the other, and the menu has no component tests. #60 (links from one list) and #61 (`MenuButton`) have landed, so the menu can now take the list as a prop and pair with the tested toggle. Tracks GitHub issue #62.

## What Changes

- Add `src/layout/MobileMenu.svelte`.
- Props: `open` (bindable), `id`, `items` (visible nav items), `route` (current route, for the active link), `signedIn`, and the callbacks `onnavigate(event, path)` and `onsignout(event)`. `Navigation.svelte` keeps the state and the actions (navigate, sign out).
- The menu owns its close behaviour: Escape, widening to 1024px or more, and following one of its links set `open` to `false`.
- Move the menu's markup and styles into it, including the height cap from `sticky-navigation` (`max-height: calc(100dvh - var(--header-height))` with internal scrolling).
- Keep `id="mobile-menu"`, so `MenuButton`'s `aria-controls` still points at it.
- No visible or behavioural change.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `site-navigation`: records when the mobile menu closes (Escape, following a link, widening to the desktop layout), which was implemented but not specified.

## Impact

- Code: new `src/layout/MobileMenu.svelte` (+ `src/tests/mobile-menu.test.ts`), `src/layout/Navigation.svelte`.
- No API, data or dependency changes. Not breaking.
- E2E coverage already in `e2e/specs/smoke.mobile.spec.ts` (open, navigate and close, Escape).
