## Why

The import creates new locations one by one before it imports the events. When a later step fails, the choice for an already created location stays "Create new", so a retry creates it again and fails on the unique `locations.name` (#128).

## What Changes

- A created location's choice becomes "match" with that location, so a retry links the events to it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `event-import`: a failed import can be retried.

## Impact

`src/shared/import/` (`resolve-locations.ts`, `import-session.svelte.ts`). No database or API change.
