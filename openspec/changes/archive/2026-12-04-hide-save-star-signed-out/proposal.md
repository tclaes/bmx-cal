# Proposal

## Why

Issue #58: signed-out users see the save star on the calendar hero and on every race row, and the Save button on the race detail page. Without an account the selection only lives on the device, which means little to them, so the control suggests a feature they can't really use.

## What Changes

- Hide the save star in `CalendarHero` and on each calendar race row when no user is signed in.
- Hide the Save button on the race detail page when no user is signed in.
- The controls appear on sign-in and disappear on sign-out without a reload.
- **BREAKING** (behaviour): signed-out users can no longer save races from the calendar or the detail page.

Non-goals: changing the device-only selection code in `selection.service.ts` / `selection.store.ts`; changing the My calendar page for signed-out users; adding a "sign in to save" prompt.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `calendar-overview`: the save star is offered to signed-in users only.
- `event-detail`: the save control is offered to signed-in users only.

## Impact

- Code: `src/features/calendar/CalendarHero.svelte`, `CalendarRaceRow.svelte`, `EventList.svelte`, `EventDetailPage.svelte`; tests in `src/tests/calendar-screens.test.ts` and `src/tests/event-detail.test.ts`.
- UI behaviour for signed-out users only. No API, database or data change.
