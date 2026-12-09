# Proposal

## Why

`src/shared/DocumentUpload.svelte` is 1,256 lines (script, markup and CSS in one file) and holds the whole event import. It is hard to read, risky to change, and none of its logic has unit tests. See GitHub issue #109.

## What Changes

- The pure logic (event-type matching, default types and training titles, unknown-location detection, Maps URL, resolution summary, per-event completeness) moves into plain `.ts` modules with unit tests.
- The import's state and actions move into an `ImportSession` runes class in a `.svelte.ts` file.
- The markup and CSS are split into child components that receive the session.
- `DocumentUpload.svelte` stays the entry point with the same props (`isAdmin`, `teams`, `fixedTeamId`).
- Mocked E2E tests pin the unknown-location and team-manager imports, which have no coverage today.
- No change in behaviour or look. Existing oddities are kept (see design.md).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This is a pure refactor, so the change sets `skip_specs: true`. The issue's draft requirements ("behaves the same", "logic is unit tested") are acceptance criteria for this change, not new `event-import` behaviour; they are covered by tasks.md.

## Impact

- Code: `src/shared/DocumentUpload.svelte`; new files in `src/shared/import/`.
- Tests: new unit tests in `src/tests/`; new cases in `e2e/specs/admin.spec.ts` and `e2e/specs/team-manager.spec.ts`.
- Docs: the `shared/` tree in `docs/architecture.md`.
- Not touched: `AdminDashboard`, `TeamManagerDashboard`, `src/shared/parsers`, `ImportService`.
- Breaking: no.
