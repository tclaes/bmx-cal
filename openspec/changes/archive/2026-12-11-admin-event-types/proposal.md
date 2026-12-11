# Proposal

## Why

Admins cannot add or change event types without a database migration. During a file import, a type that does not exist is silently replaced by the first type in the list, so events can end up with the wrong type. Labels also take their color from a hardcoded name-to-token map, so a new type always looks "unknown".

## What Changes

- New admin dashboard panel to add types and to change name, color and short code, for public types and team types.
- A team may have several team types. `getTeamEventType` (one row) becomes a list lookup and its callers in the team manager dashboard are adapted.
- `event_types` gets a `short_code` column (migration), filled for the existing types, with a unique name per team (case-insensitive).
- The type label takes color and code from the database. One stored color per type; built-in types keep their design tokens until an admin changes the color or the short code. Text color is computed so it stays readable.
- The import review shows an unknown event type and lets an admin create it or any importer map it to an existing type, instead of falling back to the first type.
- `analyze-pdf` receives the current types, may return a type that is not in its hardcoded list, and the hardcoded list is removed.

## Capabilities

### New Capabilities
- `event-types`: admin management of event types (add, edit, duplicate rule, several team types per team).

### Modified Capabilities
- `event-import`: unknown types are resolved in the review (create or map) instead of falling back to the first type.
- `calendar-overview`: the type label uses the database color and short code.
- `color-tokens`: a database-provided type color is the exemption for runtime colors, with a contrast rule.

## Impact

- **Code:** `event_types` table and migration, `AdminDashboard.svelte` plus a new panel, `TypeLabel.svelte`, `TypeChip.svelte`, `race-type.ts`, `events.service.ts`, `TeamManagerDashboard.svelte`, `src/shared/import/*`, `analyze-pdf` edge function, file parsers, i18n (nl/fr/en), `docs/db.md`.
- **Breaking:** no. Schema change is additive; existing types look the same after migration.
- **Permissions:** RLS already lets admins insert and update `event_types`; no policy change expected.
- **Deploy:** `analyze-pdf` is deployed only after the release is merged to `master`.
- **Non-goals:** deleting or merging types, team manager type management, translating type names.
