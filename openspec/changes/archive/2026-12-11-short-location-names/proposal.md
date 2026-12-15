## Why

The import links a location text to a known location when either name contains the other, however short. A very short location name matches unrelated texts, so no choice is offered and the event can be linked to the wrong location (#132).

## What Changes

- Detection of unknown locations and the import use one rule: equal names, or containment only when both names have at least four characters.
- A skipped location stays unlinked, which the import now guarantees.
- A short name inside a longer text (a three-letter town in `BMX <town>`) is now reported as unknown.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `event-import`: short names do not match by containment.

## Impact

`src/libs/core/services/` (`location-match.ts`, `import.service.ts`) and `src/shared/import/locations.ts`. No database or API change.
