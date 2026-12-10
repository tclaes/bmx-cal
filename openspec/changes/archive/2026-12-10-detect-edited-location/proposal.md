## Why

The unknown-location check runs once, after parsing. A location text edited to a new unknown name gets no match / create / skip choice (#127). An event also keeps the location an aborted import linked it to after its text is edited.

## What Changes

- A location text is checked when it is edited; choices already made are kept.
- Editing a location text drops the event's earlier location link.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `event-import`: edited locations are checked.

## Impact

`src/shared/import/import-session.svelte.ts`. No database or API change. A text that differs only in case from an already listed one stays covered by #130.
