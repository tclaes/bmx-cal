# Proposal

## Why

Issue #90: on narrow screens each race row shows its type label (e.g. "3NC") under the date in the left column, while the save star sits on the right. The left column is meant for the date; the label reads better on the right next to the star, as it already does on wide rows.

## What Changes

- On narrow race rows, move the type label from under the date to the top-right of the row.
- With a save star (signed in on the calendar, always on My calendar), the label sits directly left of the star; without one, it sits alone in the corner.
- The title reserves space on its right for the label (and star), so it wraps before them.
- Applies to the shared `RaceRow`, so the calendar list and the My calendar page both change. Wide rows keep their own type column.

Non-goals: the wide row layout, the hero card's type label, restyling the label.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `design-system`: adds the race row type-label placement requirement.

## Impact

- Code: `src/libs/ui/RaceRow.svelte` (narrow layout only), and an e2e check in `e2e/specs/smoke.mobile.spec.ts`. Layout is not measurable in jsdom, so the unit tests in `src/tests/race-row.test.ts` stay as they are.
- Layout only. No API or data change.
