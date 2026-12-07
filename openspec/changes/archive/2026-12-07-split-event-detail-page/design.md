# Design

## Context

The page reuses one component instance when another race opens (`/events/A` → `/events/B`), so both guards compare with the race that is currently *requested*, not the one shown. While B loads, the page still shows A. `src/tests/event-detail.test.ts` already covers both guards through the rendered page (race change during a save, sign-out and back in, A/B/A load order, a failure of the previous race during the next load).

## Decisions

- **Runes helpers in `.svelte.ts`.** Each helper is a factory that returns an object with `$state` fields and methods. The page calls them once during component setup, so `$effect` and store subscriptions inside the helpers are tied to the page's lifetime.
- **Loader API.** `createEventLoader({ findCached, onreloaded? })` returns `{ event, loading, error, requestedId, load(id), reload() }`. `findCached` is passed in, reading `$eventsStore` in the page, so the helper does not import the store and stays easy to test. `load` keeps today's behaviour: a cached race shows straight away, and otherwise a numbered request means only the latest result counts. `reload()` replaces the old `handleSaved`: it fetches the shown race again after an edit, then calls the optional `onreloaded` callback, which the page uses to refresh the store's list. A reload is tied to the request that was current when it started: when another race is requested meanwhile, its result and its error are dropped and `onreloaded` is not called, so it never replaces the newer race. The page keeps the `$effect` that reacts to the route id, so the loader does not depend on the router.
- **Save action API.** `createSaveAction({ isCurrent, toggle, message })` returns `{ error, save(eventId), reset() }`:
  - `isCurrent(eventId)` checks that this race is still the requested one;
  - `toggle` is `toggleEventSelection`;
  - `message()` returns the translated error text.
  
  The helper subscribes to `authStore` itself, because the session rule is its core: every account change bumps the counter and clears the error, and that is easiest to test where it lives. The page calls `reset()` when a new race loads, which replaces `saveError = ''` in the old `load`. `reset()` also bumps the counter, so a save still pending from before no longer counts, even when the same race opens again (A, then B, then A).
- **Section components are dumb.** They receive the race, its `view` and the flags as props. Only `EventDetailActions` emits events (`onsave`, `onedit`). They read `$t` for their labels, as the calendar's other components do. The CSS moves with the markup it styles. The card frame, the `register` link style (also used by the not-found block) and the responsive title size stay where they are used, and `.title` moves into the header component.
- **What does not move.** `EventEditor`, the document title effect and `loadUserSelections()` on mount stay in the page.

## Risks / Trade-offs

- Scoped CSS that was shared, such as `.register` on both the register button and the not-found link, ends up duplicated in two components. Both copies are small, and a global class would be the wrong tool for a single page.
- The two guards are subtle. The existing page tests stay unchanged and must keep passing, and the new helper tests repeat each case without rendering.
