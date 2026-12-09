# Proposal

## Why

Issue #124: the import ignores the events already in the calendar. The season calendar is sometimes still adjusted, so uploading a new version of the PDF (or any other file) creates duplicates. Today only an exact `title|date` match counts as the same event, and `ImportService.upsertEvents` then silently overwrites it. Anything slightly different (another spelling, a date moved by a day) becomes a second event.

## What Changes

- After parsing, compare every parsed event with the existing events of the same team (or the public events when no team is chosen) before the review step.
- **Certain match**: the parsed event is left out of the review list and the existing event stays untouched. The review shows a note with the number of skipped events.
- **Doubt**: the parsed event stays in the review, with the candidate existing event(s) shown next to it. The user picks one of: update the existing event, keep the existing event (drop the parsed one), or add it as a new event.
- **No match**: reviewed and imported as today.
- **Dismiss**: during review the user can remove any parsed event from the list so it is not imported. Dismissed events can be restored until the import runs.
- The silent `title|date` overwrite in `ImportService.upsertEvents` goes away. Import acts on explicit decisions: create, or update a specific existing event id.
- Applies to every import source (PDF, image, CSV, Excel, iCal), because they share the review step in `DocumentUpload`.

Non-goals: changing the parsers or the Gemini prompt, merging individual fields, changing locations or event-type matching.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `event-import`: adds duplicate detection, the doubt review and dismissing.

## Impact

- Code: new pure matcher in `src/shared/utils/` (unit tested), `src/shared/DocumentUpload.svelte` (review UI and import call), `src/libs/core/services/import.service.ts` (decision-based import, no implicit overwrite), `docs/file-import.md`, i18n strings (nl, fr, en) if the review uses them.
- Reads existing events once per import (id, title, date, end_date, location, location_id, team_id). No schema change, no edge function change.
- Behaviour change: re-uploading a file no longer overwrites events silently. Updating an existing event is an explicit choice in the review.
