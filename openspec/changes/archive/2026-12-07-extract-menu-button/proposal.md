# Proposal

## Why

The menu toggle in `src/layout/Navigation.svelte` is built by hand inside the navigation: a `<button class="hamburger">` with three bar `<span>`s, its `aria-label` / `aria-expanded` / `aria-controls` wiring, and about 40 lines of styles for the bars and their open/close animation. A reusable control is mixed into the navigation layout and has no tests of its own. Extracting it now lets the mobile menu extraction (#62) build on a small, tested toggle. Tracks GitHub issue #61.

## What Changes

- Add `src/libs/ui/MenuButton.svelte`, exported from `src/libs/ui/index.ts`.
- Props: `open` (bindable boolean), `controls` (id of the menu it toggles), `label` (accessible name, passed in by the caller from i18n) and an optional `ontoggle(open)` callback.
- It renders a native `<button type="button">` with `aria-expanded` and `aria-controls`, keeps the 44px touch target, and animates the three bars into a cross when open.
- The bar animation is turned off when the user prefers reduced motion.
- Move the `.hamburger` / `.hamburger-bar` styles into the component. Colours and sizes stay on tokens.
- `Navigation.svelte` uses the component with `bind:open` and still decides when it is shown (below 1024px).
- No other visible or behavioural change.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `design-system`: records the menu toggle button as a shared UI component, including the reduced-motion behaviour.

## Impact

- Code: new `src/libs/ui/MenuButton.svelte` (+ `src/tests/menu-button.test.ts`), `src/libs/ui/index.ts`, `src/layout/Navigation.svelte`.
- No API, data or dependency changes. Not breaking.
- E2E coverage already in `e2e/specs/smoke.mobile.spec.ts` (menu open, navigate, close, Escape).
