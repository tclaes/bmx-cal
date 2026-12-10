# Tasks

## 1. Component

- [x] 1.1 Add `src/libs/ui/MenuButton.svelte` (bindable `open`, `controls`, `label`, optional `ontoggle`, bar styles, reduced-motion rule) and export it from `src/libs/ui/index.ts`; verify with `src/tests/menu-button.test.ts` covering `aria-expanded`, `aria-controls`, the accessible name, `type="button"`, the toggle callback and that a prop change updates `aria-expanded`

## 2. Navigation

- [x] 2.1 Replace the hand-built button in `src/layout/Navigation.svelte` with `<MenuButton bind:open>` inside a `.menu-toggle` wrapper shown below 1024px, and remove the `.hamburger` styles; verify `npm run check`, `npm run stylelint` and `npm run sheriff` pass

## 3. Integration

- [x] 3.1 Run `npm test` and `npm run test:e2e:mock` and verify `smoke.mobile` (menu open, navigate, close, Escape) passes with no visible change

## Workflow follow-up

- Archive the change (`/opsx:archive`, syncing the delta into `openspec/specs/design-system`) in the implementing PR, before merging (done).
