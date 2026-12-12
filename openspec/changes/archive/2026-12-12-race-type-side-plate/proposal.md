# Proposal

## Why

The type filter chips show a coloured dot and the code, while the race list, the hero and the detail header show the type label (the code on its colour with a stripe). A rider cannot match a filter chip to the races in the list. The label itself is a plain tag that says little about BMX.

Tracks GitHub issue #137.

## What Changes

- **The type label becomes a BMX side plate**: the plate that sits in the frame triangle. Flat top, rear edge raked along the seat tube, round lower corners, about 1.7 times as wide as tall. The series stripe becomes a thick rim around the plate (TC black-yellow-red, 3NC in three parts, WC rainbow), and the code is set in Barlow Condensed 800 italic like plate numbers. Designed on the canvas "BMX Kalender · Race type icons (#137)", artboard "Refined · Side plate", chosen over a front plate, a roundel and glyph tiles.
- **The type filter chips show the plate instead of the dot.** Known types (CV, TC, CW, 3NC, EC, WC) show only the plate; other types (Training, Dare2Race, ...) show the neutral plate plus the full name. This applies to the calendar filters and My calendar, which share the chip.
- `TypeLabel` gets a `size` prop (`sm` for chips, `md` default) and a `title` prop to turn its tooltip off inside a chip.
- The narrow race row reserves a little more room for the wider plate, so long titles still wrap before it.
- The 3NC stripe token becomes three black parts with white gaps, so the rim reads as "three".
- Barlow Condensed 800 italic is self-hosted next to 600 and 700.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `design-system`: the race type label is a side plate, and the shared type chip shows it.

## Non-goals

- No uploaded or custom image logos per event type.
- No change to the ALL chip or to the filtering behaviour.
- No change to the type badges in the admin and team manager dashboards (`EventTypeBadge`).
- The timeline dot in the race list stays a dot.

## Impact

- **Code:** `src/libs/ui/TypeLabel.svelte`, `src/libs/ui/TypeChip.svelte`, `src/libs/ui/RaceRow.svelte`, `src/styles/colors.css`, `src/main.ts`, `src/tests/type-label.test.ts`, `src/tests/type-chip.test.ts`.
- **Design system artifact:** TypeLabel and TypeChip cards, the 3NC stripe token and the font list.
- **Breaking:** no. Visual change only, no data or database changes.
