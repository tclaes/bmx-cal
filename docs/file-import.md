## File Import System

Admins can bulk import events from uploaded files. Supported formats:

### CSV

```csv
title,date,location,event_type,description,start_time,end_time
BMX Race Championship,2026-06-15,Kessel-Lo,Race,Annual championship,10:00,16:00
```

### Excel (.xlsx, .xls)

Same columns as CSV.

### iCalendar (.ics)

Standard iCalendar format with VEVENT entries.

### PDF

Event data extracted via the `analyze-pdf` edge function. Images use `analyze-image`. Both receive the names of the types available for the import (`event_types` form field, JSON array) and may return another name, which goes through the unknown-type choice below (see Validation Rules).

### Images

JPG, JPEG, PNG and WebP photos or screenshots of a calendar, analysed by the `analyze-image` edge function (admins and team managers, max 8 MB; the browser shrinks large photos first).

### Column Mapping

The parser accepts flexible column names:

| Field | Accepted headers |
|-------|-----------------|
| Title | `title`, `Title`, `event`, `Event` |
| Date | `date`, `Date` (YYYY-MM-DD format) |
| Location | `location`, `Location`, `venue`, `Venue` |
| Event Type | `event_type`, `Event_Type`, `type`, `Type` |
| Description | `description`, `Description` |
| Start Time | `start_time`, `Start_Time`, `time`, `Time` |
| End Time | `end_time`, `End_Time` |

### Validation Rules

- Title is required
- Date is required (YYYY-MM-DD format)
- Location is required
- Event type is optional. A file without a type takes the first available type; a type that matches no available type (by name, containment or shared word) is never replaced silently: the review asks what to do with it. An admin can create it (for the chosen team, or public without one) or anyone can map it to an existing type. All rows with that text, ignoring case, share the choice, and the type is created once when the import starts. The import cannot proceed while a choice is open
- Times are optional (HH:MM format)

### Location matching

A location text from the file is linked to a known location when the names are equal, ignoring case, or when one contains the other and both have at least four characters. Any other text is offered as an unknown location (match, create or skip). A skipped location is saved without a link.

### Title normalization

After matching against existing events, an import without a team rewrites race titles to the house style with `normalizeEventTitle` (`src/shared/utils/event-title.ts`): series, round (European Cup and UCI World Cup only), place, and a 2-letter country code for international series, for example `EC 9 - 10 Besançon (FRA)` → `European Cup Round 9/10 Besançon FR` and `Toyo Tires Topcompetitie BMX TC #1` at Ranst → `TC Ranst`. Team imports and training or coaching types keep their titles. The rules are listed at the top of that file; each one is backed by evals in `src/tests/event-title.test.ts`. Add a row there for every new title pattern an import brings in.

### Existing events

After a file is parsed (any format), each event is compared with the events that already exist for the same team (public events when no team is chosen). The matcher lives in `src/shared/utils/event-matching.ts`.

| Result | When | What happens |
|--------|------|--------------|
| Certain duplicate | Same date and same normalised title (case, accents, punctuation, words like "BMX"/"race" and years ignored), or same date, similar title and same location | Left out of the review; the existing event is not changed. The review shows "N existing events skipped". |
| Doubt | Date within 3 days with a similar title or the same location, or the same title on another date in the same year when the title appears only once in the file | Stays in the review with the existing candidates (at most 3). The user must choose: update that event, add as a new event, or keep the existing one (the parsed event is dropped). |
| New | Nothing close | Reviewed and imported as usual. |

Any event can be dismissed during review (edit step and Confirm Import) and restored from the "Dismissed" list until the import runs. Dismissing every event returns to the upload step.

The import never overwrites an event implicitly: an existing event is updated only when the user chose "Update" for it. An update refreshes only the fields the file provides (empty values and a missing location do not overwrite what is stored; a stored end date now before the new start date is cleared when the file gives no end date), keeps the event's status and team, and only applies to events in the import's team. The team selector is locked while events are being reviewed, because the comparison depends on the team.
