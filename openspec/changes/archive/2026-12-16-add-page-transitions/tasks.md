# Tasks

## 1. Trigger

- [x] 1.1 `src/router/view-transition.ts`: `swapPage()` runs the update in a view transition when supported and motion is allowed, otherwise directly; catches skipped-transition rejections
- [x] 1.2 `RouteOutlet.loadPage()`: swap through `swapPage()` after the chunk has loaded; animate only a move from another route; drop a stale swap

## 2. Styles

- [x] 2.1 `src/styles/view-transitions.css`: 300 ms root cross-fade with an 8px rise, still header (`site-header`), reduced-motion rule
- [x] 2.2 Name the header in `AppLayout.svelte`

## 3. Tests

- [x] 3.1 Unit tests for `swapPage()`: no support, supported, reduced motion, no animation wanted, skipped transition, failing update
- [x] 3.2 e2e: links, back and forward use a transition; slow page load keeps the old page; rapid navigation ends on the last page; reduced motion uses none

## 4. Spec

- [x] 4.1 `site-navigation`: page changes cross-fade, with fallbacks
