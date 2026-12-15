# Proposal

## Why

Imported titles follow whatever the source wrote (`EC 1/2 Verona (ITA)`, `TC 2 PEER`, `UCI WORLD CUP ROUNDS 3 & 4 SAKARYA`), while hand-entered ones are written out. The calendar and the iCal feed look inconsistent. The owner labelled every distinct title in the live data and confirmed a set of rules.

Tracks GitHub issue 160.

## What Changes

- `normalizeEventTitle(raw, location)` in `src/shared/utils/event-title.ts` applies the confirmed rules, with evals for every labelled title in `src/tests/event-title.test.ts`.
- The import runs it on each parsed event after matching against existing events, for public imports only, skipping training and coaching types. The title stays editable in the review.

## Capabilities

### Modified Capabilities

- `event-import`: imported race titles follow the house style.

## Non-goals

- No change to existing rows, to manual entry or to the jstiming sync.
- No translation of titles per UI language.
