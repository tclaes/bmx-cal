# Proposal

## Why

Page changes are a hard swap: the old page disappears and the new one appears in the same frame. A short cross-fade makes moving between pages feel like one app. Same-document view transitions are Baseline (Chrome/Edge 111+, Safari 18+, Firefox 144+), so this can be done with the browser's View Transitions API as progressive enhancement.

Tracks GitHub issue 200.

## What Changes

- `RouteOutlet.loadPage()` swaps the page inside `document.startViewTransition()` once the new page's code has arrived (never before, so a slow download does not freeze the old page). The trigger lives in `src/router/view-transition.ts`.
- No transition on the first render, on same-route swaps (sign-in fallback to the page and back), without browser support, or when the visitor prefers reduced motion. Then the page swaps instantly, as before.
- A transition that is skipped (rapid navigation, hidden tab) still swaps the page; its rejected promises are caught so nothing is logged.
- `src/styles/view-transitions.css`: the page cross-fades in 300 ms while the new page rises 8px into place; the header has its own `view-transition-name` and does not animate; a reduced-motion rule turns all view-transition animations off.
- Tests: unit tests for the trigger, e2e for links/back/forward, a slow page load, rapid navigation and reduced motion.

## Capabilities

### Modified Capabilities

- `site-navigation`: page changes animate.

## Non-goals

- Morphing a calendar card or news item into the detail page heading (optional second step in the issue).
- Cross-document (MPA) view transitions, animations inside a page.
- The SvelteKit migration: there the trigger moves to `onNavigate`, the CSS stays.
