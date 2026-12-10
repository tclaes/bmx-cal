# Proposal

## Why

`src/features/calendar/EventDetailPage.svelte` is 414 lines: about 140 of script, 95 of markup and 180 of CSS. Besides rendering the race, it holds two subtle guards:

- **Load guard:** the latest requested race wins, even when an older request finishes last.
- **Save guard:** a save result only counts for the race that is still open, the session it started in, and the latest save.

Both are mixed in with the markup, so they can only be tested by rendering the whole page, and a layout change can easily break them. Tracks GitHub issue #112.

## What Changes

- Move the save guard into `createSaveAction()` in `src/features/calendar/save-action.svelte.ts`. It owns the save counter, the account subscription that cancels pending saves, and `error`.
- Move the load guard into `createEventLoader()` in `src/features/calendar/event-loader.svelte.ts`. It owns the requested id, the store-or-service lookup, the load counter and the `event`, `loading` and `error` state.
- Split the markup and its CSS into section components in `src/features/calendar/`: `EventDetailHeader.svelte` (type label, ongoing badge, title), `EventDetailFacts.svelte` (date, time, location with map link, description), `EventRegistration.svelte` (start light, opening date, deadline, register button) and `EventDetailActions.svelte` (livestream, save, edit).
- `EventDetailPage.svelte` stays the route's page. It wires up the helpers, the sections and `EventEditor`, and keeps the page frame (back link, loading, error, not found).
- Nothing changes in the page's look or behaviour.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `event-detail`: records the load guard (the latest requested race stays shown when an older request finishes last), which was implemented and tested but not specified.

## Impact

- Code: `src/features/calendar/EventDetailPage.svelte`; new `save-action.svelte.ts`, `event-loader.svelte.ts` and four section components in `src/features/calendar/`; new `src/tests/save-action.svelte.test.ts` and `src/tests/event-loader.svelte.test.ts` (named `.svelte.test.ts` so Svelte compiles the runes in them); extra markup tests in `src/tests/event-detail.test.ts`.
- No API, data, route or dependency change. Not breaking.
