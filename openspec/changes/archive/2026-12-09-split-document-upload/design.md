# Design

## Context

See proposal.md - Why. The existing mocked E2E tests cover a CSV import with a known location, multi-row navigation and the Confirm Import row layout. Nothing covers unknown locations or the team-manager import.

## Goals / Non-Goals

**Goals:**

- Every new file stays under about 300 lines.
- Logic is testable without rendering.
- The rendered DOM and CSS stay the same.

**Non-Goals:**

- Fixing behaviour (see "Kept as is").
- i18n of the import screen (it is English-only today), restyling, or merging the matching logic with the similar code in `ImportService`.

## Decisions

### Layout of `src/shared/import/`

| File | Holds |
|------|-------|
| `event-types.ts` | match a type from raw text, filter types per team, default type assignment, training titles |
| `locations.ts` | `LocationResolution` type, unknown-location detection, Maps URL, resolution summary, event completeness, applying a resolved location id to events |
| `review.ts` | duplicate review from #125: setting duplicates aside, update targets, restoring a dismissed event, messages |
| `resolve-locations.ts` | creating and linking the chosen locations before the import |
| `import-session.svelte.ts` | `ImportSession`: state, derived checks, actions, service calls |
| `EditStep.svelte` | editor header, progress bar, composes the next three |
| `EventForm.svelte` | the current event's fields |
| `LocationResolver.svelte` | match / create / skip and the Maps link |
| `EventNavigator.svelte` | numbered dots and previous / next / review buttons |
| `ConfirmStep.svelte` | summary, event list, import button |

The team selector, alerts, spinner and `FileUpload` stay in `DocumentUpload.svelte`. The issue suggests a "file and team selection" component, but the two sit at different places on the screen and are a few lines each.

### The session is a class that receives the props through a getter

`new ImportSession(() => ({ fixedTeamId, teams }), isActive)`. The getter keeps derived values following the props; passing the values would freeze them at construction. `selectedTeamId` is still seeded once. A store was rejected: each upload widget needs its own state, and runes fit that without subscriptions.

`isActive` (mounted and still on the same path) stays in the component, because it depends on the component's lifecycle.

### Components receive the session as one prop

As the issue asks. They are therefore smart components. Passing each value and callback separately was rejected: the location resolver alone would need about ten props for a single caller.

### Pure functions take their inputs as arguments

The current code reads component state. The extracted functions get event types, locations and resolutions passed in. Where the current code mutates parsed events in place, the functions keep doing so; the events live in the session's `$state`.

### Tests first

New E2E cases are written and run green against the unchanged component, then kept unchanged through the refactor. The look is checked with temporary screenshots (edit step, resolver, confirm step; desktop and 375px; the app has only a dark theme) taken before and after and compared; they are not committed.

### Safe simplifications

Only where behaviour cannot differ: `generateMapsUrl` and `regenerateMapsUrl` are identical (one remains), `creatingLocations` and `currentEventReady` are never read, and the `x = x` self-assignments do nothing with runes.

## Merged with #125

`development` gained the duplicate review (#125) while this change was open. It was ported into this structure; `DuplicatePanel` and `ImportReviewLists` moved into `src/shared/import/`. #125 also changed the list below: it fixes 3 and 5, and the first half of 1 (an unused location is no longer created or required).

## Kept as is

Found while reading; changing them would change behaviour, so they belong in a later issue:

1. Editing an event's location text does not re-run unknown-location detection. A "Create new" resolution for the old text still creates that location on import, even if no event uses it any more.
2. If a location was created but the import then fails (for example on a second location), importing again tries to create it again and fails on the unique location name.
3. Changing the team after upload does not re-assign event types, so an event can keep a type of the previous team.
4. Detection ignores case but the lookup does not: a second event whose location differs only in case shows no resolver and no summary (it still gets the location id on import).
5. If loading the locations fails after parsing, the editor stays open with an error and no file, so "Import Events" does nothing.

## Risks / Trade-offs

- [Lost reactivity when moving state into a class] → E2E cases drive each interactive path; session unit tests assert the derived checks after each action.
- [Scoped CSS or the 640px media query ends up in the wrong component] → screenshot comparison before and after; Svelte's unused-selector warning must stay absent.
- [Svelte 4 `authStore` has no `$` auto-subscription in a `.svelte.ts` class] → read it with `get(authStore)` at import time, which is the only moment the user id is needed.
