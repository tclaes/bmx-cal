# Tasks

## 1. Pin current behaviour

- [x] 1.1 Add mocked E2E cases for an unknown location (create with Maps link confirmation, match existing, skip) with assertions on the location and event writes; verify they pass against the unchanged component
- [x] 1.2 Add a mocked E2E case for the team-manager import (no team selector, only team and public event types, events get the team id); verify it passes against the unchanged component
- [x] 1.3 Take temporary "before" screenshots of the edit step, resolver and confirm step (desktop and 375px; also with a light colour scheme, which renders the same because the app has only a dark theme); verify the files exist outside the repo

## 2. Pure logic

- [x] 2.1 Extract `src/shared/import/event-types.ts` and unit test it (exact, partial and word match, no match, default type, training titles); verify with `npm test`
- [x] 2.2 Extract `src/shared/import/locations.ts` and unit test it (unknown detection, Maps URL, summary, completeness, applying ids); verify with `npm test`

## 3. Session

- [x] 3.1 Create `ImportSession` in `src/shared/import/import-session.svelte.ts`, use it from `DocumentUpload.svelte`, and unit test the derived checks and actions with mocked services; verify the unit tests and the E2E cases of group 1 pass

## 4. Components

- [x] 4.1 Split markup and CSS into `EditStep`, `EventForm`, `LocationResolver`, `EventNavigator` and `ConfirmStep`; verify the E2E cases pass unchanged and the build has no Svelte warnings
- [x] 4.2 Update the `shared/` tree in `docs/architecture.md`; verify it lists the new folder

## 5. Integration checks

- [x] 5.1 Compare "after" screenshots with the "before" ones; verify there are no visual differences
- [x] 5.2 Verify `npm run check`, `npm run sheriff`, `npm run stylelint`, `npm test`, `npm run build` and `npm run test:e2e:mock` pass

## Workflow follow-up

- Run the `/code-review-and-quality` skill before committing.
- Archive the change after all tracked tasks are checked, in the implementing PR (target `development`), before it merges (done).
