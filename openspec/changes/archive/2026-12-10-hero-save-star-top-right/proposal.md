## Why

On a wide hero the save star sits under the date, next to the registration button. Without registration it takes a row of its own and makes the card taller. On narrow screens it already sits top-right. See issue #143.

## What Changes

- The save star sits in the top-right corner of the next race hero at every width, level with the hero label.
- The registration start-light moves left of the star.
- On a wide hero the star goes from 52px to 44px.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `calendar-overview`: where the hero shows the save star.

## Impact

`src/features/calendar/CalendarHero.svelte` (styles only). No data or API change.
