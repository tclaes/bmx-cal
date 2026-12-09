# Design

## Context

`DocumentUpload` parses a file into `ParsedEvent[]`, lets the user edit them one by one (`step = 'edit'`), then shows a Confirm Import list (`step = 'confirm'`) and calls `ImportService.importEvents`. That service validates, then `upsertEvents` loads all events and treats an exact lowercase `title|date` match as an update, everything else as an insert. No team scoping and no user decision.

## Decisions

### 1. Pure matcher, run right after parsing

`classifyParsedEvents(parsed, existing)` in `src/shared/utils/event-matching.ts` returns, per parsed event: `{ status: 'new' | 'duplicate' | 'doubt', candidates: ExistingEventLite[] }`. It is pure and unit tested. `DocumentUpload` calls it in `handleFileSelected` after parsing and after the team is known; it reruns when the team selection changes.

Existing events are loaded once (`EventsService.getAllEvents` or a lighter select), filtered to the same `team_id` as the import (public events when none).

### 2. Matching rules (starting values, kept as named constants)

Titles are normalised: lowercase, accents stripped, punctuation removed, common noise words (e.g. `bmx`, `race`, `wedstrijd`, season years) dropped, whitespace collapsed. Title similarity is equal-after-normalisation, containment, or a token-overlap ratio of at least 0.6. Location similarity is equality or containment of the normalised names (containment only when both are at least 4 characters), or the same `location_id`.

- **Certain (`duplicate`)**: same date and (same normalised title, or same location with similar title). Multi-day events are compared on their start date only; `end_date` is shown to the user but not used for matching.
- **Doubt**: not certain, and one of
  - date within ±3 days and similar title,
  - date within ±3 days and same location,
  - same normalised title on another date in the same year (same season).
- **New**: nothing above.

The same title on another date only counts when the title is unique in the file (weekly trainings repeat a title on purpose), and an existing event that is a certain duplicate of one parsed event is not offered as a candidate for another.

When several existing events qualify, the best one is the first candidate (certain over doubt, then smallest date distance); up to 3 candidates are shown. Thresholds are constants so they can be tuned after real use.

### 3. Review model

`ParsedEvent` (a transient type, never stored) gets an optional `match` with the candidates and the user's `decision` (`'update'` with `matchId`, or `'new'`). Keeping it on the event means edits and index shifts cannot desync it. Dismissed and kept events move to a separate `dismissedEvents` list with their former index and a reason.

- `duplicate` events are removed from `parsedEvents` and counted in a `skippedDuplicates` list, shown as a note ("N existing events skipped") that can be expanded to see which ones.
- `doubt` events keep an unresolved decision. The edit step shows a "Possible duplicate" panel with each candidate (title, date range, location) and three choices: update existing, keep existing, add as new. The user cannot continue to the confirm step while a doubt event has no choice.
- Any event can be dismissed from the edit step and from the confirm list. A dismissed event leaves the progress count and the import, and can be restored from a "Dismissed (n)" list. Dismissing the last event returns to the empty state.
- Keeping the existing event moves the parsed event to the dismissed list with the reason "kept"; restoring it clears its choice.
- The admin import UI is English-only today (no i18n keys in `DocumentUpload`), so the new texts follow that.
- The confirm list shows the decision per row (new, will update "X", dismissed rows are collapsed).

### 4. Import service takes decisions

`importEvents` receives the reviewed events with their decision. `upsertEvents` is replaced by: insert for `new`, update by `matchId` for `update`. Nothing is overwritten implicitly any more. The count in the success message is split into added and updated. `skip`/`keep`/dismissed events are not sent.

### 5. Scope of existing events

Matching is limited to events of the same team (public when no team). Reason: a team's own training must not be considered a duplicate of another team's event, and updates must stay inside the team the user may edit. A team manager only ever sees their own team; an admin follows the team selector.

## Risks and open points

- Thresholds are a guess. Mitigation: constants, unit tests with real examples from the current PDF, and doubt (not silent skipping) as the default for anything unclear.
- The `DocumentUpload` file is large and another issue plans to split it. The new logic lives in the pure matcher and in a small review component to avoid growing it further.
- A changed `start_time` on a certain match is not applied, by decision: certain duplicates keep the existing event untouched. The user can still choose "update existing" only for doubt cases.
