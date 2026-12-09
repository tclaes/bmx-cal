# Tasks

## 1. Pin behaviour

- [x] 1.1 Add markup tests to `src/tests/event-detail.test.ts` for the sections that are not covered yet: type label and name, date range, time range, the map link, the description, the registration opening and deadline lines, and the livestream link while ongoing; verify that they pass on the current page

## 2. Helpers

- [x] 2.1 Add `createSaveAction()` in `src/features/calendar/save-action.svelte.ts`; verify with `src/tests/save-action.svelte.test.ts` (success clears the error, a failure sets it, a race change, an account change, sign-out and back in, and overlapping saves ignore stale results)
- [x] 2.2 Add `createEventLoader()` in `src/features/calendar/event-loader.svelte.ts`; verify with `src/tests/event-loader.svelte.test.ts` (cache hit, service fallback, not found, error, A/B order, A/B/A order, reload)

## 3. Sections

- [x] 3.1 Add `EventDetailHeader`, `EventDetailFacts`, `EventRegistration` and `EventDetailActions` in `src/features/calendar/`, moving their markup and CSS
- [x] 3.2 Reduce `EventDetailPage.svelte` to wiring (helpers, sections, `EventEditor`, page frame); verify that `src/tests/event-detail.test.ts` passes unchanged apart from the tests added in 1.1

## 4. Verification

- [x] 4.1 Run `npm run check`, `stylelint`, `sheriff`, `npm test` and `npm run test:e2e:mock`, and compare the page with the version before the split: full-page Playwright screenshots (desktop 1280px and mobile 375px; an ongoing race with livestream, a race with open registration, not found) are pixel-identical. The app has one (dark) theme

## Workflow follow-up

- Archive the change (`/opsx:archive`, syncing the delta into `openspec/specs/event-detail`) in the implementing PR, before merging (done).
